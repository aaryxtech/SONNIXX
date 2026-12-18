import 'dotenv/config';
import express, {type NextFunction, type Request, type Response} from 'express';
import {MsEdgeTTS, OUTPUT_FORMAT} from 'msedge-tts';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';
const PORT = Number(process.env.PORT) || 3000;
const REQUEST_TIMEOUT_MS = 35000;
const MAX_TEXT_LENGTH = 4000;
const MODEL_ID_REGEX = /^[a-zA-Z0-9._:/-]{3,120}$/;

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
  {name: string; gender: 'female' | 'male'; openRouterVoice: string; persona: string}
> = {
  aria: {
    name: 'Aria',
    gender: 'female',
    openRouterVoice: 'shimmer',
    persona: 'Warm, crystal-clear female studio narrator with natural phrasing',
  },
  marcus: {
    name: 'Marcus',
    gender: 'male',
    openRouterVoice: 'echo',
    persona: 'Grounded, resonant male baritone ideal for explainers and podcasts',
  },
  kaori: {
    name: 'Kaori',
    gender: 'female',
    openRouterVoice: 'alloy',
    persona: 'Expressive, upbeat female multilingual presenter',
  },
  arjun: {
    name: 'Arjun',
    gender: 'male',
    openRouterVoice: 'ash',
    persona: 'Calm, confident male conversational host for English and Hindi',
  },
  sofia: {
    name: 'Sofia',
    gender: 'female',
    openRouterVoice: 'coral',
    persona: 'Bright, engaging female storyteller with melodic pacing',
  },
  minho: {
    name: 'Min-ho',
    gender: 'male',
    openRouterVoice: 'verse',
    persona: 'Crisp, modern male documentary and tech voice',
  },
  elena: {
    name: 'Elena',
    gender: 'female',
    openRouterVoice: 'sage',
    persona: 'Poised, soothing female wellness and educational guide',
  },
  devon: {
    name: 'Devon',
    gender: 'male',
    openRouterVoice: 'ballad',
    persona: 'Dynamic, friendly male creator voice for reels and scripts',
  },
};

const ENGLISH_NEURAL_VOICES: Record<string, string> = {
  aria: 'en-US-AriaNeural',
  marcus: 'en-US-AndrewNeural',
  kaori: 'en-US-JennyNeural',
  arjun: 'en-IN-PrabhatNeural',
  sofia: 'en-US-AvaNeural',
  minho: 'en-US-BrianNeural',
  elena: 'en-US-EmmaNeural',
  devon: 'en-US-ChristopherNeural',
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
  if (languageKey === 'en' && voiceKey in ENGLISH_NEURAL_VOICES) {
    return ENGLISH_NEURAL_VOICES[voiceKey];
  }
  const langEntry = NEURAL_VOICES_BY_LANG[languageKey] || NEURAL_VOICES_BY_LANG.en;
  return gender === 'male' ? langEntry.male : langEntry.female;
}

async function runSingleEdgeTts(safeText: string, voiceShortName: string): Promise<Buffer | null> {
  const tts = new MsEdgeTTS();
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const synthesisPromise = (async (): Promise<Buffer> => {
      await tts.setMetadata(voiceShortName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const {audioStream} = tts.toStream(safeText);
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) {
        chunks.push(Buffer.from(chunk));
      }
      return Buffer.concat(chunks);
    })();

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('TTS timeout')), 18000);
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

async function synthesizeNeuralAudioMp3(
  rawText: string,
  voiceShortName: string,
  fallbackVoice?: string,
): Promise<{ok: boolean; audioBase64?: string}> {
  const safeText = rawText
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (!safeText) return {ok: false};

  const candidates = [
    voiceShortName,
    voiceShortName,
    ...(fallbackVoice && fallbackVoice !== voiceShortName ? [fallbackVoice] : []),
  ];

  for (let i = 0; i < candidates.length; i++) {
    const buf = await runSingleEdgeTts(safeText, candidates[i]);
    if (buf && buf.length > 0) {
      return {ok: true, audioBase64: buf.toString('base64')};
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
const rateLimitMax = 35;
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
    const appOrigin = process.env.APP_URL || 'https://sonnixx.studio';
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
): Promise<{ok: boolean; status: number; audioBase64?: string; transcript?: string; error?: string}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const appOrigin = process.env.APP_URL || 'https://sonnixx.studio';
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

async function startServer() {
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

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(express.json({limit: '64kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      apiConfigured: Boolean(getOpenRouterApiKey()),
    });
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
    const pauseMsBase = pauseStrength === 'dramatic' ? 680 : pauseStrength === 'subtle' ? 220 : 420;

    let spokenText = text;
    let segments = [{text, pauseAfterMs: pauseMsBase, emphasis: 'normal'}];
    let modelUsed: string | undefined;

    if (apiKey) {
      // Step 1: Try OpenRouter native audio models first
      const audioModels = getPreferredAudioModels();
      let lastAudioStatus = 0;

      for (const audioModel of audioModels) {
        const audioAttempt = await callOpenRouterAudioStream(apiKey, {
          model: audioModel,
          modalities: ['text', 'audio'],
          audio: {
            voice: voiceInfo.openRouterVoice,
            format: 'pcm16',
          },
          messages: [
            {
              role: 'system',
              content: `You are SONNIXX ${voiceInfo.gender} voice talent "${voiceInfo.name}" (${voiceInfo.persona}). Speak the user's exact words aloud as a ${voiceInfo.gender} speaker in ${languageInfo.name} with ${pauseStrength} pauses and natural human warmth. Do not add commentary or extra phrases; only perform the exact provided script.`,
            },
            {
              role: 'user',
              content: text,
            },
          ],
        });

        if (audioAttempt.ok && audioAttempt.audioBase64) {
          res.json({
            ok: true,
            mode: 'openrouter-audio',
            audioBase64: audioAttempt.audioBase64,
            audioFormat: 'wav',
            transcript: audioAttempt.transcript || text,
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

        lastAudioStatus = audioAttempt.status;
        if (audioAttempt.status === 401 || audioAttempt.status === 403) {
          break;
        }
      }

      if (lastAudioStatus !== 401 && lastAudioStatus !== 403) {
        // Step 2: OpenRouter AI Prosody & Natural Pause Structuring
        const prosodyPrompt = [
          `Prepare this text for natural human speech delivery in ${languageInfo.name} for voice "${voiceInfo.name}" (${voiceInfo.persona}).`,
          `Keep the meaning identical, fix only obvious typos if needed, and split it into natural spoken phrases with pause durations in milliseconds (around ${pauseMsBase}ms at sentence boundaries).`,
          'Respond strictly with valid JSON only, matching:',
          '{"spokenText":"full clean spoken text","segments":[{"text":"phrase","pauseAfterMs":350,"emphasis":"normal|warm|strong"}]}',
        ].join(' ');

        const textFallback = await callOpenRouterWithTextFallback(
          apiKey,
          [
            {role: 'system', content: prosodyPrompt},
            {role: 'user', content: text},
          ],
          0.2,
          requestedTextModel,
        );

        if (textFallback.ok && textFallback.content) {
          modelUsed = textFallback.modelUsed;
          const parsed = parseJsonSafe(textFallback.content);
          if (typeof parsed?.spokenText === 'string' && parsed.spokenText.trim()) {
            spokenText = parsed.spokenText.trim();
          }
          if (Array.isArray(parsed?.segments) && parsed.segments.length > 0) {
            const validSegs = (parsed.segments as Array<Record<string, unknown>>)
              .filter((seg) => typeof seg?.text === 'string' && seg.text.trim().length > 0)
              .slice(0, 80)
              .map((seg) => ({
                text: String(seg.text).trim(),
                pauseAfterMs: clampNumber(seg.pauseAfterMs, 80, 1400, pauseMsBase),
                emphasis:
                  seg.emphasis === 'warm' || seg.emphasis === 'strong' ? seg.emphasis : 'normal',
              }));
            if (validSegs.length > 0) {
              segments = validSegs;
            }
          }
        }
      }
    }

    // Step 3: Synthesize real studio MP3 neural audio for the exact selected persona & language
    const neuralVoiceName = resolveNeuralVoice(voiceKey, languageKey, voiceInfo.gender);
    const hasDevanagari = /[\u0900-\u097F]/.test(spokenText);
    const fallbackNeuralVoice = hasDevanagari
      ? voiceInfo.gender === 'male'
        ? 'hi-IN-MadhurNeural'
        : 'hi-IN-SwaraNeural'
      : voiceInfo.gender === 'male'
        ? 'en-US-AndrewNeural'
        : 'en-US-AriaNeural';

    const neuralAudio = await synthesizeNeuralAudioMp3(
      spokenText,
      neuralVoiceName,
      fallbackNeuralVoice,
    );

    if (neuralAudio.ok && neuralAudio.audioBase64) {
      res.json({
        ok: true,
        mode: 'openrouter-audio',
        audioBase64: neuralAudio.audioBase64,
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
          'OpenRouter API key is not configured on the server. Set OPENROUTER_API_KEY in your environment secrets.',
      });
      return;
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

    const words = rewrittenScript.split(/\s+/).filter(Boolean).length;
    const estimatedSeconds = Math.max(2, Math.round((words / 145) * 60));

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

  const distDir = path.resolve(__dirname, 'dist');

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SONNIXX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SONNIXX server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
