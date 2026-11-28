# Design: neominitel-plus

## Overview
Four features, all static and offline. Each reuses a path that already exists:

| Feature | Reuses | New |
|---|---|---|
| Postcard | worker `exportWav`, `Fichier` mode | 16 kHz export, share sheet, any-codec import |
| Broadcast | `Serveur` mode, *Répétition*, Écoute similarity vote | loop timer, pass counter, QR of the site |
| Gallery | LIBRE editor, share link, router | compressed share codec, 3615 GALERIE, QR |
| Challenge | FANTOME hauntings and code hash, real-time WAV decode | haunting synthesis in the worker, 3615 DEFI |

New files:

```
src/services/share-codec.ts   # binary share format + DEFLATE + base64url (pure, Node and browser)
src/services/galerie.ts       # 3615 GALERIE state machine
src/services/defi.ts          # 3615 DEFI state machine, challenge building and code check
src/workers/haunt.ts          # FANTOME damages as pure functions (moved out of scripts/generate-transmissions.ts)
src/audio/decode-any.ts       # decodeAudioData -> mono -> WAV bytes (browser glue)
src/ui/broadcast.ts           # pure broadcast loop rule
src/ui/gallery-store.ts       # localStorage gallery (max 9 pages)
src/ui/qr/QrCode.tsx          # QR code (qrcode-generator, MIT) drawn as SVG
src/ui/screens/PostcardBar.tsx    # postcard: prepare, share, download
src/ui/screens/BroadcastPanel.tsx # mode salle: loop toggle, pass counter, audience QR code
src/ui/screens/SharePanels.tsx    # LIBRE: link + QR, gallery panel, challenge panel
src/ui/shared-entry.ts            # router state that opens a shared page, gallery or challenge
content/pages/galerie.ts  content/pages/defi.ts
```

## 1. Postcard
- Worker message `exportWav` gains `sampleRate?: number` (default 48 000, the LIBRE value) and `purpose?: 'libre' | 'postcard'`, echoed in `wavExport`. The postcard uses **16 000 Hz** (same as the FANTOME files): about 32 kB per second, so a 12 s page is about 0.45 MB.
- UI (`PostcardBar`, Seul and Serveur, once the page has finished drawing, when `lastOutput` has bytes and no `playWav` / `playHaunted`): *Préparer la carte postale* → worker → the panel keeps the file and shows *Partager* (only if `navigator.canShare({ files })`) and *Télécharger*. Sharing is a second click because Safari only allows `navigator.share` inside a user gesture, and the worker round trip ends that gesture.
- File name: `neominitel-<page id with / replaced by ->.wav`.
- Import (`src/audio/decode-any.ts`): if the file starts with `RIFF....WAVE`, it goes to the worker unchanged. Otherwise `new OfflineAudioContext(1, 1, 48000).decodeAudioData(copy)` decodes and resamples it; `mixToMono` averages the channels; `writeWav` packs 16-bit PCM; the result follows the WAV path. `mixToMono` is pure and tested. A decode failure gives *« Ce fichier audio n'a pas pu être décodé par ce navigateur (format non pris en charge). »*.
- Codec measurement (task 2): a prototype records postcards through the browser's Opus encoder (`MediaRecorder`, `audio/webm;codecs=opus`, 6 to 64 kbit/s), decodes them back and runs the app decode pipeline. Results go to `docs/calibration.md`. **Measured (28 Nov):** pages are exact from 64 kbit/s, nearly exact at 40 to 48 kbit/s and unreadable at 32 kbit/s and below, the range of voice notes. So the postcard bar says *« Envoyez-la comme document (fichier), pas comme message vocal »*.

## 2. Broadcast (mode salle)
- State: `broadcast: { on: boolean; passes: number }` in the UI reducer.
- Rule (`src/ui/broadcast.ts`, pure):
  `shouldRepeat({ on, mode, session, currentTxId }, endedTxId, isFinalBlock)` is true only when `on`, `mode === 'Serveur'`, `session === 'online'`, the block is the final block and `endedTxId === currentTxId`.
- When it is true, the app sets a 1 500 ms timer (`BROADCAST_GAP_MS`), then checks the rule again with the current transmission id (any key, new page, mode switch or disconnect changes or clears it) and sends the *Répétition* of the router. *Répétition* resends byte-identical bytes (property A2), so receivers group the passes under one page and the similarity vote improves the page at each pass.
- Pass counter: `passes` goes up at each repeat and goes back to 1 when a new page starts.
- Panel: QR code of `location.origin + location.pathname` and the text *« Ouvrez ce lien sur votre téléphone, choisissez Écoute, autorisez le micro et laissez Vote allumé. »*

## 3. Share codec and gallery
### Format
Fragment: `#n=<base64url(wrapper)>`. Wrapper byte 0 is the method: `0` stored, `1` DEFLATE raw (`CompressionStream('deflate-raw')`, available in current browsers and Node ≥ 18). The encoder compresses and keeps the smaller. The body, after inflation:

| Bytes | Field |
|---|---|
| 1 | version = 1 |
| 1 | kind: 1 page, 2 gallery, 3 challenge |
| … | kind payload |

Primitives: `str` = u16 big-endian byte length + UTF-8 (a 120-character hint can take more than 255 bytes); `page` = u16 big-endian length + bytes.
- kind 1 (page): `page`.
- kind 2 (gallery): `str` gallery title, u8 n (1..9), n × (`str` title, `page`).
- kind 3 (challenge): `str` title, u8 haunting (0..3), u32 seed, `str` salt (32 hex), `str` hash (64 hex), `str` hint, `page` obfuscated bytes.

Limits checked by the decoder (requirement 3.6): inflated size ≤ 65 536 bytes (the inflater stops reading beyond it), titles ≤ 30 characters, hint ≤ 120 characters, pages 1..8 192 bytes, 7-bit, first byte FF, no trailing bytes. Any violation returns `null`; the decoder never throws.
`#libre=<base64url>` (uncompressed, from `neominitel-app` task 16) is still read as kind 1.

`encodeShareBody` / `decodeShareBody` are synchronous and pure; `encodeShareFragment` / `decodeShareFragment` add the async compression.

### Gallery
- `gallery-store.ts`: `localStorage['neominitel.galerie.v1']` = JSON list of `{ title, bytes: base64url }`, at most 9; bad JSON gives an empty list.
- LIBRE editor: *Ajouter à ma galerie* (title field), list with *Retirer*, *Partager ma galerie* (link + QR + *Copier le lien*). The single-page *Lien de partage* uses kind 1.
- QR: `qrcode-generator`, error correction L, automatic version. When the data does not fit (about 2 900 bytes), the panel says *« Trop long pour un QR code : partagez le lien. »*. Links over about 1 000 characters give dense QR codes; the panel says so.
- 3615 GALERIE (`src/services/galerie.ts`): state `{ gallery: Gallery | null; view: 'menu' | 'page'; index }`.
  - `init()` without a gallery: the static page `galerie/vide` (how to get one).
  - `openGalerie(gallery)`: menu page `galerie/menu` built from the titles (non-Videotex characters replaced by spaces), input field for the number.
  - *Envoi* `n` (1..count): page n, page id `galerie/<n>`, bytes exactly as in the link. *Suite* / *Retour* on a page: next / previous (Retour on page 1 → menu). *Sommaire*: menu.
- App: the fragment is read once at start (async) into a ref; *Connexion* waits for it, then starts the session on LIBRE (kind 1, as before), GALERIE (kind 2) or DEFI (kind 3).

## 4. Challenges
### Hauntings (`src/workers/haunt.ts`)
The damage helpers of `scripts/generate-transmissions.ts` (seeded RNG, drone, −1 dBFS normalisation, streamed channel, L4 burst wave) move to `src/workers/haunt.ts` unchanged; the script imports them, so the committed level files stay byte-identical (`--verify-only`).

| Index | Id | French name | Damage (copied from `levels.json`) | Feature needed |
|---|---|---|---|---|
| 0 | `parasites` | Parasites | noise, Eb/N0 13.5 dB | parity (read through) |
| 1 | `desaccord` | Radio désaccordée | +380 Hz, Eb/N0 18 dB | *Accord auto* |
| 2 | `murmure` | Murmure | 7 passes, gap 800 ms, Eb/N0 18 dB (L4); instead of the L4 burst wave, letter i of the word is replaced in pass p when (i + p) mod 7 ∈ {0, 2, 4} (`murmurePasses`) | *Vote* |
| 3 | `retour` | Voix du retour | page on the backward channel + decoy on the forward channel, Eb/N0 18 dB | *Écoute voie retour* |

`synthesizeHaunting({ bytes, haunting, seed, decoyBytes? })` returns 16 kHz samples (damage + drone, normalised), like `synthesizeLevelWav`. A test checks that the constants equal `content/fantome/levels.json` (the JSON holds the plain codes, so it is never imported by app code).

Worker: `ToWorker` gains `{ t: 'transmitHaunted'; id; bytes; haunting; seed; decoyBytes? }`. The engine synthesizes, wraps the samples with `writeWav`, and starts the same real-time WAV path as FANTOME levels (`startRealtimeWav`). The line simulator does not apply; *Accord auto*, *Vote* and *Écoute voie retour* do.

### Challenge data and service (`src/services/defi.ts`)
- `buildChallenge({ title, word, hint, codeRow, haunting, draft, salt, seed })` (pure): the page is the LIBRE draft plus a text line `CLEF : <WORD>` (yellow) on `codeRow`; for `retour`, the page is only the title (row 2) and the key line, to stay short at 75 baud. `hash = sha256Hex(salt + normalizeFantomeCode(word))` (`src/fantome`). Salt (16 random bytes, hex) and seed (u32) come from `crypto.getRandomValues` in the UI.
- Obfuscation: page bytes XOR a keystream from a mulberry32 RNG seeded with the first 8 hex digits of the hash. It only hides the word from a glance at the link; the requirement says it is not protection.
- 3615 DEFI states: `intro` → (*Envoi*) `receiving` (output `playHaunted`) → (*Suite* / *Envoi*) `answer` (input field, 16 characters) → `success` or `wrong` (*Envoi* again / *Retour* to listen again). *Guide* shows the hint and the feature to use. `init()` without a challenge shows `defi/vide`.
- `ServiceOutput` gains `playHaunted?: { bytes; haunting; seed; decoyBytes? }`; the router copies it; the app sends `transmitHaunted` for it and disables the simulator controls.
- The decoy page (`retour`) is a fixed page in `content/pages/defi.ts`.
- LIBRE editor: *Créer un défi* form (word, hint, row, haunting), *Essayer* (opens 3615 DEFI locally on the challenge) and *Partager le défi* (link + QR).

## Correctness properties
| ID | Property |
|---|---|
| P1 | Postcard round-trip: for any page (FF then 0 to 200 random 7-bit bytes), the 16 kHz postcard WAV decoded by the app's WAV path gives the same bytes; `mixToMono` of identical channels equals the channel. |
| P2 | Broadcast rule: a repeat is scheduled only for the final block of the current transmission, in `Serveur`, online, with the toggle on; any change of transmission id cancels it. |
| P3 | Share codec: `decodeShareBody(encodeShareBody(x))` equals `x` for any valid page, gallery or challenge; the async fragment round-trip also holds; any random string or byte array decodes to `null` or a valid payload, never throws; inflation beyond 64 KiB is refused. |
| P4 | Gallery service: deterministic; *Envoi* `n` shows the bytes of page n exactly; *Sommaire* always returns the menu; no key sequence throws. |
| P5 | Challenge: the link round-trip gives the same challenge; the code check accepts the word with any case and accents and rejects other words; the plain word never appears in the fragment. |
| P6 | Hauntings: the constants equal the damages of `levels.json`; synthesis is deterministic for a seed. |
| P7 | Hauntings need their feature: on two sample challenge pages, the app decode pipeline reads the key row exactly with the feature on, and not with it off (`desaccord`, `murmure`, `retour`). |
| P8 | Murmure passes: in the 7 passes, each letter of the word is wrong in exactly 3, every pass has a wrong letter, and every other cell of the page is unchanged; deterministic for a seed. |

## Testing
- P1 to P7 in `tests/properties/neominitel-plus.test.ts`. P7 uses `decodeWavWithAppPipeline` from `scripts/generate-transmissions.ts` with one seed per haunting in fast mode.
- Browser QA (puppeteer-core + Edge): postcard export, broadcast loop, gallery link, challenge link.
- Manual: a real WhatsApp voice note and file; a QR scan with a phone; a two-device broadcast.

## Risks
- Voice-note codecs (Opus at low bitrate) may break the 1300 / 2100 Hz tones: measured in task 2 before building on it.
- A challenge page made by a player is not verified at creation the way FANTOME levels are; a crowded page may be harder than the original level. *Essayer* lets the author check.
- **Measured (28 Nov, `prototypes/defi-hauntings.ts`, 3 pages x 3 seeds):** `desaccord` and `retour` behave like their levels on every run (key row exact with the feature, wrong without). `parasites` is readable on every run (like L2, no feature to switch). `murmure` only behaves like L4 on 1 run of 9: on a near-empty page the vote does not recover the key row, on full pages one pass is already enough, and a full page lasts 3 min (7 passes). Its burst wave is calibrated on the L4 page and seed search. **Fixed the same day** with whispered letters (section 4, `murmurePasses`): 15 runs of 15 behave like L4 (`docs/calibration.md`). The remaining cost is duration: 7 passes of a full page last more than 3 minutes, shown in the form.
- Share links can be long; QR codes over about 1 000 characters are hard to scan on small screens.
