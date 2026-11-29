# Requirements: neominitel-plus

## Introduction
`neominitel-plus` adds four ways to share NeoMinitel pages with other people, still without any server: a sound postcard, a classroom broadcast, a gallery of pages held in a link or a QR code, and ghost challenges made by players for their friends. It builds on `neominitel-app` (modes, services, LIBRE editor, WAV export), `v23-modem` (modulator, line simulator) and `fantome` (calibrated hauntings, salted code hashes).

**Priority tags:** `[MVP]` is planned before the submission (J11 feature freeze). `[STRETCH]` is done only if time allows.

## Glossary
- **Postcard:** an audio file holding one page as V.23 sound (connection sequence + page), made to be sent in a chat app and decoded by listening to it or by opening it in `Fichier` mode.
- **Broadcast (mode salle):** `Serveur` mode replaying the current page in a loop, so that every phone in a room can receive it with its microphone.
- **Share link:** a URL whose fragment (`#...`) holds compressed data (pages, a gallery or a challenge). The fragment is never sent to a server by the browser.
- **Gallery:** a list of 1 to 9 titled pages in one share link, opened as the service 3615 GALERIE.
- **Challenge (défi):** a page with a secret word, damaged by one of the calibrated FANTOME hauntings, shared as a link and played as the service 3615 DEFI.
- **Haunting:** one of the damages of the FANTOME levels: noise (L2), frequency offset (L3), whisper bursts with repeats (L4), message on the backward channel (L5).

## Requirement 1: Sound postcard `[MVP]`
**User Story:** As a user, I want to send a page as an audio file in a chat app, so that a friend can hear the modem and see the page.

#### Acceptance Criteria
1. IN `Seul` and `Serveur` modes, WHEN a page made of bytes is shown, THE app SHALL offer to make a postcard of that page: a 16 kHz, 16-bit mono WAV with the connection sequence and the page.
2. WHEN the postcard is ready, THE app SHALL offer *Partager* (Web Share API with a file, when the browser supports it) and *Télécharger*. Sharing SHALL start from a separate user gesture.
3. IN `Fichier` mode, THE app SHALL accept, besides WAV, every audio file the browser can decode (for example Opus/Ogg voice notes, M4A, MP3, WebM), mixed down to mono, and decode it like a WAV.
4. WHEN a file cannot be decoded, THE app SHALL show a French message that names the problem.
5. THE survival of a postcard through a lossy voice codec (Opus at chat-app bitrates) SHALL be measured and recorded in `docs/calibration.md`, with the bitrate below which pages fail.

## Requirement 2: Classroom broadcast (mode salle) `[MVP]`
**User Story:** As a teacher or a museum guide, I want one computer to send a page to every phone in the room, so that a whole group sees the Minitel come alive.

#### Acceptance Criteria
1. IN `Serveur` mode, THE app SHALL offer a *Diffusion en boucle* toggle.
2. WHILE the toggle is on, WHEN a page has finished playing, THE app SHALL wait 1.5 s and send the same bytes again, without the connection sequence, and count the passes.
3. Switching the toggle off, changing mode, disconnecting or showing a new page SHALL stop the pending repeat. A new page shown while the toggle is on SHALL loop in its turn.
4. THE broadcast panel SHALL show a QR code of the site address (without fragment) and a short French instruction for the audience (open the link, choose *Écoute*, allow the microphone, keep *Vote* on).

## Requirement 3: Shared gallery `[MVP]`
**User Story:** As a LIBRE author, I want to put several pages in one link or QR code, so that friends can browse my own little 3615 without any server.

#### Acceptance Criteria
1. Share links SHALL hold compressed data (DEFLATE, base64url), with a version byte. Links made before this feature (`#libre=`) SHALL keep working.
2. IN 3615 LIBRE, THE user SHALL be able to add the current page to a personal gallery with a title (at most 9 pages, kept in `localStorage`), remove pages, and share the gallery as a link and, when it fits, a QR code.
3. THE single-page LIBRE link SHALL use the compressed format and SHALL also be shown as a QR code when it fits.
4. WHEN the app opens with a gallery link and the user presses *Connexion*, THE session SHALL start on 3615 GALERIE: a menu of the titles; *Envoi* with a number shows that page by sound; *Suite* / *Retour* go to the next / previous page; *Sommaire* returns to the menu.
5. WITHOUT a gallery link, 3615 GALERIE SHALL show a page explaining how to get or make one.
6. THE decoder SHALL reject, without throwing, any fragment that is not valid: wrong version, more than 64 KiB once decompressed, more than 9 pages, a page that is not 1 to 8192 bytes of 7-bit Videotex starting with FF, or a title longer than 30 characters.

## Requirement 4: FANTOME challenges between friends `[MVP]`
**User Story:** As a player, I want to haunt my own page with a secret word and send it to a friend, so that they have to use the right DSP feature to read it.

#### Acceptance Criteria
1. IN 3615 LIBRE, THE user SHALL be able to make a challenge from the current page: a secret word (3 to 16 letters), a hint (at most 120 characters), a row for the word (1 to 24) and one haunting among *Parasites* (L2), *Radio désaccordée* (L3), *Murmure* (L4), *Voix du retour* (L5).
2. THE challenge link SHALL hold the page, the haunting, a seed, a random salt and the salted SHA-256 hash of the normalised word (same normalisation and hash as `fantome`). The page bytes SHALL be obfuscated in the link. This is not protection: a determined player can read the word from the link, and the spec says so.
3. WHEN the app opens with a challenge link and the user presses *Connexion*, THE session SHALL start on 3615 DEFI: an intro page, then (*Envoi*) the haunted transmission played and decoded in real time, then (*Suite*) the code entry. A correct word shows a success page; a wrong one lets the player try again or listen again.
4. THE haunted audio SHALL be generated in the worker from the link data, with the same damage parameters as the FANTOME levels, so that the matching feature (*Accord auto*, *Vote*, *Écoute voie retour*) is needed. The line simulator controls SHALL NOT apply to it. For *Murmure*, the L4 burst wave did not work on player pages (measured), so a challenge uses whispered wrong letters instead (design, section 4): one pass is never right, the vote of the 7 passes always is.
5. FOR *Voix du retour*, THE challenge SHALL send a short page (the word and the title only, on the backward channel at 75 baud) together with a decoy page on the forward channel, so that it lasts under 1 minute.
6. THE author SHALL be able to try the challenge before sharing it.

## Requirement 5: Constraints `[MVP]`
1. No back-end: links, galleries and challenges are only data in the URL fragment or in `localStorage`. Audio never leaves the device, except when the user shares a postcard file through the system share sheet.
2. The cores stay pure: the share codec, the gallery and challenge services and the haunting synthesis run in Node tests unchanged.
3. User-facing text is French; code and specs are English.
