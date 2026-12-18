import {Mp3Encoder} from '@breezystack/lamejs';
import type {SpeechSegment} from '../types/studio';

export function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function computeWaveformPeaks(buffer: AudioBuffer, barCount = 48): number[] {
  const channel = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(channel.length / barCount));
  const peaks: number[] = [];

  for (let i = 0; i < barCount; i++) {
    const start = i * step;
    const end = Math.min(channel.length, start + step);
    let maxVal = 0;
    for (let j = start; j < end; j++) {
      const abs = Math.abs(channel[j]);
      if (abs > maxVal) maxVal = abs;
    }
    peaks.push(Math.max(0.12, Math.min(1, maxVal * 1.35)));
  }
  return peaks;
}

export function computeSyntheticPeaks(text: string, barCount = 48): number[] {
  const seed = text.length || 24;
  return Array.from({length: barCount}, (_, idx) => {
    const charCode = text.charCodeAt(idx % Math.max(1, text.length)) || 65;
    const wave =
      0.35 +
      0.45 * Math.abs(Math.sin((idx + 1) * 0.42 + (charCode % 17) * 0.25)) +
      0.15 * Math.cos((idx + seed) * 0.7);
    return Math.max(0.14, Math.min(0.96, wave));
  });
}

let sharedAudioContext: AudioContext | null = null;
let cachedSilentWavUrl: string | null = null;

export function activatePlaybackAudioSession(): void {
  if (typeof navigator === 'undefined') return;
  try {
    const nav = navigator as Navigator & {audioSession?: {type?: string}};
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Unsupported browser — ignore
  }
}

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  activatePlaybackAudioSession();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    try {
      sharedAudioContext = new AudioCtx({latencyHint: 'playback'});
    } catch {
      sharedAudioContext = new AudioCtx();
    }
  }
  return sharedAudioContext;
}

export function createSilentWavBlobUrl(): string {
  if (cachedSilentWavUrl) return cachedSilentWavUrl;
  const sampleRate = 44100;
  const numSamples = 2205; // 50ms of standard 44.1kHz 16-bit mono silence
  const dataSize = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  cachedSilentWavUrl = URL.createObjectURL(new Blob([buf], {type: 'audio/wav'}));
  return cachedSilentWavUrl;
}

export function createAudioDataUrl(
  audioBase64: string,
  audioFormat: 'wav' | 'mp3' = 'mp3',
): string {
  const clean = audioBase64.replace(/\s+/g, '');
  const mimeType = audioFormat === 'wav' ? 'audio/wav' : 'audio/mpeg';
  return `data:${mimeType};base64,${clean}`;
}

export function createAudioBlobUrl(
  audioBase64: string,
  audioFormat: 'wav' | 'mp3' = 'mp3',
): string {
  const bytes = base64ToUint8Array(audioBase64);
  const mimeType = audioFormat === 'wav' ? 'audio/wav' : 'audio/mpeg';
  const blob = new Blob([bytes.slice().buffer], {type: mimeType});
  return URL.createObjectURL(blob);
}

export interface ValidatedAudioBlob {
  blobUrl: string;
  mimeType: string;
  byteLength: number;
  detectedFormat: 'wav' | 'mp3' | 'ogg' | 'mp4' | 'flac' | 'unknown';
}

function detectAudioMimeFromBytes(
  bytes: Uint8Array,
  fallbackFormat: 'wav' | 'mp3' = 'mp3',
): {mimeType: string; detectedFormat: ValidatedAudioBlob['detectedFormat']} {
  if (bytes.length >= 12) {
    // RIFF....WAVE
    if (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x41 &&
      bytes[10] === 0x56 &&
      bytes[11] === 0x45
    ) {
      return {mimeType: 'audio/wav', detectedFormat: 'wav'};
    }
    // OggS
    if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
      return {mimeType: 'audio/ogg', detectedFormat: 'ogg'};
    }
    // fLaC
    if (bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43) {
      return {mimeType: 'audio/flac', detectedFormat: 'flac'};
    }
    // ....ftyp (MP4/M4A)
    if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      return {mimeType: 'audio/mp4', detectedFormat: 'mp4'};
    }
  }
  if (bytes.length >= 3) {
    // ID3 tag
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      return {mimeType: 'audio/mpeg', detectedFormat: 'mp3'};
    }
    // Raw MPEG frame sync (11 set bits: 0xFF followed by 0xE0..0xFF)
    if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
      return {mimeType: 'audio/mpeg', detectedFormat: 'mp3'};
    }
  }
  return {
    mimeType: fallbackFormat === 'wav' ? 'audio/wav' : 'audio/mpeg',
    detectedFormat: 'unknown',
  };
}

export function canBrowserPlayMime(mimeType: string): string {
  if (typeof document === 'undefined') return 'unknown';
  try {
    const probe = document.createElement('audio');
    return probe.canPlayType(mimeType) || 'no';
  } catch {
    return 'unknown';
  }
}

export function validateAndCreateAudioBlobUrl(
  audioBase64: string,
  declaredFormat: 'wav' | 'mp3' = 'mp3',
): ValidatedAudioBlob | null {
  try {
    const bytes = base64ToUint8Array(audioBase64);
    if (bytes.byteLength < 64) {
      console.warn('[SONNIXX Audio] Rejected audio payload: too small', {
        byteLength: bytes.byteLength,
      });
      return null;
    }
    const {mimeType, detectedFormat} = detectAudioMimeFromBytes(bytes, declaredFormat);
    const blob = new Blob([bytes.slice().buffer], {type: mimeType});
    if (blob.size < 64) {
      console.warn('[SONNIXX Audio] Rejected audio blob: invalid size', {blobSize: blob.size});
      return null;
    }
    const blobUrl = URL.createObjectURL(blob);
    console.info('[SONNIXX Audio] Created Blob URL', {
      declaredFormat,
      detectedFormat,
      mimeType,
      byteLength: blob.size,
      canPlayType: canBrowserPlayMime(mimeType),
      blobUrlPreview: blobUrl.slice(0, 64),
    });
    return {blobUrl, mimeType, byteLength: blob.size, detectedFormat};
  } catch (err) {
    console.error('[SONNIXX Audio] Failed to decode base64 audio into Blob URL', err);
    return null;
  }
}

export function logAudioDiagnostics(
  eventLabel: string,
  audioEl: HTMLAudioElement | null,
  rejectionError?: unknown,
): void {
  const errObj =
    rejectionError instanceof Error
      ? {name: rejectionError.name, message: rejectionError.message}
      : rejectionError
        ? {name: 'UnknownError', message: String(rejectionError)}
        : null;

  const src = audioEl?.currentSrc || audioEl?.src || '';
  const safeSrc = src.startsWith('data:')
    ? `${src.slice(0, 48)}...(${src.length} chars)`
    : src.slice(0, 120);

  const payload = {
    event: eventLabel,
    readyState: audioEl?.readyState ?? null,
    networkState: audioEl?.networkState ?? null,
    duration: audioEl?.duration ?? null,
    error: audioEl?.error
      ? {code: audioEl.error.code, message: audioEl.error.message || 'MediaError'}
      : null,
    currentSrc: safeSrc,
    paused: audioEl?.paused ?? null,
    muted: audioEl?.muted ?? null,
    volume: audioEl?.volume ?? null,
    currentTime: audioEl?.currentTime ?? null,
    rejectionName: errObj?.name ?? null,
    rejectionMessage: errObj?.message ?? null,
  };

  if (errObj || audioEl?.error) {
    console.error('[SONNIXX Audio Diagnostic]', payload);
  } else {
    console.info('[SONNIXX Audio Diagnostic]', payload);
  }
}

export function formatMediaErrorMessage(
  audioEl: HTMLAudioElement | null,
  rejectionError?: unknown,
): string {
  if (rejectionError instanceof Error) {
    if (rejectionError.name === 'NotAllowedError') {
      return 'Playback blocked by browser — tap Play to listen.';
    }
    if (rejectionError.name === 'NotSupportedError') {
      return 'This browser could not decode the audio format. Try downloading MP3.';
    }
    if (rejectionError.name === 'AbortError') {
      return 'Playback was interrupted — tap Play to retry.';
    }
  }
  const code = audioEl?.error?.code;
  if (code === 1) return 'Audio loading was aborted — tap Play to retry.';
  if (code === 2) return 'Network error while loading audio. Please try again.';
  if (code === 3) return 'Audio decoding failed on this device. Try downloading MP3.';
  if (code === 4) return 'Audio source format is not supported on this browser.';
  return 'Could not play audio on this device. Tap Play again or download MP3.';
}

export async function decodeBase64Audio(
  audioBase64: string,
  audioFormat: 'wav' | 'mp3' = 'mp3',
  existingBlobUrl?: string,
): Promise<{buffer: AudioBuffer; peaks: number[]; blobUrl: string}> {
  const bytes = base64ToUint8Array(audioBase64);
  const blobUrl = existingBlobUrl || createAudioBlobUrl(audioBase64, audioFormat);
  const ctx = getSharedAudioContext();
  if (!ctx) {
    throw new Error('Web Audio API unavailable');
  }
  const decoded = await ctx.decodeAudioData(bytes.slice().buffer);
  const peaks = computeWaveformPeaks(decoded, 48);
  return {buffer: decoded, peaks, blobUrl};
}

function floatTo16BitPcm(input: Float32Array): Int16Array {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return output;
}

export async function renderAdjustedBuffer(
  sourceBuffer: AudioBuffer,
  speed: number,
  pitch: number,
): Promise<AudioBuffer> {
  const rate = Math.max(0.5, Math.min(2.0, speed));
  const pitchShift = Math.max(0.5, Math.min(1.5, pitch));
  const effectiveDuration = Math.max(0.25, sourceBuffer.duration / rate);
  const targetLength = Math.ceil(effectiveDuration * sourceBuffer.sampleRate);

  const offline = new OfflineAudioContext(
    sourceBuffer.numberOfChannels,
    targetLength,
    sourceBuffer.sampleRate,
  );
  const src = offline.createBufferSource();
  src.buffer = sourceBuffer;
  src.playbackRate.value = rate;
  // Detune subtly shifts pitch in cents (1200 cents = 1 octave)
  if (Math.abs(pitchShift - 1) > 0.01) {
    src.detune.value = Math.log2(pitchShift) * 1200;
  }
  src.connect(offline.destination);
  src.start(0);
  return offline.startRendering();
}

export function encodeAudioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], {type: 'audio/wav'});
}

export function encodeAudioBufferToMp3(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const encoder = new Mp3Encoder(numChannels, sampleRate, 128);
  const blockSize = 1152;

  const left = floatTo16BitPcm(buffer.getChannelData(0));
  const right = numChannels > 1 ? floatTo16BitPcm(buffer.getChannelData(1)) : left;

  const mp3Chunks: Uint8Array[] = [];
  for (let i = 0; i < left.length; i += blockSize) {
    const leftSlice = left.subarray(i, i + blockSize);
    const rightSlice = right.subarray(i, i + blockSize);
    const mp3buf =
      numChannels === 1
        ? encoder.encodeBuffer(leftSlice)
        : encoder.encodeBuffer(leftSlice, rightSlice);
    if (mp3buf.length > 0) {
      mp3Chunks.push(new Uint8Array(mp3buf));
    }
  }
  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    mp3Chunks.push(new Uint8Array(endBuf));
  }

  const blobParts = mp3Chunks.map((chunk) => chunk.slice().buffer);
  return new Blob(blobParts, {type: 'audio/mpeg'});
}

const FEMALE_VOICE_PATTERNS = [
  /\bfemale\b/i,
  /\bwoman\b/i,
  /\bgirl\b/i,
  /\bgoogle us english\b/i,
  /\bgoogle uk english female\b/i,
  /\bgoogle हिन्दी\b/i,
  /\b(aria|jenny|zira|samantha|victoria|karen|moira|tessa|fiona|serena|kate|veena|lekha|heera|swara|kalpana|neerja|pallavi|kyoko|nanami|haruka|sayaka|yuna|sunhi|xiaoxiao|xiaoyi|yaoyao|ting-ting|mei-jia|sin-ji|paulina|monica|helena|laura|lucia|amelie|denise|julie|katja|hedda|elsa|isabella|luciana|francisca|mariam|salma|leila|ana|ava|emma|michelle|allison|susan|kathy|vicki|agnes|siri)\b/i,
];

const MALE_VOICE_PATTERNS = [
  /\bmale\b/i,
  /\bman\b/i,
  /\bboy\b/i,
  /\bgoogle uk english male\b/i,
  /\b(daniel|david|mark|alex|rishi|aaron|arthur|brian|christopher|eric|fred|gordon|guy|andrew|roger|ryan|steffan|thomas|oliver|george|lee|reed|ralph|albert|bruce|junior|madhur|prabhat|hemant|neeraj|otoya|keita|ichiro|hyun|injoon|yunxi|yunjian|yunyang|kangkang|jorge|diego|enrique|pablo|henri|stefan|conrad|florian|matteo|cosimo|fabio|antonio|hamed|naayf|tarik)\b/i,
];

function classifyBrowserVoiceGender(voice: SpeechSynthesisVoice): 'female' | 'male' | 'unknown' {
  const name = voice.name;
  // Check female patterns first so "female" never matches "male"
  if (FEMALE_VOICE_PATTERNS.some((re) => re.test(name))) {
    return 'female';
  }
  if (MALE_VOICE_PATTERNS.some((re) => re.test(name))) {
    return 'male';
  }
  return 'unknown';
}

const PERSONA_ORDER_BY_GENDER: Record<string, number> = {
  aria: 0,
  kaori: 1,
  sofia: 2,
  elena: 3,
  marcus: 0,
  arjun: 1,
  minho: 2,
  devon: 3,
};

export function pickBrowserVoice(
  bcp47: string,
  genderHint: 'female' | 'male',
  voiceId = 'aria',
): {voice: SpeechSynthesisVoice | null; matchedGender: boolean} {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {voice: null, matchedGender: false};
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    return {voice: null, matchedGender: false};
  }

  const lowerBcp = bcp47.toLowerCase();
  const langPrefix = lowerBcp.split('-')[0];
  const matching = voices.filter(
    (v) =>
      v.lang.toLowerCase() === lowerBcp ||
      v.lang.toLowerCase().startsWith(`${langPrefix}-`) ||
      v.lang.toLowerCase() === langPrefix,
  );
  const pool = matching.length > 0 ? matching : voices;

  // Prefer exact locale match first, then same language prefix
  const sortedPool = [...pool].sort((a, b) => {
    const aExact = a.lang.toLowerCase() === lowerBcp ? 0 : 1;
    const bExact = b.lang.toLowerCase() === lowerBcp ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    // Persona-specific accent hints for bilingual speakers
    if (voiceId === 'arjun') {
      const aIn = a.lang.toLowerCase().includes('-in') ? 0 : 1;
      const bIn = b.lang.toLowerCase().includes('-in') ? 0 : 1;
      if (aIn !== bIn) return aIn - bIn;
    }
    return 0;
  });

  const genderMatches = sortedPool.filter(
    (v) => classifyBrowserVoiceGender(v) === genderHint,
  );

  if (genderMatches.length > 0) {
    const personaIdx = PERSONA_ORDER_BY_GENDER[voiceId] ?? 0;
    const picked = genderMatches[personaIdx % genderMatches.length];
    return {voice: picked, matchedGender: true};
  }

  // Prefer neutral/unknown voice over opposite-gender voice if present
  const unknownMatches = sortedPool.filter(
    (v) => classifyBrowserVoiceGender(v) === 'unknown',
  );
  if (unknownMatches.length > 0) {
    return {voice: unknownMatches[0], matchedGender: false};
  }

  return {voice: sortedPool[0] || null, matchedGender: false};
}

export function estimateSegmentsDurationSec(
  segments: SpeechSegment[],
  effectiveRate: number,
  bcp47 = 'en-US',
): number {
  const fullText = segments
    .map((s) => s.text)
    .join(' ')
    .trim();
  if (!fullText) return 1.0;

  const langPrefix = bcp47.split('-')[0].toLowerCase();
  const cjkChars = (
    fullText.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/g) || []
  ).length;
  const nonSpaceChars = fullText.replace(/\s+/g, '').length;
  const words = fullText.split(/\s+/).filter(Boolean).length;

  let baseSec: number;
  if (cjkChars > nonSpaceChars * 0.35 || langPrefix === 'ja' || langPrefix === 'zh' || langPrefix === 'ko') {
    const charsPerSec = langPrefix === 'ko' ? 5.8 : 5.3;
    baseSec = nonSpaceChars / charsPerSec;
  } else {
    const byWords = words / 2.55;
    const byChars = nonSpaceChars / 14.2;
    baseSec = words <= 2 ? byChars : 0.55 * byWords + 0.45 * byChars;
  }

  const sentenceBreaks = Math.max(0, (fullText.match(/[.!?।。！？]+/g) || []).length - 1);
  const commaBreaks = (fullText.match(/[,;،、]+/g) || []).length;
  const punctuationSec = sentenceBreaks * 0.24 + commaBreaks * 0.09;

  const rate = Math.max(0.45, Math.min(2.2, effectiveRate));
  const totalSec = (baseSec + punctuationSec) / rate;
  return Math.max(1.0, Math.round(totalSec * 10) / 10);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
