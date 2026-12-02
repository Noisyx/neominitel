# Implementation Plan

Rules for every task: no `git commit`, no `git push` (the user decides). Stay inside the files listed in `design.md` (Fix Implementation). `src/modem/`, `src/videotex/`, `src/workers/` and `src/services/router.ts` are not touched. Tests go in `tests/properties/neominitel-app.test.ts` and `tests/properties/i18n-names.test.ts`, each named with its id (`RP1`...`RP7`), fast and slow modes with identical names. On Windows, run npm and npx through `npm.cmd` and `npx.cmd` if PowerShell blocks the `.ps1` shims.

- [x] 1. Write bug condition exploration test for D1 (Envoi on a help page)
  - **Property 1: Bug Condition** - Envoi on a help page sends nothing
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **GOAL**: Surface counterexamples showing that `Envoi` on `guide` or `guide-hud` produces `sommaire/erreur`
  - **Scoped PBT Approach**: fast-check over language (`undefined | 'fr' | 'en'`) and typed text; the state is on `guide` (Guide) or `guide-hud` (Guide, Suite), reached through the router
  - Implement `RP1 Envoi on a help page sends nothing` in `tests/properties/neominitel-app.test.ts`, in a new `describe('release-polish-audit: SOMMAIRE help flow', ...)` block
  - Assert from the design: `handle` returns `[state, null]`, the page id on screen is unchanged, no error page is sent
  - Run `npx.cmd vitest run tests/properties/neominitel-app.test.ts` on the UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct)
  - Document the counterexample (for example "Guide, Envoi gives `sommaire/erreur`"). If the router already filters Envoi, record that D1 lives in `router.ts` and report it before going on
  - _Requirements: 1.1, 2.1_

- [x] 2. Write bug condition exploration test for D2 (`CONNEXION/FI`)
  - **Property 1: Bug Condition** - the 12-character form of CONNEXION/FIN is a key name
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **GOAL**: Show that `isTypedKeyName('CONNEXION/FI')` is false and that Envoi on `accueil` gives `erreur`
  - **Scoped PBT Approach**: fast-check over case and separator variants whose normal form is `CONNEXIONFI` (`CONNEXION/FI`, `connexion fi`, `3615 CONNEXION/FI`, with or without the `3615` prefix); French and English
  - Implement the D2 part of `RP4 isTypedKeyName edge cases` in `tests/properties/i18n-names.test.ts`, next to the existing typed-key test
  - Assert: `isTypedKeyName` is true and Envoi on `accueil` shows `sommaire/touche` (`sommaire/touche@en` in English)
  - Run `npx.cmd vitest run tests/properties/i18n-names.test.ts` on the UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct)
  - Document the counterexample (for example "`CONNEXION/FI` gives `sommaire/erreur`")
  - _Requirements: 1.2, 2.2_

- [x] 3. Write bug condition exploration test for D3 (shortcut spelling)
  - **Property 3: Bug Condition** - page shortcuts use the keycap spelling
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **GOAL**: Show that `PageBas`, `PageHaut` (French guide) and `Bksp` (English guide) differ from the keycaps
  - Implement `RP6 shortcut labels equal the keycaps` in `tests/properties/neominitel-app.test.ts`: for each French and English SOMMAIRE page, every `(...)` shortcut label equals the keycap spelling (French from `MINITEL_KEY_DESCRIPTORS`, English from `KEY_EN` in `src/ui/terminal/FunctionKeys.tsx`)
  - Accept `Echap` as the one allowed difference for `Échap` (capital accents are not in the G2 set; `design.md` D3). Write this exception as a named constant with a comment
  - If `KEY_EN` is not exported, use a literal table in the test with a comment pointing to `FunctionKeys.tsx` (no UI change at this step). Decide on the `export` in task 5.5
  - Run on the UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct)
  - Document the counterexamples (`PageBas` vs `Pg.Bas`, `PageHaut` vs `Pg.Haut`, `Bksp` vs `Backspace`) and confirm that no other label differs
  - _Requirements: 1.3, 2.3_

- [x] 4. Write preservation property tests (BEFORE implementing the fix)
  - **Property 2: Preservation** - behaviour outside the defects is unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe on the UNFIXED code: service codes open their service; `MENU` and `SOMMAIRE` give `sommaire/accueil`; unknown or empty codes give `erreur`; key names (`GUIDE`, `SUITE`, `NEXT`, `3615 GUIDE`) give `touche`; the help walk gives `guide`, `guide-hud`, `guide`, previous page; Retour from each service root gives SOMMAIRE; Répétition resends identical bytes
  - Before editing anything, record the byte hash of every French and English SOMMAIRE page and of all other pages in a scratch file outside the repo (for example `$env:TEMP`), for the manual comparison in task 5.6. Do not add this file to the repository
  - Implement `RP7 preservation` in `tests/properties/neominitel-app.test.ts`, split in small `it` or `fc.assert` blocks:
    - [x] 4.1 Service codes: every name and alias, French and English, any case, with and without `3615`, opens its service (reference A2 and I7 in a comment, do not duplicate them)
    - [x] 4.2 MENU and SOMMAIRE open `sommaire/accueil` (`@en` in English) and are not key names
    - [x] 4.3 Unknown codes (`xyz`, `L2`, empty, `3615`) give `sommaire/erreur` on `accueil`, `histoire`, `erreur` and `touche`
    - [x] 4.4 Key names (`GUIDE`, `SUITE`, `NEXT`, `3615 GUIDE`, `Guidé`, any case) give `sommaire/touche` with the field kept
    - [x] 4.5 Help walk Guide, Suite, Retour, Retour, in French and English, including after an `erreur` and a `touche` detour; Suite on `guide-hud` sends nothing (the `RP2` flow test without the Envoi step)
    - [x] 4.6 Retour from the root page of MATHS, FANTOME, LIBRE, GALERIE and DEFI returns to SOMMAIRE; Sommaire opens `accueil`; Connexion/Fin disconnects
    - [x] 4.7 Répétition resends the last page byte for byte after each step of the help walk, and joins the vote of its own `pageId`
    - [x] 4.8 French pages other than `sommaire/guide` keep their bytes; English pages keep the id `<french id>@en`, the input field position (row 22, col 16, maxLength 12) and plain ASCII
  - Run `npx.cmd vitest run tests/properties/neominitel-app.test.ts` on the UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms the baseline to preserve)
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [x] 5. Fix D1, D2, D3, update the specs (D4) and add the remaining tests (D5)

  - [x] 5.1 Fix D1: Envoi on a help page
    - In `src/services/sommaire.ts`, `case 'Envoi'` of `sommaireService.handle`: return `[state, null]` when `state.page === 'guide' || state.page === 'guide-hud'`
    - Add the one-line comment "help pages have no input field: nothing to send". Leave the rest of the case unchanged
    - _Bug_Condition: isBugCondition(input) where input.key = 'Envoi' AND input.page IN { 'guide', 'guide-hud' }_
    - _Expected_Behavior: handle returns [state, null], no error page_
    - _Preservation: Envoi on accueil, histoire, erreur and touche is unchanged (task 4.3)_
    - _Requirements: 2.1, 3.1, 3.2_

  - [x] 5.2 Fix D2: accept `CONNEXIONFI`
    - In `src/services/sommaire.ts`, add `'CONNEXIONFI'` to `TYPED_KEY_NAMES` next to `'CONNEXIONFIN'`
    - Comment: the field holds 12 characters, so `CONNEXION/FIN` is typed as `CONNEXION/FI` at most
    - Do not change `SOMMAIRE_INPUT_FIELD.maxLength`. `CONNEXION/F` must stay an unknown code
    - _Bug_Condition: isBugCondition_D2(text) where normalise(text) = 'CONNEXIONFI'_
    - _Expected_Behavior: isTypedKeyName(text) = true, Envoi on accueil shows sommaire/touche_
    - _Preservation: no key name collides with a service code (RP4 collision property, task 5.8)_
    - _Requirements: 2.2, 3.1, 3.6_

  - [x] 5.3 Fix D3: French guide shortcuts
    - In `content/pages/sommaire.ts`, `SOMMAIRE_GUIDE_PAGE`, row 5: `'SUITE      (Pg.Bas)   Page suivante'`; row 7: `'RETOUR     (Pg.Haut)  Page précédente'`
    - Keep `Echap` on row 15 (the one accepted difference). Do not touch `TRANSLITERATION_MAP` or the encoder
    - Check that both rows stay within 40 columns and that the description column does not move
    - _Bug_Condition: isBugCondition_D3(page, lang) with S != K and K displayable_
    - _Expected_Behavior: page shortcut equals the keycap spelling, except Echap_
    - _Preservation: other French pages and other rows keep their bytes (task 4.8)_
    - _Requirements: 2.3, 3.5_

  - [x] 5.4 Fix D3: English guide shortcut
    - In `content/pages/en/sommaire.ts`, `SOMMAIRE_GUIDE_PAGE_EN`, row 13: `'DELETE      (Backspace) Erase 1 letter'`
    - Check the row ends at column 39 or before, ASCII only, and that the id stays `sommaire/guide@en`
    - _Bug_Condition: isBugCondition_D3(page, lang) with S = 'Bksp' and K = 'Backspace'_
    - _Expected_Behavior: page shortcut equals KEY_EN spelling_
    - _Preservation: all other English pages and rows are unchanged_
    - _Requirements: 2.3, 3.5_

  - [x] 5.5 Content lint after the D3 edits
    - Run the A6 and I3 tests (`npx.cmd vitest run tests/properties/i18n.test.ts tests/properties/i18n-names.test.ts`): rows 1 to 24, width at most 40, no transliteration warning other than the known `Echap` case (which uses no transliterated character), similarity below 80 %, English plain ASCII
    - If `RP6` needs `KEY_EN`, export it (read-only, no behaviour change) from `src/ui/terminal/FunctionKeys.tsx`; otherwise keep the literal table of task 3. Record the choice in a code comment
    - _Requirements: 2.3_

  - [x] 5.6 Compare page bytes before and after
    - Recompute the hashes of all pages and compare with the scratch file from task 4
    - Expected: only `sommaire/guide` (French, 2 rows) and `sommaire/guide@en` (1 row) differ. Report any other difference and stop
    - _Preservation: French bytes of untouched pages (3.5)_
    - _Requirements: 3.5, 3.8_

  - [x] 5.7 D4: update the specs in the same change set as the code
    - `.kiro/specs/i18n/tasks.md` 2.1: "3615 SOMMAIRE (4 pages)" becomes "3615 SOMMAIRE (6 pages: home, story, key guide, HUD guide, unknown code, key name)"
    - `.kiro/specs/neominitel-app/requirements.md` 5.1: a typed function-key name (GUIDE, SUITE...) shows a "press the key instead" page, not the error page; the home page lists the GUIDE and SUITE keys on row 20
    - Same file 5.3: Guide opens a two-page help (keys, then HUD); Suite goes from the first to the second; Retour goes back, then to the page the visitor came from; Envoi on a help page does nothing
    - Same file (5.1 or a design note): the one accepted shortcut difference, `Échap` written `Echap` on pages because capital accents are not in the Videotex G2 set
    - `.kiro/specs/neominitel-app/tasks.md` 4.2: list the new pages (`guide-hud`, `touche`), the typed key-name rule and the new home layout
    - Leave `bugfix.md` 2.2 and `docs/calibration.md` as they are
    - _Requirements: 2.4_

  - [x] 5.8 D5: remaining tests
    - [x] 5.8.1 `RP2 help flow Guide, Suite, Retour, Retour` in `tests/properties/neominitel-app.test.ts`, for `fr` and `en`: page ids `guide`, `guide-hud`, `guide`, `accueil` (and `histoire` when started from Suite); Suite on `guide-hud` sends nothing; Envoi on each help page sends nothing; the sequence works after an `erreur` and a `touche` detour; `@en` suffix on every English id
      - _Requirements: 2.5, 3.3_
    - [x] 5.8.2 `RP3 language switch on guide-hud`: call `setRouterLang` with the other language on `guide-hud`; Répétition resends the page already on screen (same bytes); Retour builds `guide` in the new language
      - _Requirements: 2.5_
    - [x] 5.8.3 Complete `RP4 isTypedKeyName edge cases` in `tests/properties/i18n-names.test.ts`: empty, spaces only, `3615`, `3615 ` give false; `Guidé`, `guide` give true; `CONNEXION/F` is not a key name; a 12-character string never throws; fast-check collision property: for any string of at most 12 characters, `isTypedKeyName(t)` implies no service code matches (`resolveServiceCode(t)` undefined, both languages, MENU and SOMMAIRE excluded on purpose)
      - _Requirements: 2.2, 2.5_
    - [x] 5.8.4 `RP5 guide-hud figures equal CHANNELS.forward`: decode `sommaire/guide-hud` and `sommaire/guide-hud@en` (`decodeBytes`, `rowToText`), extract the `Hz` figures, assert the set equals `markHz`, `spaceHz`, `thresholdHz` of `CHANNELS.forward` (imported through `src/modem/index.ts`). Do the same for `sommaire/histoire` against `markHz` and `spaceHz`
      - _Requirements: 2.5_
    - [x] 5.8.5 Check the test names and modes: each new test starts with its `RPn` id, uses the existing `isSlowTestsEnabled` helper to grow in slow mode, and keeps the same names in both modes
      - _Requirements: 2.5_

  - [x] 5.9 Verify bug condition exploration tests now pass
    - **Property 1: Expected Behavior** - Envoi on help pages, `CONNEXION/FI` and keycap spelling
    - **IMPORTANT**: Re-run the SAME tests from tasks 1, 2 and 3 (RP1, the D2 part of RP4, RP6). Do NOT write new tests
    - Run `npx.cmd vitest run tests/properties/neominitel-app.test.ts tests/properties/i18n-names.test.ts`
    - **EXPECTED OUTCOME**: Tests PASS (confirms D1, D2 and D3 are fixed)
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 5.10 Verify preservation tests still pass
    - **Property 2: Preservation** - behaviour outside the defects is unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 4 (RP7). Do NOT write new tests
    - Run the same command as 5.9, then `npx.cmd vitest run tests/properties/i18n.test.ts`
    - **EXPECTED OUTCOME**: Tests PASS (no regressions, A2, A3, A6, I3, I4, I7 included)
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [x] 6. Checkpoint - final verification
  - Do not commit and do not push. Ask the user if any step fails and the cause is not clear

  - [x] 6.1 Automated checks, in this order, from the project root
    - `npx.cmd tsc --noEmit` (strict, no errors)
    - `npx.cmd eslint .` (no new warnings)
    - `npx.cmd vitest run` (fast mode): all pass; the new RP tests are listed; total is 279 plus the new tests
    - Slow mode: `$env:NEOMINITEL_SLOW=1; npx.cmd vitest run tests/properties/neominitel-app.test.ts tests/properties/i18n-names.test.ts tests/properties/i18n.test.ts`, then `Remove-Item Env:NEOMINITEL_SLOW`. Same test names pass
    - `npm.cmd run build` succeeds and the gzipped JS bundle stays under the 1 MB budget test
    - `git diff --stat` shows only: `src/services/sommaire.ts`, `content/pages/sommaire.ts`, `content/pages/en/sommaire.ts`, the two test files, the four spec files, this spec's `tasks.md`, and optionally an `export` in `src/ui/terminal/FunctionKeys.tsx`. Nothing under `src/modem/`, `src/videotex/`, `src/workers/`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 3.8_

  - [x] 6.2 Manual browser scenarios (French and English)
    - Start the dev server as a background process: `control_pwsh_process` with command `npm.cmd run dev`, then read its output for the local URL. Stop it at the end
    - Drive the app with the Playwright MCP already configured (`browser_navigate`, `browser_snapshot`, `browser_press_key`, `browser_take_screenshot`); if it does not connect, note it as unverified and give the steps to the user
    - French (browser language fr):
      - Connexion; the home page shows the keys line on row 20; press Guide: `Pg.Bas` and `Pg.Haut` appear
      - Envoi on the guide: nothing happens. Suite: HUD guide. Envoi: nothing happens
      - Retour: key guide. Retour: home. Suite from home: story page; Guide; Retour, Retour: story page again
      - Type `CONNEXION/FI`, Envoi: key page. Type `xyz`, Envoi: unknown-code page
      - Type `MATHS`, Envoi: MATHS opens. Retour on its root: SOMMAIRE. Répétition: same page again
    - English (language switch or browser language en):
      - Same steps with `Backspace` on the guide, `CONNECT/END` and `CONNECT/EN` (key page), `GHOST` (service), `xyz` (error)
      - On the HUD guide, switch language: the page on screen stays; Retour shows the guide in the new language
      - Check on the real canvas that no row is cut at column 40 (`DELETE (Backspace)`, French `(Pg.Haut)`), and that English home row 20 and `sommaire/touche@en` display correctly
    - Save screenshots in `.playwright-mcp/` (already ignored or existing folder); do not add them to the change set
    - _Requirements: 2.1, 2.2, 2.3, 3.3, 3.4, 3.6_

  - [x] 6.3 Non-regression checks
    - Écoute, Serveur and Fichier modes still play and decode the SOMMAIRE page
    - FANTOME level 1 plays; the MATHS bench starts; LIBRE opens
    - Three Répétitions of the guide page join one vote
    - No microphone prompt in `Seul` mode
    - Report whether the Playwright MCP entry in `.kiro/settings/mcp.json` worked, or mark it unverified
    - _Requirements: 3.4, 3.7, 3.8_

  - [x] 6.4 Final report to the user
    - List the counterexamples found in tasks 1 to 3, the test totals (fast and slow), the page hash comparison result, any unverified item, and state that nothing was committed or pushed
