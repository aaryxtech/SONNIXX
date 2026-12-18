import {Mp3Encoder} from '@breezystack/lamejs';
import type {SpeechSegment} from '../types/studio';

export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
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

export async function decodeBase64Audio(
  audioBase64: string,
): Promise<{buffer: AudioBuffer; peaks: number[]; blobUrl: string}> {
  const bytes = base64ToUint8Array(audioBase64);
  const copyBuffer = bytes.slice().buffer;
  const blob = new Blob([copyBuffer], {type: 'audio/wav'});
  const blobUrl = URL.createObjectURL(blob);

  const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(bytes.slice().buffer);
    const peaks = computeWaveformPeaks(decoded, 48);
    return {buffer: decoded, peaks, blobUrl};
  } finally {
    await ctx.close().catch(() => {});
  }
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

export function pickBrowserVoice(
  bcp47: string,
  genderHint: 'female' | 'male',
): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const langPrefix = bcp47.split('-')[0].toLowerCase();
  const matching = voices.filter(
    (v) =>
      v.lang.toLowerCase() === bcp47.toLowerCase() ||
      v.lang.toLowerCase().startsWith(langPrefix),
  );
  const pool = matching.length > 0 ? matching : voices;

  const femaleHints = ['aria', 'samantha', 'victoria', 'karen', 'zira', 'siri', 'female', 'kyoko', 'yuna', 'lekha', 'heera', 'google'];
  const maleHints = ['daniel', 'alex', 'david', 'mark', 'rishi', 'male', 'otoya', 'hyun'];
  const targetHints = genderHint === 'female' ? femaleHints : maleHints;

  const preferred = pool.find((v) =>
    targetHints.some((hint) => v.name.toLowerCase().includes(hint)),
  );
  return preferred || pool[0] || null;
}

export function estimateSegmentsDurationSec(segments: SpeechSegment[], speed: number): number {
  const words = segments.reduce(
    (acc, seg) => acc + seg.text.split(/\s+/).filter(Boolean).length,
    0,
  );
  const pauseSec = segments.reduce((acc, seg) => acc + seg.pauseAfterMs / 1000, 0);
  const speechSec = (words / Math.max(0.5, 2.4 * speed));
  return Math.max(1.5, Math.round((speechSec + pauseSec) * 10) / 10);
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
