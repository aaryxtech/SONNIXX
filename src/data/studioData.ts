import type {InfoPageKey, LanguageOption, SpeakingStyle, VoicePersona} from '../types/studio';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    bcp47: 'en-US',
    samplePhrase: 'Welcome to Sonnixx, where every word finds a natural voice.',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    bcp47: 'hi-IN',
    samplePhrase: 'सोन्निक्स में आपका स्वागत है, जहाँ हर शब्द को स्वाभाविक आवाज़ मिलती है।',
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    bcp47: 'ja-JP',
    samplePhrase: 'ソンニックスへようこそ。すべての言葉に自然な声を届けます。',
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    bcp47: 'ko-KR',
    samplePhrase: '손닉스에 오신 것을 환영합니다. 모든 단어에 자연스러운 목소리를 담습니다.',
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    bcp47: 'es-ES',
    samplePhrase: 'Bienvenido a Sonnixx, donde cada palabra cobra una voz natural.',
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    bcp47: 'fr-FR',
    samplePhrase: 'Bienvenue sur Sonnixx, où chaque mot trouve une voix naturelle.',
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    bcp47: 'de-DE',
    samplePhrase: 'Willkommen bei Sonnixx, wo jedes Wort eine natürliche Stimme erhält.',
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    bcp47: 'pt-BR',
    samplePhrase: 'Bem-vindo ao Sonnixx, onde cada palavra ganha uma voz natural.',
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    bcp47: 'ar-SA',
    samplePhrase: 'مرحباً بكم في سونيكس، حيث تجد كل كلمة صوتاً طبيعياً.',
  },
  {
    code: 'zh',
    name: 'Mandarin',
    nativeName: '中文',
    bcp47: 'zh-CN',
    samplePhrase: '欢迎来到 Sonnixx，让每一个文字都拥有自然的声音。',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    bcp47: 'ta-IN',
    samplePhrase: 'சோன்னிக்ஸிற்கு வரவேற்கிறோம், ஒவ்வொரு வார்த்தைக்கும் இயல்பான குரல்.',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    bcp47: 'te-IN',
    samplePhrase: 'సోన్నిక్స్‌కు స్వాగతం, ప్రతి పదానికి సహజమైన స్వరం.',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    bcp47: 'bn-IN',
    samplePhrase: 'সন্নিক্সে স্বাগতম, যেখানে প্রতিটি শব্দ পায় স্বাভাবিক কণ্ঠস্বর।',
  },
  {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    bcp47: 'it-IT',
    samplePhrase: 'Benvenuto su Sonnixx, dove ogni parola trova una voce naturale.',
  },
];

export const VOICE_PERSONAS: VoicePersona[] = [
  {
    id: 'aria',
    name: 'Aria',
    role: 'Studio Narrator',
    accent: 'Neutral Warm',
    tone: 'Clear & Expressive',
    bestFor: ['Product Demos', 'Explainers', 'Audiobooks'],
    languages: ['en', 'es', 'fr'],
    sampleLine:
      'Words carry emotion when the pacing breathes. Let us shape your script into clear, lifelike speech.',
    defaultPitch: 1.04,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#6E41F7',
  },
  {
    id: 'marcus',
    name: 'Marcus',
    role: 'Podcast Host',
    accent: 'Deep Studio',
    tone: 'Grounded & Resonant',
    bestFor: ['Podcasts', 'Documentaries', 'Tech Briefings'],
    languages: ['en', 'de'],
    sampleLine:
      'Welcome back to the studio. Today we are breaking down how natural cadence transforms written ideas.',
    defaultPitch: 0.86,
    defaultRate: 0.97,
    genderHint: 'male',
    avatarColor: '#4B36B8',
  },
  {
    id: 'kaori',
    name: 'Kaori',
    role: 'Multilingual Presenter',
    accent: 'Tokyo / Global',
    tone: 'Bright & Crisp',
    bestFor: ['Tutorials', 'Japanese & Korean', 'App Walkthroughs'],
    languages: ['ja', 'ko', 'en'],
    sampleLine:
      'From Tokyo to Seoul to New York, your message sounds effortless across every language.',
    defaultPitch: 1.12,
    defaultRate: 1.02,
    genderHint: 'female',
    avatarColor: '#8B5CF6',
  },
  {
    id: 'arjun',
    name: 'Arjun',
    role: 'Bilingual Storyteller',
    accent: 'Indian English / Hindi',
    tone: 'Calm & Assured',
    bestFor: ['Hindi & English', 'Courses', 'Narration'],
    languages: ['hi', 'en', 'ta', 'bn'],
    sampleLine:
      'Great storytelling connects cultures. Whether in Hindi or English, clarity always comes first.',
    defaultPitch: 0.92,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#5B3DF5',
  },
  {
    id: 'sofia',
    name: 'Sofia',
    role: 'Creative Storyteller',
    accent: 'Mediterranean Warm',
    tone: 'Melodic & Inviting',
    bestFor: ['Brand Stories', 'Travel', 'Spanish & Italian'],
    languages: ['es', 'it', 'pt', 'en'],
    sampleLine:
      'Every pause adds texture to the story, giving your listeners room to imagine the scene.',
    defaultPitch: 1.06,
    defaultRate: 0.99,
    genderHint: 'female',
    avatarColor: '#7C4DFF',
  },
  {
    id: 'minho',
    name: 'Min-ho',
    role: 'Documentary Voice',
    accent: 'Seoul / Crisp',
    tone: 'Focused & Modern',
    bestFor: ['Korean', 'News Briefs', 'Product Launches'],
    languages: ['ko', 'en', 'ja'],
    sampleLine:
      'Precision matters in modern audio. Every sentence lands cleanly with balanced rhythm.',
    defaultPitch: 0.94,
    defaultRate: 1.01,
    genderHint: 'male',
    avatarColor: '#4F46E5',
  },
  {
    id: 'elena',
    name: 'Elena',
    role: 'Mindful Guide',
    accent: 'Soft European',
    tone: 'Soothing & Poised',
    bestFor: ['E-Learning', 'Wellness', 'French & German'],
    languages: ['fr', 'de', 'en'],
    sampleLine:
      'Take a slow breath before the next line. Gentle pacing helps complex ideas feel simple.',
    defaultPitch: 1.0,
    defaultRate: 0.92,
    genderHint: 'female',
    avatarColor: '#9333EA',
  },
  {
    id: 'devon',
    name: 'Devon',
    role: 'Creator & Short-Form',
    accent: 'Upbeat Studio',
    tone: 'Energetic & Friendly',
    bestFor: ['Reels', 'YouTube Intros', 'Ads'],
    languages: ['en', 'es'],
    sampleLine:
      'Ready to turn rough notes into a crisp voiceover in seconds? Let us hit record.',
    defaultPitch: 1.0,
    defaultRate: 1.08,
    genderHint: 'male',
    avatarColor: '#6366F1',
  },
];

export const SPEAKING_STYLES: Array<{id: SpeakingStyle; label: string; hint: string}> = [
  {id: 'conversational', label: 'Conversational', hint: 'Natural everyday speech'},
  {id: 'podcast', label: 'Podcast Host', hint: 'Warm, engaging & rhythmic'},
  {id: 'storyteller', label: 'Storyteller', hint: 'Expressive dramatic pacing'},
  {id: 'professional', label: 'Executive', hint: 'Crisp & authoritative'},
  {id: 'energetic', label: 'Upbeat Creator', hint: 'Fast-paced & lively'},
  {id: 'calm', label: 'Calm Guide', hint: 'Gentle, unhurried breath'},
];

export const QUICK_SAMPLE_PROMPTS = [
  {
    label: 'Product Launch',
    text: 'Meet Sonnixx — a complete AI voice studio built to help creators translate, refine, and voice every story without barriers.',
  },
  {
    label: 'Podcast Intro',
    text: 'Welcome back, everyone. Today we are exploring how thoughtful pacing and natural pauses turn simple scripts into unforgettable audio.',
  },
  {
    label: 'Multilingual Greeting',
    text: 'Great ideas belong to every language. Write once, adapt naturally across borders, and hear your message come alive.',
  },
];

export const INFO_PAGES: Record<
  InfoPageKey,
  {title: string; subtitle: string; sections: Array<{heading: string; body: string}>}
> = {
  about: {
    title: 'About SONNIXX',
    subtitle: 'Give Every Word a Voice.',
    sections: [
      {
        heading: 'Our Mission',
        body: 'SONNIXX is an AI voice studio crafted to remove barriers between written ideas and natural spoken expression. Whether you are localizing lessons across Hindi, Japanese, Korean, and English, polishing a rough draft into spoken prose, or exporting clean audio for a project, everything lives in one calm workspace.',
      },
      {
        heading: 'Privacy-First Local Workspace',
        body: 'SONNIXX requires no user account or login. Your scripts, translations, and generated audio history stay directly inside your browser local storage, while AI requests are routed securely through our server proxy so API credentials are never exposed to the browser.',
      },
    ],
  },
  blog: {
    title: 'SONNIXX Journal',
    subtitle: 'Notes on spoken scriptwriting, multilingual clarity, and audio craft.',
    sections: [
      {
        heading: 'Why Written Text Sounds Stiff Aloud',
        body: 'Sentences written for silent reading often stack long clauses that run out of breath when spoken. Using shorter phrases, strategic commas, and conversational contractions instantly makes AI voices feel warmer and more human.',
      },
      {
        heading: 'Designing Pauses for Comprehension',
        body: 'Listeners need 300–500 milliseconds after a key idea to absorb meaning. Adjusting Speech Controls pause depth lets you match fast creator reels or unhurried documentary narration.',
      },
      {
        heading: 'Speaking Across 14+ Languages',
        body: 'Direct word-for-word translation rarely sounds natural aloud. SONNIXX Multi-Language adapts idioms and sentence cadence into spoken-ready phrasing with pronunciation guides.',
      },
    ],
  },
  help: {
    title: 'Help Center',
    subtitle: 'Quick guide to getting studio-quality speech from every tool.',
    sections: [
      {
        heading: '1. Text to Speech & Audio Export',
        body: 'Type or paste up to 4,000 characters, pick a voice persona and language, tune speed/pitch/pauses, and click Generate Speech. Once ready, use the waveform player to preview and export directly in WAV or MP3.',
      },
      {
        heading: '2. AI Script Writer',
        body: 'Paste rough notes or stiff copy into AI Script Writer to rewrite for spoken delivery, fix grammar, condense for short reels, or expand into a full monologue—then send straight to Text to Speech in one click.',
      },
      {
        heading: '3. Local History Storage',
        body: 'Every creation is automatically saved to your browser localStorage with zero account required. You can replay, reload into the editor, export, or delete items anytime from the History tab.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'No login. No tracking cookies. Local-first history.',
    sections: [
      {
        heading: 'Zero Account & Local Storage',
        body: 'SONNIXX does not require sign-up or store personal profiles in external databases. Your voice history, theme preference, and speech control settings remain solely in your browser localStorage and can be cleared at any time.',
      },
      {
        heading: 'Server-Side API Security',
        body: 'All OpenRouter AI requests pass through secure server-side endpoints. API keys are kept strictly in server environment variables and are never transmitted to or stored in client browsers.',
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'Guidelines for responsible creative audio generation.',
    sections: [
      {
        heading: 'Creative Use',
        body: 'You are responsible for ensuring you have rights to the scripts you transform and translate in SONNIXX. Do not use generated voices to impersonate real individuals without consent or create deceptive content.',
      },
      {
        heading: 'Service Availability',
        body: 'AI script rewriting, translation, and speech synthesis depend on configured server API availability and your browser audio capabilities. Exported WAV and MP3 files can be used freely in your creative workflows.',
      },
    ],
  },
};
