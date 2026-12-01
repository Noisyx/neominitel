# Design: i18n (French / English)

## Mechanism
- `Lang = 'fr' | 'en'` (`src/services/types.ts`). A missing language means French, so every existing call (`init()`, `handle()` without `lang`, router states without `lang`) behaves as before.
- **Router:** `RouterState.lang?`; `connectRouter(lang)`; `stepRouterKey` passes `state.lang` to `init(lang)` and to `handle(state, { ..., lang })`, and keeps it in the next state. `setRouterLang` changes it (reducer action `SET_LANG`).
- **Service codes:** `src/services/service-names.ts`: `serviceCode(id, lang)` gives the display code (English: MENU, MATHS, GHOST, STUDIO, GALLERY, DARE) and `ENGLISH_SERVICE_ALIASES` maps English codes to `ServiceId`. `ServiceId` values stay French (ids, share links). `resolveServiceCode` accepts both names in both languages.
- **Services:** `init(lang?)`; `handle` reads `input.lang`. Static pages go through `localizePage(page, lang)` (`src/services/localize.ts`) before encoding; built pages pick texts with `tr(lang, fr, en)` and ids with `localizedId(id, lang)`. `draftToPageSource(d, lang?)` / `encodeDraft(d, lang?)` set the LIBRE status line in the language.
- **English static pages:** `content/pages/en/<service>.ts`, id `<french id>@en`, same mosaics and input fields as the French page, collected in `content/pages/en/index.ts` (`EN_PAGES`). A page missing there is sent in French (safe fallback, but a test requires every French static page to have one).
- **Page ids:** English ids end with `@en`, so the vote never mixes languages. Code that compares page ids uses `basePageId(id)`.
- **FANTOME recordings:** `content/fantome/levels.json` has an optional `en` block per level (`transmissionPage`, `code`, `seed`, `decoyPage` for L5); the English transmission pages are in `content/fantome/transmission-pages-en.ts`. `scripts/generate-transmissions.ts --lang en` writes `public/transmissions/L<n>.en.wav` and an optional `en: { wav, codeHash, seedUsed }` per manifest level, without touching the French files; `--verify-only` checks both languages. The service plays the English WAV and accepts the English or French hash in English, and falls back to French when `en` is missing.
- **Interface:** `src/ui/i18n.tsx`: `LangProvider`, `useTr()` returning `tr(fr, en)`, `trFor(lang)` outside components. Texts are written in place as French / English pairs. Without a provider the language is French (tests render components without it). `src/audio` functions (`startMicrophoneCapture`, `classifyCaptureError`, `evaluateRawAudioSettings`, `audioFileToWav`) take an optional last `lang`; `App` sets `document.title` with the language.
- **Start language:** `initialLang(storage, navigator.languages)`: saved choice, else `fr` if the first browser language starts with `fr`, else `en`. Saved under `neominitel.lang`.

## Content rules for English pages
- Each row: `col + length - 1 <= 40`; the status line <= 40 characters.
- Plain ASCII letters, digits, space and `. , : ; ! ? ' " - + = / ( ) * % & # @ < >` only.
- Input fields: same row and column; a label before a field keeps its exact length (for example `Code service : ` and `Service code : ` are both 15 characters).
- Function keys use their English names (MENU, CANCEL, BACK, REPEAT, GUIDE, DELETE, NEXT, CONNECT/END, SEND) and services their English codes (MENU, MATHS, GHOST, STUDIO, GALLERY, DARE). Changed on 2 Dec 2026 (option C): the earlier rule kept the French names.
- FANTOME: every page and the five level recordings are in English. English codes: Sepulchre, Catacomb, Ectoplasm, Twilight, Revenant (L5 shares its word with French). Plain codes live only in `levels.json`.
- DEFI: the key line is `CLEF : <word>` in French and `KEY : <word>` in English (`DEFI_KEY_PREFIXES`); the worker finds the word after either prefix.

## Correctness properties
| ID | Property |
|---|---|
| I1 | Default French: without a language, every service, the router and the interface give exactly the same bytes and texts as before (existing tests unchanged). |
| I2 | Completeness: every exported static page of `content/pages/*.ts` has an English version with the id `<id>@en`, the same mosaics and, for pages with an input field, the same field position. |
| I3 | English lint: the English pages pass the A6 rules (size, alphabet, < 80 % similarity between English pages). |
| I4 | English navigation: for any key sequence with `lang: 'en'`, the router never throws, every page sent has an `@en` id or is a page shown as it is (LIBRE page, FANTOME recording), and never a French built page. |
| I5 | Start language: saved choice first; else French for `fr*` browsers, English otherwise; storage errors never throw. |
| I6 | English pages speak English: no French key name or service code (SOMMAIRE, ENVOI, SUITE, RETOUR, REPETITION, ANNULATION, CORRECTION, CONNEXION, FANTOME, LIBRE, GALERIE, DEFI) on any English static page or English page reached by navigation. |
| I7 | Service codes in both languages: the French and English names (any case, optional `3615 `, accents) open the same service, in either language. |
| I8 | English recordings: every level has an English recording whose decoded page shows the English code and no French code (except L5, same word), and whose hash matches. |
| I9 | French recordings unchanged: French manifest hashes and seeds are the committed values. |
| I10 | English interface: no French-only text in the screens, microphone errors, raw-audio warning and file decoding errors rendered in English; French texts unchanged. |

## Testing
- I1 to I5 in `tests/properties/i18n.test.ts`; I6, I7 in `tests/properties/i18n-names.test.ts`; I8, I9 in `tests/properties/i18n-fantome.test.ts`; I10 in `tests/properties/i18n-ui.test.ts`.
- Browser QA: switch on the start screen and online, every service in English, FANTOME L1 solved in English.
