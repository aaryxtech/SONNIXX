import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  Download,
  Menu,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {findVoicePersona} from '../data/studioData';
import {useStudio} from '../context/StudioContext';
import type {AudioScope, PageRoute} from '../types/studio';
import {logAudioDiagnostics} from '../utils/audioEngine';
import {
  AudioWaveAccent,
  PeekingPixelCat,
  SonixxLogoMark,
} from './PixelArt';

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TOOL_NAV_ITEMS: Array<{route: PageRoute; label: string}> = [
  {route: 'tts', label: 'Text to Speech'},
  {route: 'translate', label: 'Multi-Language'},
  {route: 'rewrite', label: 'AI Script Writer'},
  {route: 'voices', label: 'Voice Library'},
  {route: 'controls', label: 'Speech Controls'},
  {route: 'player', label: 'Audio Player'},
  {route: 'export', label: 'Audio Export'},
  {route: 'history', label: 'History'},
];

const PLAYER_SCOPE_META: Record<
  AudioScope,
  {
    kicker: string;
    emptyTitle: string;
    emptyHint: string;
    actionRoute: PageRoute;
    actionLabel: string;
  }
> = {
  tts: {
    kicker: 'Text to Speech Player',
    emptyTitle: 'Ready to voice your script',
    emptyHint: 'Click Generate Speech above to play and export audio for this tool.',
    actionRoute: 'controls',
    actionLabel: 'Speech Controls',
  },
  translate: {
    kicker: 'Translation Voice Player',
    emptyTitle: 'No translated speech loaded',
    emptyHint: 'Translate text above, then click Speak Translation to listen here.',
    actionRoute: 'tts',
    actionLabel: 'Open in TTS',
  },
  rewrite: {
    kicker: 'Script Narration Player',
    emptyTitle: 'No refined script loaded',
    emptyHint: 'Refine your draft above, then click Speak Script to audition pacing.',
    actionRoute: 'controls',
    actionLabel: 'Tune Pacing',
  },
  voices: {
    kicker: 'Voice Audition Player',
    emptyTitle: 'Audition any speaking persona',
    emptyHint: 'Click Preview on any voice card above to compare tone and accent.',
    actionRoute: 'tts',
    actionLabel: 'Use in TTS',
  },
  controls: {
    kicker: 'Calibration Test Player',
    emptyTitle: 'Test your speed, pitch & pauses',
    emptyHint: 'Click Test Current Controls above to hear your calibration settings.',
    actionRoute: 'tts',
    actionLabel: 'Open TTS',
  },
  history: {
    kicker: 'Archive Playback Deck',
    emptyTitle: 'No saved clip selected',
    emptyHint: 'Click Play on any saved item above to review or export it.',
    actionRoute: 'export',
    actionLabel: 'Audio Export',
  },
  global: {
    kicker: 'Studio Audio Player',
    emptyTitle: 'No audio clip loaded',
    emptyHint: 'Generate speech in any tool or load a clip from History.',
    actionRoute: 'tts',
    actionLabel: 'Create Speech',
  },
};

export function SiteHeader({
  theme,
  onToggleTheme,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const {route, navigate} = useStudio();
  const [menuExpanded, setMenuExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuExpanded) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuExpanded(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuExpanded(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuExpanded]);

  const handleNav = (target: PageRoute) => {
    setMenuExpanded(false);
    navigate(target);
  };

  return (
    <div ref={containerRef} className="relative z-40">
      <header className="max-w-6xl mx-auto px-6 pt-5 pb-3 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E41F7] rounded-lg"
        >
          <SonixxLogoMark className="w-8 h-8" />
          <span className="font-display font-extrabold text-[22px] tracking-tight text-[#17161B] dark:text-white">
            SONNIXX
          </span>
        </button>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="w-9 h-9 rounded-xl bg-white/90 dark:bg-[#211B33]/90 border border-[#EAE2DA] dark:border-[#342B4D] shadow-sm flex items-center justify-center text-[#302B3E] dark:text-purple-100 hover:border-[#B99EFA] transition-colors"
          >
            {theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuExpanded((prev) => !prev)}
            aria-label={menuExpanded ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuExpanded}
            className="w-9 h-9 rounded-xl bg-white/90 dark:bg-[#211B33]/90 border border-[#EAE2DA] dark:border-[#342B4D] shadow-sm flex items-center justify-center text-[#302B3E] dark:text-purple-100 hover:border-[#B99EFA] transition-colors"
          >
            {menuExpanded ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Floating Navigation Dropdown */}
      {menuExpanded && (
        <nav
          aria-label="Full site navigation"
          className="absolute inset-x-0 top-full z-50 max-w-6xl mx-auto px-6 pt-1 flex justify-end pointer-events-none"
        >
          <div className="pointer-events-auto w-full md:w-[620px] rounded-2xl bg-[#FDFBF7]/95 dark:bg-[#171324]/95 backdrop-blur-md border border-[#E5DAF5] dark:border-[#352B52] p-5 shadow-[0_20px_50px_-12px_rgba(32,18,72,0.24)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.65)] grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-bold text-[#6E41F7] dark:text-purple-300 mb-2">
                Core Tools
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {TOOL_NAV_ITEMS.slice(0, 4).map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={`text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                      route === item.route
                        ? 'bg-[#EFE7FC] dark:bg-[#2B204B] text-[#693CF7] dark:text-purple-200 font-semibold'
                        : 'hover:bg-[#F3ECE2] dark:hover:bg-[#241E36]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-[#6E41F7] dark:text-purple-300 mb-2">
                Studio Features
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {TOOL_NAV_ITEMS.slice(4).map((item) => (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNav(item.route)}
                    className={`text-left px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                      route === item.route
                        ? 'bg-[#EFE7FC] dark:bg-[#2B204B] text-[#693CF7] dark:text-purple-200 font-semibold'
                        : 'hover:bg-[#F3ECE2] dark:hover:bg-[#241E36]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}

export function SubpageHero({
  badge,
  titleLead,
  titleAccent,
  subtitle,
  theme,
  onToggleTheme,
}: {
  badge: string;
  titleLead: string;
  titleAccent: string;
  subtitle: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const {route, navigate} = useStudio();

  return (
    <div className="relative z-20 border-b border-[#EFE8DC] dark:border-[#241D36]">
      <div
        className="pointer-events-none absolute inset-0 dark:hidden"
        style={{
          background:
            'linear-gradient(125deg, #FAF6F0 0%, #FAF6F0 46%, #ECE1FC 74%, #D2B8FB 100%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          background:
            'linear-gradient(125deg, #0E0C15 0%, #131020 50%, #241942 82%, #362266 100%)',
        }}
      />

      <SiteHeader theme={theme} onToggleTheme={onToggleTheme} />

      <div className="relative z-10 max-w-6xl mx-auto px-6 pt-4 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#554F66] dark:text-purple-200/80 hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFE7FC]/90 dark:bg-[#271F42] border border-[#E0D1FA] dark:border-[#3F3169] text-[#693CF7] dark:text-purple-300 text-xs font-semibold">
            <span className="flex items-center gap-[2px]" aria-hidden="true">
              <span className="w-[2px] h-2 bg-current rounded-full" />
              <span className="w-[2px] h-3.5 bg-current rounded-full" />
              <span className="w-[2px] h-2.5 bg-current rounded-full" />
            </span>
            <span>{badge}</span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-[1.06] tracking-tight text-balance">
              <span className="text-[#17161B] dark:text-white">{titleLead} </span>
              <span className="text-[#6A3DF7] dark:text-[#9673FF]">{titleAccent}</span>
            </h1>
            <p className="text-base sm:text-[17px] leading-relaxed text-[#4B4659] dark:text-purple-100/80">
              {subtitle}
            </p>
          </div>
          <AudioWaveAccent className="w-8 h-7 hidden sm:block shrink-0" color="#6E41F7" />
        </div>

        {/* In-flow Page Switcher Tabs across all Tools & Features */}
        <div className="mt-7 flex items-center gap-2 overflow-x-auto pb-1">
          {TOOL_NAV_ITEMS.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1B1A1F] dark:bg-[#6E41F7] text-white shadow-sm'
                    : 'bg-white/85 dark:bg-[#1E1930] border border-[#E6DDD2] dark:border-[#342B4B] text-[#353042] dark:text-purple-100 hover:border-[#B99EFA]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function InlineAudioPlayerCard({scope = 'global'}: {scope?: AudioScope}) {
  const {
    controls,
    setControls,
    getAudioForScope,
    getAudioUrlForScope,
    getWaveformForScope,
    isScopePlaying,
    getScopeTime,
    getExportNotice,
    togglePlayPause,
    seekAudio,
    clearScopeAudio,
    stopAllPlayback,
    registerNativeAudio,
    exportAudio,
    exportingFormat,
    navigate,
  } = useStudio();

  const meta = PLAYER_SCOPE_META[scope];
  const scopedAudio = getAudioForScope(scope);
  const scopedAudioUrl = getAudioUrlForScope(scope);
  const waveformPeaks = getWaveformForScope(scope);
  const playing = isScopePlaying(scope);
  const {currentTime, duration} = getScopeTime(scope);
  const exportNotice = getExportNotice(scope);

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const activeVoice = findVoicePersona(scopedAudio?.voiceId);

  return (
    <div className="rounded-[24px] bg-gradient-to-br from-[#F4EEFB] via-[#F5EFFB] to-[#F8F2FA] dark:from-[#1A1529] dark:via-[#1C172D] dark:to-[#201A34] border border-[#E6DBF5] dark:border-[#31284D] p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-xs font-semibold text-[#693CF7] dark:text-purple-300">
            {meta.kicker}
          </div>
          <div className="text-sm font-bold text-[#17161B] dark:text-white truncate">
            {scopedAudio
              ? `${activeVoice.name} (${activeVoice.genderHint === 'male' ? 'Male' : 'Female'}) · ${scopedAudio.language.toUpperCase()} · ${controls.speed.toFixed(2)}×`
              : meta.emptyTitle}
          </div>
          {!scopedAudio && (
            <p className="text-xs text-[#645E75] dark:text-purple-200/70">
              {meta.emptyHint}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="inline-flex items-center gap-1 rounded-xl bg-white/85 dark:bg-[#231C3A] border border-[#E2D6F5] dark:border-[#372D57] p-1"
            role="group"
            aria-label="Playback speed"
          >
            {[0.75, 1.0, 1.25, 1.5].map((spd) => {
              const activeSpd = Math.abs(controls.speed - spd) < 0.03;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setControls((prev) => ({...prev, speed: spd}))}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold transition-colors ${
                    activeSpd
                      ? 'bg-[#6E41F7] text-white'
                      : 'text-[#4B445E] dark:text-purple-200/80 hover:bg-[#EFE7FC] dark:hover:bg-[#31274E]'
                  }`}
                >
                  {spd}×
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => navigate(meta.actionRoute)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/85 dark:bg-[#231C3A] border border-[#E2D6F5] dark:border-[#372D57] hover:border-[#6E41F7] transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#6E41F7]" />
            <span>{meta.actionLabel}</span>
          </button>

          {scopedAudio && (
            <button
              type="button"
              onClick={() => clearScopeAudio(scope)}
              aria-label="Clear audio from player"
              title="Clear audio"
              className="w-8 h-8 rounded-xl bg-white/85 dark:bg-[#231C3A] border border-[#E2D6F5] dark:border-[#372D57] flex items-center justify-center text-[#5A536D] dark:text-purple-200 hover:border-red-400 hover:text-red-500 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {scopedAudio && (
        <div className="w-full rounded-xl bg-white/70 dark:bg-[#14111E]/75 border border-[#E5DAF6] dark:border-[#2E2547] px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed text-[#3D374E] dark:text-purple-100/85 whitespace-pre-wrap break-words max-h-60 sm:max-h-72 overflow-y-auto">
          {scopedAudio.text}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <button
            type="button"
            onClick={() => togglePlayPause(scope)}
            disabled={!scopedAudio}
            aria-label={playing ? 'Pause audio' : 'Play audio'}
            className="w-11 h-11 rounded-full bg-[#6E41F7] text-white flex items-center justify-center shrink-0 hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => seekAudio(0, scope)}
            disabled={!scopedAudio}
            aria-label="Restart playback"
            className="w-9 h-9 rounded-full bg-white/85 dark:bg-[#231C3A] border border-[#E2D6F5] dark:border-[#372D57] flex items-center justify-center text-[#4E485E] dark:text-purple-200 disabled:opacity-40 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <div
            className="flex-1 flex items-center gap-[2px] sm:gap-[3px] h-10 cursor-pointer select-none min-w-[110px]"
            role="slider"
            tabIndex={0}
            aria-label="Audio seek waveform"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              seekAudio((e.clientX - rect.left) / Math.max(1, rect.width), scope);
            }}
            onKeyDown={(e) => {
              if (!scopedAudio || duration <= 0) return;
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                seekAudio(Math.min(1, progressRatio + 0.05), scope);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                seekAudio(Math.max(0, progressRatio - 0.05), scope);
              }
            }}
          >
            {waveformPeaks.map((peak, idx) => {
              const barFraction = idx / waveformPeaks.length;
              const played = barFraction <= progressRatio && scopedAudio !== null;
              return (
                <div
                  key={idx}
                  className={`flex-1 rounded-full transition-colors ${
                    played ? 'bg-[#6E41F7]' : 'bg-[#D8CBF2] dark:bg-[#342A52]'
                  }`}
                  style={{height: `${Math.max(8, Math.round(peak * 34))}px`}}
                />
              );
            })}
          </div>

          <div className="text-xs font-mono-tabular text-[#4D475E] dark:text-purple-200/80 shrink-0">
            {formatTime(currentTime)} / {formatTime(duration)}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportAudio('wav', scope)}
            disabled={!scopedAudio || exportingFormat !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white dark:bg-[#231C3A] border border-[#E2D6F5] dark:border-[#372D57] hover:border-[#6E41F7] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#6E41F7]" />
            <span>{exportingFormat === 'wav' ? 'Encoding...' : 'WAV'}</span>
          </button>
          <button
            type="button"
            onClick={() => exportAudio('mp3', scope)}
            disabled={!scopedAudio || exportingFormat !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1B1A1F] dark:bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-45 transition-opacity whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingFormat === 'mp3' ? 'Encoding...' : 'MP3'}</span>
          </button>
        </div>
      </div>

      {scopedAudio && scopedAudioUrl && (
        <div className="rounded-xl bg-white/80 dark:bg-[#14111E]/85 border border-[#E5DAF6] dark:border-[#2E2547] px-3 py-2 space-y-1">
          <audio
            key={scopedAudioUrl}
            ref={(el) => {
              if (!el) return;
              el.muted = false;
              el.volume = 1;
              return registerNativeAudio(el);
            }}
            controls
            playsInline
            preload="metadata"
            src={scopedAudioUrl}
            onPlay={(e) => {
              stopAllPlayback(e.currentTarget);
              logAudioDiagnostics('native-inline-play', e.currentTarget);
            }}
            onError={(e) => logAudioDiagnostics('native-inline-error', e.currentTarget)}
            className="w-full h-10"
          />
        </div>
      )}

      {exportNotice && (
        <p className="text-xs text-[#5934C9] dark:text-purple-300">{exportNotice}</p>
      )}
    </div>
  );
}

export function SiteFooter() {
  const {navigate} = useStudio();

  return (
    <footer className="relative mt-auto border-t border-[#ECE4F5] dark:border-[#241D36] bg-gradient-to-b from-[#FAF7FC] to-[#EFE8FA] dark:from-[#13101D] dark:to-[#1B152C] overflow-hidden">
      <div
        className="pointer-events-none absolute bottom-3 left-4 flex flex-col gap-1.5 opacity-75"
        aria-hidden="true"
      >
        <div className="flex gap-2">
          <span className="w-2.5 h-2.5 bg-[#D4C1FA] dark:bg-[#3A2C63]" />
          <span className="w-2.5 h-2.5 bg-transparent" />
        </div>
        <div className="flex gap-2">
          <span className="w-2.5 h-2.5 bg-[#BFA3F8] dark:bg-[#49367A]" />
          <span className="w-2.5 h-2.5 bg-[#DDD0FC] dark:bg-[#2E2252]" />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 pt-12 pb-8 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-8 pb-10">
          <div className="col-span-2 md:col-span-4 space-y-2.5">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-2.5 text-left"
            >
              <SonixxLogoMark className="w-7 h-7" />
              <span className="font-display font-extrabold text-xl tracking-tight text-[#17161B] dark:text-white">
                SONNIXX
              </span>
            </button>
            <p className="text-xs text-[#645D75] dark:text-purple-200/75">
              Give Every Word a Voice.
            </p>
          </div>

          <div className="col-span-1 md:col-span-2 space-y-2.5">
            <h4 className="font-display font-bold text-sm text-[#17161B] dark:text-white">
              Navigate
            </h4>
            <ul className="space-y-1.5 text-xs text-[#59526A] dark:text-purple-200/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('tts')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Tools
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('blog')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Blog
                </button>
              </li>
            </ul>
          </div>

          <div className="col-span-1 md:col-span-3 space-y-2.5">
            <h4 className="font-display font-bold text-sm text-[#17161B] dark:text-white">
              Features
            </h4>
            <ul className="space-y-1.5 text-xs text-[#59526A] dark:text-purple-200/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('tts')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Text to Speech
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('translate')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Multi-language
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('rewrite')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  AI Script Writer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('voices')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Voice Library
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('controls')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Speech Controls
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('export')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Audio Export
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('history')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  History
                </button>
              </li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-3 space-y-2.5">
            <h4 className="font-display font-bold text-sm text-[#17161B] dark:text-white">
              Resources
            </h4>
            <ul className="space-y-1.5 text-xs text-[#59526A] dark:text-purple-200/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('help')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Help Center
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('privacy')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('terms')}
                  className="hover:text-[#6E41F7] dark:hover:text-purple-300 transition-colors"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-5 pb-6 sm:pb-0 pr-28 sm:pr-36 border-t border-[#E4DAF4] dark:border-[#2C2344] flex items-center justify-between">
          <p className="text-xs text-[#6B647D] dark:text-purple-200/65">
            © 2026 SONNIXX. All rights reserved.
          </p>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-0 right-4 sm:right-10 z-20">
        <PeekingPixelCat className="w-28 h-14 sm:w-32 sm:h-16" />
      </div>
    </footer>
  );
}
