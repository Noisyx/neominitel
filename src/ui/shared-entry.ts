// neominitel-plus requirements 3.4 and 4.3: the router state that opens a shared page (3615 LIBRE),
// gallery (3615 GALERIE) or challenge (3615 DEFI), in `lang` (i18n spec). Pure.
import { getServiceById, type Lang, type RouterState } from '../services';
import { openDefi } from '../services/defi';
import { openGalerie } from '../services/galerie';
import { LIBRE_PAGE_ID } from '../services/libre-editor';
import type { SharedChallenge, SharePayload } from '../services/share-codec';

function withLang(r: RouterState, lang: Lang | undefined): RouterState {
  return lang ? { ...r, lang } : r;
}

export function routerForChallenge(c: SharedChallenge, lang?: Lang): RouterState {
  const [serviceState, lastOutput] = openDefi(c, lang);
  return withLang({ activeServiceId: 'DEFI', serviceState, lastOutput, inputBuffer: '' }, lang);
}

export function routerForSharedPayload(p: SharePayload, lang?: Lang): RouterState {
  if (p.kind === 'gallery') {
    const [serviceState, lastOutput] = openGalerie(p, lang);
    return withLang({ activeServiceId: 'GALERIE', serviceState, lastOutput, inputBuffer: '' }, lang);
  }
  if (p.kind === 'challenge') return routerForChallenge(p, lang);
  const [serviceState] = getServiceById('LIBRE').init(lang);
  // A shared page is the author's own page: it is shown as it is, whatever the language.
  return withLang({ activeServiceId: 'LIBRE', serviceState, lastOutput: { pageId: LIBRE_PAGE_ID, bytes: p.bytes }, inputBuffer: '' }, lang);
}
