import type {HistoryItem, SpeechControls} from '../types/studio';

const HISTORY_KEY = 'sonnixx_studio_history_v1';
const THEME_KEY = 'sonnixx_theme_v1';
const CONTROLS_KEY = 'sonnixx_speech_controls_v1';
const MODELS_KEY = 'sonnixx_openrouter_models_v1';
const LEGACY_PREFIX = 'sonixx_';
const MAX_HISTORY_ITEMS = 30;
const MAX_STORAGE_BYTES = 2_400_000;

function readStorageWithLegacy(key: string): string | null {
  const value = localStorage.getItem(key);
  if (value !== null) return value;
  const legacyKey = key.replace(/^sonnixx_/, LEGACY_PREFIX);
  return localStorage.getItem(legacyKey);
}

export function loadModelPreferences(): {textModel: string; audioModel: string} {
  try {
    const raw = readStorageWithLegacy(MODELS_KEY);
    if (!raw) {
      return {
        textModel: 'openai/gpt-4o-mini',
        audioModel: 'openai/gpt-4o-audio-preview',
      };
    }
    const parsed = JSON.parse(raw) as {textModel?: string; audioModel?: string};
    return {
      textModel:
        typeof parsed.textModel === 'string' && parsed.textModel.trim()
          ? parsed.textModel.trim()
          : 'openai/gpt-4o-mini',
      audioModel:
        typeof parsed.audioModel === 'string' && parsed.audioModel.trim()
          ? parsed.audioModel.trim()
          : 'openai/gpt-4o-audio-preview',
    };
  } catch {
    return {
      textModel: 'openai/gpt-4o-mini',
      audioModel: 'openai/gpt-4o-audio-preview',
    };
  }
}

export function saveModelPreferences(textModel: string, audioModel: string): void {
  try {
    localStorage.setItem(MODELS_KEY, JSON.stringify({textModel, audioModel}));
  } catch {
    // Ignore storage access errors
  }
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = readStorageWithLegacy(THEME_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage access errors
  }
}

export function loadSpeechControls(): SpeechControls {
  try {
    const raw = readStorageWithLegacy(CONTROLS_KEY);
    if (!raw) return {speed: 1.0, pitch: 1.0, pauseStrength: 'natural'};
    const parsed = JSON.parse(raw) as Partial<SpeechControls>;
    return {
      speed:
        typeof parsed.speed === 'number' && parsed.speed >= 0.5 && parsed.speed <= 2.0
          ? parsed.speed
          : 1.0,
      pitch:
        typeof parsed.pitch === 'number' && parsed.pitch >= 0.5 && parsed.pitch <= 1.5
          ? parsed.pitch
          : 1.0,
      pauseStrength:
        parsed.pauseStrength === 'subtle' ||
        parsed.pauseStrength === 'natural' ||
        parsed.pauseStrength === 'dramatic'
          ? parsed.pauseStrength
          : 'natural',
    };
  } catch {
    return {speed: 1.0, pitch: 1.0, pauseStrength: 'natural'};
  }
}

export function saveSpeechControls(controls: SpeechControls): void {
  try {
    localStorage.setItem(CONTROLS_KEY, JSON.stringify(controls));
  } catch {
    // Ignore storage access errors
  }
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = readStorageWithLegacy(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryItem =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.outputText === 'string' &&
        typeof item.createdAt === 'number',
    );
  } catch {
    return [];
  }
}

function serializeWithBudget(items: HistoryItem[]): string {
  const trimmed = items.slice(0, MAX_HISTORY_ITEMS).map((item) => ({...item}));
  let json = JSON.stringify(trimmed);

  // Strip heavy base64 audio from oldest items first if nearing localStorage quota
  for (let i = trimmed.length - 1; i >= 0 && json.length > MAX_STORAGE_BYTES; i--) {
    if (trimmed[i].audioBase64) {
      delete trimmed[i].audioBase64;
      json = JSON.stringify(trimmed);
    }
  }

  while (trimmed.length > 1 && json.length > MAX_STORAGE_BYTES) {
    trimmed.pop();
    json = JSON.stringify(trimmed);
  }

  return json;
}

export function saveHistory(items: HistoryItem[]): HistoryItem[] {
  const bounded = items.slice(0, MAX_HISTORY_ITEMS);
  try {
    const json = serializeWithBudget(bounded);
    localStorage.setItem(HISTORY_KEY, json);
    return JSON.parse(json) as HistoryItem[];
  } catch {
    // Fallback: strip all base64 audio and save metadata only
    try {
      const lightweight = bounded.map(({audioBase64: _drop, ...rest}) => rest);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(lightweight));
      return lightweight;
    } catch {
      return bounded;
    }
  }
}

export function clearHistoryStorage(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(HISTORY_KEY.replace(/^sonnixx_/, LEGACY_PREFIX));
  } catch {
    // Ignore storage access errors
  }
}
