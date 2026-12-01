import { LIBRE_ACCUEIL_PAGE, LIBRE_GUIDE_PAGE } from '../../content/pages/libre';
import { encodePage, type PageSource } from '../videotex';
import { localizePage } from './localize';
import type { Lang, Service, ServiceInput, ServiceOutput } from './types';

export interface LibreState {
  readonly view: 'accueil' | 'guide';
}

function toOutput(source: PageSource, lang: Lang | undefined): ServiceOutput {
  const page = localizePage(source, lang);
  const res = encodePage(page);
  return {
    pageId: page.id,
    bytes: res.ok ? res.value.bytes : new Uint8Array([0x0c]),
  };
}

export const libreService: Service<LibreState> = {
  id: 'LIBRE',

  init(lang?: Lang): [LibreState, ServiceOutput] {
    return [{ view: 'accueil' }, toOutput(LIBRE_ACCUEIL_PAGE, lang)];
  },

  handle(state: LibreState, input: ServiceInput): [LibreState, ServiceOutput | null] {
    const lang = input.lang;
    switch (input.key) {
      case 'Sommaire':
        return [{ view: 'accueil' }, toOutput(LIBRE_ACCUEIL_PAGE, lang)];

      case 'Guide':
        return [{ view: 'guide' }, toOutput(LIBRE_GUIDE_PAGE, lang)];

      case 'Suite':
        return state.view === 'accueil'
          ? [{ view: 'guide' }, toOutput(LIBRE_GUIDE_PAGE, lang)]
          : [{ view: 'accueil' }, toOutput(LIBRE_ACCUEIL_PAGE, lang)];

      case 'Retour':
        if (state.view === 'guide') {
          return [{ view: 'accueil' }, toOutput(LIBRE_ACCUEIL_PAGE, lang)];
        }
        return [state, null];

      default:
        return [state, null];
    }
  },
};
