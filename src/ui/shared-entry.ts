// neominitel-plus requirements 3.4 and 4.3: the router state that opens a shared page (3615 LIBRE),
// gallery (3615 GALERIE) or challenge (3615 DEFI). Pure.
import { getServiceById, type RouterState } from '../services';
import { openDefi } from '../services/defi';
import { openGalerie } from '../services/galerie';
import { LIBRE_PAGE_ID } from '../services/libre-editor';
import type { SharedChallenge, SharePayload } from '../services/share-codec';

export function routerForChallenge(c: SharedChallenge): RouterState {
  const [serviceState, lastOutput] = openDefi(c);
  return { activeServiceId: 'DEFI', serviceState, lastOutput, inputBuffer: '' };
}

export function routerForSharedPayload(p: SharePayload): RouterState {
  if (p.kind === 'gallery') {
    const [serviceState, lastOutput] = openGalerie(p);
    return { activeServiceId: 'GALERIE', serviceState, lastOutput, inputBuffer: '' };
  }
  if (p.kind === 'challenge') return routerForChallenge(p);
  const [serviceState] = getServiceById('LIBRE').init();
  return { activeServiceId: 'LIBRE', serviceState, lastOutput: { pageId: LIBRE_PAGE_ID, bytes: p.bytes }, inputBuffer: '' };
}
