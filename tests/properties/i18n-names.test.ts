// Correctness properties of the English naming rule (.kiro/specs/i18n): in English mode the service
// codes and the Minitel key names are English too (I6), and both languages' names open the same
// service in either language (I7).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { EN_PAGES } from '../../content/pages/en';
import {
  ALL_SERVICE_IDS,
  basePageId,
  connectRouter,
  ENGLISH_SERVICE_ALIASES,
  getServiceById,
  resolveServiceCode,
  serviceCode,
  stepRouterChar,
  stepRouterKey,
  type Lang,
  type RouterState,
  type ServiceId,
  type ServiceOutput,
} from '../../src/services';
import { buildChallenge } from '../../src/services/defi';
import { isTypedKeyName } from '../../src/services/sommaire';
import { isSlowTestsEnabled } from '../helpers/arbitraries';
import { createBlankDraft, draftToPageSource } from '../../src/services/libre-editor';
import { routerForChallenge, routerForSharedPayload } from '../../src/ui/shared-entry';
import { decodeBytes, encodePage, rowToText, SCREEN_ROWS, type FunctionKey } from '../../src/videotex';

const FRENCH_WORDS = /\b(SOMMAIRE|ENVOI|SUITE|RETOUR|REPETITION|ANNULATION|CORRECTION|CONNEXION|FANTOME|LIBRE|GALERIE|DEFI)\b/i;

const KEYS: readonly FunctionKey[] = ['Envoi', 'Suite', 'Retour', 'Sommaire', 'Guide', 'Repetition', 'Correction', 'Annulation'];
const TEXTS = ['', '1', '2', '3', '4', '5', 'MATHS', 'GHOST', 'STUDIO', 'GALLERY', 'DARE', 'MENU', 'FANTOME', 'LIBRE', 'xyz', 'L2'];

/** Rows (status line included) of the page sent as `bytes`, as plain text. */
function pageRows(bytes: Uint8Array): string[] {
  const screen = decodeBytes(bytes);
  const rows: string[] = [];
  for (let r = 0; r < SCREEN_ROWS; r++) rows.push(rowToText(screen, r));
  return rows;
}

/** Outputs that are not built pages: recordings, pages drawn by players. */
function isNotBuilt(out: ServiceOutput): boolean {
  return out.playWav !== undefined || out.pageId === 'libre/page' || /^galerie\/\d+$/.test(out.pageId);
}

function expectEnglish(out: ServiceOutput, where: string): void {
  if (isNotBuilt(out)) return;
  for (const [r, text] of pageRows(out.bytes).entries()) {
    expect(FRENCH_WORDS.test(text), `${where} ${out.pageId} row ${r}: ${text}`).toBe(false);
  }
}

describe('i18n names: English service codes and key names', () => {
  it('I6 English pages speak English: no French key name or service code on any English page', () => {
    // 1. Every static English page.
    for (const page of EN_PAGES) {
      const res = encodePage(page);
      expect(res.ok, page.id).toBe(true);
      if (res.ok) expectEnglish({ pageId: page.id, bytes: res.value.bytes }, 'static');
    }

    // 2. Run-time pages reached by navigation in English.
    type Step = { kind: 'key'; key: FunctionKey } | { kind: 'text'; text: string };
    const stepArb: fc.Arbitrary<Step> = fc.oneof(
      { weight: 3, arbitrary: fc.constantFrom(...KEYS).map((key) => ({ kind: 'key' as const, key })) },
      { weight: 2, arbitrary: fc.constantFrom(...TEXTS).map((text) => ({ kind: 'text' as const, text })) },
    );
    const apply = (r: RouterState, s: Step): RouterState | null =>
      s.kind === 'text' ? stepRouterChar({ ...r, inputBuffer: '' }, s.text).state : stepRouterKey(r, s.key).state;

    const challenge = buildChallenge({
      title: 'Test',
      word: 'Pumpkin',
      hint: 'a hint',
      codeRow: 22,
      haunting: 2,
      draft: createBlankDraft(),
      salt: 'a'.repeat(32),
      seed: 5,
      lang: 'en',
    });
    expect(challenge.ok).toBe(true);
    const page = encodePage(draftToPageSource(createBlankDraft()));
    const galleryPayload = {
      kind: 'gallery' as const,
      title: '',
      pages: page.ok ? [{ title: 'one', bytes: page.value.bytes }, { title: 'two', bytes: page.value.bytes }] : [],
    };
    const starts: Array<() => RouterState> = [
      () => connectRouter('en').state,
      () => routerForSharedPayload(galleryPayload, 'en'),
      () => routerForSharedPayload({ kind: 'page', bytes: new Uint8Array() }, 'en'),
      ...(challenge.ok ? [() => routerForChallenge(challenge.challenge, 'en')] : []),
    ];

    fc.assert(
      fc.property(fc.nat({ max: starts.length - 1 }), fc.array(stepArb, { maxLength: 30 }), (startIdx, steps) => {
        let en: RouterState | null = starts[startIdx]();
        expectEnglish(en.lastOutput, 'start');
        for (const s of steps) {
          if (!en) en = connectRouter('en').state;
          en = apply(en, s);
          if (en) expectEnglish(en.lastOutput, `after ${JSON.stringify(s)}`);
        }
      }),
      { numRuns: 300, seed: 2026_1212 },
    );
  });

  it('I6 the English key names are on the English pages (guide lists them)', () => {
    const guide = EN_PAGES.find((p) => p.id === 'sommaire/guide@en');
    expect(guide).toBeDefined();
    const res = guide ? encodePage(guide) : null;
    const text = res?.ok ? pageRows(res.value.bytes).join('\n') : '';
    for (const name of ['SEND', 'NEXT', 'BACK', 'MENU', 'REPEAT', 'DELETE', 'CANCEL', 'GUIDE', 'CONNECT/END']) {
      expect(text, name).toContain(name);
    }
  });

  it('French mode is unchanged: French codes and key names stay on the French pages', () => {
    for (const id of ALL_SERVICE_IDS) {
      expect(serviceCode(id)).toBe(id);
      expect(serviceCode(id, 'fr')).toBe(id);
      const [, a] = getServiceById(id).init();
      const [, b] = getServiceById(id).init('fr');
      expect(Array.from(a.bytes)).toEqual(Array.from(b.bytes));
      expect(a.pageId.endsWith('@en')).toBe(false);
    }
    const plain = connectRouter().state;
    expect(plain.lang).toBeUndefined();
    expect(pageRows(plain.lastOutput.bytes).join('\n')).toContain('SOMMAIRE');
    const guide = stepRouterKey(plain, 'Guide').state;
    const text = guide ? pageRows(guide.lastOutput.bytes).join('\n') : '';
    for (const word of ['ENVOI', 'SUITE', 'RETOUR', 'REPETITION', 'CORRECTION', 'ANNULATION']) expect(text, word).toContain(word);
  });

  it('serviceCode: English codes follow the glossary and French codes are the service ids', () => {
    const expected: Record<ServiceId, string> = {
      SOMMAIRE: 'MENU',
      MATHS: 'MATHS',
      FANTOME: 'GHOST',
      LIBRE: 'STUDIO',
      GALERIE: 'GALLERY',
      DEFI: 'DARE',
    };
    for (const id of ALL_SERVICE_IDS) {
      expect(serviceCode(id, 'en')).toBe(expected[id]);
      expect(ENGLISH_SERVICE_ALIASES[expected[id]]).toBe(id);
    }
  });

  it('I7 service codes in both languages: French and English names open the same service, in either language', () => {
    const names = (id: ServiceId): string[] => {
      const fr = id === 'FANTOME' ? ['FANTOME', 'FANTÔME', 'fantôme'] : id === 'DEFI' ? ['DEFI', 'DÉFI'] : [id];
      return [...fr, serviceCode(id, 'en')];
    };
    const caseArb = (s: string): fc.Arbitrary<string> =>
      fc.array(fc.boolean(), { minLength: s.length, maxLength: s.length }).map((flags) =>
        Array.from(s).map((ch, i) => (flags[i] ? ch.toUpperCase() : ch.toLowerCase())).join(''),
      );
    const typedArb = fc
      .constantFrom(...ALL_SERVICE_IDS)
      .chain((id) =>
        fc
          .tuple(fc.constantFrom(...names(id)).chain(caseArb), fc.constantFrom('', '3615 ', '3615', ' 3615  '), fc.constantFrom('', ' '))
          .map(([name, prefix, tail]) => ({ id, typed: `${prefix}${name}${tail}` })),
      );

    fc.assert(
      fc.property(typedArb, fc.constantFrom<Lang | undefined>(undefined, 'fr', 'en'), ({ id, typed }, lang) => {
        expect(resolveServiceCode(typed), typed).toBe(id);
        // Typed in the SOMMAIRE input field followed by Envoi, whatever the language.
        const start = connectRouter(lang).state;
        const typedState = stepRouterChar(start, typed.trim().slice(0, 12)).state;
        const next = stepRouterKey(typedState, 'Envoi').state;
        // The input field drops capital accents (not in the SEP accent table): skip those spellings.
        if (typed.trim().length <= 12 && !/[ÉÔ]/.test(typed)) expect(next?.activeServiceId, typed).toBe(id);
      }),
      { numRuns: 400, seed: 2026_1213 },
    );
    expect(resolveServiceCode('xyz')).toBeNull();
    expect(resolveServiceCode('toString')).toBeNull();
    expect(resolveServiceCode('3615 ')).toBeNull();
    // The English page ids still map to the French ones.
    expect(basePageId('sommaire/guide@en')).toBe('sommaire/guide');
  });

  it('a key name typed as a service code shows the key help page, in either language; other unknown codes keep the error page', () => {
    const typed = (lang: Lang | undefined, text: string): ServiceOutput | undefined => {
      const start = connectRouter(lang).state;
      const typedState = stepRouterChar(start, text).state;
      return stepRouterKey(typedState, 'Envoi').state?.lastOutput;
    };
    for (const lang of [undefined, 'fr', 'en'] as const) {
      const suffix = lang === 'en' ? '@en' : '';
      for (const name of ['GUIDE', 'guide', 'SUITE', 'Retour', 'ENVOI', 'NEXT', 'back', 'Send', '3615 GUIDE']) {
        const out = typed(lang, name);
        expect(out?.pageId, `${lang} ${name}`).toBe(`sommaire/touche${suffix}`);
        // The page keeps the code field, so the visitor can type a real code right away.
        expect(out?.input, `${lang} ${name}`).toBeDefined();
      }
      expect(typed(lang, 'xyz')?.pageId).toBe(`sommaire/erreur${suffix}`);
      // Service codes still open their service, MENU and SOMMAIRE included.
      expect(stepRouterKey(stepRouterChar(connectRouter(lang).state, 'MATHS').state, 'Envoi').state?.activeServiceId).toBe('MATHS');
    }
  });
});

describe('release-polish-audit: typed key names', () => {
  const runs = (fast: number, slow: number): number => (isSlowTestsEnabled() ? slow : fast);

  const caseArb = (s: string): fc.Arbitrary<string> =>
    fc.array(fc.boolean(), { minLength: s.length, maxLength: s.length }).map((flags) =>
      Array.from(s).map((ch, i) => (flags[i] ? ch.toUpperCase() : ch.toLowerCase())).join(''),
    );

  // Texts whose normal form is CONNEXIONFI (separators and case vary). Without the 3615 prefix they
  // fit the 12-character code field (CONNEXION + separator + FI = 11 or 12 characters).
  const fieldTextArb: fc.Arbitrary<string> = fc
    .tuple(caseArb('CONNEXION'), fc.constantFrom('', '/', ' '), caseArb('FI'))
    .map(([a, sep, b]) => `${a}${sep}${b}`);

  it('RP4 isTypedKeyName edge cases: the 12-character form CONNEXION/FI is a key name (D2)', () => {
    // **Validates: Requirements 2.2**
    expect(isTypedKeyName('CONNEXION/FI')).toBe(true);
    expect(isTypedKeyName('connexion fi')).toBe(true);
    expect(isTypedKeyName('3615 CONNEXION/FI')).toBe(true);

    fc.assert(
      fc.property(fieldTextArb, fc.constantFrom('', '3615 ', ' 3615'), (text, prefix) => {
        expect(isTypedKeyName(`${prefix}${text}`), `${prefix}${text}`).toBe(true);
      }),
      { numRuns: runs(100, 400), seed: 2026_1214 },
    );
  });

  it('RP4 Envoi on accueil with CONNEXION/FI shows the key page, in either language (D2)', () => {
    // **Validates: Requirements 2.2**
    fc.assert(
      fc.property(fieldTextArb, fc.constantFrom<Lang | undefined>(undefined, 'fr', 'en'), (text, lang) => {
        expect(text.length).toBeLessThanOrEqual(12);
        const typedState = stepRouterChar(connectRouter(lang).state, text).state;
        const out = stepRouterKey(typedState, 'Envoi').state?.lastOutput;
        expect(out?.pageId, `${lang} ${text}`).toBe(`sommaire/touche${lang === 'en' ? '@en' : ''}`);
      }),
      { numRuns: runs(100, 400), seed: 2026_1215 },
    );
  });

  it('RP4 isTypedKeyName edge cases: empty, spaces only and the bare 3615 prefix are not key names', () => {
    // **Validates: Requirements 2.2**
    for (const text of ['', ' ', '    ', '\t', '3615', '3615 ', ' 3615', '3615 3615']) {
      expect(isTypedKeyName(text), JSON.stringify(text)).toBe(false);
    }
  });

  it('RP4 isTypedKeyName edge cases: Guidé and guide are key names, CONNEXION/F is not', () => {
    // **Validates: Requirements 2.2**
    for (const text of ['Guidé', 'guide', 'GUIDE', '3615 guidé', 'Répétition', 'connexion/fin']) {
      expect(isTypedKeyName(text), text).toBe(true);
    }
    expect(isTypedKeyName('CONNEXION/F')).toBe(false);
    expect(isTypedKeyName('CONNEXION/FIN')).toBe(true);
  });

  it('RP4 isTypedKeyName edge cases: a string of 12 characters never throws', () => {
    // **Validates: Requirements 2.2**
    fc.assert(
      fc.property(fc.string({ minLength: 12, maxLength: 12 }), (text) => {
        expect(text).toHaveLength(12);
        expect(typeof isTypedKeyName(text)).toBe('boolean');
      }),
      { numRuns: runs(100, 1000), seed: 2026_1216 },
    );
    fc.assert(
      fc.property(fc.string({ minLength: 12, maxLength: 12, unit: 'binary' }), (text) => {
        expect(typeof isTypedKeyName(text)).toBe('boolean');
      }),
      { numRuns: runs(50, 500), seed: 2026_1217 },
    );
  });

  it('RP4 isTypedKeyName collision: a key name never resolves to a service code', () => {
    // **Validates: Requirements 2.2**
    const names = [
      'ENVOI', 'SUITE', 'RETOUR', 'REPETITION', 'GUIDE', 'CORRECTION', 'ANNULATION', 'CONNEXION', 'FIN',
      'CONNEXION/FIN', 'CONNEXION/FI', 'SEND', 'NEXT', 'BACK', 'REPEAT', 'DELETE', 'CANCEL', 'CONNECT',
      'END', 'CONNECT/END',
      // service names and aliases, to probe the boundary from the other side
      ...ALL_SERVICE_IDS,
      ...Object.keys(ENGLISH_SERVICE_ALIASES),
      'MENU', 'SOMMAIRE',
    ];
    const biasedArb: fc.Arbitrary<string> = fc.oneof(
      { weight: 3, arbitrary: fc.constantFrom(...names).chain((n) => caseArb(n)) },
      {
        weight: 2,
        arbitrary: fc
          .tuple(fc.constantFrom('', '3615', '3615 ', ' 3615 '), fc.constantFrom(...names), fc.constantFrom('', ' ', '/'))
          .map(([p, n, s]) => `${p}${n}${s}`),
      },
      { weight: 1, arbitrary: fc.string({ maxLength: 12 }) },
    );

    fc.assert(
      fc.property(biasedArb, (text) => {
        if (isTypedKeyName(text)) {
          expect(resolveServiceCode(text), JSON.stringify(text)).toBeNull();
        }
      }),
      { numRuns: runs(300, 3000), seed: 2026_1218 },
    );

    // Every accepted key name, on its own, is a real key name and not a service.
    for (const n of names.slice(0, 20)) {
      expect(isTypedKeyName(n), n).toBe(true);
      expect(resolveServiceCode(n), n).toBeNull();
    }
  });
});
