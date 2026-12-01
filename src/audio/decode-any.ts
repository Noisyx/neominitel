// neominitel-plus requirement 1.3: Fichier mode accepts any audio file the browser can decode
// (Opus/Ogg voice notes, M4A, MP3, WebM...). Non-WAV files are decoded by Web Audio on the main
// thread (codec work, not DSP), mixed down to mono and wrapped as a 16-bit WAV, so the worker keeps
// a single input format.
import { writeWav } from '../modem';

/** Sample rate used to decode compressed audio (Web Audio resamples to the context rate). */
export const DECODE_ANY_SAMPLE_RATE = 48000;

/** Extensions offered by the file picker in Fichier mode. */
export const AUDIO_FILE_ACCEPT =
  '.wav,.opus,.ogg,.oga,.m4a,.mp4,.aac,.mp3,.webm,.flac,audio/*';

/** True when the bytes start with a RIFF/WAVE header. */
export function isRiffWave(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const tag = (o: number): string => String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
  return tag(0) === 'RIFF' && tag(8) === 'WAVE';
}

/** Average of the channels (pure). One channel is returned as a copy. */
export function mixToMono(channels: readonly Float32Array[]): Float32Array {
  if (channels.length === 0) return new Float32Array(0);
  const n = Math.min(...channels.map((c) => c.length));
  const out = new Float32Array(n);
  if (channels.length === 1) {
    out.set(channels[0].subarray(0, n));
    return out;
  }
  const k = 1 / channels.length;
  for (const ch of channels) {
    for (let i = 0; i < n; i++) out[i] += ch[i] * k;
  }
  return out;
}

export type DecodeAnyResult =
  | { ok: true; wav: Uint8Array; converted: boolean }
  | { ok: false; message: string };

export const DECODE_ANY_ERROR_FR =
  "Ce fichier audio n'a pas pu être décodé par ce navigateur (format non pris en charge).";
export const DECODE_ANY_ERROR_EN =
  'This audio file could not be decoded by this browser (unsupported format).';

/**
 * WAV bytes for the worker: a WAV file is returned unchanged; any other file is decoded with
 * `decodeAudioData`, mixed to mono and written as a 16-bit WAV at DECODE_ANY_SAMPLE_RATE.
 */
export async function audioFileToWav(
  bytes: Uint8Array,
  lang?: 'fr' | 'en',
): Promise<DecodeAnyResult> {
  const DECODE_ANY_ERROR = lang === 'en' ? DECODE_ANY_ERROR_EN : DECODE_ANY_ERROR_FR;
  if (isRiffWave(bytes)) return { ok: true, wav: bytes, converted: false };
  if (typeof OfflineAudioContext === 'undefined') return { ok: false, message: DECODE_ANY_ERROR };
  try {
    const ctx = new OfflineAudioContext(1, 1, DECODE_ANY_SAMPLE_RATE);
    const copy = bytes.slice().buffer;
    const decoded = await ctx.decodeAudioData(copy);
    const channels: Float32Array[] = [];
    for (let c = 0; c < decoded.numberOfChannels; c++) channels.push(decoded.getChannelData(c));
    const mono = mixToMono(channels);
    if (mono.length === 0) return { ok: false, message: DECODE_ANY_ERROR };
    const wav = writeWav(mono, decoded.sampleRate);
    if (!wav.ok) return { ok: false, message: DECODE_ANY_ERROR };
    return { ok: true, wav: wav.value, converted: true };
  } catch {
    return { ok: false, message: DECODE_ANY_ERROR };
  }
}
