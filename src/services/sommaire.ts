import {
  SOMMAIRE_ACCUEIL_PAGE,
  SOMMAIRE_ERREUR_PAGE,
  SOMMAIRE_GUIDE_HUD_PAGE,
  SOMMAIRE_GUIDE_PAGE,
  SOMMAIRE_INPUT_FIELD,
  SOMMAIRE_SUITE_PAGE,
  SOMMAIRE_TOUCHE_PAGE,
} from '../../content/pages/sommaire';
import { encodePage, type PageSource } from '../videotex';
import { localizePage } from './localize';
import type { InputFieldSpec, Lang, Service, ServiceInput, ServiceOutput } from './types';

export type SommairePageKey = 'accueil' | 'histoire' | 'guide' | 'guide-hud' | 'erreur' | 'touche';

/**
 * Names of the Minitel function keys, in French and in English, as a visitor may type them in
 * the service code field (accents, case and spaces ignored). SOMMAIRE and MENU are absent on
 * purpose: they are also service codes and open the directory.
 */
const TYPED_KEY_NAMES: ReadonlySet<string> = new Set([
  'ENVOI', 'SUITE', 'RETOUR', 'REPETITION', 'GUIDE', 'CORRECTION', 'ANNULATION', 'CONNEXION', 'FIN',
  'CONNEXIONFIN',
  // 12-character form of CONNEXION/FIN: the input field holds 12 characters, so the visitor can
  // type at most CONNEXION/FI (spaces and slashes are stripped before the lookup).
  'CONNEXIONFI',
  'SEND', 'NEXT', 'BACK', 'REPEAT', 'DELETE', 'CANCEL', 'CONNECT', 'END', 'CONNECTEND',
]);

/** True when `text` is the name of a function key rather than a service code. */
export function isTypedKeyName(text: string): boolean {
  const cleaned = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/^\s*3615/, '')
    .replace(/[\s/]+/g, '');
  return TYPED_KEY_NAMES.has(cleaned);
}

export interface SommaireState {
  readonly page: SommairePageKey;
  readonly previousPage: 'accueil' | 'histoire';
}

function makeOutput(source: PageSource, lang: Lang | undefined, input?: InputFieldSpec): ServiceOutput {
  const page = localizePage(source, lang);
  const res = encodePage(page);
  const bytes = res.ok ? res.value.bytes : new Uint8Array([0x0c]);
  return {
    pageId: page.id,
    bytes,
    ...(input ? { input: { ...input } } : {}),
  };
}

function outputForKey(key: SommairePageKey, lang?: Lang): ServiceOutput {
  switch (key) {
    case 'accueil':
      return makeOutput(SOMMAIRE_ACCUEIL_PAGE, lang, SOMMAIRE_INPUT_FIELD);
    case 'histoire':
      return makeOutput(SOMMAIRE_SUITE_PAGE, lang, SOMMAIRE_INPUT_FIELD);
    case 'guide':
      return makeOutput(SOMMAIRE_GUIDE_PAGE, lang);
    case 'guide-hud':
      return makeOutput(SOMMAIRE_GUIDE_HUD_PAGE, lang);
    case 'erreur':
      return makeOutput(SOMMAIRE_ERREUR_PAGE, lang, SOMMAIRE_INPUT_FIELD);
    case 'touche':
      return makeOutput(SOMMAIRE_TOUCHE_PAGE, lang, SOMMAIRE_INPUT_FIELD);
  }
}

export const sommaireService: Service<SommaireState> = {
  id: 'SOMMAIRE',

  init(lang?: Lang): [SommaireState, ServiceOutput] {
    const initial: SommaireState = { page: 'accueil', previousPage: 'accueil' };
    return [initial, outputForKey('accueil', lang)];
  },

  handle(
    state: SommaireState,
    input: ServiceInput,
  ): [SommaireState, ServiceOutput | null] {
    switch (input.key) {
      case 'Sommaire': {
        const next: SommaireState = { page: 'accueil', previousPage: 'accueil' };
        return [next, outputForKey('accueil', input.lang)];
      }

      case 'Guide': {
        const prev =
          state.page === 'accueil' || state.page === 'histoire'
            ? state.page
            : state.previousPage;
        const next: SommaireState = { page: 'guide', previousPage: prev };
        return [next, outputForKey('guide', input.lang)];
      }

      case 'Suite': {
        // The key guide has a second page, the HUD guide; it is the last page of the help.
        if (state.page === 'guide-hud') return [state, null];
        if (state.page === 'guide') {
          const next: SommaireState = { page: 'guide-hud', previousPage: state.previousPage };
          return [next, outputForKey('guide-hud', input.lang)];
        }
        const target: SommairePageKey =
          state.page === 'accueil' ? 'histoire' : 'accueil';
        const next: SommaireState = {
          page: target,
          previousPage: target,
        };
        return [next, outputForKey(target, input.lang)];
      }

      case 'Retour': {
        if (state.page === 'guide-hud') {
          const next: SommaireState = { page: 'guide', previousPage: state.previousPage };
          return [next, outputForKey('guide', input.lang)];
        }
        if (state.page === 'guide') {
          const next: SommaireState = {
            page: state.previousPage,
            previousPage: state.previousPage,
          };
          return [next, outputForKey(state.previousPage, input.lang)];
        }
        if (state.page === 'histoire' || state.page === 'erreur' || state.page === 'touche') {
          const next: SommaireState = { page: 'accueil', previousPage: 'accueil' };
          return [next, outputForKey('accueil', input.lang)];
        }
        return [state, null];
      }

      case 'Envoi': {
        // Help pages have no input field: nothing to send.
        if (state.page === 'guide' || state.page === 'guide-hud') return [state, null];
        // Known service codes are routed by `router.ts`; reaching here means unknown/empty code.
        // A typed key name (GUIDE, SUITE...) gets a page that says to press the key instead.
        const page: SommairePageKey = isTypedKeyName(input.text) ? 'touche' : 'erreur';
        const next: SommaireState = { page, previousPage: state.previousPage };
        return [next, outputForKey(page, input.lang)];
      }

      default:
        return [state, null];
    }
  },
};
