# Release Polish Audit Bugfix Design

## Overview

The audit of branch `feature/b-hud-guide` found five defects in the SOMMAIRE service and its pages (D1 to D5, see `bugfix.md`). Four are small code or content defects and one is spec drift plus missing tests. The strategy is a targeted fix per defect:

- D1: `sommaireService.handle` ignores `Envoi` on the two help pages (`guide`, `guide-hud`), which have no input field.
- D2: add the 12-character prefix `CONNEXIONFI` to `TYPED_KEY_NAMES`.
- D3: align the shortcut spellings of the pages on the keycaps (`FunctionKeys.tsx`), within what the Videotex encoder can display.
- D4: update the spec lines that still describe the old SOMMAIRE (same commit as the code, AGENTS.md rule 7).
- D5: add regression tests to existing test files.

No change to `src/modem/`, `src/videotex/` (codec, encoder, `TRANSLITERATION_MAP`), the worker, the router or the UI. The services stay pure. Nothing is committed or pushed.

## Glossary

- **Bug_Condition (C)**: the condition that triggers a defect. Formalised for D1 below; D2 and D3 have their own conditions in Bug Details.
- **Property (P)**: the desired behaviour for inputs where C holds.
- **Preservation**: behaviour for inputs where C does not hold, which must stay identical.
- **`sommaireService.handle`**: `src/services/sommaire.ts`, the state machine of 3615 SOMMAIRE. Returns `[state, output | null]`; `null` means nothing is sent.
- **`isTypedKeyName`**: same file. True when the text typed in the code field is the name of a function key (accents, case, spaces, slashes and a leading `3615` ignored).
- **`TYPED_KEY_NAMES`**: the set of normalised key names accepted by `isTypedKeyName`.
- **Help pages**: `sommaire/guide` (keys) and `sommaire/guide-hud` (HUD), and their `@en` twins. They have no input field.
- **Keycap spelling**: the shortcut label written on the on-screen keys, from `MINITEL_KEY_DESCRIPTORS` and `KEY_EN` in `src/ui/terminal/FunctionKeys.tsx`.
- **A6**: the content lint (`lintPages` in `src/services/content-lint.ts`): rows 1 to 24, width at most 40, no transliterated character, pairwise similarity below 80 %. English pages must also be plain ASCII (I3).

## Bug Details

### Bug Condition

**D1.** `handle` treats every `Envoi` as an unknown or empty service code and answers with `sommaire/erreur` (or `sommaire/touche`). On a help page nothing was typed and there is no field, so the answer is wrong.

```
FUNCTION isBugCondition(input)
  INPUT: input of type { page: SommairePageKey, key: FunctionKey, text: string, lang: Lang | undefined }
  OUTPUT: boolean

  RETURN input.key = 'Envoi'
         AND input.page IN { 'guide', 'guide-hud' }
END FUNCTION
```

**D2.**

```
FUNCTION isBugCondition_D2(text)
  INPUT: text of type string, length <= 12 (field limit)
  OUTPUT: boolean

  RETURN normalise(text) = 'CONNEXIONFI'
         AND NOT isTypedKeyName(text)
END FUNCTION
```

where `normalise` is the cleaning done in `isTypedKeyName` (NFD accents removed, upper case, leading `3615` removed, spaces and `/` removed).

**D3.**

```
FUNCTION isBugCondition_D3(page, lang)
  OUTPUT: boolean

  RETURN page names a key shortcut with spelling S
         AND keycap spelling K of the same key exists
         AND S != K
         AND (K is displayable on the page OR the difference is only an accent that cannot be encoded)
END FUNCTION
```

Only the first two terms are fixable; the accent case is documented, not changed (see Fix Implementation).

D4 (spec drift) and D5 (missing tests) are not runtime conditions; their acceptance is a file diff and a passing test list.

### Examples

- D1: connect, press Guide, press Envoi. Actual: `sommaire/erreur`. Expected: the guide stays on screen and nothing is sent. Same on `guide-hud` after Suite, in French and English.
- D1 edge: connect, press Envoi with an empty field on `accueil`. Expected and unchanged: `sommaire/erreur`.
- D2: type `CONNEXION/FI` (12 characters, the field maximum) and press Envoi. Actual: `sommaire/erreur`. Expected: `sommaire/touche`. `CONNEXION`, `CONNEXIONFIN`, `CONNECT/END` already give `touche`.
- D2 edge: `CONNEXION/F` stays an unknown code (`erreur`). Only the exact 12-character prefix is added.
- D3 French: `sommaire/guide` shows `(PageBas)` and `(PageHaut)`. Expected `(Pg.Bas)` and `(Pg.Haut)`, as on the keycaps and on `sommaire/touche`.
- D3 French accent: the keycap says `Échap`; the page says `Echap`. `É` is not in `ACCENT_BY_CHAR` (only lowercase accents are; `src/videotex/codes.ts`), so the encoder transliterates it to `E` through `TRANSLITERATION_MAP` and A6 reports a warning. Decision: the page keeps `Echap`. This is the only remaining difference and is recorded in the spec (D4).
- D3 English: `sommaire/guide@en` shows `(Bksp)`; the keycap says `Backspace`. Expected `(Backspace)`.

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- A valid service code (French or English, any case, with or without `3615`, MENU and SOMMAIRE included) still opens its service.
- `MENU` and `SOMMAIRE` still open the directory (`sommaire/accueil`); they are not key names.
- An unknown code, or an empty field, on `accueil`, `histoire`, `erreur` or `touche` still shows `sommaire/erreur`.
- A function-key name (`GUIDE`, `SUITE`, `NEXT`, `3615 GUIDE`, any case or accent) still shows `sommaire/touche` with its code field.
- Guide, Suite, Retour, Retour still walk `guide`, `guide-hud`, `guide`, then the page the visitor came from (also after an `erreur` or `touche` detour). Suite on `guide-hud` still sends nothing.
- Retour from the root page of another service (MATHS, FANTOME, LIBRE, GALERIE, DEFI) still returns to SOMMAIRE. Sommaire still opens `accueil`. Connexion/Fin still disconnects.
- Répétition (handled by the router) still resends the last page byte for byte and joins the vote of its own `pageId`.
- French bytes of every page not edited by D3 are identical to the current ones. Only `sommaire/guide` (two rows) changes in French.
- English pages keep the id `<french id>@en`, the input field position, and plain ASCII text. Only `sommaire/guide@en` (one row) changes.
- Page ids, `SOMMAIRE_INPUT_FIELD` (row 22, col 16, maxLength 12) and the number of pages are unchanged.

**Scope:**
All inputs that are not `Envoi` on a help page (D1), not the text `CONNEXIONFI` after normalisation (D2), and not one of the three shortcut rows (D3) are completely unaffected. This includes every other key on every other SOMMAIRE page and every other service.

## Hypothesized Root Cause

1. **D1, missing case in a state machine.** `handle` was written when SOMMAIRE only had `accueil`, `histoire`, `erreur`; the `Envoi` branch has no guard for pages without a field. The `guide` page had the same flaw; `guide-hud` copied the structure. Confirmed by reading `sommaire.ts`.
2. **D2, off-by-one between the key list and the field.** `TYPED_KEY_NAMES` holds the full normalised name `CONNEXIONFIN` (12 characters after removing `/`), but the visitor types the raw text `CONNEXION/FIN` (13 characters) in a 12-character field. The set is compared after normalisation, so the longest typeable form is `CONNEXIONFI`. Confirmed by the lengths.
3. **D3, labels written by hand on each page.** Shortcut labels are plain strings in `content/pages/sommaire.ts` and `content/pages/en/sommaire.ts`, written before `FunctionKeys.tsx` fixed the keycap spellings. There is no link between the two, by design (pages are pure content, the UI is a separate layer).
4. **D4, specs not updated with the feature commits.** The six commits on the branch added pages without touching the spec lines.
5. **D5, new flow covered only by random walks.** `KEYS` x `TEXTS` walks in `i18n.test.ts` and `i18n-names.test.ts` check "never throws" and language rules, not the exact sequence or page ids.

## Correctness Properties

Property 1: Bug Condition - Envoi on a help page sends nothing

_For any_ SOMMAIRE state whose page is `guide` or `guide-hud`, any `previousPage`, any typed text and any language, the fixed `handle` SHALL return `[state, null]` for `Envoi` (same state object content, no output, no error page).

**Validates: Requirements 2.1**

Property 2: Bug Condition - the 12-character form of CONNEXION/FIN is a key name

_For any_ text whose normalised form is `CONNEXIONFI` (including `CONNEXION/FI`, `connexion fi`, `3615 CONNEXION/FI`), the fixed `isTypedKeyName` SHALL return true, and `Envoi` on `accueil` SHALL show `sommaire/touche` (`sommaire/touche@en` in English).

**Validates: Requirements 2.2**

Property 3: Bug Condition - page shortcuts use the keycap spelling

_For any_ SOMMAIRE page (French and English) that writes a shortcut for a key, the shortcut SHALL equal the keycap shortcut of that key (`MINITEL_KEY_DESCRIPTORS` in French, `KEY_EN` in English), except `Échap`, which a page writes `Echap`. Every page SHALL still pass A6 (and I3 in English) and keep rows within 40 columns.

**Validates: Requirements 2.3**

Property 4: Bug Condition - the specs describe the code

_For any_ of the SOMMAIRE page counts and help flow stated in `i18n/tasks.md` 2.1, `neominitel-app` requirements 5.1 and 5.3 and tasks 4.2, the text SHALL match the code: 6 French and 6 English pages, a two-page help walked with Suite and Retour, a key-name page, and the new home layout.

**Validates: Requirements 2.4**

Property 5: Bug Condition - the new flow and figures are pinned by tests

_For any_ change to the Guide/Suite/Retour handlers, the `guide-hud` text or the V.23 forward frequencies, at least one test SHALL fail: the flow test (both languages), the language-switch test, the `isTypedKeyName` test and the frequency guard test.

**Validates: Requirements 2.5**

Property 6: Preservation - behaviour outside the defects is unchanged

_For any_ input where none of the bug conditions holds, the fixed code SHALL produce the same state and the same output bytes as the original code, preserving service codes, MENU/SOMMAIRE, the error page for unknown codes, the `touche` page for key names, the help walk, Retour from a service root, Sommaire, Connexion/Fin and Répétition. French bytes of untouched pages are identical.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8**

## Fix Implementation

### Changes Required

**D1. File**: `src/services/sommaire.ts`, function `sommaireService.handle`, `case 'Envoi'`.

1. At the top of the case, return `[state, null]` when `state.page === 'guide' || state.page === 'guide-hud'`. Keep the rest unchanged. Add a one-line comment ("help pages have no input field: nothing to send").
2. No change to `router.ts`: a `null` output already means "nothing to send" (same as Suite on `guide-hud`).

**D2. File**: `src/services/sommaire.ts`, constant `TYPED_KEY_NAMES`.

1. Add `'CONNEXIONFI'` next to `'CONNEXIONFIN'`, with a comment: the field holds 12 characters, so `CONNEXION/FIN` is typed as `CONNEXION/FI` at most.
2. Do not change `SOMMAIRE_INPUT_FIELD.maxLength` (it would move the layout, the `@en` fields and the byte-identical French pages). English `CONNECT/END` is 11 characters and needs nothing.

**D3. Files**: `content/pages/sommaire.ts`, `content/pages/en/sommaire.ts`.

1. French `SOMMAIRE_GUIDE_PAGE`, row 5: `'SUITE      (Pg.Bas)   Page suivante'`; row 7: `'RETOUR     (Pg.Haut)  Page précédente'`. The shortcut column is padded to 11 characters so the description column stays at the same place as the other rows. Widths: 11 + 11 + 15 = 37 characters from column 2, so the row ends at column 38, inside 40.
2. French row 15 keeps `Echap` (`É` is transliterated by the encoder; writing `Échap` would add a warning and fail A6). Other French shortcuts already equal the keycaps (`Entrée`, `Début`, `Alt+R`, `Ret.Arr`, `Alt+G`, `Fin`). `sommaire/touche` already uses `Pg.Bas` and `Pg.Haut`.
3. English `SOMMAIRE_GUIDE_PAGE_EN`, row 13: `'DELETE      (Backspace) Erase 1 letter'`. `(Backspace)` is 11 characters, so one space follows instead of the usual padding and the description is shortened to fit: 12 + 11 + 1 + 14 = 38 characters from column 2, ending at column 39, inside 40. Other English shortcuts already equal `KEY_EN` (`Enter`, `PgDn`, `PgUp`, `Home`, `Alt+R`, `Esc`, `Alt+G`, `End`).
4. `TRANSLITERATION_MAP` and the encoder are not touched.
5. Run A6, I3 and the page similarity check. Only the guide pages change, so pairwise similarity is not at risk (the lines differ by a few cells).

**D4. Files** (spec lines, same commit as the code):

1. `.kiro/specs/i18n/tasks.md` 2.1: "3615 SOMMAIRE (4 pages)" becomes "3615 SOMMAIRE (6 pages: home, story, key guide, HUD guide, unknown code, key name)".
2. `.kiro/specs/neominitel-app/requirements.md` 5.1: add that a typed function-key name (GUIDE, SUITE...) shows a "press the key instead" page and not the error page, and that the home page lists the GUIDE and SUITE keys on row 20.
3. Same file, 5.3: *Guide* on SOMMAIRE opens a help of two pages (keys, then HUD); *Suite* goes from the first to the second, *Retour* goes back and then to the page the visitor came from; *Envoi* on a help page does nothing (no input field).
4. `.kiro/specs/neominitel-app/tasks.md` 4.2: list the new pages (`guide-hud`, `touche`), the typed-key-name rule and the new home layout.
5. Record in the neominitel-app spec (requirements 5.1 or design notes) the one accepted shortcut difference: `Échap` is written `Echap` on pages because capital accents are not in the Videotex G2 set.
6. `bugfix.md` item 2.2 stays as written. No change to `docs/calibration.md`: no numeric threshold changes.

**D5. Files**: `tests/properties/neominitel-app.test.ts` (new `describe('release-polish-audit: SOMMAIRE help flow', ...)` block at the end of the existing SOMMAIRE-related tests) and `tests/properties/i18n-names.test.ts` (language and key-name cases, next to the existing typed-key test). No new test file. Each test name starts with the property id (`RP1`, `RP2`...) like `A1` or `I7`, so a failing test points to this design. All run in fast mode; `fc.assert` run counts use the existing helper (`isSlowTestsEnabled`) to grow in slow mode (`NEOMINITEL_SLOW=1`).

Planned tests:

1. `RP1 Envoi on a help page sends nothing` (fast-check): arbitrary language (`undefined | 'fr' | 'en'`), arbitrary typed text, state on `guide` or `guide-hud` reached through the router with Guide (and Suite). Assert `lastOutput` page id is unchanged and no output is sent. Also a unit check that the same key on `accueil` with an empty field still gives `sommaire/erreur`.
2. `RP2 help flow Guide, Suite, Retour, Retour` for `fr` and `en`: page ids `guide`, `guide-hud`, `guide`, `accueil` (and `histoire` when started from Suite); Suite on `guide-hud` sends nothing; the sequence works after an `erreur` and a `touche` detour; `@en` suffix on every id in English.
3. `RP3 language switch on guide-hud`: on `guide-hud`, call `setRouterLang` to the other language; Répétition resends the page already on screen (same bytes); the next page (Retour) is built in the new language (`guide@en` or `guide`).
4. `RP4 isTypedKeyName edge cases`: empty string, spaces only, `3615`, `3615 ` give false; `Guidé` and `guide` (lowercase, accent) give true; `CONNEXION/FI`, `CONNEXION FI` give true; `CONNEXION/F` and a 13-character `CONNEXION/FIN` are handled as documented (the 13-character string cannot be typed; `isTypedKeyName` accepts it since it normalises to `CONNEXIONFIN`); a string of 12 characters never throws. fast-check property: for any string of at most 12 characters, `isTypedKeyName(t)` implies `resolveServiceCode(t)` is undefined (no key name collides with a service code, in either language, MENU and SOMMAIRE included).
5. `RP5 guide-hud figures equal CHANNELS.forward` (both `sommaire/guide-hud` and `sommaire/guide-hud@en`): decode the page to text (`decodeBytes`, `rowToText`), extract the `Hz` figures with a regular expression, assert the set is `{ markHz, spaceHz, thresholdHz }` of `CHANNELS.forward` (imported through `src/modem/index.ts`). Also assert `sommaire/histoire` figures against `markHz` and `spaceHz`, because the same prose exists there.
6. `RP6 shortcut labels equal the keycaps`: for each French and English SOMMAIRE page that contains `(…)` shortcut text, every label is in the keycap spelling (French from `MINITEL_KEY_DESCRIPTORS`, English from the `KEY_EN` table through `keyLabelFor`/descriptor export; if `KEY_EN` is not exported, export a read-only accessor from `FunctionKeys.tsx`, no behaviour change), with `Echap` accepted for `Échap`.
7. `RP7 preservation`: service codes still open their service (all names, both languages), unknown codes show `erreur`, Retour from each service root goes to SOMMAIRE, Répétition resends identical bytes after each key of the help walk. Where an existing test already asserts one of these (A2, I7), the new test does not duplicate it and references it in a comment.

If `KEY_EN` is not exported, the minimal change is `export` on that constant (UI file, no behaviour change). If the project prefers not to touch the UI file, RP6 compares against a literal table in the test with a comment pointing to `FunctionKeys.tsx`.

## Testing Strategy

### Validation Approach

Two phases: first write the tests of D1, D2 and D3 and run them on the unfixed code to see them fail (confirming the causes), then apply the fixes and check that they pass, with the preservation tests passing before and after.

### Exploratory Bug Condition Checking

**Goal**: show the defects on the unfixed code and confirm the root causes.

**Test Plan**: write RP1, RP2 (Envoi step), RP4 (`CONNEXION/FI`) and RP6 first and run `npx vitest run tests/properties/neominitel-app.test.ts tests/properties/i18n-names.test.ts` on the current code.

**Test Cases**:
1. **Envoi on guide**: Guide then Envoi gives `sommaire/erreur` (will fail on unfixed code).
2. **Envoi on guide-hud**: Guide, Suite, Envoi gives `sommaire/erreur` (will fail on unfixed code).
3. **CONNEXION/FI**: typed and sent, gives `sommaire/erreur` (will fail on unfixed code).
4. **Shortcut spelling**: `PageBas`, `PageHaut`, `Bksp` found on the guide pages (will fail on unfixed code).
5. **Empty field on accueil** (should pass on unfixed code): still `erreur`.

**Expected Counterexamples**:
- `Envoi` on a page with no field returns an error page.
- `isTypedKeyName('CONNEXION/FI')` is false.
- Possible causes if a test does not fail as expected: the router already filters `Envoi` without a field (then D1 is in `router.ts`, not in `sommaire.ts`), or the normalisation differs from `isTypedKeyName`.

### Fix Checking

**Goal**: for all inputs where the bug condition holds, the fixed code gives the expected behaviour.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  [state', output] := sommaireService_fixed.handle(input.state, input)
  ASSERT output = null AND state' = input.state
END FOR

FOR ALL text WHERE isBugCondition_D2(text) DO
  ASSERT isTypedKeyName_fixed(text) = true
END FOR
```

### Preservation Checking

**Goal**: for all inputs where the bug condition does not hold, the fixed code gives the same result as the original code.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT handle_original(input) = handle_fixed(input)
END FOR
```

**Testing Approach**: property-based testing, because it generates many key sequences and texts and finds edge cases (a lone `3615`, accents, spaces) that hand-written cases miss.

**Test Plan**: before the fix, record on the unfixed code the output bytes (hash) of every French and English SOMMAIRE page, the page ids of the key walk, and the router outputs for the `KEYS` x `TEXTS` grid. After the fix compare: all identical except `sommaire/guide` (fr, 2 rows) and `sommaire/guide@en` (1 row), and `Envoi` on `guide` and `guide-hud`.

**Test Cases**:
1. **Service codes**: every French and English code, any case, with and without `3615`, opens its service.
2. **MENU and SOMMAIRE**: open `sommaire/accueil` (`@en` in English).
3. **Unknown codes**: `xyz`, `L2`, empty, `3615` give `erreur` on `accueil`, `histoire`, `erreur`, `touche`.
4. **Retour from a service root**: MATHS, FANTOME, LIBRE, GALERIE, DEFI return to SOMMAIRE.
5. **Répétition**: resends the last page byte for byte, after each step of the help walk.
6. **French bytes**: pages other than `sommaire/guide` are byte-identical (hash comparison made once by hand, not kept as a test).

### Unit Tests

- `handle` for `Envoi` on each of the six pages, French and English.
- `isTypedKeyName` edge cases (RP4), including `CONNEXION/FI`.
- Row widths and A6/I3 for the three edited rows.

### Property-Based Tests

- RP1 over arbitrary language, text and help page.
- RP4 collision property: no key name equals a service code or alias.
- Walk property: for random key sequences (the existing `KEYS` x `TEXTS` walk), Envoi on a help page never changes the page on screen; no sequence throws (existing I4 and A2 remain).

### Integration Tests

- Full router walk in both languages: connect, Guide, Suite, Envoi (nothing), Retour, Retour, type `CONNEXION/FI`, Envoi (`touche`), Sommaire, `MATHS`, Envoi, Retour (SOMMAIRE).
- A3 clean loopback and A6 lint over `loadAllContentPages()` including the edited guide page.
- Language switch during the walk (RP3).

## Final Verification Checklist

### Automated

Run from the project root, in this order:

1. `npx tsc --noEmit` (strict, no errors).
2. `npx eslint .` (no new warnings).
3. `npx vitest run` (fast mode): all tests pass; the new RP tests are listed; previous total (279 reported at `6edaa9c`) plus the new tests.
4. `NEOMINITEL_SLOW=1 npx vitest run tests/properties/neominitel-app.test.ts tests/properties/i18n-names.test.ts tests/properties/i18n.test.ts` (PowerShell: `$env:NEOMINITEL_SLOW=1; npx vitest run ...`): slow mode passes with the same test names.
5. A6 and I3 pass (content lint, English ASCII, similarity below 80 %), and the guard test RP5 passes.
6. `npm run build` succeeds; the gzipped JS bundle stays under the 1 MB budget test.
7. `git diff --stat` shows only: `src/services/sommaire.ts`, `content/pages/sommaire.ts`, `content/pages/en/sommaire.ts`, the two test files, the four spec files (and optionally an `export` in `src/ui/terminal/FunctionKeys.tsx`). Nothing under `src/modem/`, `src/videotex/`, `src/workers/`.
8. Do not commit and do not push.

### Manual (browser, `npm run dev`, run manually by the user, Chrome desktop)

French (browser language fr):
1. Connexion, home page shows the keys line on row 20; press Guide: key guide page shows `Pg.Bas` and `Pg.Haut`.
2. Press Envoi on the guide: nothing happens, page stays. Press Suite: HUD guide. Press Envoi: nothing happens.
3. Retour: key guide. Retour: home. Suite from home: story page; Guide from there; Retour, Retour: story page again.
4. Type `CONNEXION/FI`, Envoi: "C EST UNE TOUCHE, PAS UN CODE" page. Type `xyz`, Envoi: unknown-code page.
5. Type `MATHS`, Envoi: MATHS opens. Retour on its root: SOMMAIRE. Press Répétition: same page again.

English (switch language, or browser language en):
1. Same steps with `Backspace` on the guide, `CONNECT/END` and `CONNECT/EN` (key page), `GHOST` (service), `xyz` (error).
2. On the HUD guide, switch language with the switch: the page on screen stays; Retour shows the guide in the new language.
3. Check on the real canvas that no row is cut at column 40 (guide row `DELETE (Backspace)`, FR rows `(Pg.Haut)`), and that the English home row 20 and `sommaire/touche@en` display correctly.

Non-regression:
1. Écoute, Serveur and Fichier modes still play and decode the SOMMAIRE page (one sentence check, no code touched).
2. FANTOME level 1 plays; MATHS bench starts; LIBRE opens.
3. Vote: three Répétitions of the guide page join one vote.
4. Microphone prompt is not shown in `Seul` mode.
5. Playwright MCP entry in `.kiro/settings/mcp.json` (bugfix.md "not confirmed"): open the app once with it, or note it as unverified in the final report.
