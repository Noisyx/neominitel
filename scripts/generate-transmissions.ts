import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildAnyTransmissionPage,
  decoyPageFor,
} from '../content/fantome/transmission-pages-en';
import { normalizeFantomeCode } from '../src/fantome/normalize';
import type {
  FantomeFeature,
  FantomeManifest,
  LevelDamage,
  LevelSource,
  ManifestLevel,
  ManifestLevelEn,
} from '../src/fantome/types';
import {
  createDemodulator,
  modulate,
  readWav,
  writeWav,
  type ChannelId,
} from '../src/modem';
import {
  applyStreamedChannel,
  applyWhisperBurstWaveChannel,
  generateProceduralDrone,
  normalizeToMinusOneDbfs,
} from '../src/workers/haunt';
import {
  C0,
  cellErrorRate,
  createBlankScreen,
  createVideotexDecoder,
  decodeBytes,
  encodePage,
  type Screen,
} from '../src/videotex';
import {
  countScreenErrors,
  createEmptyVoteStore,
  getActiveVoteSummary,
  recordCompletedPageVote,
  selectDisplayedScreenForVote,
} from '../src/ui/vote-manager';

// The damage helpers live in src/workers/haunt.ts (neominitel-plus task 6.1), shared with 3615 DEFI.
export { generateProceduralDrone, normalizeToMinusOneDbfs };

export const FANTOME_WAV_SAMPLE_RATE = 16_000;
export const MAX_SEED_ATTEMPTS = 50;
export const DEFAULT_MANIFEST_SALT = '3615fantome20120630velizyptt0001';

const PAGE_GAP_IDLE_SEC = 0.3;
const DEMOD_CHUNK_SAMPLES = 4096;

export interface VerificationOutcome {
  readonly ok: boolean;
  readonly reason?: string;
  readonly cerFeatureOn: number;
  readonly cerFeatureOff?: number;
  readonly pageErrorCellsOn: number;
  readonly receptionsGroupedOn: number;
  readonly minCodeRowAgreeOn?: number;
}

/**
 * Computes `hex(SHA-256(salt + normalizeFantomeCode(code)))` (`fantome/design.md`).
 */
export function hashLevelCode(salt: string, code: string): string {
  const normalized = normalizeFantomeCode(code);
  return createHash('sha256')
    .update(`${salt}${normalized}`, 'utf8')
    .digest('hex');
}

/**
 * Synthesizes a single candidate 16-bit PCM WAV for `level` and `seedCandidate`
 * (`fantome/design.md` "Generation pipeline" steps 1–5).
 */
export function synthesizeLevelWav(
  level: LevelSource,
  seedCandidate: number,
  sampleRate = FANTOME_WAV_SAMPLE_RATE,
): { wavBytes: Uint8Array; referenceScreen: Screen } {
  const txPage = buildAnyTransmissionPage(
    level.transmissionPage,
    level.code,
    level.codeRow,
  );
  const encoded = encodePage(txPage);
  if (!encoded.ok) {
    throw new Error(
      `Failed to encode ${level.transmissionPage}: ${JSON.stringify(encoded.error)}`,
    );
  }
  const referenceScreen = decodeBytes(encoded.value.bytes);

  let damagedSignal: Float32Array;

  switch (level.damage.kind) {
    case 'clean': {
      const mod = modulate(encoded.value.bytes, {
        sampleRate,
        channel: 'forward',
        tailIdleMs: 350,
      });
      if (!mod.ok) {
        throw new Error(`modulate failed for ${level.id}: ${JSON.stringify(mod.error)}`);
      }
      damagedSignal = mod.value;
      break;
    }

    case 'noise': {
      const mod = modulate(encoded.value.bytes, {
        sampleRate,
        channel: 'forward',
        tailIdleMs: 350,
      });
      if (!mod.ok) {
        throw new Error(`modulate failed for ${level.id}: ${JSON.stringify(mod.error)}`);
      }
      damagedSignal = applyStreamedChannel(mod.value, sampleRate, seedCandidate, {
        ebN0Db: level.damage.ebN0Db,
      });
      break;
    }

    case 'offset': {
      const mod = modulate(encoded.value.bytes, {
        sampleRate,
        channel: 'forward',
        tailIdleMs: 350,
      });
      if (!mod.ok) {
        throw new Error(`modulate failed for ${level.id}: ${JSON.stringify(mod.error)}`);
      }
      damagedSignal = applyStreamedChannel(mod.value, sampleRate, seedCandidate, {
        ebN0Db: level.damage.ebN0Db,
        offsetHz: level.damage.offsetHz,
      });
      break;
    }

    case 'whisper': {
      const singleMod = modulate(encoded.value.bytes, {
        sampleRate,
        channel: 'forward',
        tailIdleMs: level.damage.gapMs,
      });
      if (!singleMod.ok) {
        throw new Error(
          `modulate failed for ${level.id}: ${JSON.stringify(singleMod.error)}`,
        );
      }
      const singleLen = singleMod.value.length;
      const repeated = new Float32Array(singleLen * level.damage.repeats);
      for (let r = 0; r < level.damage.repeats; r++) {
        repeated.set(singleMod.value, r * singleLen);
      }
      if (level.damage.burstWave !== undefined) {
        damagedSignal = applyWhisperBurstWaveChannel(
          repeated,
          singleLen,
          level.damage.gapMs,
          sampleRate,
          seedCandidate,
          level.damage.ebN0Db,
          level.damage.burstWave,
        );
      } else {
        damagedSignal = applyStreamedChannel(repeated, sampleRate, seedCandidate, {
          ebN0Db: level.damage.ebN0Db,
        });
      }
      break;
    }

    case 'backward': {
      const decoyEncoded = encodePage(decoyPageFor(level.damage.decoyPage));
      if (!decoyEncoded.ok) {
        throw new Error('Failed to encode decoy page for L5');
      }
      const fwdMod = modulate(decoyEncoded.value.bytes, {
        sampleRate,
        channel: 'forward',
        tailIdleMs: 350,
      });
      const bwdMod = modulate(encoded.value.bytes, {
        sampleRate,
        channel: 'backward',
        tailIdleMs: 350,
      });
      if (!fwdMod.ok || !bwdMod.ok) {
        throw new Error(`L5 dual modulation failed`);
      }
      const totalLen = Math.max(fwdMod.value.length, bwdMod.value.length);
      const mixed = new Float32Array(totalLen);
      for (let i = 0; i < totalLen; i++) {
        const f = i < fwdMod.value.length ? fwdMod.value[i] : 0;
        const b = i < bwdMod.value.length ? bwdMod.value[i] : 0;
        mixed[i] = 0.5 * f + 0.5 * b;
      }
      damagedSignal = applyStreamedChannel(mixed, sampleRate, seedCandidate, {
        ebN0Db: level.damage.ebN0Db,
      });
      break;
    }
  }

  const drone = generateProceduralDrone(
    damagedSignal.length,
    sampleRate,
    seedCandidate,
  );
  const combined = new Float32Array(damagedSignal.length);
  for (let i = 0; i < combined.length; i++) {
    combined[i] = damagedSignal[i] + drone[i];
  }

  const normalized = normalizeToMinusOneDbfs(combined);
  const wavRes = writeWav(normalized, sampleRate);
  if (!wavRes.ok) {
    throw new Error(`writeWav failed for ${level.id}: ${JSON.stringify(wavRes.error)}`);
  }

  return {
    wavBytes: wavRes.value,
    referenceScreen,
  };
}

/**
 * Decodes a WAV buffer in Node using the exact same streaming chunk + `pageEnd` + similarity-vote
 * pipeline as the web application (`fantome/design.md` step 6).
 */
export function decodeWavWithAppPipeline(
  wavBytes: Uint8Array,
  options: {
    channel: ChannelId;
    threshold: 'fixed' | 'adaptive';
    voteOn: boolean;
  },
): {
  finalScreen: Screen;
  receptionsInActiveVote: number;
  activeVoteAgree?: Uint8Array;
} {
  const parsed = readWav(wavBytes);
  if (!parsed.ok) {
    throw new Error(`readWav failed: ${JSON.stringify(parsed.error)}`);
  }
  const { samples, sampleRate } = parsed.value;

  const demodRes = createDemodulator({
    sampleRate,
    channel: options.channel,
    threshold: options.threshold,
  });
  if (!demodRes.ok) {
    throw new Error(
      `createDemodulator(${options.channel}) failed: ${JSON.stringify(demodRes.error)}`,
    );
  }
  const demod = demodRes.value;
  const vtxDecoder = createVideotexDecoder();
  const idleSamplesThreshold = Math.round(PAGE_GAP_IDLE_SEC * sampleRate);

  let voteStore = createEmptyVoteStore();
  let pageActive = false;
  let pageStartedByFf = false;
  let lastCharSample = 0;
  let streamCursor = 0;
  let latestScreen = createBlankScreen();
  let recentErrorCount = 0;

  function commitCompletedPage(): void {
    const stats = vtxDecoder.stats();
    const completed = vtxDecoder.screen();
    const visitedMask = vtxDecoder.visitedMask();
    const wasStartedByFf = pageStartedByFf;
    vtxDecoder.reset();
    pageActive = false;
    pageStartedByFf = false;
    recentErrorCount = 0;

    if (!wasStartedByFf && stats.printable < 16) {
      return;
    }
    latestScreen = completed;
    voteStore = recordCompletedPageVote(
      voteStore,
      completed,
      'Fichier',
      visitedMask,
    );
  }

  function handleEvents(
    events: ReturnType<typeof demod.push>,
    chunkEndSample: number,
  ): void {
    for (const ev of events) {
      if (ev.type === 'carrier') {
        if (!ev.on && pageActive) {
          commitCompletedPage();
        }
      } else if (ev.type === 'char') {
        if (pageActive && ev.atSample - lastCharSample >= idleSamplesThreshold) {
          commitCompletedPage();
        }
        let hasError = !ev.parityOk || !ev.framingOk;
        if (
          !hasError &&
          (ev.value & 0x7f) === C0.FF &&
          pageActive &&
          recentErrorCount > 0
        ) {
          hasError = true;
        }
        const isCleanFf = !hasError && (ev.value & 0x7f) === C0.FF;
        if (isCleanFf && pageActive) {
          if (vtxDecoder.stats().printable >= 20) {
            commitCompletedPage();
          } else {
            vtxDecoder.reset();
            pageActive = false;
            pageStartedByFf = false;
            recentErrorCount = 0;
          }
        }
        const { changed } = vtxDecoder.push({
          value: ev.value,
          error: hasError,
        });
        const isPageClear = isCleanFf && changed.length === 960;
        if (isPageClear) {
          pageActive = true;
          pageStartedByFf = true;
        } else if (!pageActive) {
          pageActive = true;
        }
        lastCharSample = ev.atSample;
        recentErrorCount = hasError
          ? Math.min(4, recentErrorCount + 1)
          : Math.max(0, recentErrorCount - 1);
      }
    }

    if (pageActive && chunkEndSample - lastCharSample >= idleSamplesThreshold) {
      commitCompletedPage();
    }
  }

  for (let offset = 0; offset < samples.length; offset += DEMOD_CHUNK_SAMPLES) {
    const end = Math.min(samples.length, offset + DEMOD_CHUNK_SAMPLES);
    streamCursor = end;
    const evs = demod.push(samples.subarray(offset, end));
    handleEvents(evs, streamCursor);
  }

  const flushed = demod.flush();
  handleEvents(flushed, streamCursor);
  if (pageActive) {
    commitCompletedPage();
  }

  const finalScreen = selectDisplayedScreenForVote(
    voteStore,
    options.voteOn,
    latestScreen,
  );
  const summary = getActiveVoteSummary(voteStore);

  return {
    finalScreen,
    receptionsInActiveVote: summary?.receptions ?? 0,
    activeVoteAgree:
      voteStore.activePageId && voteStore.buckets[voteStore.activePageId]
        ? voteStore.buckets[voteStore.activePageId].latestResult.agree
        : undefined,
  };
}

function featureModes(feature: FantomeFeature): {
  on: { channel: ChannelId; threshold: 'fixed' | 'adaptive'; voteOn: boolean };
  off?: { channel: ChannelId; threshold: 'fixed' | 'adaptive'; voteOn: boolean };
} {
  switch (feature) {
    case 'none':
    case 'parity':
      return {
        on: { channel: 'forward', threshold: 'adaptive', voteOn: true },
      };
    case 'adaptive':
      return {
        on: { channel: 'forward', threshold: 'adaptive', voteOn: true },
        off: { channel: 'forward', threshold: 'fixed', voteOn: true },
      };
    case 'vote':
      return {
        on: { channel: 'forward', threshold: 'adaptive', voteOn: true },
        off: { channel: 'forward', threshold: 'adaptive', voteOn: false },
      };
    case 'backward':
      return {
        on: { channel: 'backward', threshold: 'adaptive', voteOn: true },
        off: { channel: 'forward', threshold: 'adaptive', voteOn: true },
      };
  }
}

/**
 * Verifies a WAV file against Requirements 4.3–4.5 (`H2`, `H3`, and L2 parity isolation).
 */
export function verifyLevelWav(
  level: LevelSource,
  wavBytes: Uint8Array,
): VerificationOutcome {
  const txPage = buildAnyTransmissionPage(
    level.transmissionPage,
    level.code,
    level.codeRow,
  );
  const enc = encodePage(txPage);
  if (!enc.ok) {
    return {
      ok: false,
      reason: `encodePage failed for ${level.id}`,
      cerFeatureOn: 1,
      pageErrorCellsOn: 0,
      receptionsGroupedOn: 0,
    };
  }
  const refScreen = decodeBytes(enc.value.bytes);
  const modes = featureModes(level.feature);

  const onRun = decodeWavWithAppPipeline(wavBytes, modes.on);
  const cerOn = cellErrorRate(onRun.finalScreen, refScreen, [level.codeRow]);
  const pageErrorsOn = countScreenErrors(onRun.finalScreen);
  let minCodeRowAgreeOn: number | undefined;
  if (onRun.activeVoteAgree !== undefined) {
    let minA = 255;
    for (let c = 0; c < 40; c++) {
      const a = onRun.activeVoteAgree[level.codeRow * 40 + c];
      if (a < minA) minA = a;
    }
    minCodeRowAgreeOn = minA;
  }

  if (cerOn !== 0) {
    return {
      ok: false,
      reason: `feature ON codeRow CER = ${(cerOn * 100).toFixed(1)}% (must be 0%)`,
      cerFeatureOn: cerOn,
      pageErrorCellsOn: pageErrorsOn,
      receptionsGroupedOn: onRun.receptionsInActiveVote,
    };
  }

  // Requirement 4.5: L2 must have >= 1 error cell on the page, 0 on the code row
  if (level.id === 'L2' || level.feature === 'parity') {
    if (pageErrorsOn < 3) {
      return {
        ok: false,
        reason: `L2 has only ${pageErrorsOn} error cell(s) on the page (expected visible parity errors >= 3)`,
        cerFeatureOn: cerOn,
        pageErrorCellsOn: pageErrorsOn,
        receptionsGroupedOn: onRun.receptionsInActiveVote,
      };
    }
  }

  // For L4 whisper, ensure the similarity matcher grouped multiple repetitions into the vote
  if (level.damage.kind === 'whisper' && onRun.receptionsInActiveVote < 4) {
    return {
      ok: false,
      reason: `whisper grouped only ${onRun.receptionsInActiveVote} receptions into the active vote`,
      cerFeatureOn: cerOn,
      pageErrorCellsOn: pageErrorsOn,
      receptionsGroupedOn: onRun.receptionsInActiveVote,
    };
  }

  // Requirement 4.4: L3, L4, L5 with feature OFF must have codeRow CER >= 50%
  if (modes.off) {
    const offRun = decodeWavWithAppPipeline(wavBytes, modes.off);
    const cerOff = cellErrorRate(offRun.finalScreen, refScreen, [level.codeRow]);
    if (cerOff < 0.5) {
      return {
        ok: false,
        reason: `feature OFF codeRow CER = ${(cerOff * 100).toFixed(1)}% (must be >= 50%)`,
        cerFeatureOn: cerOn,
        cerFeatureOff: cerOff,
        pageErrorCellsOn: pageErrorsOn,
        receptionsGroupedOn: onRun.receptionsInActiveVote,
      };
    }

    return {
      ok: true,
      cerFeatureOn: cerOn,
      cerFeatureOff: cerOff,
      pageErrorCellsOn: pageErrorsOn,
      receptionsGroupedOn: onRun.receptionsInActiveVote,
      minCodeRowAgreeOn,
    };
  }

  return {
    ok: true,
    cerFeatureOn: cerOn,
    pageErrorCellsOn: pageErrorsOn,
    receptionsGroupedOn: onRun.receptionsInActiveVote,
    minCodeRowAgreeOn,
  };
}

export type GenerateLang = 'fr' | 'en' | 'all';

export interface GenerateOptions {
  readonly levelsPath?: string;
  readonly outDir?: string;
  readonly sampleRate?: number;
  readonly salt?: string;
  readonly quiet?: boolean;
  /**
   * Which recordings to (re)generate. Default `'all'`. With `'en'` the French WAVs and the French
   * manifest entries already in `outDir` are left untouched (the manifest must exist); with `'fr'`
   * the English entries already in the manifest are kept.
   */
  readonly lang?: GenerateLang;
}

/**
 * The level as generated in `lang`: the English variant swaps page, code, seed and decoy page and
 * keeps the damage. Returns `null` when the level has no English variant.
 */
export function localizeLevel(
  level: LevelSource,
  lang: 'fr' | 'en',
): LevelSource | null {
  if (lang === 'fr') return level;
  const en = level.en;
  if (en === undefined) return null;
  const damage: LevelDamage =
    level.damage.kind === 'backward' && en.decoyPage !== undefined
      ? { ...level.damage, decoyPage: en.decoyPage }
      : level.damage;
  return {
    ...level,
    transmissionPage: en.transmissionPage,
    code: en.code,
    seed: en.seed,
    damage,
  };
}

/** Seed search of one (possibly localized) level: first seed that passes verification with margin. */
function searchLevelSeed(
  level: LevelSource,
  sampleRate: number,
  quiet: boolean,
  label: string,
): { seed: number; wav: Uint8Array } {
  let lastFailure = 'unknown failure';

  for (let attempt = 0; attempt < MAX_SEED_ATTEMPTS; attempt++) {
    const candidateSeed = level.seed + attempt;
    const { wavBytes } = synthesizeLevelWav(level, candidateSeed, sampleRate);
    const check = verifyLevelWav(level, wavBytes);
    // For L4 whisper generation, require >= 3 agreeing votes on every code-row cell and
    // >= 60% feature-OFF CER so acoustic playback perturbations and extra bursts retain margin.
    const hasGenerationMargin =
      level.damage.kind !== 'whisper' ||
      ((check.minCodeRowAgreeOn ?? 0) >= 3 &&
        (check.cerFeatureOff ?? 0) >= 0.6);
    if (check.ok && hasGenerationMargin) {
      if (!quiet) {
        const offText =
          check.cerFeatureOff !== undefined
            ? `, feature-OFF CER=${(check.cerFeatureOff * 100).toFixed(0)}%`
            : '';
        const agreeText =
          check.minCodeRowAgreeOn !== undefined && level.damage.kind === 'whisper'
            ? `, minAgree=${check.minCodeRowAgreeOn}`
            : '';
        console.log(
          `[fantome] ${label} (${level.title}): OK on seed ${candidateSeed} (attempt ${attempt + 1}/${MAX_SEED_ATTEMPTS}, pageErrors=${check.pageErrorCellsOn}${agreeText}${offText})`,
        );
      }
      return { seed: candidateSeed, wav: wavBytes };
    }
    lastFailure = `seed ${candidateSeed}: ${
      check.ok
        ? `insufficient margin (minAgree=${check.minCodeRowAgreeOn ?? 0}, cerOff=${((check.cerFeatureOff ?? 0) * 100).toFixed(0)}%)`
        : (check.reason ?? 'failed')
    }`;
  }

  throw new Error(
    `[fantome] Level ${label} (${level.title}) failed verification across all ${MAX_SEED_ATTEMPTS} seeds. Last attempt: ${lastFailure}`,
  );
}

export function generateAllTransmissions(
  options?: GenerateOptions,
): FantomeManifest {
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const levelsPath =
    options?.levelsPath ?? join(rootDir, 'content', 'fantome', 'levels.json');
  const outDir = options?.outDir ?? join(rootDir, 'public', 'transmissions');
  const sampleRate = options?.sampleRate ?? FANTOME_WAV_SAMPLE_RATE;
  const lang = options?.lang ?? 'all';
  const quiet = options?.quiet ?? false;
  const manifestPath = join(outDir, 'manifest.json');

  const levels = JSON.parse(
    readFileSync(levelsPath, 'utf8'),
  ) as readonly LevelSource[];
  mkdirSync(outDir, { recursive: true });

  const existing: FantomeManifest | null = existsSync(manifestPath)
    ? (JSON.parse(readFileSync(manifestPath, 'utf8')) as FantomeManifest)
    : null;
  if (lang === 'en' && existing === null) {
    throw new Error(
      `[fantome] --lang en needs the French manifest at ${manifestPath} (run the French generation first)`,
    );
  }
  // English-only runs keep the salt of the committed French manifest.
  const salt =
    lang === 'en' && existing !== null
      ? existing.salt
      : (options?.salt ?? DEFAULT_MANIFEST_SALT);

  const manifestLevels: ManifestLevel[] = [];

  for (const level of levels) {
    const previous = existing?.levels.find((l) => l.id === level.id);

    // French part: regenerated, or copied untouched from the committed manifest (English-only run).
    let frEntry: Omit<ManifestLevel, 'en'>;
    if (lang === 'en') {
      if (previous === undefined) {
        throw new Error(`[fantome] --lang en: level ${level.id} missing from the French manifest`);
      }
      frEntry = {
        id: previous.id,
        title: previous.title,
        hint: previous.hint,
        storyPage: previous.storyPage,
        wav: previous.wav,
        feature: previous.feature,
        codeHash: previous.codeHash,
        seedUsed: previous.seedUsed,
      };
    } else {
      const found = searchLevelSeed(level, sampleRate, quiet, level.id);
      const wavFilename = `${level.id}.wav`;
      writeFileSync(join(outDir, wavFilename), found.wav);
      frEntry = {
        id: level.id,
        title: level.title,
        hint: level.hint,
        storyPage: level.storyPage,
        wav: `transmissions/${wavFilename}`,
        feature: level.feature,
        codeHash: hashLevelCode(salt, level.code),
        seedUsed: found.seed,
      };
    }

    // English part: regenerated, or kept from the committed manifest (French-only run).
    let enEntry: ManifestLevelEn | undefined;
    if (lang === 'fr') {
      enEntry = previous?.en !== undefined && existing?.salt === salt ? previous.en : undefined;
    } else {
      const enLevel = localizeLevel(level, 'en');
      if (enLevel !== null) {
        const found = searchLevelSeed(enLevel, sampleRate, quiet, `${level.id} [en]`);
        const wavFilename = `${level.id}.en.wav`;
        writeFileSync(join(outDir, wavFilename), found.wav);
        enEntry = {
          wav: `transmissions/${wavFilename}`,
          codeHash: hashLevelCode(salt, enLevel.code),
          seedUsed: found.seed,
        };
      }
    }

    manifestLevels.push(enEntry === undefined ? frEntry : { ...frEntry, en: enEntry });
  }

  const manifest: FantomeManifest = {
    version: 1,
    salt,
    levels: manifestLevels,
  };

  const manifestJsonText = `${JSON.stringify(manifest, null, 2)}\n`;
  writeFileSync(manifestPath, manifestJsonText, 'utf8');

  const defaultPublicOutDir = join(rootDir, 'public', 'transmissions');
  if (resolve(outDir) === resolve(defaultPublicOutDir)) {
    writeFileSync(
      join(rootDir, 'src', 'fantome', 'manifest.json'),
      manifestJsonText,
      'utf8',
    );
  }

  return manifest;
}

export function verifyCommittedTransmissions(options?: {
  levelsPath?: string;
  outDir?: string;
  quiet?: boolean;
}): void {
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const levelsPath =
    options?.levelsPath ?? join(rootDir, 'content', 'fantome', 'levels.json');
  const outDir = options?.outDir ?? join(rootDir, 'public', 'transmissions');
  const manifestPath = join(outDir, 'manifest.json');

  if (!existsSync(manifestPath)) {
    throw new Error(`[fantome --verify-only] Missing manifest at ${manifestPath}`);
  }

  const defaultPublicOutDir = join(rootDir, 'public', 'transmissions');
  if (resolve(outDir) === resolve(defaultPublicOutDir)) {
    const srcManifestPath = join(rootDir, 'src', 'fantome', 'manifest.json');
    if (!existsSync(srcManifestPath)) {
      throw new Error(
        `[fantome --verify-only] Missing synced manifest at ${srcManifestPath}`,
      );
    }
    if (readFileSync(srcManifestPath, 'utf8') !== readFileSync(manifestPath, 'utf8')) {
      throw new Error(
        '[fantome --verify-only] src/fantome/manifest.json differs from public/transmissions/manifest.json',
      );
    }
  }

  const levels = JSON.parse(
    readFileSync(levelsPath, 'utf8'),
  ) as readonly LevelSource[];
  const manifest = JSON.parse(
    readFileSync(manifestPath, 'utf8'),
  ) as FantomeManifest;

  if (manifest.levels.length !== levels.length) {
    throw new Error(
      `[fantome --verify-only] Manifest has ${manifest.levels.length} levels, expected ${levels.length}`,
    );
  }

  for (let i = 0; i < levels.length; i++) {
    const src = levels[i];
    const entry = manifest.levels[i];
    if (entry.id !== src.id) {
      throw new Error(
        `[fantome --verify-only] Level mismatch at index ${i}: ${entry.id} != ${src.id}`,
      );
    }

    for (const lang of ['fr', 'en'] as const) {
      const level = localizeLevel(src, lang);
      const tag = lang === 'en' ? `${src.id} [en]` : src.id;
      const recording = lang === 'en' ? entry.en : entry;
      if (level === null) {
        if (recording !== undefined) {
          throw new Error(
            `[fantome --verify-only] ${tag} has a manifest entry but no English variant in levels.json`,
          );
        }
        continue;
      }
      if (recording === undefined) {
        throw new Error(`[fantome --verify-only] Missing manifest entry for ${tag}`);
      }
      const expectedHash = hashLevelCode(manifest.salt, level.code);
      if (recording.codeHash !== expectedHash) {
        throw new Error(`[fantome --verify-only] Hash mismatch for ${tag} in manifest.json`);
      }
      const wavName = lang === 'en' ? `${src.id}.en.wav` : `${src.id}.wav`;
      if (recording.wav !== `transmissions/${wavName}`) {
        throw new Error(
          `[fantome --verify-only] ${tag}: manifest wav is "${recording.wav}", expected "transmissions/${wavName}"`,
        );
      }
      const wavPath = join(outDir, wavName);
      if (!existsSync(wavPath)) {
        throw new Error(`[fantome --verify-only] Missing WAV file ${wavPath}`);
      }
      const wavBytes = new Uint8Array(readFileSync(wavPath));
      const check = verifyLevelWav(level, wavBytes);
      if (!check.ok) {
        throw new Error(
          `[fantome --verify-only] ${tag} WAV verification failed: ${check.reason ?? 'unknown'}`,
        );
      }
      if (!options?.quiet) {
        const offText =
          check.cerFeatureOff !== undefined
            ? `, feature-OFF CER=${(check.cerFeatureOff * 100).toFixed(0)}%`
            : '';
        console.log(
          `[fantome --verify-only] ${tag} verified OK (seedUsed=${recording.seedUsed}${offText})`,
        );
      }
    }
  }
}

function parseLangArg(argv: readonly string[]): GenerateLang {
  const idx = argv.indexOf('--lang');
  if (idx === -1) return 'all';
  const value = argv[idx + 1];
  if (value === 'fr' || value === 'en' || value === 'all') return value;
  throw new Error(`[fantome] --lang expects fr, en or all (got "${value ?? ''}")`);
}

const isDirectCliRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectCliRun) {
  const verifyOnly = process.argv.includes('--verify-only');
  try {
    if (verifyOnly) {
      verifyCommittedTransmissions();
    } else {
      generateAllTransmissions({ lang: parseLangArg(process.argv) });
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
