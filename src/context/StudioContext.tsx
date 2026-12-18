import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {
  QUICK_SAMPLE_PROMPTS,
  SUPPORTED_LANGUAGES,
  VOICE_PERSONAS,
} from '../data/studioData';
import type {
  GeneratedAudioResult,
  HistoryItem,
  PageRoute,
  SpeechControls,
  SpeechSegment,
} from '../types/studio';
import {
  computeSyntheticPeaks,
  decodeBase64Audio,
  encodeAudioBufferToMp3,
  encodeAudioBufferToWav,
  estimateSegmentsDurationSec,
  pickBrowserVoice,
  renderAdjustedBuffer,
  triggerBlobDownload,
} from '../utils/audioEngine';
import {
  clearHistoryStorage,
  loadHistory,
  loadSpeechControls,
  saveHistory,
  saveSpeechControls,
} from '../utils/storage';

const ROUTE_HASH_MAP: Record<PageRoute, string> = {
  home: '#/',
  tts: '#/text-to-speech',
  translate: '#/multi-language',
  rewrite: '#/script-writer',
  voices: '#/voice-library',
  controls: '#/speech-controls',
  player: '#/audio-player',
  export: '#/audio-export',
  history: '#/history',
  about: '#/about',
  blog: '#/blog',
  help: '#/help-center',
  privacy: '#/privacy-policy',
  terms: '#/terms-of-service',
};

function parseRouteFromHash(hash: string): PageRoute {
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
  const entry = (Object.entries(ROUTE_HASH_MAP) as Array<[PageRoute, string]>).find(
    ([, path]) => path.replace(/^#\/?/, '') === clean,
  );
  return entry ? entry[0] : 'home';
}

interface StudioContextValue {
  route: PageRoute;
  navigate: (nextRoute: PageRoute) => void;
  apiConfigured: boolean | null;
  controls: SpeechControls;
  setControls: React.Dispatch<React.SetStateAction<SpeechControls>>;
  selectedVoiceId: string;
  setSelectedVoiceId: React.Dispatch<React.SetStateAction<string>>;
  selectedLanguage: string;
  setSelectedLanguage: React.Dispatch<React.SetStateAction<string>>;
  ttsText: string;
  setTtsText: React.Dispatch<React.SetStateAction<string>>;
  ttsLoading: boolean;
  ttsError: string | null;
  ttsTranscript: string;
  history: HistoryItem[];
  pushHistoryItem: (item: HistoryItem) => void;
  deleteHistoryItem: (id: string) => void;
  clearAllHistory: () => void;
  activeAudio: GeneratedAudioResult | null;
  waveformPeaks: number[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  exportNotice: string | null;
  exportingFormat: 'wav' | 'mp3' | null;
  generateSpeech: (textToSpeak: string, langCode?: string, voiceId?: string) => Promise<void>;
  loadAudioIntoPlayer: (result: GeneratedAudioResult, autoPlay?: boolean) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekAudio: (fraction: number) => void;
  stopAllPlayback: () => void;
  exportAudio: (format: 'wav' | 'mp3') => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({children}: {children: React.ReactNode}) {
  const [route, setRoute] = useState<PageRoute>(() => parseRouteFromHash(window.location.hash));
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);

  const [controls, setControls] = useState<SpeechControls>(() => loadSpeechControls());
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('aria');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('en');

  const [ttsText, setTtsText] = useState<string>(QUICK_SAMPLE_PROMPTS[0].text);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [ttsTranscript, setTtsTranscript] = useState<string>('');

  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());

  const [activeAudio, setActiveAudio] = useState<GeneratedAudioResult | null>(null);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>(() =>
    computeSyntheticPeaks(QUICK_SAMPLE_PROMPTS[0].text, 48),
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'wav' | 'mp3' | null>(null);

  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const decodedBufferRef = useRef<AudioBuffer | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const prosodyTimerRef = useRef<number | null>(null);
  const prosodyCancelledRef = useRef<boolean>(false);

  const navigate = useCallback((nextRoute: PageRoute) => {
    const targetHash = ROUTE_HASH_MAP[nextRoute];
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(nextRoute);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseRouteFromHash(window.location.hash));
      window.scrollTo({top: 0, behavior: 'auto'});
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (active && typeof data?.apiConfigured === 'boolean') {
          setApiConfigured(data.apiConfigured);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveSpeechControls(controls);
    if (htmlAudioRef.current) {
      htmlAudioRef.current.playbackRate = controls.speed;
    }
  }, [controls]);

  const stopAllPlayback = useCallback(() => {
    prosodyCancelledRef.current = true;
    if (prosodyTimerRef.current) {
      window.clearInterval(prosodyTimerRef.current);
      prosodyTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (htmlAudioRef.current) {
      htmlAudioRef.current.pause();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopAllPlayback();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, [stopAllPlayback]);

  const pushHistoryItem = useCallback((item: HistoryItem) => {
    setHistory((prev) => saveHistory([item, ...prev.filter((x) => x.id !== item.id)]));
  }, []);

  const deleteHistoryItem = useCallback((id: string) => {
    setHistory((prev) => saveHistory(prev.filter((x) => x.id !== id)));
  }, []);

  const clearAllHistory = useCallback(() => {
    clearHistoryStorage();
    setHistory([]);
  }, []);

  const playProsodySegments = useCallback(
    (
      segments: SpeechSegment[],
      bcp47: string,
      voiceId: string,
      speedVal: number,
      pitchVal: number,
      startOffsetSec = 0,
    ) => {
      stopAllPlayback();
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setTtsError('Browser speech playback is not supported in this browser.');
        return;
      }

      prosodyCancelledRef.current = false;
      const voiceMeta = VOICE_PERSONAS.find((v) => v.id === voiceId) || VOICE_PERSONAS[0];
      const browserVoice = pickBrowserVoice(bcp47, voiceMeta.genderHint);
      const totalEstimated = estimateSegmentsDurationSec(segments, speedVal);
      setDuration(totalEstimated);
      setCurrentTime(Math.min(startOffsetSec, totalEstimated));
      setIsPlaying(true);

      const startIndex =
        startOffsetSec <= 0.2 || segments.length <= 1
          ? 0
          : Math.min(
              segments.length - 1,
              Math.floor((startOffsetSec / Math.max(1, totalEstimated)) * segments.length),
            );

      const startedAt = Date.now() - startOffsetSec * 1000;
      prosodyTimerRef.current = window.setInterval(() => {
        const elapsed = (Date.now() - startedAt) / 1000;
        setCurrentTime(Math.min(totalEstimated, elapsed));
      }, 150);

      let idx = startIndex;
      const speakNext = () => {
        if (prosodyCancelledRef.current || idx >= segments.length) {
          if (!prosodyCancelledRef.current) {
            setIsPlaying(false);
            setCurrentTime(totalEstimated);
          }
          if (prosodyTimerRef.current) {
            window.clearInterval(prosodyTimerRef.current);
            prosodyTimerRef.current = null;
          }
          return;
        }

        const seg = segments[idx];
        const utterance = new SpeechSynthesisUtterance(seg.text);
        utterance.lang = bcp47;
        if (browserVoice) utterance.voice = browserVoice;
        const emphasisBoost = seg.emphasis === 'strong' ? 0.06 : 0;
        utterance.rate = Math.max(0.5, Math.min(2.0, speedVal * voiceMeta.defaultRate));
        utterance.pitch = Math.max(
          0.5,
          Math.min(1.5, pitchVal * voiceMeta.defaultPitch + emphasisBoost),
        );

        utterance.onend = () => {
          if (prosodyCancelledRef.current) return;
          idx += 1;
          const pauseMultiplier =
            controls.pauseStrength === 'dramatic'
              ? 1.35
              : controls.pauseStrength === 'subtle'
                ? 0.55
                : 1.0;
          const pauseMs = Math.round(seg.pauseAfterMs * pauseMultiplier);
          window.setTimeout(speakNext, pauseMs);
        };

        utterance.onerror = () => {
          if (prosodyCancelledRef.current) return;
          idx += 1;
          speakNext();
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    },
    [controls.pauseStrength, stopAllPlayback],
  );

  const loadAudioIntoPlayer = useCallback(
    async (result: GeneratedAudioResult, autoPlay = true) => {
      stopAllPlayback();
      setExportNotice(null);
      setActiveAudio(result);
      setCurrentTime(0);

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      decodedBufferRef.current = null;

      if (result.mode === 'openrouter-audio' && result.audioBase64) {
        try {
          const decoded = await decodeBase64Audio(result.audioBase64);
          decodedBufferRef.current = decoded.buffer;
          objectUrlRef.current = decoded.blobUrl;
          setWaveformPeaks(decoded.peaks);
          setDuration(decoded.buffer.duration);

          const audioEl = new Audio(decoded.blobUrl);
          audioEl.playbackRate = result.controls.speed;
          htmlAudioRef.current = audioEl;

          audioEl.ontimeupdate = () => {
            setCurrentTime(audioEl.currentTime);
          };
          audioEl.onended = () => {
            setIsPlaying(false);
          };
          audioEl.onloadedmetadata = () => {
            if (Number.isFinite(audioEl.duration)) {
              setDuration(audioEl.duration);
            }
          };

          if (autoPlay) {
            await audioEl.play().catch(() => {});
            setIsPlaying(true);
          }
          return;
        } catch {
          // Fall through to prosody mode
        }
      }

      const fallbackSegments: SpeechSegment[] =
        result.segments && result.segments.length > 0
          ? result.segments
          : [{text: result.text, pauseAfterMs: 360, emphasis: 'normal'}];

      setWaveformPeaks(computeSyntheticPeaks(result.text, 48));
      const estDuration = estimateSegmentsDurationSec(fallbackSegments, result.controls.speed);
      setDuration(estDuration);

      if (autoPlay) {
        playProsodySegments(
          fallbackSegments,
          result.bcp47,
          result.voiceId,
          result.controls.speed,
          result.controls.pitch,
          0,
        );
      }
    },
    [playProsodySegments, stopAllPlayback],
  );

  const togglePlayPause = useCallback(async () => {
    if (!activeAudio) return;

    if (activeAudio.mode === 'openrouter-audio' && htmlAudioRef.current) {
      if (isPlaying) {
        htmlAudioRef.current.pause();
        setIsPlaying(false);
      } else {
        if (htmlAudioRef.current.currentTime >= htmlAudioRef.current.duration - 0.08) {
          htmlAudioRef.current.currentTime = 0;
        }
        htmlAudioRef.current.playbackRate = controls.speed;
        await htmlAudioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
      return;
    }

    if (isPlaying) {
      stopAllPlayback();
    } else {
      const segments: SpeechSegment[] =
        activeAudio.segments && activeAudio.segments.length > 0
          ? activeAudio.segments
          : [{text: activeAudio.text, pauseAfterMs: 360, emphasis: 'normal'}];
      const restartOffset = currentTime >= duration - 0.4 ? 0 : currentTime;
      playProsodySegments(
        segments,
        activeAudio.bcp47,
        activeAudio.voiceId,
        controls.speed,
        controls.pitch,
        restartOffset,
      );
    }
  }, [
    activeAudio,
    controls.pitch,
    controls.speed,
    currentTime,
    duration,
    isPlaying,
    playProsodySegments,
    stopAllPlayback,
  ]);

  const seekAudio = useCallback(
    (fraction: number) => {
      if (!activeAudio || duration <= 0) return;
      const clamped = Math.max(0, Math.min(1, fraction));
      const targetSec = clamped * duration;
      setCurrentTime(targetSec);

      if (activeAudio.mode === 'openrouter-audio' && htmlAudioRef.current) {
        htmlAudioRef.current.currentTime = targetSec;
        return;
      }

      const segments: SpeechSegment[] =
        activeAudio.segments && activeAudio.segments.length > 0
          ? activeAudio.segments
          : [{text: activeAudio.text, pauseAfterMs: 360, emphasis: 'normal'}];
      if (isPlaying) {
        playProsodySegments(
          segments,
          activeAudio.bcp47,
          activeAudio.voiceId,
          controls.speed,
          controls.pitch,
          targetSec,
        );
      }
    },
    [activeAudio, controls.pitch, controls.speed, duration, isPlaying, playProsodySegments],
  );

  const generateSpeech = useCallback(
    async (textToSpeak: string, langCode = selectedLanguage, voiceId = selectedVoiceId) => {
      const clean = textToSpeak.trim();
      if (!clean) {
        setTtsError('Enter some text first to generate speech.');
        return;
      }
      setTtsError(null);
      setTtsLoading(true);
      setExportNotice(null);

      try {
        const res = await fetch('/api/studio/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'sonixx-studio',
          },
            body: JSON.stringify({
            text: clean,
            language: langCode,
            voiceId,
            speed: controls.speed,
            pitch: controls.pitch,
            pauseStrength: controls.pauseStrength,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not generate speech.');
        }

        const langObj =
          SUPPORTED_LANGUAGES.find((l) => l.code === langCode) || SUPPORTED_LANGUAGES[0];
        const id = `tts_${Date.now()}`;
        const spoken = data.transcript || data.spokenText || clean;
        setTtsTranscript(spoken);

        const generated: GeneratedAudioResult = {
          id,
          text: spoken,
          voiceId,
          language: langCode,
          bcp47: data.bcp47 || langObj.bcp47,
          mode: data.mode === 'openrouter-audio' ? 'openrouter-audio' : 'openrouter-prosody',
          audioBase64: typeof data.audioBase64 === 'string' ? data.audioBase64 : undefined,
          segments: Array.isArray(data.segments) ? data.segments : undefined,
          controls: {...controls},
          modelUsed: data.modelUsed,
          createdAt: Date.now(),
        };

        await loadAudioIntoPlayer(generated, true);

        pushHistoryItem({
          id,
          tool: 'tts',
          title: clean.slice(0, 56) + (clean.length > 56 ? '...' : ''),
          inputText: clean,
          outputText: spoken,
          language: langCode,
          bcp47: generated.bcp47,
          voiceId,
          controls: {...controls},
          mode: generated.mode,
          audioBase64: generated.audioBase64,
          segments: generated.segments,
          createdAt: generated.createdAt,
        });
      } catch (err) {
        setTtsError(err instanceof Error ? err.message : 'Speech generation failed.');
      } finally {
        setTtsLoading(false);
      }
    },
    [
      controls,
      loadAudioIntoPlayer,
      pushHistoryItem,
      selectedLanguage,
      selectedVoiceId,
    ],
  );

  const exportAudio = useCallback(
    async (format: 'wav' | 'mp3') => {
      if (!activeAudio) {
        setExportNotice('Generate speech first before exporting audio.');
        return;
      }
      if (activeAudio.mode !== 'openrouter-audio' || !decodedBufferRef.current) {
        const blob = new Blob([activeAudio.text], {type: 'text/plain;charset=utf-8'});
        triggerBlobDownload(blob, `sonixx-script-${activeAudio.language}.txt`);
        setExportNotice(
          'Saved spoken script (.txt). High-definition WAV/MP3 audio export activates automatically when an OpenRouter audio-output model (such as openai/gpt-4o-audio-preview) returns raw audio.',
        );
        return;
      }

      setExportingFormat(format);
      setExportNotice(null);
      try {
        const processedBuffer = await renderAdjustedBuffer(
          decodedBufferRef.current,
          controls.speed,
          controls.pitch,
        );
        const blob =
          format === 'wav'
            ? encodeAudioBufferToWav(processedBuffer)
            : encodeAudioBufferToMp3(processedBuffer);
        triggerBlobDownload(blob, `sonixx-${activeAudio.voiceId}-${activeAudio.language}.${format}`);
        setExportNotice(`Exported ${format.toUpperCase()} audio successfully.`);
      } catch {
        setExportNotice(`Unable to encode ${format.toUpperCase()} in this browser.`);
      } finally {
        setExportingFormat(null);
      }
    },
    [activeAudio, controls.pitch, controls.speed],
  );

  const value = useMemo<StudioContextValue>(
    () => ({
      route,
      navigate,
      apiConfigured,
      controls,
      setControls,
      selectedVoiceId,
      setSelectedVoiceId,
      selectedLanguage,
      setSelectedLanguage,
      ttsText,
      setTtsText,
      ttsLoading,
      ttsError,
      ttsTranscript,
      history,
      pushHistoryItem,
      deleteHistoryItem,
      clearAllHistory,
      activeAudio,
      waveformPeaks,
      isPlaying,
      currentTime,
      duration,
      exportNotice,
      exportingFormat,
      generateSpeech,
      loadAudioIntoPlayer,
      togglePlayPause,
      seekAudio,
      stopAllPlayback,
      exportAudio,
    }),
    [
      route,
      navigate,
      apiConfigured,
      controls,
      selectedVoiceId,
      selectedLanguage,
      ttsText,
      ttsLoading,
      ttsError,
      ttsTranscript,
      history,
      pushHistoryItem,
      deleteHistoryItem,
      clearAllHistory,
      activeAudio,
      waveformPeaks,
      isPlaying,
      currentTime,
      duration,
      exportNotice,
      exportingFormat,
      generateSpeech,
      loadAudioIntoPlayer,
      togglePlayPause,
      seekAudio,
      stopAllPlayback,
      exportAudio,
    ],
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used within StudioProvider');
  }
  return ctx;
}
