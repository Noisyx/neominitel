---
name: add-videotex-page
description: >
  Adds or edits a static Videotex page of NeoMinitel (content/pages/*.ts) with its French original
  and its English version (content/pages/en/), wires it into a service in src/services/, and runs
  the A6 content lint. Use when the user asks to add, change or translate a Minitel page, a Guide
  page, a menu page or any 40x24 screen text. Not for pages built at run time from a `lang`
  argument (use `tr`), and not for modem or Videotex codec changes.
---

# Add a Videotex page

Every static page exists twice: French (the original, default on a French browser) and English.
A page without an English version is silently shown in French, so the English one is not optional
(spec `i18n`).

## 1. Write the French page

File: `content/pages/<service>.ts` (`sommaire`, `maths`, `fantome`, `libre`, `galerie`, `defi`).

```ts
import { COLOURS, type PageSource } from '../../src/videotex';

export const <SERVICE>_<NAME>_PAGE: PageSource = {
  id: '<service>/<name>',              // French id, unique across all pages
  status: '3615 <SERVICE> - <NAME>   <SHORT TITLE>',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' TITLE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW }] },
    { row: 4, col: 2, segments: [{ text: 'One line of text', fg: COLOURS.WHITE }] },
    // last row: key hint, e.g. ' SOMMAIRE ' on a coloured background + plain text
  ],
};
```

Rules (checked by the A6 lint in `src/services/content-lint.ts`):
- Rows are numbered 1 to 24, at most 24 rows, each row at most 40 cells wide (`col` + text length).
- Use `COLOURS` and the types from `src/videotex` only. Never write a control code or a number
  that stands for one (those live in `src/videotex/codes.ts`). Never write a V.23 frequency or
  baud rate as a literal in code; import it from `src/modem` (`CHANNELS`). In page text a number
  is fine when it is prose (the existing pages say "1200 bauds").
- Only characters the Videotex encoder supports without transliteration. A6 fails on any
  transliteration warning. The encoder transliterates (so A6 fails on) curly quotes, guillemets,
  long dashes, `…`, `°`, `×`, `≤`, `→`, `œ`, `ß`, and accented letters such as `ä`, `ö`, `ü`, `É`, `À`,
  `Ç`. Existing pages write "L atelier" and "d octets" without apostrophes, and use lowercase
  `é è à ç ê ù` freely. When in doubt, grep an existing page for the same character.
- A background colour (`bg`) only takes effect on a space or a mosaic cell. Start and end every
  segment that has a `bg` with a space (` TITLE `, ` SUITE `), as the existing pages do. A `bg` on
  plain letters produces a "background deferred" warning and A6 fails.
- Two different pages must stay under 80 % screen similarity. Do not copy a page and change a word.
- Add the page to the `<SERVICE>_PAGES` array at the bottom of the file when the file has one.
- One line = one row object. Keep the layout simple: title bar on row 1, text from row 3 or 4,
  key hint on row 20 to 24.

## 2. Write the English page

File: `content/pages/en/<service>.ts`.

- Same layout as the French page: same rows, columns and colours. Only the texts change.
- `id: \`${<SERVICE>_<NAME>_PAGE.id}@en\`` (the id is built from the French page, so it is always
  `<french id>@en`).
- Keep `mosaics` by reference from the French page when it has some (`mosaics: FR.mosaics`).
- Key names and service codes are English too: `SUITE` becomes `NEXT`, `SOMMAIRE` becomes `MENU`,
  `RETOUR` becomes `BACK` (see `KEY_EN` in `src/ui/terminal/FunctionKeys.tsx`).
- Add the page to the `<SERVICE>_PAGES_EN` array of that file. The array is already spread in
  `content/pages/en/index.ts` (`EN_PAGES`). Only touch `index.ts` when you create a new service file.

## 3. Wire the page into the service

File: `src/services/<service>.ts`. The service imports the French page and returns it through
`toOutput(PAGE, lang)`. `localizePage` (in `src/services/localize.ts`) swaps in the English page
when `lang === 'en'`, so the service never branches on the language itself.

- A `Guide` key handler already exists in sommaire, maths, libre and fantome. To add a new page
  behind a key, follow that handler: move the state, return `toOutput(PAGE, lang)`, and make
  `Retour` (or `Suite`) go back to the previous view.
- Pages built at run time (answers, hints, menus with numbers) are not static. They take `lang`
  and pick texts with `tr(lang, 'français', 'English')` from `src/services/localize.ts`, and
  their id uses `localizedId`. Do not write them under `content/pages/en/`.
- For UI texts in React (`src/ui/`), write `tr('français', 'English')` in place, where `tr` comes
  from `useTr()` in `src/ui/i18n.tsx`. Outside components use `trFor(lang)`.

## 4. Verify

On Windows PowerShell, `npm.ps1` can be blocked; use `npx.cmd` / `npm.cmd`.

```
npx.cmd vitest run tests/properties/neominitel-app.test.ts -t A6
npx.cmd vitest run tests/properties/i18n.test.ts tests/properties/i18n-ui.test.ts tests/properties/i18n-names.test.ts
npx.cmd tsc --noEmit
```

Fix every issue the A6 report prints (it names the page id and the rule). Then run the full fast
suite (`npx.cmd vitest run`) before saying the work is done. The `content-lint` hook runs A6 on
each save in `content/pages/`, but the French and English pairing is only checked by the i18n tests.

## 5. Report

Say which pages were added (French id and English id), which service key shows them, and the test
results you actually ran. If a spec said something different, update the spec in the same commit.
Do not commit or push unless the user asks.
