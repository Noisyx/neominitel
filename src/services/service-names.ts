import type { Lang, ServiceId } from './types';

/**
 * Display names of the services (i18n spec). Internal `ServiceId` values stay French;
 * only the code shown and typed by the user changes with the language.
 */
const EN_CODES: Readonly<Record<ServiceId, string>> = {
  SOMMAIRE: 'MENU',
  MATHS: 'MATHS',
  FANTOME: 'GHOST',
  LIBRE: 'STUDIO',
  GALERIE: 'GALLERY',
  DEFI: 'DARE',
};

/** Display code of a service in `lang` (default French: the `ServiceId` itself). */
export function serviceCode(id: ServiceId, lang?: Lang): string {
  return lang === 'en' ? EN_CODES[id] : id;
}

/** English code -> service, used by `resolveServiceCode` in both languages. */
export const ENGLISH_SERVICE_ALIASES: Readonly<Record<string, ServiceId>> = Object.freeze(
  Object.fromEntries((Object.keys(EN_CODES) as ServiceId[]).map((id) => [EN_CODES[id], id])),
);
