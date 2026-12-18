import crypto from 'crypto';
import 'dotenv/config';
import express, {type NextFunction, type Request, type Response} from 'express';
import {MsEdgeTTS, OUTPUT_FORMAT} from 'msedge-tts';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';
const REQUEST_TIMEOUT_MS = 35000;
const MAX_TEXT_LENGTH = 4000;
const MODEL_ID_REGEX = /^[a-zA-Z0-9._:/-]{3,120}$/;
// Keep raw MP3 bytes under 3 MB so JSON base64 responses stay safely below Vercel's 4.5 MB limit
const SERVERLESS_MAX_RAW_AUDIO_BYTES = 3_000_000;

const SUPPORTED_LANGUAGES: Record<string, {name: string; bcp47: string}> = {
  en: {name: 'English', bcp47: 'en-US'},
  hi: {name: 'Hindi', bcp47: 'hi-IN'},
  ja: {name: 'Japanese', bcp47: 'ja-JP'},
  ko: {name: 'Korean', bcp47: 'ko-KR'},
  es: {name: 'Spanish', bcp47: 'es-ES'},
  fr: {name: 'French', bcp47: 'fr-FR'},
  de: {name: 'German', bcp47: 'de-DE'},
  pt: {name: 'Portuguese', bcp47: 'pt-BR'},
  ar: {name: 'Arabic', bcp47: 'ar-SA'},
  zh: {name: 'Mandarin Chinese', bcp47: 'zh-CN'},
  ta: {name: 'Tamil', bcp47: 'ta-IN'},
  te: {name: 'Telugu', bcp47: 'te-IN'},
  bn: {name: 'Bengali', bcp47: 'bn-IN'},
  it: {name: 'Italian', bcp47: 'it-IT'},
};

const VOICE_LIBRARY: Record<
  string,
  {name: string; gender: 'female' | 'male'; language: string; neuralShortName: string}
> = {
  // English (en)
  aria: {name: 'Aria', gender: 'female', language: 'en', neuralShortName: 'en-US-AriaNeural'},
  marcus: {name: 'Marcus', gender: 'male', language: 'en', neuralShortName: 'en-US-AndrewNeural'},
  neerja: {name: 'Neerja', gender: 'female', language: 'en', neuralShortName: 'en-IN-NeerjaNeural'},
  arjun: {name: 'Arjun', gender: 'male', language: 'en', neuralShortName: 'en-IN-PrabhatNeural'},
  sofia: {name: 'Sofia', gender: 'female', language: 'en', neuralShortName: 'en-US-AvaNeural'},
  devon: {name: 'Devon', gender: 'male', language: 'en', neuralShortName: 'en-US-BrianNeural'},

  // Hindi (hi)
  hi_swara: {name: 'Swara', gender: 'female', language: 'hi', neuralShortName: 'hi-IN-SwaraNeural'},
  hi_madhur: {name: 'Madhur', gender: 'male', language: 'hi', neuralShortName: 'hi-IN-MadhurNeural'},

  // Japanese (ja)
  ja_nanami: {name: 'Nanami', gender: 'female', language: 'ja', neuralShortName: 'ja-JP-NanamiNeural'},
  ja_keita: {name: 'Keita', gender: 'male', language: 'ja', neuralShortName: 'ja-JP-KeitaNeural'},

  // Korean (ko)
  ko_sunhi: {name: 'Sun-Hi', gender: 'female', language: 'ko', neuralShortName: 'ko-KR-SunHiNeural'},
  ko_injoon: {name: 'In-Joon', gender: 'male', language: 'ko', neuralShortName: 'ko-KR-InJoonNeural'},

  // Spanish (es)
  es_elvira: {name: 'Elvira', gender: 'female', language: 'es', neuralShortName: 'es-ES-ElviraNeural'},
  es_alvaro: {name: 'Alvaro', gender: 'male', language: 'es', neuralShortName: 'es-ES-AlvaroNeural'},
  es_dalia: {name: 'Dalia', gender: 'female', language: 'es', neuralShortName: 'es-MX-DaliaNeural'},
  es_jorge: {name: 'Jorge', gender: 'male', language: 'es', neuralShortName: 'es-MX-JorgeNeural'},

  // French (fr)
  fr_yvette: {name: 'Yvette', gender: 'female', language: 'fr', neuralShortName: 'fr-FR-YvetteNeural'},
  fr_yves: {name: 'Yves', gender: 'male', language: 'fr', neuralShortName: 'fr-FR-YvesNeural'},

  // German (de)
  de_tanja: {name: 'Tanja', gender: 'female', language: 'de', neuralShortName: 'de-DE-TanjaNeural'},
  de_christoph: {name: 'Christoph', gender: 'male', language: 'de', neuralShortName: 'de-DE-ChristophNeural'},

  // Portuguese (pt)
  pt_francisca: {name: 'Francisca', gender: 'female', language: 'pt', neuralShortName: 'pt-BR-FranciscaNeural'},
  pt_antonio: {name: 'Antonio', gender: 'male', language: 'pt', neuralShortName: 'pt-BR-AntonioNeural'},

  // Arabic (ar)
  ar_zariyah: {name: 'Zariyah', gender: 'female', language: 'ar', neuralShortName: 'ar-SA-ZariyahNeural'},
  ar_hamed: {name: 'Hamed', gender: 'male', language: 'ar', neuralShortName: 'ar-SA-HamedNeural'},

  // Mandarin (zh)
  zh_xiaoxiao: {name: 'Xiaoxiao', gender: 'female', language: 'zh', neuralShortName: 'zh-CN-XiaoxiaoNeural'},
  zh_yunxi: {name: 'Yunxi', gender: 'male', language: 'zh', neuralShortName: 'zh-CN-YunxiNeural'},

  // Tamil (ta)
  ta_pallavi: {name: 'Pallavi', gender: 'female', language: 'ta', neuralShortName: 'ta-IN-PallaviNeural'},
  ta_valluvar: {name: 'Valluvar', gender: 'male', language: 'ta', neuralShortName: 'ta-IN-ValluvarNeural'},

  // Telugu (te)
  te_shruti: {name: 'Shruti', gender: 'female', language: 'te', neuralShortName: 'te-IN-ShrutiNeural'},
  te_mohan: {name: 'Mohan', gender: 'male', language: 'te', neuralShortName: 'te-IN-MohanNeural'},

  // Bengali (bn)
  bn_tanishaa: {name: 'Tanishaa', gender: 'female', language: 'bn', neuralShortName: 'bn-IN-TanishaaNeural'},
  bn_bashkar: {name: 'Bashkar', gender: 'male', language: 'bn', neuralShortName: 'bn-IN-BashkarNeural'},

  // Italian (it)
  it_isabella: {name: 'Isabella', gender: 'female', language: 'it', neuralShortName: 'it-IT-IsabellaNeural'},
  it_diego: {name: 'Diego', gender: 'male', language: 'it', neuralShortName: 'it-IT-DiegoNeural'},

  // Legacy persona aliases for stored history compatibility
  kaori: {name: 'Nanami', gender: 'female', language: 'ja', neuralShortName: 'ja-JP-NanamiNeural'},
  minho: {name: 'In-Joon', gender: 'male', language: 'ko', neuralShortName: 'ko-KR-InJoonNeural'},
  elena: {name: 'Yvette', gender: 'female', language: 'fr', neuralShortName: 'fr-FR-YvetteNeural'},
};

const NEURAL_VOICES_BY_LANG: Record<string, {female: string; male: string}> = {
  en: {female: 'en-US-AriaNeural', male: 'en-US-AndrewNeural'},
  hi: {female: 'hi-IN-SwaraNeural', male: 'hi-IN-MadhurNeural'},
  ja: {female: 'ja-JP-NanamiNeural', male: 'ja-JP-KeitaNeural'},
  ko: {female: 'ko-KR-SunHiNeural', male: 'ko-KR-InJoonNeural'},
  es: {female: 'es-ES-ElviraNeural', male: 'es-ES-AlvaroNeural'},
  fr: {female: 'fr-FR-YvetteNeural', male: 'fr-FR-YvesNeural'},
  de: {female: 'de-DE-TanjaNeural', male: 'de-DE-ChristophNeural'},
  pt: {female: 'pt-BR-FranciscaNeural', male: 'pt-BR-AntonioNeural'},
  ar: {female: 'ar-SA-ZariyahNeural', male: 'ar-SA-HamedNeural'},
  zh: {female: 'zh-CN-XiaoxiaoNeural', male: 'zh-CN-YunxiNeural'},
  ta: {female: 'ta-IN-PallaviNeural', male: 'ta-IN-ValluvarNeural'},
  te: {female: 'te-IN-ShrutiNeural', male: 'te-IN-MohanNeural'},
  bn: {female: 'bn-IN-TanishaaNeural', male: 'bn-IN-BashkarNeural'},
  it: {female: 'it-IT-IsabellaNeural', male: 'it-IT-DiegoNeural'},
};

function resolveNeuralVoice(
  voiceKey: string,
  languageKey: string,
  gender: 'female' | 'male',
): string {
  const voice = VOICE_LIBRARY[voiceKey];
  if (voice && voice.language === languageKey) {
    return voice.neuralShortName;
  }
  const langEntry = NEURAL_VOICES_BY_LANG[languageKey] || NEURAL_VOICES_BY_LANG.en;
  return gender === 'male' ? langEntry.male : langEntry.female;
}

function textAlreadyHasTargetNonLatinScript(text: string, languageKey: string): boolean {
  switch (languageKey) {
    case 'hi':
      return /[\u0900-\u097F]/.test(text);
    case 'ja':
      return /[\u3040-\u30FF\u4E00-\u9FFF]/.test(text);
    case 'ko':
      return /[\uAC00-\uD7AF\u1100-\u11FF]/.test(text);
    case 'ar':
      return /[\u0600-\u06FF]/.test(text);
    case 'zh':
      return /[\u4E00-\u9FFF]/.test(text);
    case 'ta':
      return /[\u0B80-\u0BFF]/.test(text);
    case 'te':
      return /[\u0C00-\u0C7F]/.test(text);
    case 'bn':
      return /[\u0980-\u09FF]/.test(text);
    default:
      return false;
  }
}

async function runSingleEdgeTts(
  safeText: string,
  voiceShortName: string,
  pitch = 1.0,
  outputFormat: OUTPUT_FORMAT = OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
): Promise<Buffer | null> {
  const tts = new MsEdgeTTS();
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const pitchHz = Math.round((pitch - 1.0) * 45);
    const prosodyOpt =
      pitchHz !== 0 ? {pitch: `${pitchHz > 0 ? '+' : ''}${pitchHz}Hz`} : undefined;
    const synthesisPromise = (async (): Promise<Buffer> => {
      await tts.setMetadata(voiceShortName, outputFormat);
      const {audioStream} = prosodyOpt
        ? tts.toStream(safeText, prosodyOpt)
        : tts.toStream(safeText);
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.from(chunk));
      }
      return Buffer.concat(chunks);
    })();

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('TTS timeout')), 20000);
    });

    const audioBuffer = await Promise.race([synthesisPromise, timeoutPromise]);
    return audioBuffer.length > 0 ? audioBuffer : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
    try {
      tts.close();
    } catch {
      // Ignore close failure
    }
  }
}

const AUDIO_CACHE_TTL_MS = 30 * 60 * 1000;
const AUDIO_CACHE_MAX_ITEMS = 60;
const AUDIO_CLIP_ID_REGEX = /^[a-f0-9-]{8,64}$/i;
const audioClipCache = new Map<string, {buffer: Buffer; mime: string; createdAt: number}>();

function pruneAudioClipCache() {
  const now = Date.now();
  for (const [id, entry] of audioClipCache.entries()) {
    if (now - entry.createdAt > AUDIO_CACHE_TTL_MS) {
      audioClipCache.delete(id);
    }
  }
  while (audioClipCache.size > AUDIO_CACHE_MAX_ITEMS) {
    const oldestKey = audioClipCache.keys().next().value;
    if (!oldestKey) break;
    audioClipCache.delete(oldestKey);
  }
}

function storeAudioClip(buffer: Buffer, mime = 'audio/mpeg', ext: 'mp3' | 'wav' = 'mp3'): string {
  pruneAudioClipCache();
  const id = crypto.randomUUID();
  audioClipCache.set(id, {buffer, mime, createdAt: Date.now()});
  return `/api/studio/audio/${id}.${ext}`;
}

function sanitizeTextForEdgeTts(rawText: string): string {
  return rawText
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function synthesizeNeuralAudioMp3(
  rawText: string,
  voiceShortName: string,
  fallbackVoice?: string,
  pitch = 1.0,
): Promise<{ok: boolean; buffer?: Buffer; audioBase64?: string; audioUrl?: string}> {
  const safeText = sanitizeTextForEdgeTts(rawText);
  if (!safeText) return {ok: false};

  const candidates: Array<{voice: string; format: OUTPUT_FORMAT}> = [
    {voice: voiceShortName, format: OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3},
    {voice: voiceShortName, format: OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3},
    ...(fallbackVoice && fallbackVoice !== voiceShortName
      ? [
          {voice: fallbackVoice, format: OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3},
          {voice: fallbackVoice, format: OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3},
        ]
      : []),
  ];

  for (let i = 0; i < candidates.length; i++) {
    const buf = await runSingleEdgeTts(safeText, candidates[i].voice, pitch, candidates[i].format);
    if (buf && buf.length > 0) {
      // If a long clip exceeds the serverless response budget at 96kbps, retry compact 48kbps
      if (
        buf.length > SERVERLESS_MAX_RAW_AUDIO_BYTES &&
        candidates[i].format === OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3
      ) {
        const compactBuf = await runSingleEdgeTts(
          safeText,
          candidates[i].voice,
          pitch,
          OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3,
        );
        const chosen = compactBuf && compactBuf.length > 0 ? compactBuf : buf;
        const audioUrl = storeAudioClip(chosen, 'audio/mpeg', 'mp3');
        return {ok: true, buffer: chosen, audioBase64: chosen.toString('base64'), audioUrl};
      }
      const audioUrl = storeAudioClip(buf, 'audio/mpeg', 'mp3');
      return {ok: true, buffer: buf, audioBase64: buf.toString('base64'), audioUrl};
    }
    if (i < candidates.length - 1) {
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  return {ok: false};
}

const ALLOWED_STYLES = new Set([
  'conversational',
  'podcast',
  'storyteller',
  'professional',
  'energetic',
  'calm',
]);

const ALLOWED_PAUSE_STRENGTHS = new Set(['subtle', 'natural', 'dramatic']);

const ALLOWED_REWRITE_TASKS = new Set([
  'rewrite',
  'correct',
  'summarize_speech',
  'expand_script',
]);

function getOpenRouterApiKey() {
  const key = process.env.OPENROUTER_API_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

function getPreferredTextModels() {
  const configured = process.env.OPENROUTER_MODEL?.trim();
  const defaults = [
    'openai/gpt-4o-mini',
    'google/gemini-2.0-flash-001',
    'meta-llama/llama-3.3-70b-instruct:free',
  ];
  return configured ? [configured, ...defaults] : defaults;
}

function getPreferredAudioModels() {
  const configured = process.env.OPENROUTER_AUDIO_MODEL?.trim();
  const defaults = [
    'openai/gpt-4o-audio-preview',
    'openai/gpt-4o-mini-audio-preview',
  ];
  return Array.from(new Set(configured ? [configured, ...defaults] : defaults));
}

function sanitizeErrorText(raw: unknown): string {
  return String(raw || '')
    .replace(/sk-or-[a-zA-Z0-9_-]+/gi, '[REDACTED]')
    .replace(/sk-[a-zA-Z0-9_-]{12,}/gi, '[REDACTED]')
    .replace(/Bearer\s+[a-zA-Z0-9._-]+/gi, 'Bearer [REDACTED]')
    .slice(0, 260);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

function validateTextInput(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_TEXT_LENGTH) {
    return null;
  }
  return trimmed;
}

function validateModelId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!MODEL_ID_REGEX.test(trimmed)) return null;
  return trimmed;
}

function sanitizeFilenameSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'audio';
}

function parseJsonSafe(text: string): Record<string, unknown> | null {
  try {
    const cleaned = text
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
}

const rateLimitWindowMs = 60_000;
const rateLimitMax = 120;
const rateBuckets = new Map<string, number[]>();

function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  const clientIp = req.ip || 'unknown';
  const timestamps = (rateBuckets.get(clientIp) || []).filter(
    (ts) => now - ts < rateLimitWindowMs,
  );

  if (timestamps.length >= rateLimitMax) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({
      error: 'Too many studio requests. Please wait a moment and try again.',
    });
    return;
  }

  timestamps.push(now);
  rateBuckets.set(clientIp, timestamps);

  if (rateBuckets.size > 2000) {
    for (const [ip, hits] of rateBuckets.entries()) {
      const fresh = hits.filter((ts) => now - ts < rateLimitWindowMs);
      if (fresh.length === 0) {
        rateBuckets.delete(ip);
      } else {
        rateBuckets.set(ip, fresh);
      }
    }
  }

  next();
}

function studioGuardMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.headers['x-requested-with'] !== 'sonnixx-studio') {
    res.status(403).json({error: 'Missing required studio request header.'});
    return;
  }
  const contentType = req.headers['content-type'] || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    res.status(415).json({error: 'Content-Type must be application/json.'});
    return;
  }
  next();
}

async function callOpenRouter(
  apiKey: string,
  payload: Record<string, unknown>,
): Promise<{ok: boolean; status: number; data?: Record<string, unknown>; error?: string}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const appOrigin =
      process.env.APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://sonnixx.vercel.app');
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': appOrigin,
        'X-Title': 'SONNIXX AI Voice Studio',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errMsg = sanitizeErrorText(
        json?.error?.message || `OpenRouter request failed with status ${response.status}.`,
      );
      return {ok: false, status: response.status, error: errMsg};
    }
    return {ok: true, status: response.status, data: json};
  } catch (err) {
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? 'OpenRouter request timed out. Please try again.'
        : 'Unable to reach OpenRouter service.';
    return {ok: false, status: 502, error: msg};
  } finally {
    clearTimeout(timeout);
  }
}

function buildWavFromPcm16(pcmBuffer: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

async function callOpenRouterAudioStream(
  apiKey: string,
  payload: Record<string, unknown>,
): Promise<{
  ok: boolean;
  status: number;
  buffer?: Buffer;
  audioBase64?: string;
  transcript?: string;
  error?: string;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const appOrigin =
      process.env.APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://sonnixx.vercel.app');
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': appOrigin,
        'X-Title': 'SONNIXX AI Voice Studio',
      },
      body: JSON.stringify({...payload, stream: true}),
      signal: controller.signal,
    });

    if (!response.ok || !response.body) {
      const json = (await response.json().catch(() => ({}))) as {error?: {message?: string}};
      return {
        ok: false,
        status: response.status,
        error: sanitizeErrorText(
          json?.error?.message || `OpenRouter audio request failed with status ${response.status}.`,
        ),
      };
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let lineBuffer = '';
    const pcmChunks: Buffer[] = [];
    let transcript = '';

    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      lineBuffer += decoder.decode(value, {stream: true});
      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const dataStr = trimmed.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(dataStr);
          const delta = parsed?.choices?.[0]?.delta;
          if (typeof delta?.audio?.data === 'string' && delta.audio.data.length > 0) {
            pcmChunks.push(Buffer.from(delta.audio.data, 'base64'));
          }
          if (typeof delta?.audio?.transcript === 'string') {
            transcript += delta.audio.transcript;
          } else if (typeof delta?.content === 'string') {
            transcript += delta.content;
          }
        } catch {
          // Ignore malformed SSE lines
        }
      }
    }

    if (pcmChunks.length === 0) {
      return {ok: false, status: 502, error: 'Audio stream returned no audio frames.'};
    }

    const pcm = Buffer.concat(pcmChunks);
    const wav = buildWavFromPcm16(pcm, 24000, 1);
    return {
      ok: true,
      status: 200,
      buffer: wav,
      audioBase64: wav.toString('base64'),
      transcript: transcript.trim(),
    };
  } catch (err) {
    const msg =
      err instanceof Error && err.name === 'AbortError'
        ? 'OpenRouter audio request timed out.'
        : 'Unable to stream OpenRouter audio.';
    return {ok: false, status: 502, error: msg};
  } finally {
    clearTimeout(timeout);
  }
}

function extractTextContent(choice: {message?: {content?: unknown}} | undefined): string {
  const content = choice?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('\n');
  }
  return '';
}

async function callOpenRouterWithTextFallback(
  apiKey: string,
  messages: Array<{role: string; content: string}>,
  temperature = 0.4,
  requestedModel: string | null = null,
): Promise<{ok: boolean; content?: string; modelUsed?: string; error?: string; status?: number}> {
  const models = Array.from(
    new Set([
      ...(requestedModel ? [requestedModel] : []),
      ...getPreferredTextModels(),
    ]),
  );
  let lastError = 'OpenRouter failed to process request.';
  let lastStatus = 502;

  for (const model of models) {
    const result = await callOpenRouter(apiKey, {
      model,
      messages,
      temperature,
      max_tokens: 1800,
    });
    if (result.ok) {
      const choices = result.data?.choices as Array<{message?: {content?: unknown}}> | undefined;
      const text = extractTextContent(choices?.[0]).trim();
      if (text) {
        return {ok: true, content: text, modelUsed: model};
      }
    } else {
      lastError = result.error || lastError;
      lastStatus = result.status;
      if (result.status === 401 || result.status === 403) {
        break;
      }
      if (requestedModel && model === requestedModel && models.length > 1) {
        continue;
      }
    }
  }

  return {ok: false, error: lastError, status: lastStatus};
}

export function createStudioApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    next();
  });

  const allowedCorsOrigins = new Set(
    (process.env.ALLOWED_CORS_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean),
  );

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    const origin =
      typeof req.headers.origin === 'string' ? req.headers.origin.replace(/\/+$/, '') : '';
    if (origin && allowedCorsOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Requested-With, Range');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length, Content-Disposition');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.use(express.json({limit: '64kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      apiConfigured: Boolean(getOpenRouterApiKey()),
      runtime: process.env.VERCEL ? 'vercel-serverless' : 'node',
    });
  });

  app.get('/api/studio/audio/:id.:ext', (req, res) => {
    const clipId = req.params.id;
    const ext = req.params.ext;
    if (!AUDIO_CLIP_ID_REGEX.test(clipId) || (ext !== 'mp3' && ext !== 'wav')) {
      res.status(400).json({error: 'Invalid audio clip identifier.'});
      return;
    }
    pruneAudioClipCache();
    const entry = audioClipCache.get(clipId);
    if (!entry) {
      res.status(404).json({error: 'Audio clip expired. Please generate again.'});
      return;
    }

    const total = entry.buffer.length;
    res.setHeader('Content-Type', entry.mime);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=1800');
    if (req.query.download === '1' || req.query.download === 'true') {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="sonnixx-audio.${ext}"`,
      );
    }
    const reqOrigin =
      typeof req.headers.origin === 'string' ? req.headers.origin.replace(/\/+$/, '') : '';
    res.setHeader(
      'Cross-Origin-Resource-Policy',
      reqOrigin && allowedCorsOrigins.has(reqOrigin) ? 'cross-origin' : 'same-origin',
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const range = req.headers.range;
    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(total - 1, Number.parseInt(match[2], 10)) : total - 1;
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= total) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunk = entry.buffer.subarray(start, end + 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(chunk.length));
      res.end(chunk);
      return;
    }

    res.setHeader('Content-Length', String(total));
    res.end(entry.buffer);
  });

  type StudioModelItem = {id: string; name: string; supportsAudio: boolean; isFree: boolean};
  let cachedModels: {expiresAt: number; models: StudioModelItem[]} | null = null;

  app.get('/api/studio/models', async (_req, res) => {
    const curated: StudioModelItem[] = [
      {id: 'openai/gpt-4o-mini', name: 'OpenAI GPT-4o Mini', supportsAudio: false, isFree: false},
      {id: 'google/gemini-2.0-flash-001', name: 'Google Gemini 2.0 Flash', supportsAudio: false, isFree: false},
      {id: 'anthropic/claude-3.5-haiku', name: 'Claude 3.5 Haiku', supportsAudio: false, isFree: false},
      {id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B (Free)', supportsAudio: false, isFree: true},
      {id: 'deepseek/deepseek-chat-v3-0324:free', name: 'DeepSeek V3 (Free)', supportsAudio: false, isFree: true},
      {id: 'google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash Exp (Free)', supportsAudio: false, isFree: true},
      {id: 'openai/gpt-4o-audio-preview', name: 'OpenAI GPT-4o Audio Preview', supportsAudio: true, isFree: false},
    ];

    if (cachedModels && Date.now() < cachedModels.expiresAt) {
      res.json({ok: true, models: cachedModels.models});
      return;
    }

    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
      res.json({ok: true, models: curated});
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(OPENROUTER_MODELS_URL, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
      });
      if (!response.ok) {
        res.json({ok: true, models: curated});
        return;
      }
      const payload = (await response.json()) as {
        data?: Array<{
          id?: string;
          name?: string;
          architecture?: {output_modalities?: string[]};
          pricing?: {prompt?: string; completion?: string};
        }>;
      };
      const rawList = Array.isArray(payload?.data) ? payload.data : [];
      const seen = new Set<string>();
      const combined: StudioModelItem[] = [];

      for (const item of curated) {
        seen.add(item.id);
        combined.push(item);
      }

      for (const item of rawList) {
        if (!item?.id || !MODEL_ID_REGEX.test(item.id) || seen.has(item.id)) continue;
        seen.add(item.id);
        const outputModalities = item.architecture?.output_modalities || [];
        const supportsAudio =
          outputModalities.includes('audio') || item.id.toLowerCase().includes('audio');
        const isFree =
          item.id.endsWith(':free') ||
          (item.pricing?.prompt === '0' && item.pricing?.completion === '0');
        combined.push({
          id: item.id,
          name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : item.id,
          supportsAudio,
          isFree,
        });
        if (combined.length >= 120) break;
      }

      cachedModels = {
        expiresAt: Date.now() + 10 * 60 * 1000,
        models: combined,
      };
      res.json({ok: true, models: combined});
    } catch {
      res.json({ok: true, models: curated});
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/studio/download', rateLimitMiddleware, studioGuardMiddleware, async (req, res) => {
    const body = req.body || {};
    const text = validateTextInput(body?.text);
    if (!text) {
      res.status(400).json({
        error: `Please provide text between 1 and ${MAX_TEXT_LENGTH} characters.`,
      });
      return;
    }

    const languageKey =
      typeof body?.language === 'string' && body.language in SUPPORTED_LANGUAGES
        ? body.language
        : 'en';
    const languageInfo = SUPPORTED_LANGUAGES[languageKey];
    const voiceKey =
      typeof body?.voiceId === 'string' && body.voiceId in VOICE_LIBRARY
        ? body.voiceId
        : 'aria';
    const voiceInfo = VOICE_LIBRARY[voiceKey];
    const pitch = clampNumber(body?.pitch, 0.5, 1.5, 1.0);
    const requestedFormat: 'mp3' | 'wav' = body?.format === 'wav' ? 'wav' : 'mp3';

    const neuralVoiceName = resolveNeuralVoice(voiceKey, languageKey, voiceInfo.gender);
    const langFallbackEntry = NEURAL_VOICES_BY_LANG[languageKey] || NEURAL_VOICES_BY_LANG.en;
    const fallbackNeuralVoice =
      voiceInfo.gender === 'male' ? langFallbackEntry.male : langFallbackEntry.female;

    const safeVoice = sanitizeFilenameSegment(voiceKey);
    const safeLang = sanitizeFilenameSegment(languageKey);

    if (requestedFormat === 'mp3') {
      const neuralAudio = await synthesizeNeuralAudioMp3(
        text,
        neuralVoiceName,
        fallbackNeuralVoice,
        pitch,
      );
      if (neuralAudio.ok && neuralAudio.buffer && neuralAudio.buffer.length > 0) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="sonnixx-${safeVoice}-${safeLang}.mp3"`,
        );
        res.setHeader('Content-Length', String(neuralAudio.buffer.length));
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).end(neuralAudio.buffer);
        return;
      }
    }

    const apiKey = getOpenRouterApiKey();
    if (apiKey) {
      const openRouterVoice = voiceInfo.gender === 'male' ? 'echo' : 'nova';
      for (const audioModel of getPreferredAudioModels()) {
        const orAudio = await callOpenRouterAudioStream(apiKey, {
          model: audioModel,
          modalities: ['text', 'audio'],
          audio: {voice: openRouterVoice, format: 'pcm16'},
          messages: [
            {
              role: 'system',
              content: `You are a text-to-speech narrator speaking as a natural ${voiceInfo.gender} voice in ${languageInfo.name}. Read the user's text aloud verbatim without adding commentary.`,
            },
            {role: 'user', content: text},
          ],
        });
        if (orAudio.ok && orAudio.buffer && orAudio.buffer.length > 0) {
          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader(
            'Content-Disposition',
            `attachment; filename="sonnixx-${safeVoice}-${safeLang}.wav"`,
          );
          res.setHeader('Content-Length', String(orAudio.buffer.length));
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.status(200).end(orAudio.buffer);
          return;
        }
      }
    }

    if (requestedFormat === 'wav') {
      const neuralAudio = await synthesizeNeuralAudioMp3(
        text,
        neuralVoiceName,
        fallbackNeuralVoice,
        pitch,
      );
      if (neuralAudio.ok && neuralAudio.buffer && neuralAudio.buffer.length > 0) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="sonnixx-${safeVoice}-${safeLang}.mp3"`,
        );
        res.setHeader('Content-Length', String(neuralAudio.buffer.length));
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.status(200).end(neuralAudio.buffer);
        return;
      }
    }

    res.status(502).json({
      error: 'Unable to synthesize downloadable audio right now. Please try again.',
    });
  });

  app.post('/api/studio/tts', rateLimitMiddleware, studioGuardMiddleware, async (req, res) => {
    const apiKey = getOpenRouterApiKey();
    const body = req.body || {};
    const text = validateTextInput(body?.text);
    if (!text) {
      res.status(400).json({
        error: `Please provide text between 1 and ${MAX_TEXT_LENGTH} characters.`,
      });
      return;
    }

    const languageKey =
      typeof body?.language === 'string' && body.language in SUPPORTED_LANGUAGES
        ? body.language
        : 'en';
    const languageInfo = SUPPORTED_LANGUAGES[languageKey];

    const voiceKey =
      typeof body?.voiceId === 'string' && body.voiceId in VOICE_LIBRARY
        ? body.voiceId
        : 'aria';
    const voiceInfo = VOICE_LIBRARY[voiceKey];

    const speed = clampNumber(body?.speed, 0.5, 2.0, 1.0);
    const pitch = clampNumber(body?.pitch, 0.5, 1.5, 1.0);
    const pauseStrength =
      typeof body?.pauseStrength === 'string' && ALLOWED_PAUSE_STRENGTHS.has(body.pauseStrength)
        ? body.pauseStrength
        : 'natural';

    const requestedTextModel = validateModelId(body?.model);
    const convertToLanguage = body?.convertToLanguage === true;
    const pauseMsBase = pauseStrength === 'dramatic' ? 680 : pauseStrength === 'subtle' ? 220 : 420;

    let spokenText = text;
    let segments = [{text, pauseAfterMs: pauseMsBase, emphasis: 'normal'}];
    let modelUsed: string | undefined;

    if (
      convertToLanguage &&
      apiKey &&
      !textAlreadyHasTargetNonLatinScript(text, languageKey)
    ) {
      const convertPrompt = [
        `Translate or adapt the following script into natural, spoken ${languageInfo.name} (written in ${languageInfo.name}'s native script) so it sounds authentic when read aloud by a native ${languageInfo.name} ${voiceInfo.gender} speaker.`,
        `If the text is already written naturally in ${languageInfo.name}, return it unchanged.`,
        'Respond strictly with valid JSON only, matching:',
        '{"spokenText":"the final natural spoken script in target language"}',
      ].join(' ');

      const conversion = await callOpenRouterWithTextFallback(
        apiKey,
        [
          {role: 'system', content: convertPrompt},
          {role: 'user', content: text},
        ],
        0.25,
        requestedTextModel,
      );

      if (conversion.ok && conversion.content) {
        modelUsed = conversion.modelUsed;
        const parsed = parseJsonSafe(conversion.content);
        if (typeof parsed?.spokenText === 'string' && parsed.spokenText.trim()) {
          spokenText = parsed.spokenText.trim();
        } else {
          const cleanRaw = conversion.content.trim().replace(/^["']|["']$/g, '');
          if (cleanRaw && !cleanRaw.startsWith('{')) {
            spokenText = cleanRaw;
          }
        }
        segments = [{text: spokenText, pauseAfterMs: pauseMsBase, emphasis: 'normal'}];
      }
    }

    // Synthesize authentic MP3 neural audio directly for the exact selected persona & language
    const neuralVoiceName = resolveNeuralVoice(voiceKey, languageKey, voiceInfo.gender);
    const langFallbackEntry = NEURAL_VOICES_BY_LANG[languageKey] || NEURAL_VOICES_BY_LANG.en;
    const fallbackNeuralVoice =
      voiceInfo.gender === 'male' ? langFallbackEntry.male : langFallbackEntry.female;

    const neuralAudio = await synthesizeNeuralAudioMp3(
      spokenText,
      neuralVoiceName,
      fallbackNeuralVoice,
      pitch,
    );

    if (neuralAudio.ok && neuralAudio.audioBase64) {
      res.json({
        ok: true,
        mode: 'openrouter-audio',
        audioBase64: neuralAudio.audioBase64,
        audioUrl: neuralAudio.audioUrl,
        audioFormat: 'mp3',
        transcript: spokenText,
        segments,
        voiceId: voiceKey,
        language: languageKey,
        bcp47: languageInfo.bcp47,
        speed,
        pitch,
        pauseStrength,
        modelUsed,
      });
      return;
    }

    if (!apiKey) {
      res.status(503).json({
        error:
          'Primary TTS synthesis failed and OPENROUTER_API_KEY is not configured on the server for audio fallback.',
      });
      return;
    }

    // Fallback to OpenRouter native audio synthesis (24kHz PCM WAV) if Edge TTS is unreachable
    const openRouterVoice = voiceInfo.gender === 'male' ? 'echo' : 'nova';
    for (const audioModel of getPreferredAudioModels()) {
      const orAudio = await callOpenRouterAudioStream(apiKey, {
        model: audioModel,
        modalities: ['text', 'audio'],
        audio: {voice: openRouterVoice, format: 'pcm16'},
        messages: [
          {
            role: 'system',
            content: `You are a text-to-speech narrator speaking as a natural ${voiceInfo.gender} voice in ${languageInfo.name}. Read the user's text aloud verbatim without adding commentary.`,
          },
          {role: 'user', content: spokenText},
        ],
      });
      if (orAudio.ok && orAudio.audioBase64 && orAudio.buffer) {
        const wavUrl = storeAudioClip(orAudio.buffer, 'audio/wav', 'wav');
        res.json({
          ok: true,
          mode: 'openrouter-audio',
          audioBase64: orAudio.audioBase64,
          audioUrl: wavUrl,
          audioFormat: 'wav',
          transcript: spokenText,
          segments,
          voiceId: voiceKey,
          language: languageKey,
          bcp47: languageInfo.bcp47,
          speed,
          pitch,
          pauseStrength,
          modelUsed: audioModel,
        });
        return;
      }
    }

    res.json({
      ok: true,
      mode: 'openrouter-prosody',
      spokenText,
      segments,
      voiceId: voiceKey,
      language: languageKey,
      bcp47: languageInfo.bcp47,
      speed,
      pitch,
      pauseStrength,
      modelUsed,
    });
  });

  app.post('/api/studio/translate', rateLimitMiddleware, studioGuardMiddleware, async (req, res) => {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'OpenRouter API key is not configured on the server. Set OPENROUTER_API_KEY in your environment secrets.',
      });
      return;
    }

    const body = req.body || {};
    const text = validateTextInput(body?.text);
    if (!text) {
      res.status(400).json({
        error: `Please provide text between 1 and ${MAX_TEXT_LENGTH} characters.`,
      });
      return;
    }

    const targetLang =
      typeof body?.targetLanguage === 'string' && body.targetLanguage in SUPPORTED_LANGUAGES
        ? body.targetLanguage
        : 'hi';
    const targetInfo = SUPPORTED_LANGUAGES[targetLang];

    const tone =
      typeof body?.tone === 'string' && ALLOWED_STYLES.has(body.tone)
        ? body.tone
        : 'conversational';

    const systemPrompt = [
      `You are an expert multilingual speech translator and localization writer for ${targetInfo.name}.`,
      `Translate the user's text into natural, spoken ${targetInfo.name} in a ${tone} tone so it sounds authentic when read aloud by a native speaker.`,
      'Respond strictly with valid JSON only, matching:',
      '{"detectedLanguage":"English","translatedText":"...","transliteration":"Required Latin phonetic reading whenever target language uses non-Latin script (Hindi, Japanese, Korean, Arabic, Mandarin, Tamil, Telugu, Bengali), empty string only for Latin scripts","spokenReadyText":"version optimized with natural spoken flow","culturalNote":"1 concise sentence explaining tone/idiom adaptation"}',
    ].join(' ');

    const requestedModel = validateModelId(body?.model);

    const result = await callOpenRouterWithTextFallback(
      apiKey,
      [
        {role: 'system', content: systemPrompt},
        {role: 'user', content: text},
      ],
      0.3,
      requestedModel,
    );

    if (!result.ok || !result.content) {
      res.status(result.status || 502).json({
        error: result.error || 'Translation failed via OpenRouter.',
      });
      return;
    }

    const parsed = parseJsonSafe(result.content);

    const translatedText =
      typeof parsed?.translatedText === 'string' && parsed.translatedText.trim()
        ? parsed.translatedText.trim()
        : result.content.trim();

    res.json({
      ok: true,
      detectedLanguage:
        typeof parsed?.detectedLanguage === 'string' ? parsed.detectedLanguage : 'Auto-detected',
      targetLanguage: targetLang,
      targetLanguageName: targetInfo.name,
      bcp47: targetInfo.bcp47,
      translatedText,
      transliteration:
        typeof parsed?.transliteration === 'string' ? parsed.transliteration.trim() : '',
      spokenReadyText:
        typeof parsed?.spokenReadyText === 'string' && parsed.spokenReadyText.trim()
          ? parsed.spokenReadyText.trim()
          : translatedText,
      culturalNote:
        typeof parsed?.culturalNote === 'string' ? parsed.culturalNote.trim() : '',
      modelUsed: result.modelUsed,
    });
  });

  app.post('/api/studio/rewrite', rateLimitMiddleware, studioGuardMiddleware, async (req, res) => {
    const apiKey = getOpenRouterApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'OpenRouter API key is not configured on the server. Set OPENROUTER_API_KEY in your environment secrets.',
      });
      return;
    }

    const body = req.body || {};
    const text = validateTextInput(body?.text);
    if (!text) {
      res.status(400).json({
        error: `Please provide text between 1 and ${MAX_TEXT_LENGTH} characters.`,
      });
      return;
    }

    const style =
      typeof body?.style === 'string' && ALLOWED_STYLES.has(body.style)
        ? body.style
        : 'conversational';
    const task =
      typeof body?.task === 'string' && ALLOWED_REWRITE_TASKS.has(body.task)
        ? body.task
        : 'rewrite';
    const languageKey =
      typeof body?.language === 'string' && body.language in SUPPORTED_LANGUAGES
        ? body.language
        : 'en';
    const languageInfo = SUPPORTED_LANGUAGES[languageKey];

    const taskInstructions: Record<string, string> = {
      rewrite: `Rewrite and refine this text into a natural, spoken ${style} script in ${languageInfo.name} with smooth rhythm and natural breath pauses.`,
      correct: `Fix grammar, punctuation, clarity, and awkward phrasing for spoken ${languageInfo.name} while preserving the original meaning and ${style} tone.`,
      summarize_speech: `Condense this into a punchy, memorable 20-35 second spoken ${style} script in ${languageInfo.name}.`,
      expand_script: `Expand this idea into a rich, engaging spoken ${style} monologue in ${languageInfo.name} ready for voiceover.`,
    };

    const systemPrompt = [
      'You are SONNIXX AI Script Writer.',
      taskInstructions[task],
      'Respond strictly with valid JSON only, matching:',
      '{"rewrittenScript":"the ready-to-speak script","improvements":["short bullet 1","short bullet 2","short bullet 3"]}',
    ].join(' ');

    const requestedModel = validateModelId(body?.model);

    const result = await callOpenRouterWithTextFallback(
      apiKey,
      [
        {role: 'system', content: systemPrompt},
        {role: 'user', content: text},
      ],
      0.55,
      requestedModel,
    );

    if (!result.ok || !result.content) {
      res.status(result.status || 502).json({
        error: result.error || 'Script rewriting failed via OpenRouter.',
      });
      return;
    }

    const parsed = parseJsonSafe(result.content);

    const rewrittenScript =
      typeof parsed?.rewrittenScript === 'string' && parsed.rewrittenScript.trim()
        ? parsed.rewrittenScript.trim()
        : result.content.trim();

    const hasCjk = /[\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(rewrittenScript);
    const spaceWords = rewrittenScript.split(/\s+/).filter(Boolean).length;
    const compactChars = rewrittenScript.replace(/\s+/g, '').length;
    const words = hasCjk ? Math.max(spaceWords, Math.round(compactChars / 2.2)) : spaceWords;
    const estimatedSeconds = hasCjk
      ? Math.max(2, Math.round(compactChars / 4.8))
      : Math.max(2, Math.round((spaceWords / 145) * 60));

    res.json({
      ok: true,
      rewrittenScript,
      improvements: Array.isArray(parsed?.improvements)
        ? (parsed.improvements as unknown[]).filter((i): i is string => typeof i === 'string').slice(0, 5)
        : ['Refined cadence for natural spoken delivery'],
      wordCount: words,
      estimatedSeconds,
      modelUsed: result.modelUsed,
    });
  });

  // Always respond with JSON for malformed /api bodies or unknown /api routes
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err) {
      res.status(400).json({error: 'Invalid API request payload.'});
      return;
    }
    res.status(404).json({error: 'API endpoint not found.'});
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({error: 'API endpoint not found.'});
  });

  return app;
}

// Default Express export for Vercel Node.js Serverless Functions
const app = createStudioApp();
export default app;
