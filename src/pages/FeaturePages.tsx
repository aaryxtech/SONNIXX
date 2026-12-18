import React, {useMemo, useState} from 'react';
import {
  Clock,
  Download,
  FileText,
  Loader2,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  formatTime,
  InlineAudioPlayerCard,
  SiteFooter,
  SubpageHero,
} from '../components/PageShell';
import {useStudio} from '../context/StudioContext';
import {
  findVoicePersona,
  getVoicesForLanguage,
  INFO_PAGES,
  SUPPORTED_LANGUAGES,
} from '../data/studioData';
import type {InfoPageKey, PauseStrength} from '../types/studio';
import {logAudioDiagnostics} from '../utils/audioEngine';

interface PageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function SpeechControlsPage({theme, onToggleTheme}: PageProps) {
  const {
    controls,
    setControls,
    selectedLanguage,
    setSelectedLanguage,
    selectedVoiceId,
    setSelectedVoiceId,
    generateSpeech,
    ttsLoading,
  } = useStudio();
  const [testPhrase, setTestPhrase] = useState(
    'Adjusting speed, pitch, and natural pauses lets every sentence breathe like a human conversation.',
  );
  const [convertToLang, setConvertToLang] = useState(true);

  const availableVoices = useMemo(
    () => getVoicesForLanguage(selectedLanguage),
    [selectedLanguage],
  );
  const activeVoice = useMemo(
    () => availableVoices.find((v) => v.id === selectedVoiceId) || availableVoices[0],
    [availableVoices, selectedVoiceId],
  );
  const activeLang = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage) || SUPPORTED_LANGUAGES[0],
    [selectedLanguage],
  );

  const handleLanguageChange = (nextLang: string) => {
    const defaultCalib =
      'Adjusting speed, pitch, and natural pauses lets every sentence breathe like a human conversation.';
    const isBuiltInSample =
      testPhrase.trim() === defaultCalib ||
      SUPPORTED_LANGUAGES.some((l) => l.samplePhrase.trim() === testPhrase.trim());
    setSelectedLanguage(nextLang);
    if (isBuiltInSample) {
      const target = SUPPORTED_LANGUAGES.find((l) => l.code === nextLang);
      if (target) setTestPhrase(target.samplePhrase);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="Speech Controls"
        titleLead="Adjust speed, pitch,"
        titleAccent="and natural pauses."
        subtitle="Fine-tune vocal delivery cadence across every SONNIXX tool. Settings are saved automatically in your browser."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 space-y-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EAE1FA] dark:bg-[#2B2147] flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4 text-[#6B3EF7] dark:text-purple-300" />
                </div>
                <h2 className="font-display font-bold text-lg">Delivery Parameters</h2>
              </div>

              <button
                type="button"
                onClick={() => setControls({speed: 1.0, pitch: 1.0, pauseStrength: 'natural'})}
                className="text-xs font-semibold text-[#6E41F7] dark:text-purple-300 hover:underline"
              >
                Reset Defaults
              </button>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">Speaking Speed</span>
                  <span className="font-mono-tabular font-bold text-[#6E41F7] dark:text-purple-300">
                    {controls.speed.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={controls.speed}
                  onChange={(e) =>
                    setControls((prev) => ({...prev, speed: Number(e.target.value)}))
                  }
                  className="w-full accent-[#6E41F7]"
                />
                <div className="flex justify-between text-[11px] text-[#716A82] dark:text-purple-200/65">
                  <span>0.50× Unhurried</span>
                  <span>1.00× Balanced</span>
                  <span>2.00× Rapid</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">Vocal Pitch</span>
                  <span className="font-mono-tabular font-bold text-[#6E41F7] dark:text-purple-300">
                    {controls.pitch.toFixed(2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={controls.pitch}
                  onChange={(e) =>
                    setControls((prev) => ({...prev, pitch: Number(e.target.value)}))
                  }
                  className="w-full accent-[#6E41F7]"
                />
                <div className="flex justify-between text-[11px] text-[#716A82] dark:text-purple-200/65">
                  <span>0.50× Deeper</span>
                  <span>1.00× Natural</span>
                  <span>1.50× Brighter</span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-semibold">Natural Pause Pacing</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {id: 'subtle', label: 'Subtle', desc: 'Crisp short breaths'},
                      {id: 'natural', label: 'Natural', desc: 'Conversational cadence'},
                      {id: 'dramatic', label: 'Dramatic', desc: 'Storyteller pauses'},
                    ] as Array<{id: PauseStrength; label: string; desc: string}>
                  ).map((item) => {
                    const active = controls.pauseStrength === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setControls((prev) => ({...prev, pauseStrength: item.id}))}
                        className={`text-left p-3 rounded-xl border transition-colors ${
                          active
                            ? 'bg-[#F3ECFF] dark:bg-[#2B204B] border-[#7448FA]'
                            : 'bg-white dark:bg-[#14111E] border-[#EAE1D5] dark:border-[#2C2442]'
                        }`}
                      >
                        <div className="text-xs font-bold">{item.label}</div>
                        <div className="text-[11px] text-[#696279] dark:text-purple-200/70 mt-0.5">
                          {item.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 space-y-4 shadow-sm flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display font-bold text-lg">Live Calibration Test</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Test language"
                    value={selectedLanguage}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                    className="rounded-lg border border-[#E4DBD0] dark:border-[#342B4B] bg-white dark:bg-[#14111E] px-2.5 py-1.5 text-xs font-medium"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Test voice persona"
                    value={activeVoice.id}
                    onChange={(e) => setSelectedVoiceId(e.target.value)}
                    className="rounded-lg border border-[#E4DBD0] dark:border-[#342B4B] bg-white dark:bg-[#14111E] px-2.5 py-1.5 text-xs font-medium"
                  >
                    {availableVoices.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.genderHint === 'male' ? 'Male' : 'Female'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-xs text-[#645E75] dark:text-purple-200/75">
                Hear your current Speed, Pitch, and Pause settings in {activeLang.name} ({activeVoice.name} · {activeVoice.genderHint === 'male' ? 'Male' : 'Female'}).
              </p>
              <textarea
                value={testPhrase}
                onChange={(e) => setTestPhrase(e.target.value.slice(0, 1000))}
                rows={4}
                className="w-full rounded-xl border border-[#EAE1D5] dark:border-[#2E2644] bg-white dark:bg-[#14111E] p-3.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6E41F7]"
              />
              <label className="inline-flex items-center gap-2 text-xs text-[#59526A] dark:text-purple-200/80 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={convertToLang}
                  onChange={(e) => setConvertToLang(e.target.checked)}
                  className="rounded border-[#D7CEE8] accent-[#6E41F7]"
                />
                <span>Auto-convert phrase to {activeLang.name}</span>
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                generateSpeech(testPhrase, selectedLanguage, activeVoice.id, 'controls', {
                  convertToLanguage: convertToLang,
                })
              }
              disabled={ttsLoading || !testPhrase.trim()}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-semibold bg-[#1B1A1F] dark:bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {ttsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              <span>{ttsLoading ? 'Generating...' : 'Test Current Controls'}</span>
            </button>
          </div>
        </div>

        <InlineAudioPlayerCard scope="controls" />
      </main>

      <SiteFooter />
    </div>
  );
}

export function AudioPlayerPage({theme, onToggleTheme}: PageProps) {
  const {
    getAudioForScope,
    getAudioUrlForScope,
    getWaveformForScope,
    isScopePlaying,
    getScopeTime,
    controls,
    setControls,
    history,
    togglePlayPause,
    seekAudio,
    loadAudioIntoPlayer,
    stopAllPlayback,
    registerNativeAudio,
    navigate,
  } = useStudio();

  const activeAudio = getAudioForScope('global');
  const activeAudioUrl = getAudioUrlForScope('global');
  const waveformPeaks = getWaveformForScope('global');
  const isPlaying = isScopePlaying('global');
  const {currentTime, duration} = getScopeTime('global');
  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const activeVoice = findVoicePersona(activeAudio?.voiceId);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="Audio Player"
        titleLead="Play, pause, and"
        titleAccent="seek seamlessly."
        subtitle="Inspect audio waveforms, scrub to any timestamp, adjust playback rate, and cue up clips from your local history."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="rounded-[26px] bg-gradient-to-br from-[#F4EEFB] via-[#F5EFFB] to-[#F8F2FA] dark:from-[#1A1529] dark:via-[#1C172D] dark:to-[#201A34] border border-[#E6DBF5] dark:border-[#31284D] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EAE1FA] dark:bg-[#2B2147] flex items-center justify-center">
                <PlayCircle className="w-5 h-5 text-[#6E41F7] dark:text-purple-300" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg">
                  {activeAudio
                    ? `${activeVoice.name} (${activeVoice.genderHint === 'male' ? 'Male' : 'Female'}) · ${activeAudio.language.toUpperCase()}`
                    : 'Studio Waveform Deck'}
                </h2>
                <p className="text-xs text-[#605970] dark:text-purple-200/75">
                  {activeAudio
                    ? `Mode: ${activeAudio.mode === 'openrouter-audio' ? 'Neural AI Audio' : 'OpenRouter Prosody Speech'}`
                    : 'Select a track below or generate new speech in Text to Speech'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#5E576E] dark:text-purple-200/75">
                Playback Speed
              </span>
              {[0.75, 1.0, 1.25, 1.5].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setControls((prev) => ({...prev, speed: spd}))}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-semibold ${
                    Math.abs(controls.speed - spd) < 0.03
                      ? 'bg-[#6E41F7] text-white'
                      : 'bg-white/80 dark:bg-[#241D38] text-[#443E54] dark:text-purple-200'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>

          {/* Large Interactive 48-bar Seekable Waveform */}
          <div className="rounded-2xl bg-white/80 dark:bg-[#14111E]/90 border border-[#E5DAF6] dark:border-[#2E2547] p-5 space-y-4">
            <div
              className="flex items-center gap-1 h-24 cursor-pointer select-none"
              role="slider"
              tabIndex={0}
              aria-label="Waveform playback scrubber"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                seekAudio((e.clientX - rect.left) / Math.max(1, rect.width), 'global');
              }}
            >
              {waveformPeaks.map((peak, idx) => {
                const frac = idx / waveformPeaks.length;
                const played = frac <= progressRatio && activeAudio !== null;
                return (
                  <div
                    key={idx}
                    className={`flex-1 rounded-full transition-colors ${
                      played ? 'bg-[#6E41F7]' : 'bg-[#DDD1F4] dark:bg-[#33294F]'
                    }`}
                    style={{height: `${Math.max(10, Math.round(peak * 86))}px`}}
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => togglePlayPause('global')}
                  disabled={!activeAudio}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#6E41F7] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-40 transition-opacity"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => seekAudio(0, 'global')}
                  disabled={!activeAudio}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E2D6F5] dark:border-[#342B4B] bg-white dark:bg-[#1E1930] text-xs font-semibold disabled:opacity-40"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restart</span>
                </button>
              </div>

              <div className="text-sm font-mono-tabular font-semibold text-[#3C354E] dark:text-purple-100">
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>
            </div>

            {activeAudioUrl && (
              <div className="pt-3 border-t border-[#ECE4FA] dark:border-[#2C2442]">
                <audio
                  key={activeAudioUrl}
                  ref={(el) => {
                    if (!el) return;
                    el.muted = false;
                    el.volume = 1;
                    return registerNativeAudio(el);
                  }}
                  controls
                  playsInline
                  preload="metadata"
                  src={activeAudioUrl}
                  onPlay={(e) => {
                    stopAllPlayback(e.currentTarget);
                    logAudioDiagnostics('native-player-play', e.currentTarget);
                  }}
                  onError={(e) => logAudioDiagnostics('native-player-error', e.currentTarget)}
                  className="w-full h-10"
                />
              </div>
            )}
          </div>

          {activeAudio && (
            <div className="rounded-2xl bg-white/75 dark:bg-[#151120] border border-[#E5DAF6] dark:border-[#2E2547] p-4">
              <span className="text-xs font-semibold text-[#6E41F7] dark:text-purple-300 block mb-1">
                Active Transcript
              </span>
              <p className="text-sm leading-relaxed text-[#252033] dark:text-purple-100/90">
                {activeAudio.text}
              </p>
            </div>
          )}
        </div>

        {/* Saved Clips Queue */}
        <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base">Load from Local History</h3>
            <button
              type="button"
              onClick={() => navigate('tts')}
              className="text-xs font-semibold text-[#6E41F7] dark:text-purple-300 hover:underline"
            >
              Create New Audio →
            </button>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-[#6B647C] dark:text-purple-200/70">
              No saved clips yet. Generate speech in Text to Speech to see tracks here.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {history.slice(0, 6).map((item) => {
                const persona = findVoicePersona(item.voiceId);
                const genderLabel = persona.genderHint === 'male' ? 'Male' : 'Female';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      loadAudioIntoPlayer(
                        {
                          id: item.id,
                          text: item.outputText,
                          voiceId: item.voiceId,
                          language: item.language,
                          bcp47: item.bcp47,
                          mode:
                            item.mode === 'openrouter-audio' && item.audioBase64
                              ? 'openrouter-audio'
                              : 'openrouter-prosody',
                          audioBase64: item.audioBase64,
                          segments: item.segments,
                          controls: item.controls,
                          createdAt: item.createdAt,
                        },
                        true,
                        'global',
                      )
                    }
                    className="text-left p-4 rounded-xl bg-white dark:bg-[#14111E] border border-[#EAE1D5] dark:border-[#2C2442] hover:border-[#6E41F7] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#6E41F7] dark:text-purple-300">
                        {item.language.toUpperCase()} · {persona.name} ({genderLabel})
                      </div>
                      <p className="text-sm font-medium truncate mt-0.5">{item.outputText}</p>
                    </div>
                    <Play className="w-4 h-4 text-[#6E41F7] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

export function AudioExportPage({theme, onToggleTheme}: PageProps) {
  const {
    getAudioForScope,
    exportAudio,
    exportingFormat,
    getExportNotice,
    history,
    loadAudioIntoPlayer,
    navigate,
  } = useStudio();

  const activeAudio = getAudioForScope('global');
  const exportNotice = getExportNotice('global');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="Audio Export"
        titleLead="Download in MP3 or"
        titleAccent="WAV formats."
        subtitle="Export studio-rendered audio clips cleanly with zero account sign-up."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 space-y-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#EAE1FA] dark:bg-[#2B2147] flex items-center justify-center">
              <Download className="w-5 h-5 text-[#6E41F7] dark:text-purple-300" />
            </div>
            <h2 className="font-display font-bold text-xl">WAV (Uncompressed PCM)</h2>
            <p className="text-sm text-[#5A546B] dark:text-purple-200/75 leading-relaxed">
              Lossless 16-bit RIFF WAV ideal for video editing timelines, podcasts, and mastering workflows.
            </p>
            <button
              type="button"
              onClick={() => exportAudio('wav', 'global')}
              disabled={!activeAudio || exportingFormat !== null}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold border border-[#E2DAD0] dark:border-[#342B4B] bg-white dark:bg-[#231C3A] hover:border-[#6E41F7] disabled:opacity-45 transition-colors"
            >
              <Download className="w-4 h-4 text-[#6E41F7]" />
              <span>{exportingFormat === 'wav' ? 'Encoding WAV...' : 'Download WAV'}</span>
            </button>
          </div>

          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 space-y-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#EAE1FA] dark:bg-[#2B2147] flex items-center justify-center">
              <Download className="w-5 h-5 text-[#6E41F7] dark:text-purple-300" />
            </div>
            <h2 className="font-display font-bold text-xl">MP3 (128kbps Studio)</h2>
            <p className="text-sm text-[#5A546B] dark:text-purple-200/75 leading-relaxed">
              Compact, universally compatible MP3 encoded directly in your browser for sharing and web publishing.
            </p>
            <button
              type="button"
              onClick={() => exportAudio('mp3', 'global')}
              disabled={!activeAudio || exportingFormat !== null}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold bg-[#1B1A1F] dark:bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-45 transition-opacity"
            >
              <Download className="w-4 h-4" />
              <span>{exportingFormat === 'mp3' ? 'Encoding MP3...' : 'Download MP3'}</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="rounded-2xl bg-[#F4EEFB] dark:bg-[#1E1930] border border-[#E5D8FA] dark:border-[#32294D] px-5 py-3.5 text-sm text-[#532FC5] dark:text-purple-200">
            {exportNotice}
          </div>
        )}

        <InlineAudioPlayerCard scope="global" />

        {history.length > 0 && (
          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Select Clip to Export</h3>
              <button
                type="button"
                onClick={() => navigate('history')}
                className="text-xs font-semibold text-[#6E41F7] dark:text-purple-300 hover:underline"
              >
                View Full History →
              </button>
            </div>
            <div className="space-y-2">
              {history.slice(0, 5).map((item) => {
                const persona = findVoicePersona(item.voiceId);
                const genderLabel = persona.genderHint === 'male' ? 'Male' : 'Female';
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 p-3 rounded-xl bg-white dark:bg-[#14111E] border border-[#EAE1D5] dark:border-[#2C2442]"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#6E41F7] dark:text-purple-300">
                        {item.language.toUpperCase()} · {persona.name} ({genderLabel})
                      </span>
                      <p className="text-sm truncate">{item.outputText}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        loadAudioIntoPlayer(
                          {
                            id: item.id,
                            text: item.outputText,
                            voiceId: item.voiceId,
                            language: item.language,
                            bcp47: item.bcp47,
                            mode:
                              item.mode === 'openrouter-audio' && item.audioBase64
                                ? 'openrouter-audio'
                                : 'openrouter-prosody',
                            audioBase64: item.audioBase64,
                            segments: item.segments,
                            controls: item.controls,
                            createdAt: item.createdAt,
                          },
                          false,
                          'global',
                        )
                      }
                      className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#EFE8DD] dark:bg-[#241E36] hover:bg-[#E3D8FB] whitespace-nowrap shrink-0"
                    >
                      Load for Export
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

export function HistoryPage({theme, onToggleTheme}: PageProps) {
  const {
    history,
    deleteHistoryItem,
    clearAllHistory,
    loadAudioIntoPlayer,
    setTtsText,
    setSelectedLanguage,
    setSelectedVoiceId,
    navigate,
  } = useStudio();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.outputText.toLowerCase().includes(q) ||
        item.language.toLowerCase().includes(q),
    );
  }, [history, query]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="History"
        titleLead="Access previously"
        titleAccent="generated audio."
        subtitle="All your creations stay privately in your browser localStorage with zero login required."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A738C]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved scripts, translations, or languages..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#E4DBD0] dark:border-[#342B4B] bg-[#FDFBF7] dark:bg-[#171324] text-sm focus:outline-none focus:ring-2 focus:ring-[#6F44F7]"
            />
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={clearAllHistory}
              className="px-4 py-2 rounded-full text-xs font-semibold text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800/60 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            >
              Clear All History
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] py-16 px-6 text-center space-y-4">
            <Clock className="w-10 h-10 mx-auto text-[#8C66FF]" />
            <p className="text-sm text-[#6E6780] dark:text-purple-200/75">
              {history.length === 0
                ? 'No saved history yet. Generate speech, translations, or scripts to populate your local studio archive.'
                : 'No items match your search.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('tts')}
              className="px-5 py-2.5 rounded-full bg-[#1B1A1F] dark:bg-[#6E41F7] text-white text-xs font-semibold"
            >
              Go to Text to Speech →
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const toolLabel =
                item.tool === 'tts'
                  ? 'Text to Speech'
                  : item.tool === 'translate'
                    ? 'Multi-Language'
                    : 'AI Script Writer';
              const dateStr = new Date(item.createdAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              const persona = findVoicePersona(item.voiceId);
              const genderLabel = persona.genderHint === 'male' ? 'Male' : 'Female';
              return (
                <div
                  key={item.id}
                  className="rounded-[20px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B647C] dark:text-purple-200/70">
                      <span className="font-semibold text-[#6E41F7] dark:text-purple-300">
                        {toolLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.language.toUpperCase()}</span>
                      <span aria-hidden="true">·</span>
                      <span>{persona.name} ({genderLabel})</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{dateStr}</span>
                    </div>
                    <p className="text-[15px] font-medium text-[#18171C] dark:text-white leading-relaxed">
                      {item.outputText}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        loadAudioIntoPlayer(
                          {
                            id: item.id,
                            text: item.outputText,
                            voiceId: item.voiceId,
                            language: item.language,
                            bcp47: item.bcp47,
                            mode:
                              item.mode === 'openrouter-audio' && item.audioBase64
                                ? 'openrouter-audio'
                                : 'openrouter-prosody',
                            audioBase64: item.audioBase64,
                            segments: item.segments,
                            controls: item.controls,
                            createdAt: item.createdAt,
                          },
                          true,
                          'history',
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#6E41F7] text-white hover:opacity-90 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTtsText(item.outputText);
                        setSelectedLanguage(item.language);
                        setSelectedVoiceId(item.voiceId);
                        navigate('tts');
                      }}
                      className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E4DBD0] dark:border-[#342B4B] hover:bg-[#EFE8DD] dark:hover:bg-[#241E35] whitespace-nowrap"
                    >
                      Open in Editor
                    </button>
                    <button
                      type="button"
                      aria-label="Delete history item"
                      onClick={() => deleteHistoryItem(item.id)}
                      className="p-2 rounded-full text-[#7B748C] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <InlineAudioPlayerCard scope="history" />
      </main>

      <SiteFooter />
    </div>
  );
}

export function InfoSubPage({
  pageKey,
  theme,
  onToggleTheme,
}: PageProps & {pageKey: InfoPageKey}) {
  const {navigate} = useStudio();
  const page = INFO_PAGES[pageKey];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="SONNIXX"
        titleLead={page.title}
        titleAccent=""
        subtitle={page.subtitle}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-10 space-y-5">
        {page.sections.map((sec) => (
          <div
            key={sec.heading}
            className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 sm:p-7 space-y-2.5 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-[#6E41F7] dark:text-purple-300" />
              <h2 className="font-display font-bold text-lg text-[#17161B] dark:text-white">
                {sec.heading}
              </h2>
            </div>
            <p className="text-[15px] leading-relaxed text-[#4E495C] dark:text-purple-100/80">
              {sec.body}
            </p>
          </div>
        ))}

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('tts')}
            className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#1B1A1F] dark:bg-[#6E41F7] text-white hover:opacity-90 transition-opacity"
          >
            Start Creating →
          </button>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-5 py-2.5 rounded-full text-sm font-semibold border border-[#E2DAD0] dark:border-[#342B4B] hover:bg-[#EFE8DD] dark:hover:bg-[#241E35] transition-colors"
          >
            Back to Home
          </button>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
