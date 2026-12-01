// 3615 GALERIE (neominitel-plus requirement 3.4-3.5): a gallery of pages received in a share link.
// Pure state machine; the gallery travels in the service state, so the router needs no change.
import { GALERIE_VIDE_PAGE } from '../../content/pages/galerie';
import { ACCENT_BY_CHAR, COLOURS, encodePage, type PageSource } from '../videotex';
import { localizedId, localizePage, tr } from './localize';
import { serviceCode } from './service-names';
import type { SharedGallery } from './share-codec';
import type { InputFieldSpec, Lang, Service, ServiceInput, ServiceOutput } from './types';

export const GALERIE_VIDE_INPUT: InputFieldSpec = { row: 23, col: 14, maxLength: 10 };
export const GALERIE_MENU_INPUT: InputFieldSpec = { row: 22, col: 20, maxLength: 2 };

export type GalerieView = { readonly kind: 'menu' } | { readonly kind: 'page'; readonly index: number };

export interface GalerieState {
  readonly gallery: SharedGallery | null;
  readonly view: GalerieView;
}

function isPrintableAscii(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return cp >= 0x20 && cp <= 0x7e;
}

/**
 * Text that the Videotex encoder accepts: ASCII and the supported (lower-case) accents. A letter
 * with an unsupported accent loses it (É becomes E); any other character becomes a space.
 */
export function toVideotexText(s: string, maxChars: number): string {
  let out = '';
  let n = 0;
  for (const ch of s.replace(/[’‘]/g, "'").replace(/[«»“”]/g, '"')) {
    if (n >= maxChars) break;
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    out += ACCENT_BY_CHAR.has(ch) || isPrintableAscii(ch) ? ch : base.length === 1 && isPrintableAscii(base) ? base : ' ';
    n++;
  }
  return out;
}

function toOutput(page: PageSource, input?: InputFieldSpec): ServiceOutput {
  const res = encodePage(page);
  return { pageId: page.id, bytes: res.ok ? res.value.bytes : new Uint8Array([0x0c]), ...(input ? { input } : {}) };
}

/** Menu of a gallery: its title, then one numbered line per page. */
export function buildGalerieMenuPage(g: SharedGallery, lang?: Lang): PageSource {
  const title = toVideotexText(g.title || tr(lang, 'Galerie partagée', 'Shared gallery'), 30);
  return {
    id: localizedId('galerie/menu', lang),
    status: `3615 ${serviceCode('GALERIE', lang)}  ${String(g.pages.length).padStart(2, ' ')} PAGE${g.pages.length > 1 ? 'S' : ' '}`.padEnd(40, ' ').slice(0, 40),
    rows: [
      { row: 1, col: 1, segments: [{ text: ` 3615 ${serviceCode('GALERIE', lang)}`.padEnd(40), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }] },
      { row: 3, col: 2, segments: [{ text: title, fg: COLOURS.YELLOW }] },
      { row: 4, col: 2, segments: [{ text: tr(lang, 'reçue dans un lien, sans serveur', 'received in a link, no server'), fg: COLOURS.CYAN }] },
      ...g.pages.map((p, i) => ({
        row: 7 + i * (g.pages.length <= 6 ? 2 : 1),
        col: 3,
        segments: [
          { text: ` ${i + 1} `, fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
          { text: ` ${toVideotexText(p.title || `Page ${i + 1}`, 30)}`, fg: COLOURS.WHITE },
        ],
      })),
      {
        row: 20,
        col: 2,
        segments: [
          { text: tr(lang, ' SUITE ', ' NEXT '), fg: COLOURS.BLACK, bg: COLOURS.CYAN },
          { text: tr(lang, ' feuilleter ', ' browse '), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
          { text: tr(lang, ' RETOUR ', ' BACK '), fg: COLOURS.BLACK, bg: COLOURS.CYAN },
          { text: tr(lang, ' précédente', ' previous'), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
      { row: 22, col: 2, segments: [{ text: tr(lang, 'Numéro + ENVOI : ..', 'Number + SEND :  ..'), fg: COLOURS.YELLOW }] },
    ],
  };
}

function menuOutput(g: SharedGallery, lang?: Lang): ServiceOutput {
  return toOutput(buildGalerieMenuPage(g, lang), GALERIE_MENU_INPUT);
}

function pageOutput(g: SharedGallery, index: number): ServiceOutput {
  return { pageId: `galerie/${index + 1}`, bytes: g.pages[index].bytes.slice() };
}

/** Opens 3615 GALERIE on a gallery received in a link: its menu. */
export function openGalerie(gallery: SharedGallery, lang?: Lang): [GalerieState, ServiceOutput] {
  return [{ gallery, view: { kind: 'menu' } }, menuOutput(gallery, lang)];
}

export const galerieService: Service<GalerieState> = {
  id: 'GALERIE',

  init(lang?: Lang): [GalerieState, ServiceOutput] {
    return [{ gallery: null, view: { kind: 'menu' } }, toOutput(localizePage(GALERIE_VIDE_PAGE, lang), GALERIE_VIDE_INPUT)];
  },

  handle(state: GalerieState, input: ServiceInput): [GalerieState, ServiceOutput | null] {
    const g = state.gallery;
    if (!g) return [state, null]; // Envoi + code is handled by the router (cross-service codes)
    const n = g.pages.length;
    const menu: [GalerieState, ServiceOutput] = [{ gallery: g, view: { kind: 'menu' } }, menuOutput(g, input.lang)];
    const show = (i: number): [GalerieState, ServiceOutput] => [{ gallery: g, view: { kind: 'page', index: i } }, pageOutput(g, i)];

    switch (input.key) {
      case 'Sommaire':
        return menu;
      case 'Envoi': {
        if (state.view.kind !== 'menu') return [state, null];
        const t = input.text.trim();
        if (!/^\d{1,2}$/.test(t)) return [state, null];
        const k = Number.parseInt(t, 10);
        return k >= 1 && k <= n ? show(k - 1) : [state, null];
      }
      case 'Suite':
        if (state.view.kind === 'menu') return show(0);
        return state.view.index + 1 < n ? show(state.view.index + 1) : menu;
      case 'Retour':
        if (state.view.kind === 'menu') return [state, null]; // the router goes back to 3615 SOMMAIRE
        return state.view.index > 0 ? show(state.view.index - 1) : menu;
      default:
        return [state, null];
    }
  },
};
