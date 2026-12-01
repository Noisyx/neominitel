// Correctness properties of .kiro/specs/i18n/design.md (I1..I5).
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fc from 'fast-check';
import { describe, expect, it, vi } from 'vitest';
import { App, browserLanguages } from '../../src/ui/App';
import { EN_PAGES } from '../../content/pages/en';
import {
  ALL_SERVICE_IDS,
  basePageId,
  connectRouter,
  EN_ID_SUFFIX,
  getServiceById,
  hasEnglishPage,
  lintPages,
  stepRouterChar,
  stepRouterKey,
  type Lang,
  type RouterState,
  type ServiceOutput,
} from '../../src/services';
import { MATHS_GUIDE_PAGE, MATHS_PROVISIONAL_PAGES } from '../../src/services/maths';
import { decodeBytes, rowToText, type FunctionKey, type PageSource } from '../../src/videotex';
import { createInitialUiState, uiReducer } from '../../src/ui/app-state';
import { initialLang, LANG_STORAGE_KEY, LangProvider, saveLang } from '../../src/ui/i18n';
import { ModeBar } from '../../src/ui/screens/ModeBar';
import { decodePageSourceToScreen, standbyPageSource } from '../../src/ui/screens/previewPages';
import { buildChallenge, keyLineText } from '../../src/services/defi';
import { createBlankDraft } from '../../src/services/libre-editor';
import { murmurePasses } from '../../src/workers/haunt';

function isPageSource(val: unknown): val is PageSource {
  if (!val || typeof val !== 'object') return false;
  const c = val as Record<string, unknown>;
  return typeof c.id === 'string' && Array.isArray(c.rows);
}

/** Every French static page: exported PageSource objects of content/pages/*.ts and the MATHS service pages. */
async function frenchStaticPages(): Promise<PageSource[]> {
  const dir = resolve(process.cwd(), 'content/pages');
  const seen = new Map<string, PageSource>();
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.ts')).sort()) {
    const mod = (await import(pathToFileURL(join(dir, file)).href)) as Record<string, unknown>;
    for (const v of Object.values(mod)) {
      for (const item of Array.isArray(v) ? v : [v]) if (isPageSource(item)) seen.set(item.id, item);
    }
  }
  for (const p of [...MATHS_PROVISIONAL_PAGES, MATHS_GUIDE_PAGE]) seen.set(p.id, p);
  return [...seen.values()];
}

/** Outputs shown as they are in every language: recordings, pages drawn by players. */
function isLanguageFree(out: ServiceOutput): boolean {
  return (
    out.playWav !== undefined ||
    out.pageId === 'libre/page' ||
    /^galerie\/\d+$/.test(out.pageId)
  );
}

const KEYS: readonly FunctionKey[] = ['Envoi', 'Suite', 'Retour', 'Sommaire', 'Guide', 'Repetition', 'Correction', 'Annulation'];
const TEXTS = ['', '1', '2', '3', '4', '5', 'MATHS', 'FANTOME', 'LIBRE', 'GALERIE', 'DEFI', 'SOMMAIRE', 'xyz', 'L2'];

describe('i18n: French / English', () => {
  it('I1 default French: without a language, services and the router give the same bytes as with "fr", and no English id', () => {
    for (const id of ALL_SERVICE_IDS) {
      const svc = getServiceById(id);
      const [, a] = svc.init();
      const [, b] = svc.init('fr');
      expect(a.pageId).toBe(b.pageId);
      expect(Array.from(a.bytes)).toEqual(Array.from(b.bytes));
      expect(a.pageId.endsWith(EN_ID_SUFFIX)).toBe(false);
    }
    const plain = connectRouter();
    expect(plain.state.lang).toBeUndefined(); // old router states are unchanged
    expect(Array.from(connectRouter('fr').state.lastOutput.bytes)).toEqual(Array.from(plain.state.lastOutput.bytes));
    expect(keyLineText('Abc')).toBe('CLEF : Abc');
    const s = createInitialUiState(decodePageSourceToScreen(standbyPageSource('fr')));
    expect(s.lang).toBe('fr');
  });

  it('I2 completeness: every French static page has an English version with the same mosaics', async () => {
    const french = await frenchStaticPages();
    expect(french.length).toBeGreaterThanOrEqual(28);
    const enById = new Map(EN_PAGES.map((p) => [basePageId(p.id), p]));
    const missing = french.filter((p) => !hasEnglishPage(p.id)).map((p) => p.id);
    expect(missing).toEqual([]);
    for (const p of french) {
      const en = enById.get(p.id);
      if (!en) continue;
      expect(en.id).toBe(`${p.id}${EN_ID_SUFFIX}`);
      expect(JSON.stringify(en.mosaics ?? []), p.id).toBe(JSON.stringify(p.mosaics ?? []));
    }
    // No English page without a French original.
    const frenchIds = new Set(french.map((p) => p.id));
    expect(EN_PAGES.filter((p) => !frenchIds.has(basePageId(p.id))).map((p) => p.id)).toEqual([]);
  });

  it('I3 English lint: the English pages pass the A6 rules (size, alphabet, < 80 % similarity) and use plain ASCII', () => {
    const report = lintPages(EN_PAGES);
    expect(report.issues).toEqual([]);
    for (const p of EN_PAGES) {
      for (const r of p.rows) for (const s of r.segments) expect(/^[\x20-\x7e]*$/.test(s.text), `${p.id} row ${r.row}: ${s.text}`).toBe(true);
      expect((p.status ?? '').length, p.id).toBeLessThanOrEqual(40);
    }
  });

  it('I4 English navigation: same path as French, same input fields, English ids, pages always encoded', () => {
    type Step = { kind: 'key'; key: FunctionKey } | { kind: 'text'; text: string };
    const stepArb: fc.Arbitrary<Step> = fc.oneof(
      { weight: 3, arbitrary: fc.constantFrom(...KEYS).map((key) => ({ kind: 'key' as const, key })) },
      { weight: 2, arbitrary: fc.constantFrom(...TEXTS).map((text) => ({ kind: 'text' as const, text })) },
    );
    const apply = (r: RouterState, s: Step): RouterState | null => {
      if (s.kind === 'text') {
        const typed = stepRouterChar({ ...r, inputBuffer: '' }, s.text);
        return typed.state;
      }
      return stepRouterKey(r, s.key).state;
    };
    fc.assert(
      fc.property(fc.array(stepArb, { maxLength: 30 }), (steps) => {
        let fr: RouterState | null = connectRouter().state;
        let en: RouterState | null = connectRouter('en').state;
        for (const s of steps) {
          if (!fr || !en) {
            expect(fr === null && en === null).toBe(true);
            fr = connectRouter().state;
            en = connectRouter('en').state;
          }
          fr = apply(fr, s);
          en = apply(en, s);
          if (!fr || !en) continue;
          expect(en.activeServiceId).toBe(fr.activeServiceId);
          expect(en.lang).toBe('en');
          const a = fr.lastOutput;
          const b = en.lastOutput;
          expect(basePageId(b.pageId)).toBe(a.pageId);
          expect(b.input).toEqual(a.input);
          expect(b.testPattern).toEqual(a.testPattern);
          // English mode plays the `.en.wav` recording of the same level (I9 in i18n-fantome.test.ts).
          expect(b.playWav?.replace(/\.en\.wav$/, '.wav')).toEqual(a.playWav);
          if (!isLanguageFree(b)) {
            expect(b.pageId.endsWith(EN_ID_SUFFIX), b.pageId).toBe(true);
            if (b.playHaunted === undefined && a.bytes.length > 1) expect(b.bytes.length, b.pageId).toBeGreaterThan(1);
          }
        }
      }),
      { numRuns: 300, seed: 2026_1211 },
    );
  });

  it('I5 start language: saved choice first, else French for fr* browsers and English otherwise; storage errors never throw', () => {
    const store = (v: string | null) => ({ getItem: (k: string) => (k === LANG_STORAGE_KEY ? v : null) });
    expect(initialLang(store('en'), ['fr-FR'])).toBe('en');
    expect(initialLang(store('fr'), ['en-US'])).toBe('fr');
    expect(initialLang(store(null), ['fr-CA', 'en'])).toBe('fr');
    expect(initialLang(store('de'), ['de-DE'])).toBe('en');
    expect(initialLang(null, ['en-GB'])).toBe('en');
    expect(initialLang(null, [])).toBe('fr');
    expect(initialLang(null, undefined)).toBe('fr');
    const throwing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(initialLang(throwing, ['en'])).toBe('en');
    expect(() => saveLang(throwing, 'en')).not.toThrow();
    const mem = new Map<string, string>();
    saveLang({ setItem: (k, v) => void mem.set(k, v) }, 'en');
    expect(mem.get(LANG_STORAGE_KEY)).toBe('en');
  });

  it('switching language keeps the page on screen and sends the next page in the new language', () => {
    const standbyFr = decodePageSourceToScreen(standbyPageSource('fr'));
    const standbyEn = decodePageSourceToScreen(standbyPageSource('en'));
    let s = createInitialUiState(standbyFr, 'fr');
    s = uiReducer(s, { type: 'SET_LANG', lang: 'en', standby: standbyEn });
    expect(s.lang).toBe('en');
    expect(rowToText(s.shown, 0)).toContain('STANDBY'); // start screen: the standby frame changes at once
    const { state: router } = connectRouter('fr');
    s = uiReducer(s, { type: 'BEGIN_SESSION', router });
    const shownBefore = s.shown;
    s = uiReducer(s, { type: 'SET_LANG', lang: 'fr', standby: standbyFr });
    s = uiReducer(s, { type: 'SET_LANG', lang: 'en', standby: standbyEn });
    expect(s.shown).toBe(shownBefore); // online: the page on screen stays
    expect(s.router?.lang).toBe('en');
    const next = s.router ? stepRouterKey(s.router, 'Guide') : null;
    expect(next?.state?.lastOutput.pageId).toBe('sommaire/guide@en');
    const guide = next?.state ? decodeBytes(next.state.lastOutput.bytes) : null;
    expect(guide && rowToText(guide, 1)).toContain('THE KEYS OF THE MINITEL');
  });

  it('English challenges write KEY : and the Murmure whisper still finds the word', () => {
    const lang: Lang = 'en';
    const res = buildChallenge({ title: 'Test', word: 'Pumpkin', hint: '', codeRow: 22, haunting: 2, draft: createBlankDraft(), salt: 'a'.repeat(32), seed: 5, lang });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(rowToText(decodeBytes(res.challenge.bytes), 22)).toContain('KEY : Pumpkin');
    const passes = murmurePasses(res.challenge.bytes, 5, 7).map((b) => rowToText(decodeBytes(b), 22));
    expect(passes.every((row) => row.startsWith('KEY : ') && !row.includes('Pumpkin'))).toBe(true);
  });

  it('outside a browser the machine locale is ignored: App renders in French even when Node reports English (CI)', () => {
    // GitHub runners report navigator.languages = ['en-US']; a French Windows reports fr-FR.
    vi.stubGlobal('navigator', { languages: ['en-US'], language: 'en-US' });
    try {
      expect(browserLanguages()).toBeUndefined(); // no window: not a browser
      const html = renderToStaticMarkup(createElement(App));
      expect(html).toContain('30 juin 2012');
      expect(html).toContain('aria-pressed="true" title="Français"');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('the interface follows the provider: French by default, English with LangProvider en', () => {
    const fr = renderToStaticMarkup(createElement(ModeBar, { mode: 'Seul', onSelectMode: () => undefined }));
    expect(fr).toContain('Seul');
    const en = renderToStaticMarkup(createElement(LangProvider, { lang: 'en', children: createElement(ModeBar, { mode: 'Seul', onSelectMode: () => undefined }) }));
    expect(en).toContain('Solo');
    expect(en).not.toContain('>Seul<');
  });
});
