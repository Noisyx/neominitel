// i18n spec: pages in French (original) or English. Pure.
// A static page has its English version in content/pages/en/, with the id `<french id>@en`.
// Pages built at run time (answers, menus, hints...) take a `lang` and pick their texts with `tr`.
import { EN_PAGES } from '../../content/pages/en';
import type { PageSource } from '../videotex';
import type { Lang } from './types';

/** Suffix of the id of an English page: the vote never mixes the two languages. */
export const EN_ID_SUFFIX = '@en';

const EN_BY_BASE_ID: ReadonlyMap<string, PageSource> = new Map(
  EN_PAGES.map((p) => [basePageId(p.id), p]),
);

/** The French id of a page id (`maths/vote@en` -> `maths/vote`). */
export function basePageId(id: string): string {
  return id.endsWith(EN_ID_SUFFIX) ? id.slice(0, -EN_ID_SUFFIX.length) : id;
}

/** The page in `lang`: the English version of a static page when it exists, else the page itself. */
export function localizePage(page: PageSource, lang: Lang | undefined): PageSource {
  if (lang !== 'en') return page;
  return EN_BY_BASE_ID.get(basePageId(page.id)) ?? page;
}

/** True when a French static page has an English version. */
export function hasEnglishPage(frenchId: string): boolean {
  return EN_BY_BASE_ID.has(frenchId);
}

/** Picks the text of `lang` (French when the language is missing). */
export function tr<T>(lang: Lang | undefined, fr: T, en: T): T {
  return lang === 'en' ? en : fr;
}

/** Id of a page built at run time in `lang`. */
export function localizedId(frenchId: string, lang: Lang | undefined): string {
  return lang === 'en' ? `${frenchId}${EN_ID_SUFFIX}` : frenchId;
}
