// i18n spec: the interface in French (original) or English. Each text is written in place as a
// French / English pair: `tr('Son : Activé', 'Sound: on')`. Without a provider (tests, server
// rendering) the language is French, so every existing French text and test stays valid.
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import type { Lang } from '../services';

export type { Lang };

export const LANG_STORAGE_KEY = 'neominitel.lang';

const LangContext = createContext<Lang>('fr');

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }): ReactNode {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

/** `tr(fr, en)`: the text of the current language. */
export function useTr(): <T>(fr: T, en: T) => T {
  const lang = useLang();
  return useCallback(<T,>(fr: T, en: T): T => (lang === 'en' ? en : fr), [lang]);
}

/** Pure version for code outside components (reducer, worker messages, errors). */
export function trFor(lang: Lang | undefined): <T>(fr: T, en: T) => T {
  return <T,>(fr: T, en: T): T => (lang === 'en' ? en : fr);
}

/**
 * Start language: the saved choice, else French when the browser prefers French, else English
 * (the jury and most visitors outside France). Never throws (private mode, no window).
 */
export function initialLang(
  storage: Pick<Storage, 'getItem'> | null,
  browserLanguages: readonly string[] | undefined,
): Lang {
  try {
    const saved = storage?.getItem(LANG_STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // storage refused: fall through to the browser language
  }
  const first = browserLanguages?.find((l) => typeof l === 'string' && l.length > 0);
  if (!first) return 'fr';
  return first.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function saveLang(storage: Pick<Storage, 'setItem'> | null, lang: Lang): void {
  try {
    storage?.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore: the choice only lasts for this visit
  }
}
