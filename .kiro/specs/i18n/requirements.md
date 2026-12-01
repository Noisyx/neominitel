# Requirements: i18n (French / English)

## Introduction
NeoMinitel was written in French only. The hackathon jury and most visitors outside France do not read French. This spec adds English to the interface and to the Minitel pages, with a switch, without changing the modem, the Videotex cores or the FANTOME level recordings.

**Scope (option A, agreed on 1 Dec 2026):** the interface around the Minitel, and the Minitel pages of 3615 SOMMAIRE, MATHS, FANTOME (story, guide and answer pages), LIBRE, GALERIE and DEFI. Out of scope: new FANTOME level recordings (the 5 transmissions stay French "archives").

## Glossary
- **Language:** `fr` (original) or `en` (translation).
- **Static page:** a `PageSource` written in `content/pages/`. Its English version lives in `content/pages/en/` with the id `<french id>@en`.
- **Built page:** a page built at run time by a service (answer pages, menus, hints).

## Requirement 1: Switch `[MVP]`
1. THE top bar SHALL show a **FR / EN** switch, visible on every screen size.
2. THE start language SHALL be the saved choice; without one, French when the first browser language starts with `fr`, else English.
3. THE choice SHALL be saved in `localStorage` (failure ignored) and set `<html lang>`.
4. WHEN the language changes, THE interface SHALL change at once; THE page on screen SHALL stay, and THE next page sent by the service SHALL be in the new language (like a real server). On the start screen, the standby frame SHALL change at once.

## Requirement 2: Pages `[MVP]`
1. EVERY static page of `content/pages/` SHALL have an English version, except the FANTOME level transmissions (`content/fantome/`).
2. ENGLISH pages SHALL satisfy the same lint as French pages (A6): size, alphabet, < 80 % similarity between English pages.
3. AN English page SHALL keep the input fields of its French page at the same row and column.
4. BUILT pages SHALL be built in the language of the router.
5. THE Minitel function keys SHALL keep their real French names (ENVOI, SUITE, RETOUR, SOMMAIRE, GUIDE, REPETITION, CORRECTION, ANNULATION, CONNEXION/FIN), because they are printed on the keyboard; English pages and the interface explain them.
6. FANTOME codes SHALL be accepted as today (case and accents ignored) in both languages. Service codes (`3615 MATHS`...) are the same in both languages.

## Requirement 3: No regression `[MVP]`
1. WITHOUT a language (tests, old router states), EVERYTHING SHALL behave as before, in French.
2. ALL existing tests SHALL pass unchanged.
3. THE vote SHALL never mix the two languages (different page ids).
