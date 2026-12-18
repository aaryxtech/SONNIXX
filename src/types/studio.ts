export type StudioTab = 'tts' | 'translate' | 'rewrite' | 'voices' | 'history';

export type AudioScope =
  | 'tts'
  | 'translate'
  | 'rewrite'
  | 'voices'
  | 'controls'
  | 'history'
  | 'global';

export type PageRoute =
  | 'home'
  | 'tts'
  | 'translate'
  | 'rewrite'
  | 'voices'
  | 'controls'
  | 'player'
  | 'export'
  | 'history'
  | 'about'
  | 'blog'
  | 'help'
  | 'privacy'
  | 'terms';

export type PauseStrength = 'subtle' | 'natural' | 'dramatic';

export type SpeakingStyle =
  | 'conversational'
  | 'podcast'
  | 'storyteller'
  | 'professional'
  | 'energetic'
  | 'calm';

export type RewriteTask = 'rewrite' | 'correct' | 'summarize_speech' | 'expand_script';

export interface SpeechControls {
  speed: number;
  pitch: number;
  pauseStrength: PauseStrength;
}

export interface SpeechSegment {
  text: string;
  pauseAfterMs: number;
  emphasis: 'normal' | 'warm' | 'strong';
}

export interface VoicePersona {
  id: string;
  name: string;
  role: string;
  accent: string;
  tone: string;
  bestFor: string[];
  languages: string[];
  sampleLine: string;
  defaultPitch: number;
  defaultRate: number;
  genderHint: 'female' | 'male';
  avatarColor: string;
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  bcp47: string;
  samplePhrase: string;
}

export interface GeneratedAudioResult {
  id: string;
  text: string;
  voiceId: string;
  language: string;
  bcp47: string;
  mode: 'openrouter-audio' | 'openrouter-prosody';
  audioBase64?: string;
  audioUrl?: string;
  segments?: SpeechSegment[];
  controls: SpeechControls;
  modelUsed?: string;
  createdAt: number;
}

export interface HistoryItem {
  id: string;
  tool: 'tts' | 'translate' | 'rewrite';
  title: string;
  inputText: string;
  outputText: string;
  language: string;
  bcp47: string;
  voiceId: string;
  controls: SpeechControls;
  mode: 'openrouter-audio' | 'openrouter-prosody' | 'text';
  audioBase64?: string;
  segments?: SpeechSegment[];
  createdAt: number;
}

export type InfoPageKey = 'about' | 'blog' | 'help' | 'privacy' | 'terms';
