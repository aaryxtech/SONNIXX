import React, {useMemo, useState} from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
  Languages,
  Loader2,
  Pause,
  PenLine,
  Play,
  Volume2,
} from 'lucide-react';
import {
  InlineAudioPlayerCard,
  SiteFooter,
  SubpageHero,
} from '../components/PageShell';
import {useStudio} from '../context/StudioContext';
import {
  getVoicesForLanguage,
  pickVoiceForLanguage,
  QUICK_SAMPLE_PROMPTS,
  SPEAKING_STYLES,
  SUPPORTED_LANGUAGES,
  VOICE_PERSONAS,
} from '../data/studioData';
import type {RewriteTask, SpeakingStyle} from '../types/studio';
import {safeJsonFetch} from '../utils/apiClient';
import {logAudioDiagnostics} from '../utils/audioEngine';

interface PageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function TextToSpeechPage({theme, onToggleTheme}: PageProps) {
  const {
    ttsText,
    setTtsText,
    ttsLoading,
    ttsError,
    ttsTranscript,
    selectedLanguage,
    setSelectedLanguage,
    selectedVoiceId,
    setSelectedVoiceId,
    generateSpeech,
    getAudioForScope,
    getAudioUrlForScope,
    isScopePlaying,
    togglePlayPause,
    stopAllPlayback,
    registerNativeAudio,
    exportAudio,
    exportingFormat,
    getExportNotice,
    navigate,
  } = useStudio();
  const [copied, setCopied] = useState(false);
  const [autoConvert, setAutoConvert] = useState(true);
  const ttsScopedAudio = getAudioForScope('tts');
  const ttsAudioUrl = getAudioUrlForScope('tts');
  const ttsPlaying = isScopePlaying('tts');
  const ttsNotice = getExportNotice('tts');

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

  const handleCopy = async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="Text to Speech"
        titleLead="Turn written text into"
        titleAccent="natural speech."
        subtitle="Write or paste any script, choose from all 8 studio voice personas, and listen immediately."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#6E41F7] dark:text-purple-300">
                  Script Editor
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {QUICK_SAMPLE_PROMPTS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => setTtsText(sample.text)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#EFE8DD] dark:bg-[#241E36] text-[#352F45] dark:text-purple-100 hover:bg-[#E5DCF8] dark:hover:bg-[#32284C] transition-colors whitespace-nowrap"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value.slice(0, 4000))}
                rows={7}
                placeholder="Type or paste your script here..."
                className="w-full bg-white dark:bg-[#14111E] rounded-xl border border-[#EAE1D5] dark:border-[#2E2644] p-4 resize-y min-h-[180px] text-[15px] leading-relaxed text-[#18171C] dark:text-white placeholder:text-[#9891A8] focus:outline-none focus:ring-2 focus:ring-[#6E41F7]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B647C] dark:text-purple-200/70 font-mono-tabular">
                  <span>{ttsText.length} / 4000 chars</span>
                  <span aria-hidden="true">·</span>
                  <span>{ttsText.trim() ? ttsText.trim().split(/\s+/).length : 0} words</span>
                  <label className="font-sans inline-flex items-center gap-1.5 text-xs text-[#544D68] dark:text-purple-200 cursor-pointer select-none ml-1">
                    <input
                      type="checkbox"
                      checked={autoConvert}
                      onChange={(e) => setAutoConvert(e.target.checked)}
                      className="rounded border-[#D7CEE8] accent-[#6E41F7]"
                    />
                    <span>Convert text to {activeLang.name}</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTtsText('')}
                    className="px-3.5 py-2 rounded-full text-xs font-semibold text-[#5E586E] dark:text-purple-200/80 hover:bg-[#EFE8DD] dark:hover:bg-[#241E36] transition-colors"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      generateSpeech(ttsText, selectedLanguage, activeVoice.id, 'tts', {
                        convertToLanguage: autoConvert,
                      })
                    }
                    disabled={ttsLoading || !ttsText.trim()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold bg-[#1B1A1F] dark:bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
                  >
                    {ttsLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>{ttsLoading ? 'Generating...' : 'Generate Speech'}</span>
                  </button>
                </div>
              </div>
            </div>

            {ttsError && (
              <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
                {ttsError}
              </div>
            )}

            {ttsTranscript && (
              <div className="rounded-[22px] bg-[#F4EEFB] dark:bg-[#1E1930] border border-[#E5D8FA] dark:border-[#32294D] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#663BF4] dark:text-purple-300">
                    Prepared Spoken Delivery
                  </span>
                  <div className="flex items-center gap-2">
                    {ttsScopedAudio && (
                      <>
                        <button
                          type="button"
                          onClick={() => togglePlayPause('tts')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#6E41F7] text-white hover:opacity-90 transition-opacity"
                        >
                          {ttsPlaying ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                          <span>{ttsPlaying ? 'Pause' : 'Play Voice'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => exportAudio('mp3', 'tts')}
                          disabled={exportingFormat !== null}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-[#231C3A] border border-[#DDD0F5] dark:border-[#3A2F5C] text-[#2A233D] dark:text-purple-100 hover:border-[#6E41F7] disabled:opacity-50 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5 text-[#6E41F7]" />
                          <span>{exportingFormat === 'mp3' ? 'Saving...' : 'MP3'}</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(ttsTranscript)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#5A536C] dark:text-purple-200 hover:text-[#18171C] dark:hover:text-white"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[#2C273B] dark:text-purple-100/90 whitespace-pre-wrap break-words">
                  {ttsTranscript}
                </p>
                {ttsAudioUrl && (
                  <div className="rounded-xl bg-white/85 dark:bg-[#14111E]/90 border border-[#DFD2F6] dark:border-[#342A52] px-2.5 py-2">
                    <audio
                      key={ttsAudioUrl}
                      ref={(el) => {
                        if (!el) return;
                        el.muted = false;
                        el.volume = 1;
                        return registerNativeAudio(el);
                      }}
                      controls
                      playsInline
                      preload="metadata"
                      src={ttsAudioUrl}
                      onPlay={(e) => {
                        stopAllPlayback(e.currentTarget);
                        logAudioDiagnostics('native-tts-play', e.currentTarget);
                      }}
                      onError={(e) => logAudioDiagnostics('native-tts-error', e.currentTarget)}
                      className="w-full h-10"
                    />
                  </div>
                )}
                {ttsNotice && (
                  <p className="text-xs font-semibold text-[#5934C9] dark:text-purple-300">
                    {ttsNotice}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-5 space-y-4 shadow-sm">
            <div>
              <label
                htmlFor="tts-page-language"
                className="block text-xs font-semibold text-[#5C566E] dark:text-purple-200/80 mb-1.5"
              >
                Spoken Language
              </label>
              <select
                id="tts-page-language"
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full rounded-xl border border-[#E4DBD0] dark:border-[#342B4B] bg-white dark:bg-[#14111E] px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#6F44F7]"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#5C566E] dark:text-purple-200/80">
                  {activeLang.name} Voices ({availableVoices.length})
                </span>
                <button
                  type="button"
                  onClick={() => navigate('voices')}
                  className="text-xs font-semibold text-[#6E41F7] dark:text-purple-300 hover:underline"
                >
                  Open Voice Library →
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {availableVoices.map((voice) => {
                  const selected = voice.id === activeVoice.id;
                  return (
                    <button
                      key={voice.id}
                      type="button"
                      onClick={() => setSelectedVoiceId(voice.id)}
                      className={`text-left p-2.5 rounded-xl border transition-all ${
                        selected
                          ? 'bg-[#F3ECFF] dark:bg-[#2B204B] border-[#7448FA] text-[#1D1633] dark:text-white'
                          : 'bg-white dark:bg-[#14111E] border-[#EAE1D6] dark:border-[#2C2442] text-[#454054] dark:text-purple-100/80 hover:border-[#C2AEFB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{backgroundColor: voice.avatarColor}}
                          />
                          <span className="text-sm font-bold truncate">{voice.name}</span>
                        </div>
                        <span className="text-[10px] font-semibold text-[#6E41F7] dark:text-purple-300 shrink-0">
                          {voice.genderHint === 'male' ? 'Male' : 'Female'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6A637A] dark:text-purple-200/70 truncate mt-0.5">
                        {voice.accent}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-[#EAE1D5] dark:border-[#2A223E] text-xs text-[#645E75] dark:text-purple-200/75 space-y-1">
              <div className="font-semibold text-[#282336] dark:text-purple-100">
                Active: {activeVoice.name} ({activeVoice.genderHint === 'male' ? 'Male' : 'Female'}) · {activeLang.name}
              </div>
              <p>{activeVoice.tone}</p>
            </div>
          </div>
        </div>

        <InlineAudioPlayerCard scope="tts" />
      </main>

      <SiteFooter />
    </div>
  );
}

export function MultiLanguagePage({theme, onToggleTheme}: PageProps) {
  const {
    selectedVoiceId,
    setSelectedVoiceId,
    controls,
    setSelectedLanguage,
    setTtsText,
    generateSpeech,
    ttsLoading,
    pushHistoryItem,
    navigate,
  } = useStudio();

  const [inputText, setInputText] = useState(
    'Words connect people across every border when spoken with warmth and clarity.',
  );
  const [targetLang, setTargetLang] = useState('hi');
  const [tone, setTone] = useState<SpeakingStyle>('conversational');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{
    detectedLanguage: string;
    targetLanguage: string;
    targetLanguageName: string;
    bcp47: string;
    translatedText: string;
    transliteration: string;
    spokenReadyText: string;
    culturalNote: string;
    modelUsed?: string;
  } | null>(null);

  const availableVoices = useMemo(() => getVoicesForLanguage(targetLang), [targetLang]);
  const activeVoice = useMemo(
    () => availableVoices.find((v) => v.id === selectedVoiceId) || availableVoices[0],
    [availableVoices, selectedVoiceId],
  );

  const handleSelectTargetLang = (nextLang: string) => {
    setTargetLang(nextLang);
    setSelectedLanguage(nextLang);
  };

  const handleTranslate = async () => {
    const clean = inputText.trim();
    if (!clean) {
      setError('Enter text to translate.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await safeJsonFetch<{
        detectedLanguage: string;
        targetLanguage: string;
        targetLanguageName: string;
        bcp47: string;
        translatedText: string;
        transliteration: string;
        spokenReadyText: string;
        culturalNote: string;
        modelUsed?: string;
      }>('/api/studio/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'sonnixx-studio',
        },
        body: JSON.stringify({
          text: clean,
          targetLanguage: targetLang,
          tone,
        }),
      });
      if (!res.ok || !res.data) {
        throw new Error(res.error || 'Translation failed.');
      }
      const data = res.data;
      setResult(data);
      pushHistoryItem({
        id: `tr_${Date.now()}`,
        tool: 'translate',
        title: `${data.targetLanguageName}: ${clean.slice(0, 44)}${clean.length > 44 ? '...' : ''}`,
        inputText: clean,
        outputText: data.spokenReadyText || data.translatedText,
        language: targetLang,
        bcp47: data.bcp47 || 'en-US',
        voiceId: activeVoice.id,
        controls: {...controls},
        mode: 'openrouter-prosody',
        segments: [
          {
            text: data.spokenReadyText || data.translatedText,
            pauseAfterMs: 360,
            emphasis: 'normal',
          },
        ],
        createdAt: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="Multi-Language"
        titleLead="Speak across"
        titleAccent="14+ languages."
        subtitle="Translate and culturally adapt scripts into Hindi, English, Japanese, Korean, Spanish, and more with spoken pronunciation guides."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#6E41F7] dark:text-purple-300">
                Source Text
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Voice persona"
                  value={activeVoice.id}
                  onChange={(e) => setSelectedVoiceId(e.target.value)}
                  className="rounded-lg border border-[#E4DBD0] dark:border-[#342B4B] bg-white dark:bg-[#14111E] px-2.5 py-1.5 text-xs font-medium"
                >
                  {availableVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      Voice: {v.name} ({v.genderHint === 'male' ? 'Male' : 'Female'})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Speaking tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as SpeakingStyle)}
                  className="rounded-lg border border-[#E4DBD0] dark:border-[#342B4B] bg-white dark:bg-[#14111E] px-2.5 py-1.5 text-xs font-medium"
                >
                  {SPEAKING_STYLES.map((s) => (
                    <option key={s.id} value={s.id}>
                      Tone: {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value.slice(0, 4000))}
              rows={6}
              placeholder="Enter text to translate and localize for natural speech..."
              className="w-full bg-white dark:bg-[#14111E] rounded-xl border border-[#EAE1D5] dark:border-[#2E2644] p-4 resize-y text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6E41F7]"
            />

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#5C566E] dark:text-purple-200/80">
                Target Language
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const active = lang.code === targetLang;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleSelectTargetLang(lang.code)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#6E41F7] text-white'
                          : 'bg-[#EFE8DD] dark:bg-[#241E36] text-[#3B364A] dark:text-purple-100 hover:bg-[#E7DDF9] dark:hover:bg-[#32284C]'
                      }`}
                    >
                      {lang.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleTranslate}
                disabled={loading || !inputText.trim()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold bg-[#1B1A1F] dark:bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Languages className="w-4 h-4" />
                )}
                <span>{loading ? 'Translating...' : 'Translate & Adapt'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-5 flex flex-col justify-between shadow-sm min-h-[320px]">
            {error ? (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
                {error}
              </div>
            ) : result ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#645E75] dark:text-purple-200/75">
                  <span>
                    {result.detectedLanguage} →{' '}
                    <strong className="text-[#6E41F7] dark:text-purple-300">
                      {result.targetLanguageName}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard
                        .writeText(result.spokenReadyText || result.translatedText)
                        .catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                    className="inline-flex items-center gap-1 hover:text-[#18171C] dark:hover:text-white"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <p className="text-lg font-medium leading-relaxed text-[#18171C] dark:text-white">
                  {result.translatedText}
                </p>

                {result.transliteration && (
                  <div className="rounded-xl bg-[#F4EEFB] dark:bg-[#241D38] px-3.5 py-2.5 text-xs text-[#4C3F72] dark:text-purple-200">
                    <span className="font-semibold block mb-0.5">Pronunciation Guide</span>
                    <span>{result.transliteration}</span>
                  </div>
                )}

                {result.culturalNote && (
                  <p className="text-xs text-[#665F78] dark:text-purple-200/75">
                    {result.culturalNote}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10 text-[#736C85] dark:text-purple-200/65">
                <Globe className="w-10 h-10 mb-3 text-[#8C66FF]" />
                <p className="text-sm font-medium">
                  Select a target language and click Translate & Adapt to create spoken-ready localization.
                </p>
              </div>
            )}

            {result && (
              <div className="pt-4 mt-4 border-t border-[#EAE1D5] dark:border-[#2A223E] flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={ttsLoading}
                  onClick={() => {
                    const spokenVoice = pickVoiceForLanguage(result.targetLanguage, activeVoice.id).id;
                    setSelectedLanguage(result.targetLanguage);
                    setSelectedVoiceId(spokenVoice);
                    generateSpeech(
                      result.spokenReadyText || result.translatedText,
                      result.targetLanguage,
                      spokenVoice,
                      'translate',
                      {convertToLanguage: false},
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
                >
                  {ttsLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{ttsLoading ? 'Generating...' : 'Speak Translation'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLanguage(result.targetLanguage);
                    setTtsText(result.spokenReadyText || result.translatedText);
                    navigate('tts');
                  }}
                  className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E2DAD0] dark:border-[#342B4B] hover:bg-[#EFE8DD] dark:hover:bg-[#241E35] transition-colors whitespace-nowrap"
                >
                  Open in Text to Speech →
                </button>
              </div>
            )}
          </div>
        </div>

        <InlineAudioPlayerCard scope="translate" />
      </main>

      <SiteFooter />
    </div>
  );
}

export function ScriptWriterPage({theme, onToggleTheme}: PageProps) {
  const {
    selectedLanguage,
    setSelectedLanguage,
    selectedVoiceId,
    setSelectedVoiceId,
    controls,
    setTtsText,
    generateSpeech,
    ttsLoading,
    pushHistoryItem,
    navigate,
  } = useStudio();

  const [inputText, setInputText] = useState(
    'Our new audio studio product helps users write better scripts and turn them into natural speech with speed controls and multi language support.',
  );
  const [style, setStyle] = useState<SpeakingStyle>('podcast');
  const [task, setTask] = useState<RewriteTask>('rewrite');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{
    rewrittenScript: string;
    improvements: string[];
    wordCount: number;
    estimatedSeconds: number;
    modelUsed?: string;
  } | null>(null);

  const availableVoices = useMemo(
    () => getVoicesForLanguage(selectedLanguage),
    [selectedLanguage],
  );
  const activeVoice = useMemo(
    () => availableVoices.find((v) => v.id === selectedVoiceId) || availableVoices[0],
    [availableVoices, selectedVoiceId],
  );

  const handleRewrite = async () => {
    const clean = inputText.trim();
    if (!clean) {
      setError('Enter a draft or notes to refine.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await safeJsonFetch<{
        rewrittenScript: string;
        improvements: string[];
        wordCount: number;
        estimatedSeconds: number;
        modelUsed?: string;
      }>('/api/studio/rewrite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'sonnixx-studio',
        },
        body: JSON.stringify({
          text: clean,
          style,
          task,
          language: selectedLanguage,
        }),
      });
      if (!res.ok || !res.data) {
        throw new Error(res.error || 'Script rewriting failed.');
      }
      const data = res.data;
      setResult(data);
      const langObj =
        SUPPORTED_LANGUAGES.find((l) => l.code === selectedLanguage) || SUPPORTED_LANGUAGES[0];
      pushHistoryItem({
        id: `rw_${Date.now()}`,
        tool: 'rewrite',
        title: `Script (${style}): ${clean.slice(0, 40)}${clean.length > 40 ? '...' : ''}`,
        inputText: clean,
        outputText: data.rewrittenScript,
        language: selectedLanguage,
        bcp47: langObj.bcp47,
        voiceId: activeVoice.id,
        controls: {...controls},
        mode: 'openrouter-prosody',
        segments: [{text: data.rewrittenScript, pauseAfterMs: 360, emphasis: 'normal'}],
        createdAt: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Script rewriting failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="AI Script Writer"
        titleLead="Refine drafts into"
        titleAccent="spoken scripts."
        subtitle="Correct grammar, smooth stiff phrasing, and shape natural conversational cadence automatically."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    {id: 'rewrite', label: 'Rewrite Spoken'},
                    {id: 'correct', label: 'Fix Grammar'},
                    {id: 'summarize_speech', label: 'Shorten for Reel'},
                    {id: 'expand_script', label: 'Expand Script'},
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTask(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      task === item.id
                        ? 'bg-[#6E41F7] text-white'
                        : 'bg-[#EFE8DD] dark:bg-[#241E36] text-[#3B364A] dark:text-purple-100 hover:bg-[#E7DDF9]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Script language"
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="rounded-lg border border-[#E4DBD0] dark:border-[#342B4B] bg-white dark:bg-[#14111E] px-2.5 py-1.5 text-xs font-medium"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Voice persona"
                  value={activeVoice.id}
                  onChange={(e) => setSelectedVoiceId(e.target.value)}
                  className="rounded-lg border border-[#E4DBD0] dark:border-[#342B4B] bg-white dark:bg-[#14111E] px-2.5 py-1.5 text-xs font-medium"
                >
                  {availableVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      Voice: {v.name} ({v.genderHint === 'male' ? 'Male' : 'Female'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value.slice(0, 4000))}
              rows={6}
              placeholder="Paste rough notes, an email, or draft text to refine for voiceover..."
              className="w-full bg-white dark:bg-[#14111E] rounded-xl border border-[#EAE1D5] dark:border-[#2E2644] p-4 resize-y text-[15px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6E41F7]"
            />

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#5C566E] dark:text-purple-200/80">
                Speaking Style
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SPEAKING_STYLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyle(s.id)}
                    className={`text-left px-3 py-2 rounded-xl border text-xs transition-colors ${
                      style === s.id
                        ? 'bg-[#F3ECFF] dark:bg-[#2B204B] border-[#7448FA] font-semibold'
                        : 'bg-white dark:bg-[#14111E] border-[#EAE1D6] dark:border-[#2C2442]'
                    }`}
                  >
                    <div className="truncate">{s.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleRewrite}
                disabled={loading || !inputText.trim()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold bg-[#1B1A1F] dark:bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PenLine className="w-4 h-4" />
                )}
                <span>{loading ? 'Refining...' : 'Refine Script'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-5 flex flex-col justify-between shadow-sm min-h-[320px]">
            {error ? (
              <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 px-4 py-3 text-sm text-red-700 dark:text-red-200">
                {error}
              </div>
            ) : result ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#645E75] dark:text-purple-200/75 font-mono-tabular">
                  <span>
                    {result.wordCount} words · ~{result.estimatedSeconds}s spoken
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(result.rewrittenScript).catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                    className="inline-flex items-center gap-1 font-sans font-medium hover:text-[#18171C] dark:hover:text-white"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <p className="text-[15px] leading-relaxed whitespace-pre-line text-[#18171C] dark:text-white">
                  {result.rewrittenScript}
                </p>

                {result.improvements.length > 0 && (
                  <div className="rounded-xl bg-[#F4EEFB] dark:bg-[#241D38] p-3.5 space-y-1">
                    <span className="text-xs font-semibold text-[#663BF4] dark:text-purple-300 block">
                      Refinements Applied
                    </span>
                    <ul className="text-xs space-y-1 text-[#4A435E] dark:text-purple-100/80 list-disc pl-4">
                      {result.improvements.map((imp, i) => (
                        <li key={i}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10 text-[#736C85] dark:text-purple-200/65">
                <PenLine className="w-10 h-10 mb-3 text-[#8C66FF]" />
                <p className="text-sm font-medium">
                  Choose a writing style and click Refine Script to transform notes into natural spoken dialogue.
                </p>
              </div>
            )}

            {result && (
              <div className="pt-4 mt-4 border-t border-[#EAE1D5] dark:border-[#2A223E] flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={ttsLoading}
                  onClick={() =>
                    generateSpeech(
                      result.rewrittenScript,
                      selectedLanguage,
                      activeVoice.id,
                      'rewrite',
                      {convertToLanguage: false},
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#6E41F7] text-white hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
                >
                  {ttsLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{ttsLoading ? 'Generating...' : 'Speak Script'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTtsText(result.rewrittenScript);
                    navigate('tts');
                  }}
                  className="px-4 py-2 rounded-full text-xs font-semibold border border-[#E2DAD0] dark:border-[#342B4B] hover:bg-[#EFE8DD] dark:hover:bg-[#241E35] transition-colors whitespace-nowrap"
                >
                  Send to Text to Speech →
                </button>
              </div>
            )}
          </div>
        </div>

        <InlineAudioPlayerCard scope="rewrite" />
      </main>

      <SiteFooter />
    </div>
  );
}

export function VoiceLibraryPage({theme, onToggleTheme}: PageProps) {
  const {
    selectedLanguage,
    setSelectedLanguage,
    selectedVoiceId,
    setSelectedVoiceId,
    generateSpeech,
    navigate,
  } = useStudio();

  const [voiceFilterLang, setVoiceFilterLang] = useState<string>(selectedLanguage || 'all');
  const [voiceFilterGender, setVoiceFilterGender] = useState<'all' | 'female' | 'male'>('all');
  const [previewingId, setPreviewingId] = useState<string | null>(null);

  const filteredVoices = useMemo(() => {
    return VOICE_PERSONAS.filter((v) => {
      const langOk = voiceFilterLang === 'all' || v.languages.includes(voiceFilterLang);
      const genderOk = voiceFilterGender === 'all' || v.genderHint === voiceFilterGender;
      return langOk && genderOk;
    });
  }, [voiceFilterGender, voiceFilterLang]);

  const handlePreview = async (voiceId: string) => {
    const persona = VOICE_PERSONAS.find((v) => v.id === voiceId);
    if (!persona) return;
    const previewLang = persona.languages[0] || 'en';
    setSelectedLanguage(previewLang);
    setSelectedVoiceId(persona.id);

    setPreviewingId(persona.id);
    try {
      await generateSpeech(persona.sampleLine, previewLang, persona.id, 'voices', {
        convertToLanguage: false,
      });
    } finally {
      setPreviewingId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA]">
      <SubpageHero
        badge="Voice Library"
        titleLead="Explore diverse"
        titleAccent="speaking personas."
        subtitle="Audition native Male and Female vocal personas across all 14 supported languages."
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm font-medium text-[#5A546B] dark:text-purple-200/75">
            Showing {filteredVoices.length} studio voice personas
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter voices by type"
              value={voiceFilterGender}
              onChange={(e) => setVoiceFilterGender(e.target.value as 'all' | 'female' | 'male')}
              className="rounded-xl border border-[#E4DBD0] dark:border-[#342B4B] bg-[#FDFBF7] dark:bg-[#171324] px-3.5 py-2 text-xs font-semibold"
            >
              <option value="all">All Voice Types</option>
              <option value="female">Female Voices</option>
              <option value="male">Male Voices</option>
            </select>
            <select
              aria-label="Filter voices by language"
              value={voiceFilterLang}
              onChange={(e) => setVoiceFilterLang(e.target.value)}
              className="rounded-xl border border-[#E4DBD0] dark:border-[#342B4B] bg-[#FDFBF7] dark:bg-[#171324] px-3.5 py-2 text-xs font-semibold"
            >
              <option value="all">All Languages</option>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredVoices.map((voice) => {
            const selected = voice.id === selectedVoiceId;
            const isPreviewing = previewingId === voice.id;
            const langName =
              SUPPORTED_LANGUAGES.find((l) => l.code === voice.languages[0])?.name || 'English';
            return (
              <div
                key={voice.id}
                className={`rounded-[22px] p-5 border flex flex-col justify-between transition-all ${
                  selected
                    ? 'bg-[#F5EFFF] dark:bg-[#261D42] border-[#7448FA] shadow-md'
                    : 'bg-[#FDFBF7] dark:bg-[#171324] border-[#EAE1D5] dark:border-[#2C2442] hover:border-[#C5B1FA]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-display font-bold text-base shrink-0"
                        style={{backgroundColor: voice.avatarColor}}
                      >
                        {voice.name[0]}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-base font-display truncate">{voice.name}</h3>
                        <p className="text-xs text-[#686178] dark:text-purple-200/70 truncate">
                          {langName} · {voice.role}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#6E41F7] dark:text-purple-300 shrink-0">
                      {voice.genderHint === 'male' ? 'Male' : 'Female'}
                    </span>
                  </div>

                  <p className="text-xs text-[#4C475C] dark:text-purple-100/80 leading-relaxed">
                    {voice.tone} · {voice.accent}
                  </p>

                  <p className="text-xs italic text-[#6D6580] dark:text-purple-200/65 line-clamp-3">
                    "{voice.sampleLine}"
                  </p>

                  <div className="text-[11px] text-[#6B647C] dark:text-purple-200/70">
                    {voice.bestFor.join(' · ')}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-[#EAE1D5] dark:border-[#2D2543] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePreview(voice.id)}
                    disabled={isPreviewing}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold bg-[#EFE8DD] dark:bg-[#27203B] hover:bg-[#E7DDF9] dark:hover:bg-[#342A50] transition-colors whitespace-nowrap"
                  >
                    {isPreviewing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLanguage(voice.languages[0] || 'en');
                      setSelectedVoiceId(voice.id);
                      navigate('tts');
                    }}
                    className={`flex-1 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#6E41F7] text-white'
                        : 'bg-[#1B1A1F] dark:bg-[#6E41F7]/85 text-white hover:opacity-90'
                    }`}
                  >
                    {selected ? 'Selected' : 'Use Voice'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <InlineAudioPlayerCard scope="voices" />
      </main>

      <SiteFooter />
    </div>
  );
}
