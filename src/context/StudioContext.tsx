import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {
  findVoicePersona,
  pickVoiceForLanguage,
  QUICK_SAMPLE_PROMPTS,
  SUPPORTED_LANGUAGES,
  VOICE_PERSONAS,
} from '../data/studioData';
import type {
  AudioScope,
  GeneratedAudioResult,
  HistoryItem,
  PageRoute,
  SpeechControls,
  SpeechSegment,
} from '../types/studio';
import {
  activatePlaybackAudioSession,
  base64ToUint8Array,
  computeSyntheticPeaks,
  createAudioBlobUrl,
  createAudioDataUrl,
  createSilentWavBlobUrl,
  decodeBase64Audio,
  encodeAudioBufferToMp3,
  encodeAudioBufferToWav,
  estimateSegmentsDurationSec,
  getSharedAudioContext,
  pickBrowserVoice,
  renderAdjustedBuffer,
  triggerBlobDownload,
} from '../utils/audioEngine';
import {safeJsonFetch} from '../utils/apiClient';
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

function buildSmoothPlayableSegments(
  rawSegments: SpeechSegment[] | undefined,
  fallbackText: string,
  pauseStrength: SpeechControls['pauseStrength'],
): SpeechSegment[] {
  const fullText = (
    fallbackText.trim() ||
    (rawSegments ? rawSegments.map((s) => s.text.trim()).filter(Boolean).join(' ') : '')
  )
    .replace(/\s+/g, ' ')
    .trim();

  if (!fullText) {
    return [{text: '', pauseAfterMs: 0, emphasis: 'normal'}];
  }

  // Only pause gently when user explicitly chooses dramatic pacing; otherwise let native speech prosody flow continuously
  const betweenChunkPause = pauseStrength === 'dramatic' ? 180 : 0;

  // Split ONLY at sentence boundaries (never commas/semicolons so speech never stutters mid-sentence)
  const sentences = fullText
    .split(/(?<=[.!?।。！？])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Merge shorter sentences into fluid ~180-char blocks so speech synthesis speaks continuously without stopping/starting
  const MAX_CHUNK_CHARS = 185;
  const grouped: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > MAX_CHUNK_CHARS) {
      if (current) {
        grouped.push(current);
        current = '';
      }
      // Split overly long single sentences only at natural clause/space boundaries near ~170 chars
      let remaining = sentence;
      while (remaining.length > MAX_CHUNK_CHARS) {
        const slice = remaining.slice(0, MAX_CHUNK_CHARS);
        let splitAt = Math.max(
          slice.lastIndexOf(', '),
          slice.lastIndexOf('; '),
          slice.lastIndexOf(' — '),
        );
        if (splitAt < 70) {
          splitAt = slice.lastIndexOf(' ');
        }
        if (splitAt < 40) {
          splitAt = MAX_CHUNK_CHARS;
        } else {
          splitAt += 1;
        }
        grouped.push(remaining.slice(0, splitAt).trim());
        remaining = remaining.slice(splitAt).trim();
      }
      if (remaining) {
        current = remaining;
      }
    } else if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= MAX_CHUNK_CHARS) {
      current = `${current} ${sentence}`;
    } else {
      grouped.push(current);
      current = sentence;
    }
  }
  if (current) {
    grouped.push(current);
  }

  return grouped.map((text, idx) => ({
    text,
    pauseAfterMs: idx === grouped.length - 1 ? 0 : betweenChunkPause,
    emphasis: 'normal',
  }));
}

const IDLE_PEAKS = Array.from({length: 48}, (_, i) => 0.22 + 0.14 * Math.sin(i * 0.5));

interface StudioContextValue {
  route: PageRoute;
  navigate: (nextRoute: PageRoute) => void;
  apiConfigured: boolean | null;
  controls: SpeechControls;
  setControls: React.Dispatch<React.SetStateAction<SpeechControls>>;
  selectedVoiceId: string;
  setSelectedVoiceId: React.Dispatch<React.SetStateAction<string>>;
  selectedLanguage: string;
  setSelectedLanguage: (nextLang: string) => void;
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
  getAudioForScope: (scope: AudioScope) => GeneratedAudioResult | null;
  getAudioUrlForScope: (scope: AudioScope) => string | null;
  getWaveformForScope: (scope: AudioScope) => number[];
  isScopePlaying: (scope: AudioScope) => boolean;
  getScopeTime: (scope: AudioScope) => {currentTime: number; duration: number};
  getExportNotice: (scope: AudioScope) => string | null;
  exportingFormat: 'wav' | 'mp3' | null;
  generateSpeech: (
    textToSpeak: string,
    langCode?: string,
    voiceId?: string,
    scope?: AudioScope,
    options?: {convertToLanguage?: boolean},
  ) => Promise<void>;
  loadAudioIntoPlayer: (
    result: GeneratedAudioResult,
    autoPlay?: boolean,
    scope?: AudioScope,
  ) => Promise<void>;
  togglePlayPause: (scope?: AudioScope) => Promise<void>;
  seekAudio: (fraction: number, scope?: AudioScope) => void;
  clearScopeAudio: (scope: AudioScope) => void;
  stopAllPlayback: () => void;
  exportAudio: (format: 'wav' | 'mp3', scope?: AudioScope) => Promise<void>;
}

const StudioContext = createContext<StudioContextValue | null>(null);

const BUILTIN_SAMPLE_TEXTS = new Set([
  ...QUICK_SAMPLE_PROMPTS.map((p) => p.text.trim()),
  ...SUPPORTED_LANGUAGES.map((l) => l.samplePhrase.trim()),
  ...VOICE_PERSONAS.map((v) => v.sampleLine.trim()),
]);

export function StudioProvider({children}: {children: React.ReactNode}) {
  const [route, setRoute] = useState<PageRoute>(() => parseRouteFromHash(window.location.hash));
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);

  const [controls, setControls] = useState<SpeechControls>(() => loadSpeechControls());
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('aria');
  const [selectedLanguage, setSelectedLanguageState] = useState<string>('en');

  const [ttsText, setTtsText] = useState<string>(QUICK_SAMPLE_PROMPTS[0].text);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [ttsTranscript, setTtsTranscript] = useState<string>('');

  const setSelectedLanguage = useCallback((nextLang: string) => {
    setSelectedLanguageState(nextLang);
    setSelectedVoiceId((prevVoice) => pickVoiceForLanguage(nextLang, prevVoice).id);
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === nextLang);
    if (langObj) {
      setTtsText((prevText) => {
        const trimmed = prevText.trim();
        if (!trimmed || BUILTIN_SAMPLE_TEXTS.has(trimmed)) {
          return langObj.samplePhrase;
        }
        return prevText;
      });
    }
  }, []);

  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());

  // Scoped player state so each tool page has its own independent player state
  const [audioByScope, setAudioByScope] = useState<Partial<Record<AudioScope, GeneratedAudioResult>>>({});
  const [audioUrlByScope, setAudioUrlByScope] = useState<Partial<Record<AudioScope, string>>>({});
  const [peaksByScope, setPeaksByScope] = useState<Partial<Record<AudioScope, number[]>>>({});
  const [timeByScope, setTimeByScope] = useState<
    Partial<Record<AudioScope, {currentTime: number; duration: number}>>
  >({});
  const [exportNoticeByScope, setExportNoticeByScope] = useState<
    Partial<Record<AudioScope, string | null>>
  >({});

  const [playingScope, setPlayingScope] = useState<AudioScope | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'wav' | 'mp3' | null>(null);

  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef<boolean>(false);
  const webAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const webAudioTimerRef = useRef<number | null>(null);
  const decodedBufferByScopeRef = useRef<Partial<Record<AudioScope, AudioBuffer>>>({});
  const objectUrlByScopeRef = useRef<Partial<Record<AudioScope, string>>>({});
  const prosodyTimerRef = useRef<number | null>(null);
  const prosodyPauseTimerRef = useRef<number | null>(null);
  const prosodyCancelledRef = useRef<boolean>(false);
  const activeRunIdRef = useRef<number>(0);
  const prevSpeedRef = useRef<number>(controls.speed);

  const getOrCreateAudioElement = useCallback((): HTMLAudioElement | null => {
    if (typeof window === 'undefined') return null;
    if (!htmlAudioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      el.setAttribute('playsinline', 'true');
      el.setAttribute('webkit-playsinline', 'true');
      (el as HTMLAudioElement & {playsInline?: boolean}).playsInline = true;
      htmlAudioRef.current = el;
    }
    return htmlAudioRef.current;
  }, []);

  const unlockMobileAudio = useCallback(
    (unlockElement = true) => {
      activatePlaybackAudioSession();
      // 1. Synchronously unlock & resume shared Web AudioContext inside user gesture
      const ctx = getSharedAudioContext();
      if (ctx) {
        if (ctx.state !== 'running') {
          ctx.resume().catch(() => {});
        }
        try {
          const silentBuf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silentBuf;
          src.connect(ctx.destination);
          src.start(0);
        } catch {
          // Ignore if context cannot start yet
        }
      }

      // 2. Refresh HTMLAudioElement gesture unlock when awaiting async generation
      if (unlockElement) {
        const audioEl = getOrCreateAudioElement();
        if (audioEl) {
          audioEl.ontimeupdate = null;
          audioEl.onended = null;
          audioEl.onerror = null;
          audioEl.onloadedmetadata = null;
          audioEl.muted = false;
          audioEl.volume = 1;
          audioEl.src = createSilentWavBlobUrl();
          const playPromise = audioEl.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise
              .then(() => {
                audioUnlockedRef.current = true;
              })
              .catch(() => {});
          } else {
            audioUnlockedRef.current = true;
          }
        }
      }
    },
    [getOrCreateAudioElement],
  );

  const stopAllPlayback = useCallback(() => {
    activeRunIdRef.current += 1;
    prosodyCancelledRef.current = true;
    if (prosodyTimerRef.current) {
      window.clearInterval(prosodyTimerRef.current);
      prosodyTimerRef.current = null;
    }
    if (prosodyPauseTimerRef.current) {
      window.clearTimeout(prosodyPauseTimerRef.current);
      prosodyPauseTimerRef.current = null;
    }
    if (webAudioTimerRef.current) {
      window.clearInterval(webAudioTimerRef.current);
      webAudioTimerRef.current = null;
    }
    if (webAudioSourceRef.current) {
      try {
        webAudioSourceRef.current.onended = null;
        webAudioSourceRef.current.stop();
        webAudioSourceRef.current.disconnect();
      } catch {
        // Ignore already stopped source
      }
      webAudioSourceRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (htmlAudioRef.current) {
      htmlAudioRef.current.ontimeupdate = null;
      htmlAudioRef.current.onended = null;
      htmlAudioRef.current.onerror = null;
      htmlAudioRef.current.pause();
    }
    setIsPlaying(false);
    setPlayingScope(null);
  }, []);

  const navigate = useCallback(
    (nextRoute: PageRoute) => {
      stopAllPlayback();
      const targetHash = ROUTE_HASH_MAP[nextRoute];
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      setRoute(nextRoute);
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [stopAllPlayback],
  );

  useEffect(() => {
    const onHashChange = () => {
      stopAllPlayback();
      setRoute(parseRouteFromHash(window.location.hash));
      window.scrollTo({top: 0, behavior: 'auto'});
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [stopAllPlayback]);

  useEffect(() => {
    let active = true;
    activatePlaybackAudioSession();
    safeJsonFetch<{ok?: boolean; apiConfigured?: boolean}>('/api/health').then((res) => {
      if (active && res.ok && typeof res.data?.apiConfigured === 'boolean') {
        setApiConfigured(res.data.apiConfigured);
      }
    });

    // Warm up browser speech synthesis voice list and subscribe to async loading
    let removeVoicesListener: (() => void) | null = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      const handleVoicesChanged = () => {
        window.speechSynthesis.getVoices();
      };
      window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
      removeVoicesListener = () => {
        window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      };
    }

    return () => {
      active = false;
      removeVoicesListener?.();
    };
  }, []);

  useEffect(() => {
    saveSpeechControls(controls);
    if (htmlAudioRef.current) {
      htmlAudioRef.current.playbackRate = controls.speed;
    }

    const speedChanged = Math.abs(prevSpeedRef.current - controls.speed) > 0.001;
    prevSpeedRef.current = controls.speed;

    // Recalculate duration of idle prosody scopes when user changes speed
    setTimeByScope((prev) => {
      let changed = false;
      const next = {...prev};
      (Object.keys(audioByScope) as AudioScope[]).forEach((sc) => {
        const audio = audioByScope[sc];
        if (!audio || audio.mode === 'openrouter-audio') return;
        if (isPlaying && playingScope === sc) return;
        const voiceMeta = findVoicePersona(audio.voiceId);
        const segs = buildSmoothPlayableSegments(audio.segments, audio.text, controls.pauseStrength);
        const newDur = estimateSegmentsDurationSec(
          segs,
          controls.speed * voiceMeta.defaultRate,
          audio.bcp47,
        );
        const prevEntry = prev[sc];
        if (!prevEntry || Math.abs(prevEntry.duration - newDur) > 0.05) {
          const ratio =
            prevEntry && prevEntry.duration > 0 ? prevEntry.currentTime / prevEntry.duration : 0;
          next[sc] = {
            currentTime: Math.min(newDur, ratio * newDur),
            duration: newDur,
          };
          changed = true;
        }
      });
      return changed ? next : prev;
    });

    if (speedChanged && isPlaying && playingScope) {
      const active = audioByScope[playingScope];
      const t = timeByScope[playingScope];
      if (active && active.mode !== 'openrouter-audio' && t && t.duration > 0) {
        const ratio = Math.min(1, t.currentTime / t.duration);
        const voiceMeta = findVoicePersona(active.voiceId);
        const segs = buildSmoothPlayableSegments(
          active.segments,
          active.text,
          controls.pauseStrength,
        );
        const newEst = estimateSegmentsDurationSec(
          segs,
          controls.speed * voiceMeta.defaultRate,
          active.bcp47,
        );
        playProsodySegments(
          playingScope,
          active.segments,
          active.text,
          active.bcp47,
          active.voiceId,
          controls.speed,
          controls.pitch,
          ratio * newEst,
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls]);

  useEffect(() => {
    return () => {
      stopAllPlayback();
      Object.values(objectUrlByScopeRef.current).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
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

  const updateScopeTime = useCallback(
    (scope: AudioScope, currentTime: number, duration: number) => {
      setTimeByScope((prev) => ({
        ...prev,
        [scope]: {currentTime, duration},
        global: {currentTime, duration},
      }));
    },
    [],
  );

  const playProsodySegments = useCallback(
    (
      scope: AudioScope,
      rawSegments: SpeechSegment[] | undefined,
      fallbackText: string,
      bcp47: string,
      voiceId: string,
      speedVal: number,
      pitchVal: number,
      startOffsetSec = 0,
    ) => {
      stopAllPlayback();
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setExportNoticeByScope((prev) => ({
          ...prev,
          [scope]: 'Browser speech playback is unavailable in this browser.',
        }));
        return;
      }

      const runId = ++activeRunIdRef.current;
      prosodyCancelledRef.current = false;
      const segments = buildSmoothPlayableSegments(
        rawSegments,
        fallbackText,
        controls.pauseStrength,
      );
      const voiceMeta = findVoicePersona(voiceId);
      const {voice: browserVoice, matchedGender} = pickBrowserVoice(
        bcp47,
        voiceMeta.genderHint,
        voiceId,
      );
      const effectiveRate = Math.max(0.5, Math.min(2.0, speedVal * voiceMeta.defaultRate));
      const initialEstimated = estimateSegmentsDurationSec(segments, effectiveRate, bcp47);

      const safeStart = Math.max(0, Math.min(initialEstimated, startOffsetSec));
      updateScopeTime(scope, safeStart, initialEstimated);
      setPlayingScope(scope);
      setIsPlaying(true);

      const totalChars = Math.max(
        1,
        segments.reduce((sum, seg) => sum + seg.text.length, 0),
      );
      let startIndex = 0;
      if (safeStart > 0.15 && segments.length > 1) {
        const targetChar = (safeStart / Math.max(0.5, initialEstimated)) * totalChars;
        let accum = 0;
        for (let i = 0; i < segments.length; i++) {
          accum += segments[i].text.length;
          if (accum >= targetChar) {
            startIndex = i;
            break;
          }
        }
      }

      const startedAt = Date.now() - safeStart * 1000;
      let liveDuration = initialEstimated;

      prosodyTimerRef.current = window.setInterval(() => {
        if (activeRunIdRef.current !== runId || prosodyCancelledRef.current) return;
        const elapsed = (Date.now() - startedAt) / 1000;
        if (elapsed > liveDuration - 0.15) {
          liveDuration = Math.round((elapsed + 0.4) * 10) / 10;
        }
        updateScopeTime(scope, elapsed, liveDuration);
      }, 100);

      const genderPitchBaseline = matchedGender
        ? voiceMeta.defaultPitch
        : voiceMeta.genderHint === 'male'
          ? Math.min(0.76, voiceMeta.defaultPitch * 0.84)
          : Math.max(1.18, voiceMeta.defaultPitch * 1.12);

      const createUtterance = (seg: SpeechSegment) => {
        const utterance = new SpeechSynthesisUtterance(seg.text);
        utterance.lang = browserVoice?.lang || bcp47;
        if (browserVoice) utterance.voice = browserVoice;
        const emphasisBoost = seg.emphasis === 'strong' ? 0.05 : 0;
        utterance.rate = effectiveRate;
        utterance.pitch = Math.max(
          0.5,
          Math.min(1.5, pitchVal * genderPitchBaseline + emphasisBoost),
        );
        return utterance;
      };

      const finishPlayback = () => {
        if (activeRunIdRef.current !== runId || prosodyCancelledRef.current) return;
        if (prosodyTimerRef.current) {
          window.clearInterval(prosodyTimerRef.current);
          prosodyTimerRef.current = null;
        }
        const finalElapsed = Math.max(
          1.0,
          Math.round(((Date.now() - startedAt) / 1000) * 10) / 10,
        );
        setIsPlaying(false);
        setPlayingScope(null);
        updateScopeTime(scope, finalElapsed, finalElapsed);
      };

      const queueSlice = segments.slice(startIndex);
      if (queueSlice.length === 0) {
        finishPlayback();
        return;
      }

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      if (controls.pauseStrength !== 'dramatic') {
        // Queue chunks natively back-to-back into Web Speech queue for zero-gap fluent speech
        queueSlice.forEach((seg, qIdx) => {
          const utterance = createUtterance(seg);
          const isLast = qIdx === queueSlice.length - 1;
          if (isLast) {
            utterance.onend = finishPlayback;
            utterance.onerror = finishPlayback;
          } else {
            utterance.onerror = () => {
              // Keep progressing cleanly if a single chunk errors
            };
          }
          window.speechSynthesis.speak(utterance);
        });
      } else {
        // Dramatic pacing: brief explicit breath strictly between sentence groups
        let idx = 0;
        const speakNext = () => {
          if (activeRunIdRef.current !== runId || prosodyCancelledRef.current) return;
          if (idx >= queueSlice.length) {
            finishPlayback();
            return;
          }
          const seg = queueSlice[idx];
          const utterance = createUtterance(seg);
          const advance = () => {
            if (activeRunIdRef.current !== runId || prosodyCancelledRef.current) return;
            idx += 1;
            if (idx >= queueSlice.length) {
              finishPlayback();
              return;
            }
            prosodyPauseTimerRef.current = window.setTimeout(speakNext, seg.pauseAfterMs || 160);
          };
          utterance.onend = advance;
          utterance.onerror = advance;
          window.speechSynthesis.speak(utterance);
        };
        speakNext();
      }
    },
    [controls.pauseStrength, stopAllPlayback, updateScopeTime],
  );

  const playViaWebAudio = useCallback(
    async (
      scope: AudioScope,
      buffer: AudioBuffer,
      speedVal: number,
      startOffsetSec = 0,
    ): Promise<boolean> => {
      const ctx = getSharedAudioContext();
      if (!ctx) return false;
      try {
        if (ctx.state !== 'running') {
          await ctx.resume();
        }
        if (ctx.state !== 'running') {
          return false;
        }
      } catch {
        return false;
      }

      stopAllPlayback();
      const runId = ++activeRunIdRef.current;
      const safeRate = Math.max(0.5, Math.min(2.0, speedVal));
      const safeOffset = Math.max(0, Math.min(Math.max(0, buffer.duration - 0.05), startOffsetSec));

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = safeRate;
      const gain = ctx.createGain();
      gain.gain.value = 1.0;
      src.connect(gain);
      gain.connect(ctx.destination);
      webAudioSourceRef.current = src;

      const startedCtxTime = ctx.currentTime;
      updateScopeTime(scope, safeOffset, buffer.duration);
      setPlayingScope(scope);
      setIsPlaying(true);

      webAudioTimerRef.current = window.setInterval(() => {
        if (activeRunIdRef.current !== runId) return;
        const pos = Math.min(
          buffer.duration,
          safeOffset + (ctx.currentTime - startedCtxTime) * safeRate,
        );
        updateScopeTime(scope, pos, buffer.duration);
      }, 100);

      src.onended = () => {
        if (activeRunIdRef.current !== runId) return;
        if (webAudioTimerRef.current) {
          window.clearInterval(webAudioTimerRef.current);
          webAudioTimerRef.current = null;
        }
        webAudioSourceRef.current = null;
        setIsPlaying(false);
        setPlayingScope(null);
        updateScopeTime(scope, buffer.duration, buffer.duration);
      };

      src.start(0, safeOffset);
      return true;
    },
    [stopAllPlayback, updateScopeTime],
  );

  const loadAudioIntoPlayer = useCallback(
    async (result: GeneratedAudioResult, autoPlay = true, scope: AudioScope = 'global') => {
      stopAllPlayback();
      if (autoPlay) {
        unlockMobileAudio(false);
      }
      setExportNoticeByScope((prev) => ({...prev, [scope]: null, global: null}));

      setAudioByScope((prev) => ({
        ...prev,
        [scope]: result,
        global: result,
      }));

      const prevUrl = objectUrlByScopeRef.current[scope];
      if (prevUrl) {
        delete objectUrlByScopeRef.current[scope];
        const stillReferenced = Object.values(objectUrlByScopeRef.current).includes(prevUrl);
        if (!stillReferenced) {
          URL.revokeObjectURL(prevUrl);
        }
      }
      delete decodedBufferByScopeRef.current[scope];

      if (result.mode === 'openrouter-audio' && (result.audioBase64 || result.audioUrl)) {
        const audioFormat: 'wav' | 'mp3' = result.audioBase64?.startsWith('UklGR') ? 'wav' : 'mp3';
        const dataUrl =
          result.audioBase64 && result.audioBase64.length <= 1_200_000
            ? createAudioDataUrl(result.audioBase64, audioFormat)
            : '';
        const blobUrl = result.audioBase64
          ? createAudioBlobUrl(result.audioBase64, audioFormat)
          : '';
        if (blobUrl) {
          objectUrlByScopeRef.current[scope] = blobUrl;
          objectUrlByScopeRef.current.global = blobUrl;
        }

        // Prefer self-contained data:/blob: URL so mobile iframes/WebViews never hit cookie or proxy blocks
        const preferredUrl = dataUrl || blobUrl || result.audioUrl || '';
        setAudioUrlByScope((prev) => ({
          ...prev,
          [scope]: preferredUrl,
          global: preferredUrl,
        }));

        const initialPeaks = computeSyntheticPeaks(result.text, 48);
        setPeaksByScope((prev) => ({
          ...prev,
          [scope]: initialPeaks,
          global: initialPeaks,
        }));

        const estFallbackDur = estimateSegmentsDurationSec(
          buildSmoothPlayableSegments(result.segments, result.text, result.controls.pauseStrength),
          result.controls.speed,
          result.bcp47,
        );
        updateScopeTime(scope, 0, estFallbackDur);

        // Start background waveform & export buffer decode immediately without delaying playback
        let decodedBuf: AudioBuffer | null = null;
        const decodePromise = result.audioBase64
          ? decodeBase64Audio(result.audioBase64, audioFormat, blobUrl || undefined)
              .then((decoded) => {
                decodedBuf = decoded.buffer;
                decodedBufferByScopeRef.current[scope] = decoded.buffer;
                decodedBufferByScopeRef.current.global = decoded.buffer;
                setPeaksByScope((prev) => ({
                  ...prev,
                  [scope]: decoded.peaks,
                  global: decoded.peaks,
                }));
                updateScopeTime(scope, 0, decoded.buffer.duration);
                return decoded.buffer;
              })
              .catch(() => null)
          : Promise.resolve(null);

        const audioEl = getOrCreateAudioElement();
        if (audioEl && preferredUrl) {
          const runId = ++activeRunIdRef.current;
          let fallbackStarted = false;
          audioEl.src = preferredUrl;
          audioEl.muted = false;
          audioEl.volume = 1;
          audioEl.defaultPlaybackRate = result.controls.speed;
          audioEl.playbackRate = result.controls.speed;

          const fallbackToWebAudioOrAltUrl = async () => {
            if (activeRunIdRef.current !== runId || fallbackStarted) return;
            fallbackStarted = true;
            audioEl.onerror = null;

            // 1. Try unlocked Web Audio API (PCM decode) — most reliable on mobile after async fetch
            const fallbackBuf = decodedBuf || (await decodePromise);
            if (activeRunIdRef.current !== runId) return;
            if (fallbackBuf) {
              const playedViaCtx = await playViaWebAudio(
                scope,
                fallbackBuf,
                result.controls.speed,
                0,
              );
              if (playedViaCtx) return;
            }

            // 2. Try alternate URL (blobUrl or server audioUrl) in HTML5 <audio>
            const altUrl =
              preferredUrl !== blobUrl && blobUrl
                ? blobUrl
                : result.audioUrl && preferredUrl !== result.audioUrl
                  ? result.audioUrl
                  : '';
            if (altUrl && activeRunIdRef.current === runId) {
              setAudioUrlByScope((prev) => ({...prev, [scope]: altUrl, global: altUrl}));
              audioEl.src = altUrl;
              audioEl.muted = false;
              audioEl.volume = 1;
              try {
                await audioEl.play();
                audioUnlockedRef.current = true;
                return;
              } catch {
                // Fall through to clear user prompt
              }
            }

            if (activeRunIdRef.current !== runId) return;
            setIsPlaying(false);
            setPlayingScope(null);
            setExportNoticeByScope((prev) => ({
              ...prev,
              [scope]: 'Audio ready — tap Play or the audio bar below (check silent switch & volume).',
            }));
          };

          audioEl.onloadedmetadata = () => {
            if (activeRunIdRef.current !== runId) return;
            audioEl.playbackRate = result.controls.speed;
            if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
              updateScopeTime(scope, audioEl.currentTime || 0, audioEl.duration);
            }
          };
          audioEl.ontimeupdate = () => {
            if (activeRunIdRef.current !== runId) return;
            const total =
              Number.isFinite(audioEl.duration) && audioEl.duration > 0
                ? audioEl.duration
                : decodedBuf?.duration || estFallbackDur;
            updateScopeTime(scope, audioEl.currentTime, total);
          };
          audioEl.onended = () => {
            if (activeRunIdRef.current !== runId) return;
            setIsPlaying(false);
            setPlayingScope(null);
          };
          audioEl.onerror = () => {
            if (activeRunIdRef.current !== runId) return;
            void fallbackToWebAudioOrAltUrl();
          };

          if (autoPlay) {
            setPlayingScope(scope);
            setIsPlaying(true);
            try {
              await audioEl.play();
              audioUnlockedRef.current = true;
              return;
            } catch {
              await fallbackToWebAudioOrAltUrl();
            }
          }
          return;
        }

        if (autoPlay) {
          const fallbackBuf = await decodePromise;
          if (fallbackBuf) {
            const playedViaCtx = await playViaWebAudio(scope, fallbackBuf, result.controls.speed, 0);
            if (playedViaCtx) return;
          }
        }
        return;
      }

      setAudioUrlByScope((prev) => {
        const next = {...prev};
        delete next[scope];
        delete next.global;
        return next;
      });
      setExportNoticeByScope((prev) => ({
        ...prev,
        [scope]: 'Using device speech voice — tap Play if audio did not start automatically.',
      }));

      const voiceMeta = findVoicePersona(result.voiceId);
      const segments = buildSmoothPlayableSegments(
        result.segments,
        result.text,
        result.controls.pauseStrength,
      );
      const peaks = computeSyntheticPeaks(result.text, 48);
      const estDuration = estimateSegmentsDurationSec(
        segments,
        result.controls.speed * voiceMeta.defaultRate,
        result.bcp47,
      );

      setPeaksByScope((prev) => ({
        ...prev,
        [scope]: peaks,
        global: peaks,
      }));
      updateScopeTime(scope, 0, estDuration);

      if (autoPlay) {
        playProsodySegments(
          scope,
          segments,
          result.text,
          result.bcp47,
          result.voiceId,
          result.controls.speed,
          result.controls.pitch,
          0,
        );
      }
    },
    [
      getOrCreateAudioElement,
      playProsodySegments,
      playViaWebAudio,
      stopAllPlayback,
      unlockMobileAudio,
      updateScopeTime,
    ],
  );

  const togglePlayPause = useCallback(
    async (scope: AudioScope = 'global') => {
      const targetAudio = audioByScope[scope];
      if (!targetAudio) return;

      const currentlyPlayingThisScope = isPlaying && playingScope === scope;
      const scopeTime = timeByScope[scope] || {currentTime: 0, duration: 0};

      if (currentlyPlayingThisScope) {
        stopAllPlayback();
        return;
      }

      unlockMobileAudio(false);
      setExportNoticeByScope((prev) => ({...prev, [scope]: null}));

      if (targetAudio.mode === 'openrouter-audio' && (targetAudio.audioBase64 || targetAudio.audioUrl)) {
        const audioFormat: 'wav' | 'mp3' = targetAudio.audioBase64?.startsWith('UklGR') ? 'wav' : 'mp3';
        const dataUrl =
          targetAudio.audioBase64 && targetAudio.audioBase64.length <= 1_200_000
            ? createAudioDataUrl(targetAudio.audioBase64, audioFormat)
            : '';
        let blobUrl = objectUrlByScopeRef.current[scope] || '';
        if (!blobUrl && targetAudio.audioBase64) {
          blobUrl = createAudioBlobUrl(targetAudio.audioBase64, audioFormat);
          objectUrlByScopeRef.current[scope] = blobUrl;
        }
        const preferredUrl = dataUrl || blobUrl || targetAudio.audioUrl || '';
        if (preferredUrl) {
          setAudioUrlByScope((prev) =>
            prev[scope] === preferredUrl ? prev : {...prev, [scope]: preferredUrl},
          );
        }

        const totalDur =
          decodedBufferByScopeRef.current[scope]?.duration ||
          scopeTime.duration ||
          estimateSegmentsDurationSec(
            buildSmoothPlayableSegments(
              targetAudio.segments,
              targetAudio.text,
              targetAudio.controls.pauseStrength,
            ),
            controls.speed,
            targetAudio.bcp47,
          );
        const resumeAt = scopeTime.currentTime >= totalDur - 0.15 ? 0 : scopeTime.currentTime;

        const audioEl = getOrCreateAudioElement();
        if (audioEl && preferredUrl) {
          stopAllPlayback();
          const runId = ++activeRunIdRef.current;
          let fallbackStarted = false;
          const isSameSrc = preferredUrl.startsWith('data:')
            ? audioEl.src === preferredUrl
            : audioEl.src === new URL(preferredUrl, window.location.origin).href;
          if (!isSameSrc) {
            audioEl.src = preferredUrl;
          }
          audioEl.muted = false;
          audioEl.volume = 1;
          audioEl.defaultPlaybackRate = controls.speed;
          audioEl.playbackRate = controls.speed;
          try {
            audioEl.currentTime = resumeAt;
          } catch {
            audioEl.onloadedmetadata = () => {
              if (activeRunIdRef.current !== runId) return;
              if (resumeAt > 0 && Number.isFinite(audioEl.duration)) {
                audioEl.currentTime = Math.min(resumeAt, audioEl.duration);
              }
            };
          }

          const tryFallbackPlay = async () => {
            if (activeRunIdRef.current !== runId || fallbackStarted) return;
            fallbackStarted = true;
            audioEl.onerror = null;

            let cachedBuf = decodedBufferByScopeRef.current[scope];
            if (!cachedBuf && targetAudio.audioBase64) {
              try {
                const decoded = await decodeBase64Audio(
                  targetAudio.audioBase64,
                  audioFormat,
                  blobUrl || undefined,
                );
                cachedBuf = decoded.buffer;
                decodedBufferByScopeRef.current[scope] = decoded.buffer;
              } catch {
                cachedBuf = undefined;
              }
            }
            if (cachedBuf && activeRunIdRef.current === runId) {
              const ok = await playViaWebAudio(scope, cachedBuf, controls.speed, resumeAt);
              if (ok) return;
            }

            const altUrl =
              preferredUrl !== blobUrl && blobUrl
                ? blobUrl
                : targetAudio.audioUrl && preferredUrl !== targetAudio.audioUrl
                  ? targetAudio.audioUrl
                  : '';
            if (altUrl && activeRunIdRef.current === runId) {
              setAudioUrlByScope((prev) => ({...prev, [scope]: altUrl}));
              audioEl.src = altUrl;
              audioEl.muted = false;
              audioEl.volume = 1;
              try {
                await audioEl.play();
                audioUnlockedRef.current = true;
                return;
              } catch {
                // Fall through to user message
              }
            }

            if (activeRunIdRef.current !== runId) return;
            setIsPlaying(false);
            setPlayingScope(null);
            setExportNoticeByScope((prev) => ({
              ...prev,
              [scope]: 'Tap the audio bar below or download MP3 (check silent switch & volume).',
            }));
          };

          audioEl.ontimeupdate = () => {
            if (activeRunIdRef.current !== runId) return;
            const dur =
              Number.isFinite(audioEl.duration) && audioEl.duration > 0
                ? audioEl.duration
                : totalDur;
            updateScopeTime(scope, audioEl.currentTime, dur);
          };
          audioEl.onended = () => {
            if (activeRunIdRef.current !== runId) return;
            setIsPlaying(false);
            setPlayingScope(null);
          };
          audioEl.onerror = () => {
            if (activeRunIdRef.current !== runId) return;
            void tryFallbackPlay();
          };

          setPlayingScope(scope);
          setIsPlaying(true);
          try {
            await audioEl.play();
            audioUnlockedRef.current = true;
            return;
          } catch {
            await tryFallbackPlay();
            return;
          }
        }
      }

      const restartOffset =
        scopeTime.currentTime >= Math.max(0.5, scopeTime.duration - 0.35)
          ? 0
          : scopeTime.currentTime;
      playProsodySegments(
        scope,
        targetAudio.segments,
        targetAudio.text,
        targetAudio.bcp47,
        targetAudio.voiceId,
        controls.speed,
        controls.pitch,
        restartOffset,
      );
    },
    [
      audioByScope,
      controls.pitch,
      controls.speed,
      getOrCreateAudioElement,
      isPlaying,
      playProsodySegments,
      playViaWebAudio,
      playingScope,
      stopAllPlayback,
      timeByScope,
      unlockMobileAudio,
      updateScopeTime,
    ],
  );

  const seekAudio = useCallback(
    (fraction: number, scope: AudioScope = 'global') => {
      const targetAudio = audioByScope[scope];
      const scopeTime = timeByScope[scope];
      if (!targetAudio || !scopeTime || scopeTime.duration <= 0) return;

      const clamped = Math.max(0, Math.min(1, fraction));
      const targetSec = clamped * scopeTime.duration;
      updateScopeTime(scope, targetSec, scopeTime.duration);

      if (targetAudio.mode === 'openrouter-audio' && playingScope === scope) {
        if (webAudioSourceRef.current && decodedBufferByScopeRef.current[scope]) {
          playViaWebAudio(scope, decodedBufferByScopeRef.current[scope]!, controls.speed, targetSec);
          return;
        }
        if (htmlAudioRef.current) {
          htmlAudioRef.current.currentTime = targetSec;
          return;
        }
      }

      if (isPlaying && playingScope === scope) {
        playProsodySegments(
          scope,
          targetAudio.segments,
          targetAudio.text,
          targetAudio.bcp47,
          targetAudio.voiceId,
          controls.speed,
          controls.pitch,
          targetSec,
        );
      }
    },
    [
      audioByScope,
      controls.pitch,
      controls.speed,
      isPlaying,
      playProsodySegments,
      playViaWebAudio,
      playingScope,
      timeByScope,
      updateScopeTime,
    ],
  );

  const clearScopeAudio = useCallback(
    (scope: AudioScope) => {
      if (playingScope === scope) {
        stopAllPlayback();
      }
      setAudioByScope((prev) => {
        const next = {...prev};
        delete next[scope];
        return next;
      });
      setAudioUrlByScope((prev) => {
        const next = {...prev};
        delete next[scope];
        return next;
      });
      setPeaksByScope((prev) => {
        const next = {...prev};
        delete next[scope];
        return next;
      });
      setTimeByScope((prev) => {
        const next = {...prev};
        delete next[scope];
        return next;
      });
      setExportNoticeByScope((prev) => {
        const next = {...prev};
        delete next[scope];
        return next;
      });
    },
    [playingScope, stopAllPlayback],
  );

  const generateSpeech = useCallback(
    async (
      textToSpeak: string,
      langCode = selectedLanguage,
      voiceId = selectedVoiceId,
      scope: AudioScope = 'tts',
      options?: {convertToLanguage?: boolean},
    ) => {
      const clean = textToSpeak.trim();
      if (!clean) {
        setTtsError('Enter some text first to generate speech.');
        return;
      }
      stopAllPlayback();
      unlockMobileAudio();
      const effectiveVoiceId = pickVoiceForLanguage(langCode, voiceId).id;
      setTtsError(null);
      setTtsLoading(true);
      setExportNoticeByScope((prev) => ({...prev, [scope]: null}));

      try {
        const res = await safeJsonFetch<{
          mode?: string;
          transcript?: string;
          spokenText?: string;
          bcp47?: string;
          audioBase64?: string;
          audioUrl?: string;
          audioFormat?: string;
          segments?: SpeechSegment[];
          modelUsed?: string;
        }>('/api/studio/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'sonnixx-studio',
          },
          body: JSON.stringify({
            text: clean,
            language: langCode,
            voiceId: effectiveVoiceId,
            speed: controls.speed,
            pitch: controls.pitch,
            pauseStrength: controls.pauseStrength,
            convertToLanguage: Boolean(options?.convertToLanguage),
          }),
        });

        const langObj =
          SUPPORTED_LANGUAGES.find((l) => l.code === langCode) || SUPPORTED_LANGUAGES[0];
        const id = `tts_${Date.now()}`;

        if (res.routeUnavailable) {
          const fallbackGenerated: GeneratedAudioResult = {
            id,
            text: clean,
            voiceId: effectiveVoiceId,
            language: langCode,
            bcp47: langObj.bcp47,
            mode: 'openrouter-prosody',
            segments: buildSmoothPlayableSegments(undefined, clean, controls.pauseStrength),
            controls: {...controls},
            createdAt: Date.now(),
          };
          if (scope === 'tts') {
            setTtsTranscript(clean);
          }
          await loadAudioIntoPlayer(fallbackGenerated, true, scope);
          pushHistoryItem({
            id,
            tool: 'tts',
            title: clean.slice(0, 56) + (clean.length > 56 ? '...' : ''),
            inputText: clean,
            outputText: clean,
            language: langCode,
            bcp47: fallbackGenerated.bcp47,
            voiceId: effectiveVoiceId,
            controls: {...controls},
            mode: fallbackGenerated.mode,
            segments: fallbackGenerated.segments,
            createdAt: fallbackGenerated.createdAt,
          });
          return;
        }

        if (!res.ok || !res.data) {
          throw new Error(res.error || 'Could not generate speech.');
        }

        const data = res.data;
        const spoken = data.transcript || data.spokenText || clean;
        if (scope === 'tts') {
          setTtsTranscript(spoken);
        }

        const generated: GeneratedAudioResult = {
          id,
          text: spoken,
          voiceId: effectiveVoiceId,
          language: langCode,
          bcp47: data.bcp47 || langObj.bcp47,
          mode: data.mode === 'openrouter-audio' ? 'openrouter-audio' : 'openrouter-prosody',
          audioBase64: typeof data.audioBase64 === 'string' ? data.audioBase64 : undefined,
          audioUrl: typeof data.audioUrl === 'string' ? data.audioUrl : undefined,
          segments: Array.isArray(data.segments) ? data.segments : undefined,
          controls: {...controls},
          modelUsed: data.modelUsed,
          createdAt: Date.now(),
        };

        await loadAudioIntoPlayer(generated, true, scope);

        pushHistoryItem({
          id,
          tool: 'tts',
          title: clean.slice(0, 56) + (clean.length > 56 ? '...' : ''),
          inputText: clean,
          outputText: spoken,
          language: langCode,
          bcp47: generated.bcp47,
          voiceId: effectiveVoiceId,
          controls: {...controls},
          mode: generated.mode,
          audioBase64: generated.audioBase64,
          segments: generated.segments,
          createdAt: generated.createdAt,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Speech generation failed.';
        if (scope === 'tts') {
          setTtsError(msg);
        }
        setExportNoticeByScope((prev) => ({...prev, [scope]: msg}));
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
      stopAllPlayback,
      unlockMobileAudio,
    ],
  );

  const exportAudio = useCallback(
    async (format: 'wav' | 'mp3', scope: AudioScope = 'global') => {
      const targetAudio = audioByScope[scope];
      if (!targetAudio) {
        setExportNoticeByScope((prev) => ({
          ...prev,
          [scope]: 'Generate speech in this tool first before exporting.',
        }));
        return;
      }

      setExportingFormat(format);
      setExportNoticeByScope((prev) => ({...prev, [scope]: null}));

      try {
        const pitchDelta =
          targetAudio.mode === 'openrouter-audio' && targetAudio.controls?.pitch
            ? controls.pitch / targetAudio.controls.pitch
            : controls.pitch;
        const speedUnchanged = Math.abs(controls.speed - 1.0) < 0.01;
        const pitchUnchanged = Math.abs(pitchDelta - 1.0) < 0.01;
        if (targetAudio.audioBase64 && speedUnchanged && pitchUnchanged) {
          const sourceFmt: 'wav' | 'mp3' = targetAudio.audioBase64.startsWith('UklGR') ? 'wav' : 'mp3';
          if (sourceFmt === format) {
            const bytes = base64ToUint8Array(targetAudio.audioBase64);
            const directBlob = new Blob([bytes.slice().buffer], {
              type: format === 'wav' ? 'audio/wav' : 'audio/mpeg',
            });
            triggerBlobDownload(directBlob, `sonnixx-${targetAudio.voiceId}-${targetAudio.language}.${format}`);
            setExportNoticeByScope((prev) => ({
              ...prev,
              [scope]: `Downloaded ${format.toUpperCase()} audio successfully.`,
            }));
            return;
          }
        }

        let buf = decodedBufferByScopeRef.current[scope];

        // If audio buffer isn't cached yet (e.g. older history clip or translated text), fetch & decode real audio now
        if (!buf && targetAudio.audioBase64) {
          const decoded = await decodeBase64Audio(
            targetAudio.audioBase64,
            targetAudio.audioBase64.startsWith('UklGR') ? 'wav' : 'mp3',
          );
          buf = decoded.buffer;
          decodedBufferByScopeRef.current[scope] = decoded.buffer;
        }

        let exportFetchError: string | null = null;
        if (!buf) {
          const res = await safeJsonFetch<{
            audioBase64?: string;
            audioFormat?: string;
          }>('/api/studio/tts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'sonnixx-studio',
            },
            body: JSON.stringify({
              text: targetAudio.text,
              language: targetAudio.language,
              voiceId: targetAudio.voiceId,
              speed: controls.speed,
              pitch: controls.pitch,
              pauseStrength: controls.pauseStrength,
            }),
          });
          if (res.ok && typeof res.data?.audioBase64 === 'string' && res.data.audioBase64.length > 0) {
            const decoded = await decodeBase64Audio(
              res.data.audioBase64,
              res.data.audioFormat === 'wav' ? 'wav' : 'mp3',
            );
            buf = decoded.buffer;
            decodedBufferByScopeRef.current[scope] = decoded.buffer;
            objectUrlByScopeRef.current[scope] = decoded.blobUrl;
            setAudioByScope((prev) => ({
              ...prev,
              [scope]: {
                ...targetAudio,
                mode: 'openrouter-audio',
                audioBase64: res.data?.audioBase64,
              },
            }));
          } else if (!res.ok) {
            exportFetchError = res.error;
          }
        }

        if (!buf) {
          setExportNoticeByScope((prev) => ({
            ...prev,
            [scope]:
              exportFetchError ||
              'Could not render downloadable audio right now. Please try generating speech again.',
          }));
          return;
        }

        const processedBuffer = await renderAdjustedBuffer(buf, controls.speed, pitchDelta);
        const blob =
          format === 'wav'
            ? encodeAudioBufferToWav(processedBuffer)
            : encodeAudioBufferToMp3(processedBuffer);
        triggerBlobDownload(blob, `sonnixx-${targetAudio.voiceId}-${targetAudio.language}.${format}`);
        setExportNoticeByScope((prev) => ({
          ...prev,
          [scope]: `Downloaded ${format.toUpperCase()} audio successfully.`,
        }));
      } catch {
        setExportNoticeByScope((prev) => ({
          ...prev,
          [scope]: `Unable to encode ${format.toUpperCase()} in this browser.`,
        }));
      } finally {
        setExportingFormat(null);
      }
    },
    [audioByScope, controls.pauseStrength, controls.pitch, controls.speed],
  );

  const getAudioForScope = useCallback(
    (scope: AudioScope) => audioByScope[scope] || null,
    [audioByScope],
  );

  const getAudioUrlForScope = useCallback(
    (scope: AudioScope) => audioUrlByScope[scope] || null,
    [audioUrlByScope],
  );

  const getWaveformForScope = useCallback(
    (scope: AudioScope) => peaksByScope[scope] || IDLE_PEAKS,
    [peaksByScope],
  );

  const isScopePlaying = useCallback(
    (scope: AudioScope) => isPlaying && playingScope === scope,
    [isPlaying, playingScope],
  );

  const getScopeTime = useCallback(
    (scope: AudioScope) => timeByScope[scope] || {currentTime: 0, duration: 0},
    [timeByScope],
  );

  const getExportNotice = useCallback(
    (scope: AudioScope) => exportNoticeByScope[scope] || null,
    [exportNoticeByScope],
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
      activeAudio: audioByScope.global || null,
      getAudioForScope,
      getAudioUrlForScope,
      getWaveformForScope,
      isScopePlaying,
      getScopeTime,
      getExportNotice,
      exportingFormat,
      generateSpeech,
      loadAudioIntoPlayer,
      togglePlayPause,
      seekAudio,
      clearScopeAudio,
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
      audioByScope.global,
      getAudioForScope,
      getAudioUrlForScope,
      getWaveformForScope,
      isScopePlaying,
      getScopeTime,
      getExportNotice,
      exportingFormat,
      generateSpeech,
      loadAudioIntoPlayer,
      togglePlayPause,
      seekAudio,
      clearScopeAudio,
      stopAllPlayback,
      exportAudio,
    ],
  );

  return (
    <StudioContext.Provider value={value}>
      {children}
      <audio
        ref={htmlAudioRef}
        playsInline
        preload="auto"
        aria-hidden="true"
        style={{
          position: 'fixed',
          width: 1,
          height: 1,
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
    </StudioContext.Provider>
  );
}

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) {
    throw new Error('useStudio must be used within StudioProvider');
  }
  return ctx;
}
