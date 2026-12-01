# Requirements: i18n (French / English)

## Introduction
NeoMinitel was written in French only. The hackathon jury and most visitors outside France do not read French. This spec adds English to the interface and to the Minitel pages, with a switch, without changing the modem or the Videotex cores.

**Scope (option A, agreed on 1 Dec 2026):** the interface around the Minitel, and the Minitel pages of 3615 SOMMAIRE, MATHS, FANTOME (story, guide and answer pages), LIBRE, GALERIE and DEFI.

**Scope extension (option C, 2 Dec 2026):** the user asked for a complete English version ("il faut tout traduire, comme ça il y a la version anglaise et la version française"). In English mode the service codes, the Minitel key names, the FANTOME level recordings and their codes, and the last French-only interface texts are translated too. French mode stays byte-identical. This replaces the earlier rules "key names stay French" and "recordings stay French" (Requirements 2.1, 2.5, 2.6 below).

## Glossary
- **Language:** `fr` (original) or `en` (translation).
- **Static page:** a `PageSource` written in `content/pages/`. Its English version lives in `content/pages/en/` with the id `<french id>@en`.
- **Built page:** a page built at run time by a service (answer pages, menus, hints).
- **Service code:** the name typed after 3615. French: SOMMAIRE, MATHS, FANTOME, LIBRE, GALERIE, DEFI. English: MENU, MATHS, GHOST, STUDIO, GALLERY, DARE.

## Requirement 1: Switch `[MVP]`
1. THE top bar SHALL show a **FR / EN** switch, visible on every screen size.
2. THE start language SHALL be the saved choice; without one, French when the first browser language starts with `fr`, else English.
3. THE choice SHALL be saved in `localStorage` (failure ignored) and set `<html lang>` and the document title.
4. WHEN the language changes, THE interface SHALL change at once; THE page on screen SHALL stay, and THE next page sent by the service SHALL be in the new language (like a real server). On the start screen, the standby frame SHALL change at once.

## Requirement 2: Pages `[MVP]`
1. EVERY static page of `content/pages/` SHALL have an English version. THE FANTOME transmission pages (`content/fantome/`) SHALL have English versions used only to generate the English recordings (never served as pages).
2. ENGLISH pages SHALL satisfy the same lint as French pages (A6): size, alphabet, < 80 % similarity between English pages.
3. AN English page SHALL keep the input fields of its French page at the same row and column.
4. BUILT pages SHALL be built in the language of the router.
5. IN English, THE Minitel function keys SHALL use English names, on the keycaps and on the pages: Menu (Sommaire), Cancel (Annulation), Back (Retour), Repeat (Répétition), Guide, Delete (Correction), Next (Suite), Connect/End (Connexion/Fin), Send (Envoi). In French they keep their real names.
6. IN English, THE service codes SHALL be shown in English (status bar and pages). THE router SHALL accept the French and the English codes in both languages, so shared links and habits keep working.
7. IN English, 3615 FANTOME SHALL play and download English recordings (`L<n>.en.wav`) whose page shows an English code; it SHALL accept the English code and also the French one (case and accents ignored). In French nothing changes. A level without an English recording falls back to the French one.

## Requirement 3: No regression `[MVP]`
1. WITHOUT a language (tests, old router states), EVERYTHING SHALL behave as before, in French.
2. ALL existing tests SHALL pass; a test may only change where it asserted an English text that this spec now changes.
3. THE vote SHALL never mix the two languages (different page ids).
4. THE French recordings, their hashes and seeds SHALL stay byte-identical.

## Requirement 4: Interface texts `[MVP]`
1. EVERY user-visible text of `src/ui/` and `src/audio/` (microphone errors, raw-audio warning, file decoding errors, tooltips, aria labels) SHALL exist in French and English.
