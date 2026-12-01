# Design: i18n (French / English)

## Mechanism
- `Lang = 'fr' | 'en'` (`src/services/types.ts`). A missing language means French, so every existing call (`init()`, `handle()` without `lang`, router states without `lang`) behaves as before.
- **Router:** `RouterState.lang?`; `connectRouter(lang)`; `stepRouterKey` passes `state.lang` to `init(lang)` and to `handle(state, { ..., lang })`, and keeps it in the next state. `setRouterLang` changes it (reducer action `SET_LANG`).
- **Services:** `init(lang?)`; `handle` reads `input.lang`. Static pages go through `localizePage(page, lang)` (`src/services/localize.ts`) before encoding; built pages pick texts with `tr(lang, fr, en)` and ids with `localizedId(id, lang)`.
- **English static pages:** `content/pages/en/<service>.ts`, id `<french id>@en`, same mosaics and input fields as the French page, collected in `content/pages/en/index.ts` (`EN_PAGES`). A page missing there is sent in French (safe fallback, but a test requires every French static page to have one).
- **Page ids:** English ids end with `@en`, so the vote never mixes languages. Code that compares page ids uses `basePageId(id)`.
- **Interface:** `src/ui/i18n.tsx`: `LangProvider`, `useTr()` returning `tr(fr, en)`, `trFor(lang)` outside components. Texts are written in place as French / English pairs. Without a provider the language is French (tests render components without it).
- **Start language:** `initialLang(storage, navigator.languages)`: saved choice, else `fr` if the first browser language starts with `fr`, else `en`. Saved under `neominitel.lang`.

## Content rules for English pages
- Each row: `col + length - 1 <= 40`; the status line <= 40 characters.
- Plain ASCII letters, digits, space and `. , : ; ! ? ' " - + = / ( ) * % & # @ < >` only.
- Input fields: same row and column; a label before a field keeps its exact length (for example `Code service : ` and `Service code : ` are both 15 characters).
- The function keys keep their French names (they are printed on the keyboard).
- FANTOME: the five level recordings and their codes stay French; story, guide, hint, answer and success pages are translated, and the level titles and hints have English versions in the service.
- DEFI: the key line is `CLEF : <word>` in French and `KEY : <word>` in English (`DEFI_KEY_PREFIXES`); the worker finds the word after either prefix.

## Correctness properties
| ID | Property |
|---|---|
| I1 | Default French: without a language, every service, the router and the interface give exactly the same bytes and texts as before (existing tests unchanged). |
| I2 | Completeness: every exported static page of `content/pages/*.ts` has an English version with the id `<id>@en`, the same mosaics and, for pages with an input field, the same field position. |
| I3 | English lint: the English pages pass the A6 rules (size, alphabet, < 80 % similarity between English pages). |
| I4 | English navigation: for any key sequence with `lang: 'en'`, the router never throws, every page sent has an `@en` id or is a page shown as it is (LIBRE page, FANTOME recording), and never a French built page. |
| I5 | Start language: saved choice first; else French for `fr*` browsers, English otherwise; storage errors never throw. |

## Testing
- I1 to I5 in `tests/properties/i18n.test.ts`.
- Browser QA: switch on the start screen and online, every service in English, FANTOME L1 solved in English.
