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
  // English (en)
  {
    id: 'aria',
    name: 'Aria',
    role: 'Studio Narrator',
    accent: 'US Warm',
    tone: 'Clear & Expressive',
    bestFor: ['Product Demos', 'Explainers', 'Audiobooks'],
    languages: ['en'],
    sampleLine:
      'Words carry emotion when the pacing breathes. Let us shape your script into clear, lifelike speech.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#6E41F7',
  },
  {
    id: 'marcus',
    name: 'Marcus',
    role: 'Podcast Host',
    accent: 'US Deep Studio',
    tone: 'Grounded & Resonant',
    bestFor: ['Podcasts', 'Documentaries', 'Tech Briefings'],
    languages: ['en'],
    sampleLine:
      'Welcome back to the studio. Today we are breaking down how natural cadence transforms written ideas.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#4B36B8',
  },
  {
    id: 'neerja',
    name: 'Neerja',
    role: 'Expressive Educator',
    accent: 'Indian English',
    tone: 'Warm & Articulate',
    bestFor: ['Tutorials', 'Courses', 'Presentations'],
    languages: ['en'],
    sampleLine:
      'Clear delivery turns complex lessons into effortless conversations listeners actually enjoy.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#8B5CF6',
  },
  {
    id: 'arjun',
    name: 'Arjun',
    role: 'Conversational Host',
    accent: 'Indian English',
    tone: 'Calm & Assured',
    bestFor: ['Courses', 'Interviews', 'Narration'],
    languages: ['en'],
    sampleLine:
      'Great storytelling connects people everywhere. Clarity and natural warmth always come first.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#5B3DF5',
  },
  {
    id: 'sofia',
    name: 'Sofia',
    role: 'Creative Storyteller',
    accent: 'US Soft Studio',
    tone: 'Melodic & Inviting',
    bestFor: ['Brand Stories', 'Wellness', 'Narration'],
    languages: ['en'],
    sampleLine:
      'Every pause adds texture to the story, giving your listeners room to imagine the scene.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'female',
    avatarColor: '#7C4DFF',
  },
  {
    id: 'devon',
    name: 'Devon',
    role: 'Creator & Short-Form',
    accent: 'US Crisp Studio',
    tone: 'Energetic & Friendly',
    bestFor: ['Reels', 'YouTube Intros', 'Ads'],
    languages: ['en'],
    sampleLine:
      'Ready to turn rough notes into a crisp voiceover in seconds? Let us hit record.',
    defaultPitch: 1.0,
    defaultRate: 1.04,
    genderHint: 'male',
    avatarColor: '#6366F1',
  },

  // Hindi (hi)
  {
    id: 'hi_swara',
    name: 'Swara',
    role: 'Hindi Studio Narrator',
    accent: 'Hindi Native',
    tone: 'Warm & Expressive',
    bestFor: ['Stories', 'Explainers', 'Courses'],
    languages: ['hi'],
    sampleLine:
      'सोन्निक्स में आपका स्वागत है। सही लय और सहज विराम के साथ हर शब्द जीवंत हो उठता है।',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#6E41F7',
  },
  {
    id: 'hi_madhur',
    name: 'Madhur',
    role: 'Hindi Podcast Host',
    accent: 'Hindi Native',
    tone: 'Calm & Resonant',
    bestFor: ['Podcasts', 'News', 'Documentaries'],
    languages: ['hi'],
    sampleLine:
      'नमस्ते दोस्तों, आज हम देखेंगे कि प्राकृतिक आवाज़ कैसे किसी भी स्क्रिप्ट को प्रभावशाली बनाती है।',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#4B36B8',
  },

  // Japanese (ja)
  {
    id: 'ja_nanami',
    name: 'Nanami',
    role: 'Japanese Presenter',
    accent: 'Tokyo Native',
    tone: 'Bright & Natural',
    bestFor: ['Walkthroughs', 'Narration', 'Brand Stories'],
    languages: ['ja'],
    sampleLine:
      'ソンニックスへようこそ。自然な間と美しい発音で、すべての言葉に命を吹き込みます。',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#8B5CF6',
  },
  {
    id: 'ja_keita',
    name: 'Keita',
    role: 'Japanese Documentary',
    accent: 'Tokyo Native',
    tone: 'Crisp & Assured',
    bestFor: ['Documentaries', 'Tech Briefs', 'Podcasts'],
    languages: ['ja'],
    sampleLine:
      '現代の音声制作では、正確なリズムと自然な抑揚が聞き手の心をつかみます。',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'male',
    avatarColor: '#4F46E5',
  },

  // Korean (ko)
  {
    id: 'ko_sunhi',
    name: 'Sun-Hi',
    role: 'Korean Studio Voice',
    accent: 'Seoul Native',
    tone: 'Clear & Melodic',
    bestFor: ['E-Learning', 'Audiobooks', 'Explainers'],
    languages: ['ko'],
    sampleLine:
      '손닉스에 오신 것을 환영합니다. 자연스러운 호흡과 따뜻한 톤으로 이야기를 전합니다.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#7C4DFF',
  },
  {
    id: 'ko_injoon',
    name: 'In-Joon',
    role: 'Korean News & Host',
    accent: 'Seoul Native',
    tone: 'Focused & Deep',
    bestFor: ['Podcasts', 'Briefings', 'Documentaries'],
    languages: ['ko'],
    sampleLine:
      '모든 문장이 또렷하고 자연스럽게 전달될 때 비로소 메시지가 완성됩니다.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'male',
    avatarColor: '#4B36B8',
  },

  // Spanish (es)
  {
    id: 'es_elvira',
    name: 'Elvira',
    role: 'Spanish Narrator',
    accent: 'Spain Native',
    tone: 'Poised & Expressive',
    bestFor: ['Audiobooks', 'Brand Stories', 'Tutorials'],
    languages: ['es'],
    sampleLine:
      'Bienvenido a Sonnixx, donde cada pausa y cada palabra cobran vida con total naturalidad.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#6E41F7',
  },
  {
    id: 'es_alvaro',
    name: 'Alvaro',
    role: 'Spanish Podcast Host',
    accent: 'Spain Native',
    tone: 'Grounded & Clear',
    bestFor: ['Podcasts', 'Documentaries', 'Explainers'],
    languages: ['es'],
    sampleLine:
      'Hoy exploramos cómo un ritmo humano y pausado transforma cualquier guion escrito.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'male',
    avatarColor: '#4F46E5',
  },
  {
    id: 'es_dalia',
    name: 'Dalia',
    role: 'Latin Studio Voice',
    accent: 'Mexico Native',
    tone: 'Warm & Engaging',
    bestFor: ['Creator Reels', 'Courses', 'Ads'],
    languages: ['es'],
    sampleLine:
      'Convierte tus ideas en una narración cercana, fluida y lista para compartir.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#9333EA',
  },
  {
    id: 'es_jorge',
    name: 'Jorge',
    role: 'Latin Presenter',
    accent: 'Mexico Native',
    tone: 'Friendly & Confident',
    bestFor: ['YouTube Intros', 'Briefings', 'Stories'],
    languages: ['es'],
    sampleLine:
      'Con la entonación adecuada, cada mensaje conecta al instante con tu audiencia.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'male',
    avatarColor: '#6366F1',
  },

  // French (fr)
  {
    id: 'fr_yvette',
    name: 'Yvette',
    role: 'French Narrator',
    accent: 'Paris Native',
    tone: 'Soothing & Poised',
    bestFor: ['Audiobooks', 'Wellness', 'Culture'],
    languages: ['fr'],
    sampleLine:
      'Bienvenue sur Sonnixx, où chaque phrase trouve son souffle et une voix naturelle.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'female',
    avatarColor: '#8B5CF6',
  },
  {
    id: 'fr_yves',
    name: 'Yves',
    role: 'French Studio Host',
    accent: 'Paris Native',
    tone: 'Warm & Articulate',
    bestFor: ['Podcasts', 'Documentaries', 'Explainers'],
    languages: ['fr'],
    sampleLine:
      'Une diction claire et des pauses justes donnent toute sa force à votre récit.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'male',
    avatarColor: '#4B36B8',
  },

  // German (de)
  {
    id: 'de_tanja',
    name: 'Tanja',
    role: 'German Narrator',
    accent: 'Berlin Native',
    tone: 'Clear & Composed',
    bestFor: ['E-Learning', 'Product Demos', 'Guides'],
    languages: ['de'],
    sampleLine:
      'Willkommen bei Sonnixx, wo jedes Wort eine klare und natürliche Stimme erhält.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'female',
    avatarColor: '#7C4DFF',
  },
  {
    id: 'de_christoph',
    name: 'Christoph',
    role: 'German Documentary',
    accent: 'Berlin Native',
    tone: 'Deep & Authoritative',
    bestFor: ['Documentaries', 'Podcasts', 'Briefings'],
    languages: ['de'],
    sampleLine:
      'Präzise Betonung und ruhige Pausen lassen komplexe Themen mühelos wirken.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#4F46E5',
  },

  // Portuguese (pt)
  {
    id: 'pt_francisca',
    name: 'Francisca',
    role: 'Portuguese Presenter',
    accent: 'Brazil Native',
    tone: 'Melodic & Inviting',
    bestFor: ['Brand Stories', 'Courses', 'Explainers'],
    languages: ['pt'],
    sampleLine:
      'Bem-vindo ao Sonnixx, onde cada palavra ganha ritmo natural e expressão autêntica.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#6E41F7',
  },
  {
    id: 'pt_antonio',
    name: 'Antonio',
    role: 'Portuguese Studio Host',
    accent: 'Brazil Native',
    tone: 'Warm & Assured',
    bestFor: ['Podcasts', 'Narration', 'Tech Briefs'],
    languages: ['pt'],
    sampleLine:
      'Transforme roteiros escritos em áudio envolvente com apenas alguns cliques.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'male',
    avatarColor: '#5B3DF5',
  },

  // Arabic (ar)
  {
    id: 'ar_zariyah',
    name: 'Zariyah',
    role: 'Arabic Narrator',
    accent: 'Modern Standard',
    tone: 'Poised & Expressive',
    bestFor: ['Stories', 'Educational', 'Broadcast'],
    languages: ['ar'],
    sampleLine:
      'مرحباً بكم في سونيكس، حيث تنبض كل كلمة بإلقاء عربي واضح وصوت طبيعي دافئ.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'female',
    avatarColor: '#9333EA',
  },
  {
    id: 'ar_hamed',
    name: 'Hamed',
    role: 'Arabic Studio Host',
    accent: 'Modern Standard',
    tone: 'Deep & Resonant',
    bestFor: ['Documentaries', 'Podcasts', 'News'],
    languages: ['ar'],
    sampleLine:
      'الإيقاع المتوازن والوقفة الطبيعية يمنحان النص المكتوب حضوراً صوتياً مميزاً.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#4B36B8',
  },

  // Mandarin (zh)
  {
    id: 'zh_xiaoxiao',
    name: 'Xiaoxiao',
    role: 'Mandarin Narrator',
    accent: 'Beijing Native',
    tone: 'Warm & Versatile',
    bestFor: ['Audiobooks', 'Explainers', 'Courses'],
    languages: ['zh'],
    sampleLine:
      '欢迎来到 Sonnixx，自然流畅的节奏让每一段文字都拥有真实动人的声音。',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#6E41F7',
  },
  {
    id: 'zh_yunxi',
    name: 'Yunxi',
    role: 'Mandarin Studio Host',
    accent: 'Beijing Native',
    tone: 'Crisp & Expressive',
    bestFor: ['Podcasts', 'Documentaries', 'Stories'],
    languages: ['zh'],
    sampleLine:
      '清晰自然的停顿与饱满的语调，让您的有声内容更具感染力。',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'male',
    avatarColor: '#4F46E5',
  },

  // Tamil (ta)
  {
    id: 'ta_pallavi',
    name: 'Pallavi',
    role: 'Tamil Studio Voice',
    accent: 'Tamil Native',
    tone: 'Clear & Melodic',
    bestFor: ['Stories', 'E-Learning', 'Explainers'],
    languages: ['ta'],
    sampleLine:
      'சோன்னிக்ஸிற்கு வரவேற்கிறோம். இயல்பான உச்சரிப்புடன் ஒவ்வொரு சொல்லும் உயிர்பெறுகிறது.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'female',
    avatarColor: '#8B5CF6',
  },
  {
    id: 'ta_valluvar',
    name: 'Valluvar',
    role: 'Tamil Podcast Host',
    accent: 'Tamil Native',
    tone: 'Steady & Resonant',
    bestFor: ['Documentaries', 'Podcasts', 'Narration'],
    languages: ['ta'],
    sampleLine:
      'வணக்கம் நண்பர்களே, தெளிவான குரல்வளமும் இனிமையான ஓசையும் கதைக்கு வலிமை சேர்க்கின்றன.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#5B3DF5',
  },

  // Telugu (te)
  {
    id: 'te_shruti',
    name: 'Shruti',
    role: 'Telugu Studio Voice',
    accent: 'Telugu Native',
    tone: 'Warm & Articulate',
    bestFor: ['Courses', 'Stories', 'Explainers'],
    languages: ['te'],
    sampleLine:
      'సోన్నిక్స్‌కు స్వాగతం. సహజమైన స్వరంతో ప్రతి వాక్యం స్పష్టంగా వినిపిస్తుంది.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'female',
    avatarColor: '#7C4DFF',
  },
  {
    id: 'te_mohan',
    name: 'Mohan',
    role: 'Telugu Presenter',
    accent: 'Telugu Native',
    tone: 'Calm & Assured',
    bestFor: ['Podcasts', 'News', 'Narration'],
    languages: ['te'],
    sampleLine:
      'మంచి వేగం మరియు సహజ విరామాలు మీ ఆడియోను శ్రోతలకు మరింత చేరువ చేస్తాయి.',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#4B36B8',
  },

  // Bengali (bn)
  {
    id: 'bn_tanishaa',
    name: 'Tanishaa',
    role: 'Bengali Studio Voice',
    accent: 'Bengali Native',
    tone: 'Gentle & Expressive',
    bestFor: ['Audiobooks', 'Stories', 'Education'],
    languages: ['bn'],
    sampleLine:
      'সন্নিক্সে স্বাগতম। স্বাভাবিক উচ্চারণ ও সুরের ছন্দে প্রতিটি কথা হয়ে ওঠে প্রাণবন্ত।',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'female',
    avatarColor: '#9333EA',
  },
  {
    id: 'bn_bashkar',
    name: 'Bashkar',
    role: 'Bengali Podcast Host',
    accent: 'Bengali Native',
    tone: 'Deep & Clear',
    bestFor: ['Documentaries', 'Podcasts', 'Commentary'],
    languages: ['bn'],
    sampleLine:
      'সঠিক গতি ও স্বাভাবিক বিরতি আপনার স্ক্রিপ্টকে করে তোলে আরও আকর্ষণীয়।',
    defaultPitch: 1.0,
    defaultRate: 0.98,
    genderHint: 'male',
    avatarColor: '#4F46E5',
  },

  // Italian (it)
  {
    id: 'it_isabella',
    name: 'Isabella',
    role: 'Italian Narrator',
    accent: 'Rome Native',
    tone: 'Melodic & Warm',
    bestFor: ['Brand Stories', 'Audiobooks', 'Culture'],
    languages: ['it'],
    sampleLine:
      'Benvenuto su Sonnixx, dove ogni parola scorre con calore e naturalezza autentica.',
    defaultPitch: 1.0,
    defaultRate: 1.0,
    genderHint: 'female',
    avatarColor: '#6E41F7',
  },
  {
    id: 'it_diego',
    name: 'Diego',
    role: 'Italian Studio Host',
    accent: 'Milan Native',
    tone: 'Crisp & Resonant',
    bestFor: ['Podcasts', 'Tech Briefs', 'Documentaries'],
    languages: ['it'],
    sampleLine:
      'Un ritmo equilibrato e pause naturali trasformano ogni testo in un ascolto coinvolgente.',
    defaultPitch: 1.0,
    defaultRate: 0.99,
    genderHint: 'male',
    avatarColor: '#5B3DF5',
  },
];

export function getVoicesForLanguage(langCode: string): VoicePersona[] {
  const matched = VOICE_PERSONAS.filter((v) => v.languages.includes(langCode));
  return matched.length > 0 ? matched : VOICE_PERSONAS.filter((v) => v.languages.includes('en'));
}

export function findVoicePersona(voiceId?: string): VoicePersona {
  if (!voiceId) return VOICE_PERSONAS[0];
  const direct = VOICE_PERSONAS.find((v) => v.id === voiceId);
  if (direct) return direct;
  const legacyAliases: Record<string, string> = {
    kaori: 'ja_nanami',
    minho: 'ko_injoon',
    elena: 'fr_yvette',
  };
  const aliasId = legacyAliases[voiceId];
  return VOICE_PERSONAS.find((v) => v.id === aliasId) || VOICE_PERSONAS[0];
}

export function pickVoiceForLanguage(langCode: string, currentVoiceId?: string): VoicePersona {
  const available = getVoicesForLanguage(langCode);
  const existing = available.find((v) => v.id === currentVoiceId);
  if (existing) return existing;
  const currentPersona = findVoicePersona(currentVoiceId);
  const sameGender = available.find((v) => v.genderHint === currentPersona.genderHint);
  return sameGender || available[0];
}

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
