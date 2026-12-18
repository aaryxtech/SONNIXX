import React, {useEffect, useState} from 'react';
import {
  ArrowRight,
  Clock,
  Download,
  Play,
  PlayCircle,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {SiteFooter, SiteHeader} from './components/PageShell';
import {
  MultiLanguageIcon,
  PixelHeadphones,
  PixelSparkle,
  ScriptWriterIcon,
  SleepingPixelCat,
  TextToSpeechIcon,
  VoiceLibraryIcon,
} from './components/PixelArt';
import {StudioProvider, useStudio} from './context/StudioContext';
import {
  AudioExportPage,
  AudioPlayerPage,
  HistoryPage,
  InfoSubPage,
  SpeechControlsPage,
} from './pages/FeaturePages';
import {
  MultiLanguagePage,
  ScriptWriterPage,
  TextToSpeechPage,
  VoiceLibraryPage,
} from './pages/ToolPages';
import type {PageRoute} from './types/studio';
import {loadThemePreference, saveThemePreference} from './utils/storage';

function HomePage({
  theme,
  onToggleTheme,
}: {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}) {
  const {navigate} = useStudio();

  const scrollToTools = () => {
    const el = document.getElementById('tools');
    if (el) {
      el.scrollIntoView({behavior: 'smooth'});
    }
  };

  const toolCards: Array<{
    route: PageRoute;
    title: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      route: 'tts',
      title: 'Text to Speech',
      description: 'Convert your written text into lifelike natural human voices.',
      icon: <TextToSpeechIcon className="w-12 h-12 shrink-0" />,
    },
    {
      route: 'translate',
      title: 'Multi-Language',
      description: 'Speak in Hindi, English, Japanese, Korean, and many more.',
      icon: <MultiLanguageIcon className="w-12 h-12 shrink-0" />,
    },
    {
      route: 'rewrite',
      title: 'AI Script Writer',
      description: 'Rewrite and refine text into natural, spoken conversational style.',
      icon: <ScriptWriterIcon className="w-12 h-12 shrink-0" />,
    },
    {
      route: 'voices',
      title: 'Voice Library',
      description: 'Explore a rich variety of diverse voices and speaking personas.',
      icon: <VoiceLibraryIcon className="w-12 h-12 shrink-0" />,
    },
  ];

  const whyFeatures: Array<{
    title: string;
    description: string;
    icon: React.ReactNode;
    route: PageRoute;
  }> = [
    {
      title: 'Speech Controls',
      description: 'Adjust speed, pitch, and natural pauses',
      icon: <SlidersHorizontal className="w-4 h-4 text-[#6B3EF7] dark:text-purple-300" />,
      route: 'controls',
    },
    {
      title: 'Audio Player',
      description: 'Play, pause, and seek audio seamlessly',
      icon: <PlayCircle className="w-4 h-4 text-[#6B3EF7] dark:text-purple-300" />,
      route: 'player',
    },
    {
      title: 'Audio Export',
      description: 'Download in MP3 or WAV high-quality formats',
      icon: <Download className="w-4 h-4 text-[#6B3EF7] dark:text-purple-300" />,
      route: 'export',
    },
    {
      title: 'History',
      description: 'Access and manage previously generated audio',
      icon: <Clock className="w-4 h-4 text-[#6B3EF7] dark:text-purple-300" />,
      route: 'history',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] dark:bg-[#0E0C15] text-[#18171C] dark:text-[#F4F1FA] transition-colors duration-200">
      {/* HERO WRAPPER */}
      <div
        id="home"
        className="relative overflow-hidden border-b border-[#EFE8DC] dark:border-[#241D36]"
      >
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

        <div
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 opacity-60 dark:opacity-35"
          aria-hidden="true"
        >
          <div className="max-w-6xl mx-auto px-6 relative h-full">
            <div className="absolute bottom-0 left-0 w-16 h-4 bg-[#A788FA]/35" />
            <div className="absolute bottom-4 left-12 w-8 h-4 bg-[#C4AEFC]/40" />
            <div className="absolute bottom-0 left-32 w-24 h-3 bg-[#D7C6FD]/45" />
            <div className="absolute bottom-2 left-56 w-10 h-3 bg-[#E3D7FE]/45" />
          </div>
        </div>

        <SiteHeader theme={theme} onToggleTheme={onToggleTheme} />

        {/* HERO CONTENT */}
        <section className="relative z-10 max-w-6xl mx-auto px-6 pt-8 pb-20 sm:pt-12 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFE7FC]/90 dark:bg-[#271F42] border border-[#E0D1FA] dark:border-[#3F3169] text-[#693CF7] dark:text-purple-300 text-xs font-semibold">
                <span className="flex items-center gap-[2px]" aria-hidden="true">
                  <span className="w-[2px] h-2 bg-current rounded-full" />
                  <span className="w-[2px] h-3.5 bg-current rounded-full" />
                  <span className="w-[2px] h-2.5 bg-current rounded-full" />
                  <span className="w-[2px] h-3 bg-current rounded-full" />
                </span>
                <span>AI Voice Studio</span>
              </div>

              <h1 className="font-display font-extrabold text-[44px] sm:text-[56px] lg:text-[62px] leading-[1.04] tracking-tight text-balance">
                <span className="block text-[#17161B] dark:text-white">Words without</span>
                <span className="block text-[#6A3DF7] dark:text-[#9673FF]">barriers.</span>
              </h1>

              <p className="text-[17px] sm:text-[18px] leading-[1.55] text-[#4B4659] dark:text-purple-100/80 max-w-[440px]">
                A smarter way to translate, correct, rewrite and turn text into natural speech.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('tts')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1B1A1F] dark:bg-[#6E41F7] text-white text-sm font-semibold shadow-sm hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <span>Start Creating</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={scrollToTools}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/95 dark:bg-[#1E1930] border border-[#E5DDD2] dark:border-[#342B4B] text-[#1D1C22] dark:text-white text-sm font-semibold shadow-sm hover:border-[#BFA7FA] transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Explore Tools</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <PixelHeadphones className="w-full max-w-[400px]" />
            </div>
          </div>

          <div className="absolute bottom-0 left-6 sm:left-10">
            <SleepingPixelCat className="w-28 h-14 sm:w-32 sm:h-16" />
          </div>
        </section>
      </div>

      {/* CHOOSE YOUR TOOL SECTION */}
      <section id="tools" className="relative py-14 sm:py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-7">
            <div className="flex items-center gap-3">
              <span
                className="w-3 h-3 rounded-[2px] bg-[#6E41F7] inline-block shrink-0"
                aria-hidden="true"
              />
              <h2 className="font-display font-extrabold text-2xl sm:text-[28px] tracking-tight text-[#17161B] dark:text-white">
                Choose your tool
              </h2>
            </div>
            <p className="text-sm font-medium text-[#5A5568] dark:text-purple-200/75">
              Powerful tools. One place.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {toolCards.map((card) => (
              <button
                key={card.route}
                type="button"
                onClick={() => navigate(card.route)}
                className="group text-left rounded-[22px] bg-[#FDFBF7] dark:bg-[#171324] border border-[#EAE1D5] dark:border-[#2C2442] p-6 sm:p-7 shadow-[0_6px_24px_-10px_rgba(30,20,60,0.07)] hover:border-[#C0A9FA] dark:hover:border-[#6E41F7] hover:shadow-[0_14px_34px_-12px_rgba(110,65,247,0.18)] transition-all duration-200 flex items-start gap-5"
              >
                <div className="pt-1 transition-transform duration-200 group-hover:scale-105">
                  {card.icon}
                </div>
                <div className="space-y-2 min-w-0">
                  <h3 className="font-display font-bold text-lg sm:text-[19px] text-[#17161B] dark:text-white">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#575166] dark:text-purple-100/75">
                    {card.description}
                  </p>
                  <div className="pt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#18171C] dark:text-purple-300 group-hover:text-[#6E41F7] transition-colors">
                    <span>Open tool</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* WHY SONNIXX FEATURE SHOWCASE */}
      <section className="pb-16 sm:pb-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="relative rounded-[28px] bg-gradient-to-br from-[#F4EEFB] via-[#F5EFFB] to-[#F8F2FA] dark:from-[#1A1529] dark:via-[#1C172D] dark:to-[#201A34] border border-[#E6DBF5] dark:border-[#31284D] p-7 sm:p-10 shadow-sm overflow-hidden">
            <PixelSparkle
              className="w-7 h-7 absolute top-5 right-6 opacity-90 pointer-events-none"
              color="#6E41F7"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-5 space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAE0FA] dark:bg-[#2C234B] text-[#693CF7] dark:text-purple-300 text-xs font-semibold">
                  <Sparkles className="w-3 h-3" />
                  <span>Why Sonnixx?</span>
                </div>

                <h2 className="font-display font-extrabold text-3xl sm:text-[34px] leading-[1.12] tracking-tight text-[#17161B] dark:text-white text-balance">
                  More than just a voice tool.
                </h2>

                <p className="text-[15px] leading-relaxed text-[#575166] dark:text-purple-100/80 max-w-sm">
                  A complete AI voice studio to create, edit and share speech effortlessly.
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('about')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1B1A1F] dark:bg-[#6E41F7] text-white text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    <span>Learn More</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 lg:border-l lg:border-[#E4D8F2] dark:lg:border-[#32294F] lg:pl-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
                  {whyFeatures.map((feat) => (
                    <button
                      key={feat.title}
                      type="button"
                      onClick={() => navigate(feat.route)}
                      className="text-left group space-y-2 rounded-xl p-2 -m-2 hover:bg-white/60 dark:hover:bg-[#282040]/60 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#EAE1FA] dark:bg-[#2B2147] flex items-center justify-center">
                        {feat.icon}
                      </div>
                      <h3 className="font-display font-bold text-[15px] text-[#17161B] dark:text-white group-hover:text-[#6E41F7] dark:group-hover:text-purple-300 transition-colors">
                        {feat.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] leading-relaxed text-[#5B546B] dark:text-purple-100/75">
                        {feat.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function AppRouter() {
  const {route} = useStudio();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  switch (route) {
    case 'tts':
      return <TextToSpeechPage theme={theme} onToggleTheme={toggleTheme} />;
    case 'translate':
      return <MultiLanguagePage theme={theme} onToggleTheme={toggleTheme} />;
    case 'rewrite':
      return <ScriptWriterPage theme={theme} onToggleTheme={toggleTheme} />;
    case 'voices':
      return <VoiceLibraryPage theme={theme} onToggleTheme={toggleTheme} />;
    case 'controls':
      return <SpeechControlsPage theme={theme} onToggleTheme={toggleTheme} />;
    case 'player':
      return <AudioPlayerPage theme={theme} onToggleTheme={toggleTheme} />;
    case 'export':
      return <AudioExportPage theme={theme} onToggleTheme={toggleTheme} />;
    case 'history':
      return <HistoryPage theme={theme} onToggleTheme={toggleTheme} />;
    case 'about':
    case 'blog':
    case 'help':
    case 'privacy':
    case 'terms':
      return <InfoSubPage pageKey={route} theme={theme} onToggleTheme={toggleTheme} />;
    case 'home':
    default:
      return <HomePage theme={theme} onToggleTheme={toggleTheme} />;
  }
}

export default function App() {
  return (
    <StudioProvider>
      <AppRouter />
    </StudioProvider>
  );
}
