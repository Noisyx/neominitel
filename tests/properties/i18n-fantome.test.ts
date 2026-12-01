// English recordings of 3615 FANTOME (i18n spec, I8 and I9) and the runtime choice of the recording.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildAnyTransmissionPage,
  decoyPageFor,
} from '../../content/fantome/transmission-pages-en';
import { buildTransmissionPage } from '../../content/fantome/transmission-pages';
import {
  decodeWavWithAppPipeline,
  hashLevelCode,
  localizeLevel,
  verifyLevelWav,
} from '../../scripts/generate-transmissions';
import {
  checkFantomeCodeSync,
  type FantomeManifest,
  type LevelSource,
} from '../../src/fantome';
import { createFantomeService, lintPages } from '../../src/services';
import { rowToText, type Screen } from '../../src/videotex';

const ROOT = resolve(process.cwd());
const TRANSMISSIONS_DIR = join(ROOT, 'public', 'transmissions');

function loadLevels(): readonly LevelSource[] {
  return JSON.parse(
    readFileSync(join(ROOT, 'content', 'fantome', 'levels.json'), 'utf8'),
  ) as readonly LevelSource[];
}

function loadManifest(): FantomeManifest {
  return JSON.parse(
    readFileSync(join(TRANSMISSIONS_DIR, 'manifest.json'), 'utf8'),
  ) as FantomeManifest;
}

/** Every text row of a decoded screen, upper-cased. */
function screenText(screen: Screen): string {
  const rows: string[] = [];
  for (let r = 0; r < 25; r++) rows.push(rowToText(screen, r));
  return rows.join('\n').toUpperCase();
}

function upperAscii(code: string): string {
  return code
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

/** French committed values (manifest before the English recordings were added). */
const FRENCH_MANIFEST_EXPECTED = [
  { id: 'L1', codeHash: '60fa09872d17b16dbb95dff6af379147eb2cb41530267fd0f6f74f16bf68d328', seedUsed: 1001 },
  { id: 'L2', codeHash: '14f7b8c23c874cbedcf8a7732580809ec5f33919c3e05fb715d4a123637889bf', seedUsed: 2003 },
  { id: 'L3', codeHash: 'b5931e330bc7f3a45c1a234d53e212e8a06ced97151cc5b8305d8dbad0248cd4', seedUsed: 3001 },
  { id: 'L4', codeHash: 'bfb10c4e3498c8268bca365c9c6cec3ac63268054d6ea87c5d1d30978f99d894', seedUsed: 4015 },
  { id: 'L5', codeHash: '248f3d028276601d09edcfe85cbe7d559cd3c7e7af527fab8368e11670723828', seedUsed: 5001 },
] as const;

/** SHA-256 of the five French WAV files before the English recordings were added. */
const FRENCH_WAV_SHA256 = {
  L1: 'FEBFC1D8E8DBEAB99CED69D76729B4AD08851151EAB5D485EAB0D27336411F07',
  L2: '4520BD4EAE72DD96EDB29A39CF534919D96B788C0268C6A33BF7FB5625CA427A',
  L3: '3B665F163D9FBD8D2775D252D818111519CF55715F6DC318E244850FDA10A7F7',
  L4: '15479F491DE36D6077A0500911BB2C846861E82BBD80421038060BAB765591C2',
  L5: 'BBEB8E73EE5FAA012FFD7163EC6CB560914DA533AEC157F73B113C73DF7F6B37',
} as const;

describe('i18n: English recordings of 3615 FANTOME', () => {
  it('English transmission pages: same mosaics and code row as French, A6 lint, plain ASCII, status within 40 characters', () => {
    const levels = loadLevels();
    const pages = [];
    for (const lvl of levels) {
      expect(lvl.en, lvl.id).toBeDefined();
      if (!lvl.en) continue;
      const fr = buildTransmissionPage(lvl.transmissionPage, lvl.code, lvl.codeRow);
      const en = buildAnyTransmissionPage(lvl.en.transmissionPage, lvl.en.code, lvl.codeRow);
      expect(en.id).toBe(`${lvl.transmissionPage}@en`);
      expect(JSON.stringify(en.mosaics ?? [])).toBe(JSON.stringify(fr.mosaics ?? []));
      expect(en.rows.some((r) => r.row === lvl.codeRow)).toBe(true);
      pages.push(en);
    }
    pages.push(decoyPageFor('fantome/decoy-l5@en'));
    const report = lintPages(pages);
    expect(report.issues).toEqual([]);
    for (const p of pages) {
      for (const r of p.rows) {
        for (const s of r.segments) {
          expect(/^[\x20-\x7e]*$/.test(s.text), `${p.id} row ${r.row}: ${s.text}`).toBe(true);
        }
      }
      expect((p.status ?? '').length, p.id).toBeLessThanOrEqual(40);
    }
  });

  it(
    'I8 English recordings: every level has an English recording whose decoded page shows the English code and no French code, and whose hash matches',
    () => {
      const levels = loadLevels();
      const manifest = loadManifest();
      expect(manifest.levels.length).toBe(levels.length);

      for (let i = 0; i < levels.length; i++) {
        const src = levels[i];
        const entry = manifest.levels[i];
        expect(src.en, src.id).toBeDefined();
        expect(entry.en, src.id).toBeDefined();
        const en = localizeLevel(src, 'en');
        if (!en || !entry.en) continue;

        // Hash with the same salt as the French code; the entry points at the .en.wav file.
        expect(entry.en.codeHash).toBe(hashLevelCode(manifest.salt, en.code));
        expect(entry.en.wav).toBe(`transmissions/${src.id}.en.wav`);
        expect(entry.en.seedUsed).toBeGreaterThanOrEqual(en.seed);

        const wav = new Uint8Array(readFileSync(join(TRANSMISSIONS_DIR, `${src.id}.en.wav`)));
        const outcome = verifyLevelWav(en, wav);
        expect(outcome.ok, `${src.id}: ${outcome.reason ?? ''}`).toBe(true);
        expect(outcome.cerFeatureOn).toBe(0);

        const decoded = decodeWavWithAppPipeline(wav, {
          channel: src.feature === 'backward' ? 'backward' : 'forward',
          threshold: 'adaptive',
          voteOn: true,
        });
        const text = screenText(decoded.finalScreen);
        const row = /KEY : ([A-Z]+)/.exec(text);
        expect(row, `${src.id}: no "KEY : <code>" on the decoded page`).not.toBeNull();
        const shown = row?.[1] ?? '';
        expect(shown).toBe(upperAscii(en.code));
        // The decoded word hashes to the manifest entry (what a player would type).
        expect(checkFantomeCodeSync(shown, manifest.salt, entry.en.codeHash)).toBe(true);
        // No French code on the English page (level 5 keeps the same word in both languages).
        if (upperAscii(src.code) !== upperAscii(en.code)) {
          expect(text, src.id).not.toContain(upperAscii(src.code));
          expect(text, src.id).not.toContain('CLEF');
        }
        expect(text, src.id).not.toMatch(/DEPECHE|APPUYEZ/);
      }
    },
    600_000,
  );

  it('I9 French recordings unchanged: French manifest entries and WAV bytes are the same as before', async () => {
    const { createHash } = await import('node:crypto');
    const manifest = loadManifest();
    expect(manifest.salt).toBe('3615fantome20120630velizyptt0001');
    expect(manifest.levels.length).toBe(FRENCH_MANIFEST_EXPECTED.length);
    for (let i = 0; i < FRENCH_MANIFEST_EXPECTED.length; i++) {
      const exp = FRENCH_MANIFEST_EXPECTED[i];
      const entry = manifest.levels[i];
      expect(entry.id).toBe(exp.id);
      expect(entry.codeHash).toBe(exp.codeHash);
      expect(entry.seedUsed).toBe(exp.seedUsed);
      expect(entry.wav).toBe(`transmissions/${exp.id}.wav`);
      const bytes = readFileSync(join(TRANSMISSIONS_DIR, `${exp.id}.wav`));
      const sha = createHash('sha256').update(bytes).digest('hex').toUpperCase();
      expect(sha, exp.id).toBe(FRENCH_WAV_SHA256[exp.id]);
    }
    // The French service never leaves the French recordings.
    const svc = createFantomeService({ manifest });
    const [s0] = svc.init();
    const [s1] = svc.handle(s0, { kind: 'key', key: 'Envoi', text: '' });
    const [, rx] = svc.handle(s1, { kind: 'key', key: 'Envoi', text: '' });
    expect(rx?.playWav).toBe('/transmissions/L1.wav');
    expect(rx?.downloadWav?.filename).toBe('neominitel-l1.wav');
  });

  it('runtime: English mode plays the .en.wav and accepts the English code (and the French one); French mode plays the French WAV and refuses the English code', () => {
    const levels = loadLevels();
    const manifest = loadManifest();
    const svc = createFantomeService({ manifest });

    for (let idx = 0; idx < levels.length; idx++) {
      const src = levels[idx];
      const enCode = src.en?.code ?? '';
      for (const lang of ['en', 'fr'] as const) {
        // Walk to level idx: open its story directly (previous levels unlocked by the store state).
        const state0 = { unlocked: idx, view: { kind: 'menu' as const } };
        const [story, storyOut] = svc.handle(state0, { kind: 'key', key: 'Suite', text: '', lang });
        expect(story.view).toEqual({ kind: 'story', levelIndex: idx });
        const wav = lang === 'en' ? `/transmissions/${src.id}.en.wav` : `/transmissions/${src.id}.wav`;
        expect(storyOut?.downloadWav?.url).toBe(wav);

        const [rxState, rx] = svc.handle(story, { kind: 'key', key: 'Envoi', text: '', lang });
        expect(rx?.playWav).toBe(wav);
        expect(rx?.downloadWav?.url).toBe(wav);
        expect(rx?.downloadWav?.filename).toBe(
          lang === 'en' ? `neominitel-${src.id.toLowerCase()}.en.wav` : `neominitel-${src.id.toLowerCase()}.wav`,
        );

        const [answer] = svc.handle(rxState, { kind: 'key', key: 'Suite', text: '', lang });
        const tryCode = (text: string): boolean => {
          const [next] = svc.handle(answer, { kind: 'key', key: 'Envoi', text, lang });
          return next.view.kind === 'success';
        };
        expect(tryCode(`  ${enCode.toUpperCase()} `), `${src.id} ${lang} English code`).toBe(lang === 'en' || enCode === src.code);
        expect(tryCode(src.code), `${src.id} ${lang} French code`).toBe(true);
        expect(tryCode('MAUVAIS-CODE')).toBe(false);
      }
    }
  });

  it('runtime: a level without an English entry falls back to the French recording and hash', () => {
    const manifest = loadManifest();
    const stripped: FantomeManifest = {
      ...manifest,
      levels: manifest.levels.map(({ en: _en, ...rest }) => rest),
    };
    const svc = createFantomeService({ manifest: stripped });
    const [s0] = svc.init('en');
    const [story] = svc.handle(s0, { kind: 'key', key: 'Suite', text: '', lang: 'en' });
    const [, rx] = svc.handle(story, { kind: 'key', key: 'Envoi', text: '', lang: 'en' });
    expect(rx?.playWav).toBe('/transmissions/L1.wav');
    expect(rx?.downloadWav?.filename).toBe('neominitel-l1.wav');
  });
});
