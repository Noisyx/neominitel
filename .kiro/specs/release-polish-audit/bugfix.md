# Bugfix Requirements Document

## Introduction

Audit of branch `feature/b-hud-guide` (6 commits above `main`, HEAD `6edaa9c`) before the 4 December 2026 submission. Scope: the SOMMAIRE pages `guide-hud` and `touche`, the Guide, Suite and Retour flow, `isTypedKeyName`, the new home layout, and the Kiro skill. Only defects confirmed by reading the code and by running the router on key sequences are listed. `src/modem/`, `src/videotex/` and the worker pipeline are untouched.

Confirmed defects:

- **D1** Envoi on a help page (no input field) shows the "unknown service code" error page. Cause: `sommaireService.handle` treats every `Envoi` it receives as an unknown or empty code (`src/services/sommaire.ts`), and the router passes it through because the help pages have no input field. The behaviour already existed for `guide`; the new `guide-hud` page inherits it. Impact: user-facing, low to medium. A visitor who presses the *Envoi* keycap while reading the guide (the guide page lists ENVOI as a key) lands on a red error page.
- **D2** The name of a 13-character key cannot be typed in full. `SOMMAIRE_INPUT_FIELD.maxLength` is 12, and `CONNEXION/FIN` and `CONNEXION FIN` need 13 characters. The visitor types `CONNEXION/FI` and gets the generic error page, not the key page. `CONNEXION` alone, `CONNEXIONFIN` and `CONNECT/END` work. Impact: user-facing, low.
- **D3** French shortcut labels differ between pages and keycaps. `sommaire/guide` writes `PageBas`, `PageHaut`, `Début`, `Echap`, `Fin`. `sommaire/touche` and the keycaps (`FunctionKeys.tsx`) write `Pg.Bas`, `Pg.Haut`, `Échap`. The English guide writes `Bksp` where the keycap says `Backspace`. Impact: cosmetic, a visitor looking for the key on screen sees two spellings.
- **D4** Spec drift (AGENTS.md rule 7). `i18n/tasks.md` 2.1 says "3615 SOMMAIRE (4 pages)" but there are 6 French and 6 English pages. `neominitel-app` requirements 5.1 and 5.3 and `tasks.md` 4.2 do not mention the second help page (`guide-hud`), the Suite and Retour walk inside the help, the key-name page (`touche`) or the new home layout (keys line on row 20). Impact: not user-facing, but the code deviates from the specs.
- **D5** No regression test pins the new behaviour. The only tests that touch it are the random walks (`KEYS` x `TEXTS` in `i18n.test.ts` and `i18n-names.test.ts`) and the typed-key test. Nothing asserts the sequence Guide, Suite, Retour, Retour, Suite on `guide-hud` doing nothing, Envoi on a help page, a language switch on `guide-hud`, or that the frequencies written in `guide-hud` (1300, 2100, 1700 Hz) equal `CHANNELS.forward`. `tech.md` forbids duplicated frequencies; the page text is prose and `sommaire/histoire`, `maths` already do the same, so this is accepted, but nothing guards against drift. Impact: not user-facing now, regression risk later.

Checked and found correct (no defect): `Suite` on `guide-hud` returns `[state, null]` and the router sends nothing; Retour from `guide-hud` goes to `guide`, then to the page the visitor came from (`accueil` or `histoire`), including after a `touche` or `erreur` detour; page ids `sommaire/guide-hud`, `sommaire/touche` and their `@en` twins are unique, so the vote (per `pageId`) cannot mix them; no key name collides with a service code or an English alias (SOMMAIRE and MENU are excluded on purpose); empty text, spaces only and `3615` alone give the error page, as the spec requires for an unknown code; accents, case and the `3615` prefix are handled; after `setRouterLang` the next page, including Retour from `guide-hud`, is built in the new language, and Répétition resends the page already on screen (documented behaviour); the skill's file paths, function names (`useTr`, `trFor`, `localizePage`, `EN_PAGES`, `lintPages`), test names (`A6`, `I3`) and test files exist.

Not confirmed (needs a human or a browser): the English home page row 20 and `sommaire/touche@en` on the real canvas (only tests and code reading so far); the Playwright MCP entry in `.kiro/settings/mcp.json` working on the jury's machine; the full fast suite on the current HEAD (279/279 reported by the author at `6edaa9c`, not rerun in this audit).

Bug condition (for D1): `isBugCondition(X)` is true when the active SOMMAIRE page is `guide` or `guide-hud` and the key is `Envoi`.

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type { page: SommairePageKey, key: FunctionKey }
  OUTPUT: boolean
  RETURN X.key = 'Envoi' AND X.page IN { 'guide', 'guide-hud' }
END FUNCTION

// Property: Fix Checking
FOR ALL X WHERE isBugCondition(X) DO
  result <- handle'(X)
  ASSERT result.output = null AND result.state = X.state
END FOR

// Property: Preservation Checking
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT handle(X) = handle'(X)
END FOR
```

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the visitor presses Envoi on `sommaire/guide` or `sommaire/guide-hud` THEN the system sends `sommaire/erreur` ("CODE SERVICE INCONNU SUR CE RESEAU"), although nothing was typed and the page has no input field.

1.2 WHEN the visitor types `CONNEXION/FI` (the longest text the 12-character field accepts) and presses Envoi THEN the system shows `sommaire/erreur` instead of `sommaire/touche`, because the full 13-character name cannot be entered.

1.3 WHEN the visitor compares the French guide page, the French key page and the keycaps THEN the system shows `PageBas`, `PageHaut`, `Echap` on one page and `Pg.Bas`, `Pg.Haut`, `Échap` on the others, and the English guide shows `Bksp` where the keycap shows `Backspace`.

1.4 WHEN the specs are read against the code THEN `i18n/tasks.md` 2.1 and `neominitel-app` requirements 5.1, 5.3 and tasks 4.2 describe 4 SOMMAIRE pages and one help page, while the code has 6 pages, a two-page help and a key-name page.

1.5 WHEN a developer changes the Guide, Suite or Retour handlers of SOMMAIRE, the text of `guide-hud`, or `V23` frequencies THEN no dedicated test fails, because the new flow and the page figures are covered only by random walks.

### Expected Behavior (Correct)

2.1 WHEN the visitor presses Envoi on `sommaire/guide` or `sommaire/guide-hud` THEN the system SHALL stay on the same page and send nothing (`handle` returns `[state, null]`), and SHALL show no error page.

2.2 WHEN the visitor types a prefix of a 13-character key name that fits the 12-character field (`CONNEXION/FI`, `CONNEXION FI`, `CONNECT/EN`... as far as the field allows) and presses Envoi THEN the system SHALL show `sommaire/touche`. Smallest fix: add `CONNEXIONFI` to `TYPED_KEY_NAMES` (spaces and slashes are already removed before the lookup). English `CONNECT/END` has 11 characters and needs no change.

2.3 WHEN the French guide page, the key page and the keycaps name the same key THEN the system SHALL use the keycap spelling (`Pg.Bas`, `Pg.Haut`, `Échap` written `Echap` only where the page cannot encode the accent, `Ret.Arr`, `Backspace`). The page layout (rows, columns, similarity under 80 %) SHALL stay valid for rule A6.

2.4 WHEN the specs are read against the code THEN `i18n/tasks.md` 2.1 SHALL say 6 pages, `neominitel-app` requirements 5.3 SHALL say that *Guide* opens a help of two pages (keys, then HUD) walked with *Suite* and *Retour*, requirements 5.1 SHALL say that a typed function-key name shows a "press the key" page, and `tasks.md` 4.2 SHALL list the new pages. The change SHALL be in the same commit as the code fix (AGENTS.md rule 7).

2.5 WHEN a developer changes the SOMMAIRE help flow, the `guide-hud` figures or the typed key names THEN a property test SHALL fail. Minimum: (a) a flow test Guide, Suite, Retour, Retour for French and English, with Suite on `guide-hud` returning no output and Envoi on a help page returning no output; (b) a language-switch test on `guide-hud` (next page in the new language, same page on screen); (c) a guard test that parses the text of `sommaire/guide-hud` (and `@en`) and checks that its three frequencies equal `CHANNELS.forward.markHz`, `spaceHz` and `thresholdHz`; (d) `isTypedKeyName` cases: empty, spaces only, `3615`, `Guidé`, 12-character limit, no collision with `resolveServiceCode`. Test names SHALL follow the project convention and run in fast and slow modes.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the visitor types a valid service code (French or English, any case, with or without `3615`, MENU and SOMMAIRE included) and presses Envoi THEN the system SHALL CONTINUE TO open that service.

3.2 WHEN the visitor types an unknown code, or presses Envoi with an empty field on `accueil`, `histoire`, `erreur` or `touche` THEN the system SHALL CONTINUE TO show `sommaire/erreur` (spec: an unknown code shows an error page).

3.3 WHEN the visitor presses Guide, then Suite, then Retour, then Retour THEN the system SHALL CONTINUE TO show `guide`, `guide-hud`, `guide`, then the page the visitor came from; Suite on `guide-hud` SHALL CONTINUE TO send nothing.

3.4 WHEN the visitor presses Sommaire on any SOMMAIRE page THEN the system SHALL CONTINUE TO show `sommaire/accueil`; Répétition SHALL CONTINUE TO resend the last page byte for byte and join the vote of its own `pageId`.

3.5 WHEN the language is French (or unset) THEN the bytes of every page that is not edited by D3 SHALL CONTINUE TO be identical to the current ones; English pages SHALL CONTINUE TO have the id `<french id>@en`, the same input field position, and plain ASCII text.

3.6 WHEN the visitor types a function-key name (`GUIDE`, `SUITE`, `NEXT`, `3615 GUIDE`, any case or accent) THEN the system SHALL CONTINUE TO show `sommaire/touche` with its code field kept.

3.7 WHEN Retour is pressed on the root page of another service THEN the router SHALL CONTINUE TO return to SOMMAIRE; Connexion/Fin SHALL CONTINUE TO disconnect.

3.8 WHEN `src/modem/`, `src/videotex/` or the worker pipeline run THEN they SHALL CONTINUE TO behave exactly as before; none of D1 to D5 requires a change there.
