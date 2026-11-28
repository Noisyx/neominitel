# Tasks: neominitel-plus

Order: postcard, broadcast, gallery, challenges. Each task ends with tests, typecheck and lint green, and a commit.

- [x] 1. Postcard export and any-codec import `[MVP]`
  - [x] 1.1 Worker `exportWav` with `sampleRate` and `purpose`; postcard at 16 kHz.
  - [x] 1.2 `SharePanel` postcard: prepare, share (Web Share with file), download.
  - [x] 1.3 `src/audio/decode-any.ts` (`mixToMono`, decode, WAV wrap); `Fichier` mode accepts audio files; French error.
  - [x] 1.4 Property test P1.
  - _Requirements: 1.1-1.4_
- [x] 2. Codec measurement `[MVP]`
  - Prototype: postcards through the browser Opus encoder at several bitrates, decoded by the app pipeline; results and advice in `docs/calibration.md`.
  - _Requirements: 1.5_
- [x] 3. Broadcast (mode salle) `[MVP]`
  - [x] 3.1 `src/ui/broadcast.ts` rule, reducer state, loop timer, pass counter.
  - [x] 3.2 `QrCode` component (`qrcode-generator`, license noted in `docs/licenses.md`) and the broadcast panel.
  - [x] 3.3 Property test P2.
  - _Requirements: 2.1-2.4_
- [x] 4. Share codec `[MVP]`
  - [x] 4.1 `src/services/share-codec.ts` (body format, DEFLATE wrapper, `#libre=` compatibility, limits).
  - [x] 4.2 LIBRE single-page link in the new format, with QR.
  - [x] 4.3 Property test P3.
  - _Requirements: 3.1, 3.3, 3.6_
- [x] 5. Gallery `[MVP]`
  - [x] 5.1 `gallery-store.ts`, LIBRE gallery panel (add, remove, share).
  - [x] 5.2 3615 GALERIE service, pages, router entry, start from link.
  - [x] 5.3 Property test P4.
  - _Requirements: 3.2, 3.4, 3.5_
- [x] 6. Challenges `[MVP]`
  - [x] 6.1 Move the damage helpers to `src/workers/haunt.ts`; `synthesizeHaunting`; generator still byte-identical; P6.
  - [x] 6.2 Worker `transmitHaunted`; `ServiceOutput.playHaunted`; simulator locked.
  - [x] 6.3 3615 DEFI service, pages, `buildChallenge`, obfuscation; P5.
  - [x] 6.4 LIBRE challenge form (create, try, share).
  - [x] 6.5 Property test P7.
  - [x] 6.6 Murmure for player pages: whispered letters (`murmurePasses`), measurement, property test P8.
  - _Requirements: 4.1-4.6_
- [x] 7. Browser QA and docs `[MVP]`
  - Headless QA of the four features; README section; `docs/demo-checklist.md` lines for the manual checks.
  - _Requirements: 5.1-5.3_
