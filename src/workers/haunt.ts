// FANTOME damages as pure functions (neominitel-plus task 6.1). Moved unchanged from
// scripts/generate-transmissions.ts, which imports them back, so the committed level files stay
// byte-identical; 3615 DEFI uses them in the worker to haunt a player's page.
import type { LevelDamage } from '../fantome/types';
import { createChannel, modulate, writeWav } from '../modem';
import type { HauntingName } from '../services/types';

const DRONE_DB_BELOW_MODEM = 22; // >= 20 dB below modem signal (Req 5.1)
const NORMALIZE_PEAK_DBFS = -1; // -1 dBFS peak normalization (design.md step 5)
const DEMOD_CHUNK_SAMPLES = 4096;

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a deterministic procedural low-frequency drone (sum of 3 sines in `[55, 220] Hz`
 * with slow random amplitude modulation, `22 dB` below a `0.5`-peak V.23 carrier; Req 5.1).
 */
export function generateProceduralDrone(
  length: number,
  sampleRate: number,
  seed: number,
): Float32Array {
  const rng = createSeededRng((seed ^ 0xfa70_3615) >>> 0);
  const f1 = 58 + rng() * 22; // 58..80 Hz
  const f2 = 104 + rng() * 34; // 104..138 Hz
  const f3 = 162 + rng() * 48; // 162..210 Hz (< 220 Hz, well below 300 Hz backward band)
  const freqs = [f1, f2, f3];
  const lfoRates = [0.14 + rng() * 0.16, 0.19 + rng() * 0.18, 0.11 + rng() * 0.15];
  const carrierPhases = [rng() * 2 * Math.PI, rng() * 2 * Math.PI, rng() * 2 * Math.PI];
  const lfoPhases = [rng() * 2 * Math.PI, rng() * 2 * Math.PI, rng() * 2 * Math.PI];

  const raw = new Float32Array(length);
  let sumSq = 0;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let sample = 0;
    for (let k = 0; k < 3; k++) {
      const env = 0.72 + 0.28 * Math.sin(2 * Math.PI * lfoRates[k] * t + lfoPhases[k]);
      sample += env * Math.sin(2 * Math.PI * freqs[k] * t + carrierPhases[k]);
    }
    raw[i] = sample;
    sumSq += sample * sample;
  }

  const rawRms = length > 0 ? Math.sqrt(sumSq / length) : 1;
  // Modem peak amplitude A = 0.5 => RMS = 0.5 / sqrt(2)
  const modemRms = 0.5 / Math.SQRT2;
  const targetDroneRms = modemRms * Math.pow(10, -DRONE_DB_BELOW_MODEM / 20);
  const scale = rawRms > 0 ? targetDroneRms / rawRms : 0;

  for (let i = 0; i < length; i++) {
    raw[i] *= scale;
  }
  return raw;
}

/**
 * Normalizes a buffer so its absolute peak equals `-1 dBFS`.
 */
export function normalizeToMinusOneDbfs(samples: Float32Array): Float32Array {
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (Number.isFinite(a) && a > maxAbs) {
      maxAbs = a;
    }
  }
  const out = new Float32Array(samples.length);
  const targetPeak = Math.pow(10, NORMALIZE_PEAK_DBFS / 20);
  const scale = maxAbs > 0 ? targetPeak / maxAbs : 1;
  for (let i = 0; i < samples.length; i++) {
    out[i] = Number.isFinite(samples[i]) ? samples[i] * scale : 0;
  }
  return out;
}

export function applyWhisperBurstWaveChannel(
  clean: Float32Array,
  singlePassSamples: number,
  gapMs: number,
  sampleRate: number,
  seed: number,
  cleanEbN0Db: number,
  burstWave: {
    readonly cyclesPerPass: number;
    readonly duty: number;
    readonly burstEbN0Db: number;
  },
): Float32Array {
  const chRes = createChannel({
    sampleRate,
    seed: seed >>> 0,
    channel: 'forward',
    signalAmplitude: 0.5,
    noise: { kind: 'ebN0', db: cleanEbN0Db },
  });
  if (!chRes.ok) {
    throw new Error(`createChannel failed: ${JSON.stringify(chRes.error)}`);
  }
  const ch = chRes.value;

  // Constant-frequency interference wave across the page body, out of phase with the
  // repetition period by +3/7 cycle so every cell lands in the clean Eb/N0 window on >= 3 passes
  // while every single pass suffers >= 50% code-row CER. Keep the 120 ms lead-in (carrier + FF)
  // and the inter-pass idle gap at cleanEbN0Db so adaptive init and pageEnd framing stay exact.
  const leadCleanSamples = Math.round(0.12 * sampleRate);
  const tailCleanSamples = Math.round((gapMs / 1000) * sampleRate);
  const bodySamples = Math.max(
    1,
    singlePassSamples - leadCleanSamples - tailCleanSamples,
  );
  const wavePeriodSamples = bodySamples / (burstWave.cyclesPerPass + 3 / 7);
  const phaseRng = createSeededRng((seed ^ 0x4c34_7768) >>> 0);
  const initialPhase = phaseRng();

  const chunks: Float32Array[] = [];
  const stepSamples = Math.max(64, Math.round(0.008 * sampleRate)); // 8 ms (~1 char) resolution
  let currentlyInBurst = false;

  for (let pos = 0; pos < clean.length; pos += stepSamples) {
    const end = Math.min(clean.length, pos + stepSamples);
    const mid = 0.5 * (pos + end);
    const passIdx = Math.floor(mid / singlePassSamples);
    const offsetInPass = mid - passIdx * singlePassSamples;
    const inPageBody =
      offsetInPass >= leadCleanSamples &&
      offsetInPass < singlePassSamples - tailCleanSamples;

    let wantBurst = false;
    if (inPageBody) {
      const bodyElapsed =
        passIdx * bodySamples + (offsetInPass - leadCleanSamples);
      const rawPhase = initialPhase + bodyElapsed / wavePeriodSamples;
      const fracPhase = rawPhase - Math.floor(rawPhase);
      wantBurst = fracPhase < burstWave.duty;
    }

    if (wantBurst !== currentlyInBurst) {
      ch.setParams({
        noise: {
          kind: 'ebN0',
          db: wantBurst ? burstWave.burstEbN0Db : cleanEbN0Db,
        },
      });
      currentlyInBurst = wantBurst;
    }
    chunks.push(ch.process(clean.subarray(pos, end)));
  }
  chunks.push(ch.flush());

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

export function applyStreamedChannel(
  clean: Float32Array,
  sampleRate: number,
  seed: number,
  options: { ebN0Db?: number; offsetHz?: number },
): Float32Array {
  const chRes = createChannel({
    sampleRate,
    seed: seed >>> 0,
    channel: 'forward',
    signalAmplitude: 0.5,
    noise:
      options.ebN0Db !== undefined
        ? { kind: 'ebN0', db: options.ebN0Db }
        : undefined,
    offsetHz: options.offsetHz ?? 0,
  });
  if (!chRes.ok) {
    throw new Error(`createChannel failed: ${JSON.stringify(chRes.error)}`);
  }
  const ch = chRes.value;
  const chunks: Float32Array[] = [];
  for (let pos = 0; pos < clean.length; pos += DEMOD_CHUNK_SAMPLES) {
    chunks.push(
      ch.process(clean.subarray(pos, Math.min(clean.length, pos + DEMOD_CHUNK_SAMPLES))),
    );
  }
  chunks.push(ch.flush());

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Float32Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}


// ---------------------------------------------------------------- 3615 DEFI (neominitel-plus 6.1)

/** Sample rate of haunted transmissions: the same as the FANTOME level files. */
export const HAUNT_SAMPLE_RATE = 16_000;

/**
 * Damage of each challenge haunting, copied from content/fantome/levels.json (L2..L5). A test
 * checks that they stay equal; the JSON holds the plain level codes, so app code never imports it.
 */
export const HAUNT_DAMAGES = {
  parasites: { kind: 'noise', ebN0Db: 13.5 },
  desaccord: { kind: 'offset', offsetHz: 380, ebN0Db: 18 },
  murmure: { kind: 'whisper', ebN0Db: 18, repeats: 7, gapMs: 800, burstWave: { cyclesPerPass: 8, duty: 0.33, burstEbN0Db: 3.5 } },
  retour: { kind: 'backward', decoyPage: 'defi/leurre', ebN0Db: 18 },
} as const satisfies Record<HauntingName, LevelDamage>;

export interface HauntRequest {
  readonly bytes: Uint8Array;
  readonly haunting: HauntingName;
  readonly seed: number;
  /** Forward-channel decoy page for `retour`. */
  readonly decoyBytes?: Uint8Array;
  readonly sampleRate?: number;
}

function mustModulate(bytes: Uint8Array, sampleRate: number, channel: 'forward' | 'backward', tailIdleMs: number): Float32Array {
  const mod = modulate(bytes, { sampleRate, channel, tailIdleMs });
  if (!mod.ok) throw new Error(`modulate failed: ${JSON.stringify(mod.error)}`);
  return mod.value;
}

/**
 * Samples of a haunted transmission (same steps as `synthesizeLevelWav` in the generator:
 * modulation, damage, procedural drone, -1 dBFS peak). Deterministic for a seed.
 */
export function synthesizeHaunting(req: HauntRequest): Float32Array {
  const fs = req.sampleRate ?? HAUNT_SAMPLE_RATE;
  const seed = req.seed >>> 0;
  let damaged: Float32Array;
  switch (req.haunting) {
    case 'parasites': {
      const d = HAUNT_DAMAGES.parasites;
      damaged = applyStreamedChannel(mustModulate(req.bytes, fs, 'forward', 350), fs, seed, { ebN0Db: d.ebN0Db });
      break;
    }
    case 'desaccord': {
      const d = HAUNT_DAMAGES.desaccord;
      damaged = applyStreamedChannel(mustModulate(req.bytes, fs, 'forward', 350), fs, seed, { ebN0Db: d.ebN0Db, offsetHz: d.offsetHz });
      break;
    }
    case 'murmure': {
      const d = HAUNT_DAMAGES.murmure;
      const single = mustModulate(req.bytes, fs, 'forward', d.gapMs);
      const repeated = new Float32Array(single.length * d.repeats);
      for (let r = 0; r < d.repeats; r++) repeated.set(single, r * single.length);
      damaged = applyWhisperBurstWaveChannel(repeated, single.length, d.gapMs, fs, seed, d.ebN0Db, d.burstWave);
      break;
    }
    case 'retour': {
      const d = HAUNT_DAMAGES.retour;
      const fwd = req.decoyBytes ? mustModulate(req.decoyBytes, fs, 'forward', 350) : new Float32Array(0);
      const bwd = mustModulate(req.bytes, fs, 'backward', 350);
      const mixed = new Float32Array(Math.max(fwd.length, bwd.length));
      for (let i = 0; i < mixed.length; i++) {
        mixed[i] = 0.5 * (i < fwd.length ? fwd[i] : 0) + 0.5 * (i < bwd.length ? bwd[i] : 0);
      }
      damaged = applyStreamedChannel(mixed, fs, seed, { ebN0Db: d.ebN0Db });
      break;
    }
  }
  const drone = generateProceduralDrone(damaged.length, fs, seed);
  const combined = new Float32Array(damaged.length);
  for (let i = 0; i < combined.length; i++) combined[i] = damaged[i] + drone[i];
  return normalizeToMinusOneDbfs(combined);
}

/** 16-bit WAV bytes of a haunted transmission, ready for the real-time WAV path of the engine. */
export function synthesizeHauntingWav(req: HauntRequest): Uint8Array {
  const fs = req.sampleRate ?? HAUNT_SAMPLE_RATE;
  const wav = writeWav(synthesizeHaunting(req), fs);
  if (!wav.ok) throw new Error(`writeWav failed: ${JSON.stringify(wav.error)}`);
  return wav.value;
}
