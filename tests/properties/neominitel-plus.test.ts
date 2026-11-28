// Correctness properties of .kiro/specs/neominitel-plus/design.md (P1..P7).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createBlankScreen, decodeBytes, encodePage, rowToText, screensEqual, type FunctionKey } from '../../src/videotex';
import { isRiffWave, mixToMono } from '../../src/audio/decode-any';
import { readWav } from '../../src/modem';
import { normalizeFantomeCode } from '../../src/fantome';
import type { LevelSource } from '../../src/fantome/types';
import { connectRouter, resolveServiceCode, stepRouterKey, type HauntingName, type ServiceOutput } from '../../src/services';
import { createBlankDraft, encodeShareFragment, setBlock, setTextLines } from '../../src/services/libre-editor';
import {
  decodeShareBody,
  encodeShareBody,
  encodeShareLink,
  isValidPayload,
  MAX_INFLATED_BYTES,
  obfuscate,
  readShareFragment,
  toBase64Url,
  unwrapBody,
  wrapBody,
  type SharedGallery,
  type SharePayload,
} from '../../src/services/share-codec';
import { buildGalerieMenuPage, galerieService, openGalerie, toVideotexText } from '../../src/services/galerie';
import {
  buildAnswerPage,
  buildChallenge,
  buildHintPage,
  buildIntroPage,
  buildSuccessPage,
  checkChallengeWord,
  defiService,
  HAUNTING_IDS,
  HAUNTINGS,
  keyLineText,
  openDefi,
  receivingOutput,
} from '../../src/services/defi';
import { createLineEngine } from '../../src/workers/line-engine';
import { POSTCARD_SAMPLE_RATE, type TimedEvent } from '../../src/workers/protocol';
import { HAUNT_DAMAGES, murmurePasses, synthesizeHaunting, synthesizeHauntingWav } from '../../src/workers/haunt';
import { createInitialUiState, uiReducer } from '../../src/ui/app-state';
import { BROADCAST_GAP_MS, shouldRepeatBroadcast, type BroadcastContext } from '../../src/ui/broadcast';
import { addToGallery, GALLERY_STORAGE_KEY, readGallery, removeFromGallery } from '../../src/ui/gallery-store';
import { qrMatrix, qrPath } from '../../src/ui/qr/QrCode';
import { BroadcastPanel, siteAddress } from '../../src/ui/screens/BroadcastPanel';
import { PostcardBar, postcardFileName } from '../../src/ui/screens/PostcardBar';
import { routerForSharedPayload } from '../../src/ui/shared-entry';
import { decodeWavWithAppPipeline } from '../../scripts/generate-transmissions';

function lastPageEnd(events: readonly TimedEvent[]): Extract<TimedEvent, { e: 'pageEnd' }> | undefined {
  const ends = events.filter((e): e is Extract<TimedEvent, { e: 'pageEnd' }> => e.e === 'pageEnd');
  return ends[ends.length - 1];
}

describe('neominitel-plus task 1: sound postcard', () => {
  it('P1 postcard round-trip: a 16 kHz postcard WAV decodes back to the page; mixToMono of identical channels is the channel', () => {
    const engine = createLineEngine();
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0x20, max: 0x7e }), { minLength: 0, maxLength: 200 }), (tail) => {
        const bytes = Uint8Array.from([0x0c, ...tail]);
        const wav = engine.exportPageWav(bytes, POSTCARD_SAMPLE_RATE);
        expect(wav.t).toBe('ok');
        if (wav.t !== 'ok') return;
        expect(isRiffWave(wav.data)).toBe(true);
        const parsed = readWav(wav.data);
        expect(parsed.ok && parsed.value.sampleRate).toBe(POSTCARD_SAMPLE_RATE);
        const res = engine.decodeWavFast(wav.data);
        expect(res.t).toBe('live');
        if (res.t !== 'live') return;
        const end = lastPageEnd(res.events);
        expect(end).toBeDefined();
        if (end) expect(screensEqual(end.screen, decodeBytes(bytes))).toBe(true);
      }),
      { numRuns: 12, seed: 2026_1201 },
    );

    fc.assert(
      fc.property(fc.float32Array({ minLength: 0, maxLength: 64, noNaN: true, min: -1, max: 1 }), fc.integer({ min: 1, max: 4 }), (ch, n) => {
        const mono = mixToMono(Array.from({ length: n }, () => ch));
        expect(mono.length).toBe(ch.length);
        for (let i = 0; i < ch.length; i++) expect(mono[i]).toBeCloseTo(ch[i], 6);
      }),
      { numRuns: 100, seed: 2026_1202 },
    );
    expect(Array.from(mixToMono([Float32Array.from([1, 0, 0.5]), Float32Array.from([0, 1, -0.5, 9])]))).toEqual([0.5, 0.5, 0]);
    expect(mixToMono([]).length).toBe(0);
  });

  it('a postcard is 16 kHz: about 32 kB per second of audio', () => {
    const engine = createLineEngine();
    const bytes = Uint8Array.from([0x0c, ...Array.from({ length: 120 }, () => 0x41)]);
    const wav = engine.exportPageWav(bytes, POSTCARD_SAMPLE_RATE);
    const big = engine.exportPageWav(bytes);
    expect(wav.t === 'ok' && big.t === 'ok').toBe(true);
    if (wav.t !== 'ok' || big.t !== 'ok') return;
    expect(big.data.length / wav.data.length).toBeGreaterThan(2.9); // 48 kHz LIBRE export vs 16 kHz
  });

  it('isRiffWave only accepts RIFF....WAVE headers', () => {
    const enc = new TextEncoder();
    expect(isRiffWave(enc.encode('RIFF\0\0\0\0WAVEfmt '))).toBe(true);
    expect(isRiffWave(enc.encode('OggS\0\0\0\0\0\0\0\0'))).toBe(false);
    expect(isRiffWave(new Uint8Array(4))).toBe(false);
  });

  it('the postcard bar offers to prepare, then share (when supported) and download the file of the page on screen', () => {
    const bytes = Uint8Array.from([0x0c, 0x41]);
    const props = { pageBytes: bytes, preparing: false, canShareFiles: true, onPrepare: () => undefined, onShare: () => undefined, onDownload: () => undefined };
    const idle = renderToStaticMarkup(createElement(PostcardBar, { ...props, postcard: null }));
    expect(idle).toContain('Préparer la carte postale');
    const file = { pageId: 'maths/cours-1', bytes, fileName: postcardFileName('maths/cours-1'), blob: new Blob([new Uint8Array(2048)]) };
    const ready = renderToStaticMarkup(createElement(PostcardBar, { ...props, postcard: file }));
    expect(ready).toContain('Partager');
    expect(ready).toContain('Télécharger le .wav');
    expect(ready).toContain('2 ko');
    const noShare = renderToStaticMarkup(createElement(PostcardBar, { ...props, canShareFiles: false, postcard: file }));
    expect(noShare).not.toContain('>Partager<');
    // A postcard made from other bytes (an edited LIBRE page keeps its id) is not offered.
    const stale = renderToStaticMarkup(createElement(PostcardBar, { ...props, pageBytes: Uint8Array.from([0x0c, 0x42]), postcard: file }));
    expect(stale).toContain('Préparer la carte postale');
    expect(postcardFileName('maths/cours-1')).toBe('neominitel-maths-cours-1.wav');
    expect(postcardFileName('///')).toBe('neominitel-page.wav');
  });
});

describe('neominitel-plus task 3: broadcast (mode salle)', () => {
  const modes = ['Seul', 'Ecoute', 'Serveur', 'Fichier'] as const;
  const sessions = ['start', 'connecting', 'online'] as const;

  it('P2 broadcast rule: a repeat only follows the final block of the current transmission, in Serveur, online, toggle on', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        fc.constantFrom(...modes),
        fc.constantFrom(...sessions),
        fc.integer({ min: 0, max: 50 }),
        fc.integer({ min: 0, max: 50 }),
        fc.boolean(),
        (on, mode, session, currentTxId, endedTxId, isFinal) => {
          const ctx: BroadcastContext = { on, mode, session, currentTxId };
          const expected = on && mode === 'Serveur' && session === 'online' && isFinal && endedTxId === currentTxId;
          expect(shouldRepeatBroadcast(ctx, endedTxId, isFinal)).toBe(expected);
          // When the gap timer fires, any new transmission (key, new page, stop) cancels the repeat.
          if (expected) expect(shouldRepeatBroadcast({ ...ctx, currentTxId: currentTxId + 1 }, endedTxId, true)).toBe(false);
        },
      ),
      { numRuns: 300, seed: 2026_1203 },
    );
    expect(BROADCAST_GAP_MS).toBe(1500);
  });

  it('a broadcast pass resends byte-identical bytes, and the reducer counts passes per page', () => {
    const { state: router } = connectRouter();
    const rep = stepRouterKey(router, 'Repetition');
    expect(rep.effect.kind).toBe('transmit');
    if (rep.effect.kind === 'transmit') expect(Array.from(rep.effect.output.bytes)).toEqual(Array.from(router.lastOutput.bytes));

    let s = createInitialUiState(createBlankScreen());
    s = uiReducer(s, { type: 'SWITCH_MODE', mode: 'Serveur', standby: createBlankScreen() });
    expect(s.broadcast).toEqual({ on: false, passes: 0 });
    s = uiReducer(s, { type: 'BEGIN_SESSION', router });
    expect(s.broadcast).toEqual({ on: false, passes: 1 });
    s = uiReducer(s, { type: 'TOGGLE_BROADCAST' });
    expect(s.broadcast.on).toBe(true);
    s = uiReducer(s, { type: 'BROADCAST_PASS' });
    s = uiReducer(s, { type: 'UPDATE_ROUTER_FOR_TRANSMIT', router });
    s = uiReducer(s, { type: 'BROADCAST_PASS' });
    s = uiReducer(s, { type: 'UPDATE_ROUTER_FOR_TRANSMIT', router });
    expect(s.broadcast).toEqual({ on: true, passes: 3 });
    const other = stepRouterKey({ ...router, inputBuffer: 'MATHS' }, 'Envoi');
    expect(other.state).not.toBeNull();
    if (other.state) s = uiReducer(s, { type: 'UPDATE_ROUTER_FOR_TRANSMIT', router: other.state });
    expect(s.broadcast).toEqual({ on: true, passes: 1 }); // a new page loops in its turn
    s = uiReducer(s, { type: 'SWITCH_MODE', mode: 'Seul', standby: createBlankScreen() });
    expect(s.broadcast).toEqual({ on: false, passes: 0 });
  });

  it('the broadcast panel shows the toggle, the pass counter and a QR code of the site address without fragment', () => {
    expect(siteAddress('https://neominitel.example/app/?x=1#n=AAAA')).toBe('https://neominitel.example/app/');
    const off = renderToStaticMarkup(createElement(BroadcastPanel, { on: false, passes: 0, siteUrl: 'https://neominitel.example/', onToggle: () => undefined }));
    expect(off).toContain('Diffusion en boucle (mode salle)');
    expect(off).not.toContain('<svg');
    const on = renderToStaticMarkup(createElement(BroadcastPanel, { on: true, passes: 3, siteUrl: 'https://neominitel.example/', onToggle: () => undefined }));
    expect(on).toContain('Passage 3');
    expect(on).toContain('<svg');
    expect(on).toContain('choisissez Écoute');
    expect(on).not.toContain('Adresse locale');
    const local = renderToStaticMarkup(createElement(BroadcastPanel, { on: true, passes: 1, siteUrl: 'http://localhost:5173/', onToggle: () => undefined }));
    expect(local).toContain('Adresse locale');
  });

  it('QR matrices have the size of a QR version (17 + 4v), with the three finder patterns; too long data gives null', () => {
    for (const text of ['https://neominitel.example/', 'x'.repeat(500), 'y'.repeat(2000)]) {
      const m = qrMatrix(text);
      expect(m).not.toBeNull();
      if (!m) continue;
      const n = m.length;
      expect((n - 17) % 4).toBe(0);
      expect(m.every((row) => row.length === n)).toBe(true);
      for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
        // Finder pattern: dark 7x7 ring, light ring, dark 3x3 centre.
        expect(m[r0][c0] && m[r0 + 6][c0 + 6] && m[r0 + 3][c0 + 3]).toBe(true);
        expect(m[r0 + 1][c0 + 1]).toBe(false);
      }
      expect(qrPath(m).length).toBeGreaterThan(0);
    }
    expect(qrMatrix('z'.repeat(3000))).toBeNull(); // more than version 40-L holds
    expect(qrMatrix('')).toBeNull();
  });
});

describe('neominitel-plus task 4: share codec', () => {
  const pageArb = fc
    .array(fc.integer({ min: 0, max: 127 }), { minLength: 0, maxLength: 400 })
    .map((tail) => Uint8Array.from([0x0c, ...tail]));
  const titleArb = fc.string({ maxLength: 30 }).filter((s) => Array.from(s).length <= 30);
  const hex = (n: number) => fc.array(fc.constantFrom(...'0123456789abcdef'), { minLength: n, maxLength: n }).map((a) => a.join(''));
  const payloadArb: fc.Arbitrary<SharePayload> = fc.oneof(
    pageArb.map((bytes) => ({ kind: 'page' as const, bytes })),
    fc.record({
      kind: fc.constant('gallery' as const),
      title: titleArb,
      pages: fc.array(fc.record({ title: titleArb, bytes: pageArb }), { minLength: 1, maxLength: 9 }),
    }),
    fc.record({
      kind: fc.constant('challenge' as const),
      title: titleArb,
      haunting: fc.integer({ min: 0, max: 3 }),
      seed: fc.integer({ min: 0, max: 0xffffffff }),
      salt: hex(32),
      hash: hex(64),
      hint: fc.string({ maxLength: 120 }).filter((s) => Array.from(s).length <= 120),
      bytes: pageArb,
    }),
  );
  const asPlain = (p: SharePayload | null): unknown => JSON.parse(JSON.stringify(p, (_k, v: unknown) => (v instanceof Uint8Array ? Array.from(v) : v)));

  it('P3 share codec: body and fragment round-trips, random input never throws, inflation over 64 KiB is refused', async () => {
    fc.assert(
      fc.property(payloadArb, (p) => {
        expect(isValidPayload(p)).toBe(true);
        expect(asPlain(decodeShareBody(encodeShareBody(p)))).toEqual(asPlain(p));
      }),
      { numRuns: 200, seed: 2026_1204 },
    );
    await fc.assert(
      fc.asyncProperty(payloadArb, async (p) => {
        const frag = await encodeShareLink(p);
        expect(/^n=[A-Za-z0-9_-]+$/.test(frag)).toBe(true);
        expect(asPlain(await readShareFragment(`#x=1&${frag}`))).toEqual(asPlain(p));
      }),
      { numRuns: 60, seed: 2026_1205 },
    );
    // Random bodies and fragments: null or a valid payload, never an exception.
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), (b) => {
        const r = decodeShareBody(b);
        if (r !== null) expect(isValidPayload(r)).toBe(true);
      }),
      { numRuns: 500, seed: 2026_1206 },
    );
    await fc.assert(
      fc.asyncProperty(fc.string({ maxLength: 200 }), fc.uint8Array({ maxLength: 200 }), async (s, b) => {
        for (const frag of [s, `n=${s}`, `#n=${toBase64Url(b)}`, `libre=${toBase64Url(b)}`]) {
          const r = await readShareFragment(frag);
          if (r !== null) expect(isValidPayload(r)).toBe(true);
        }
      }),
      { numRuns: 150, seed: 2026_1207 },
    );
    // A page compresses well: SOMMAIRE (748 bytes) gives a much shorter link than raw base64.
    const sommaire = connectRouter().state.lastOutput.bytes;
    const link = await encodeShareLink({ kind: 'page', bytes: sommaire });
    expect(link.length).toBeLessThan(encodeShareFragment(sommaire).length * 0.8);
    // Decompression bomb: 70 000 zero bytes deflate to a few bytes but are refused.
    const bomb = await wrapBody(new Uint8Array(70_000));
    expect(bomb[0]).toBe(1);
    expect(bomb.length).toBeLessThan(200);
    expect(await unwrapBody(bomb)).toBeNull();
    expect(await readShareFragment(`n=${toBase64Url(bomb)}`)).toBeNull();
  });

  it('limits: wrong version, too many pages, long titles, bad pages and trailing bytes are rejected', () => {
    const page = Uint8Array.from([0x0c, 0x41]);
    const good = encodeShareBody({ kind: 'gallery', title: 'Ma galerie', pages: [{ title: 'Un', bytes: page }] });
    expect(decodeShareBody(good)).not.toBeNull();
    const wrongVersion = good.slice();
    wrongVersion[0] = 2;
    expect(decodeShareBody(wrongVersion)).toBeNull();
    expect(decodeShareBody(Uint8Array.from([...good, 0]))).toBeNull(); // trailing byte
    const ten = { kind: 'gallery' as const, title: 't', pages: Array.from({ length: 10 }, () => ({ title: 'x', bytes: page })) };
    expect(isValidPayload(ten)).toBe(false);
    expect(decodeShareBody(encodeShareBody(ten))).toBeNull();
    const longTitle = { kind: 'gallery' as const, title: 'x'.repeat(31), pages: [{ title: 'x', bytes: page }] };
    expect(decodeShareBody(encodeShareBody(longTitle))).toBeNull();
    for (const bytes of [Uint8Array.from([0x41]), Uint8Array.from([0x0c, 0xc1]), new Uint8Array(0), new Uint8Array(8193).fill(0x0c)]) {
      expect(decodeShareBody(encodeShareBody({ kind: 'page', bytes }))).toBeNull();
    }
    expect(MAX_INFLATED_BYTES).toBe(65536);
  });

  it('old #libre= links still open as a page', async () => {
    const bytes = Uint8Array.from([0x0c, 0x42, 0x4f, 0x4e]);
    expect(asPlain(await readShareFragment(`#${encodeShareFragment(bytes)}`))).toEqual(asPlain({ kind: 'page', bytes }));
    expect(await readShareFragment('#libre=!!!')).toBeNull();
    expect(await readShareFragment('')).toBeNull();
  });

  it('obfuscation is an involution and hides the page text in the body', () => {
    const text = 'SECRETCLEF';
    const bytes = Uint8Array.from([0x0c, ...Array.from(text, (c) => c.charCodeAt(0))]);
    const hash = 'ab'.repeat(32);
    expect(Array.from(obfuscate(obfuscate(bytes, hash), hash))).toEqual(Array.from(bytes));
    const body = encodeShareBody({ kind: 'challenge', title: 'Défi', haunting: 1, seed: 7, salt: '0'.repeat(32), hash, hint: 'indice', bytes });
    expect(new TextDecoder('latin1').decode(body)).not.toContain(text);
  });
});

describe('neominitel-plus task 5: 3615 GALERIE', () => {
  const pageArb = fc
    .array(fc.integer({ min: 0x20, max: 0x7e }), { minLength: 0, maxLength: 60 })
    .map((tail) => Uint8Array.from([0x0c, ...tail]));
  const galleryArb: fc.Arbitrary<SharedGallery> = fc.record({
    kind: fc.constant('gallery' as const),
    title: fc.string({ maxLength: 30 }),
    pages: fc.array(fc.record({ title: fc.string({ maxLength: 30 }), bytes: pageArb }), { minLength: 1, maxLength: 9 }),
  });
  const keyArb = fc.constantFrom<FunctionKey>('Envoi', 'Suite', 'Retour', 'Sommaire', 'Guide', 'Repetition', 'Correction', 'Annulation');
  const stepArb = fc.record({ key: keyArb, text: fc.oneof(fc.constant(''), fc.integer({ min: 0, max: 12 }).map(String), fc.string({ maxLength: 4 })) });

  it('P4 gallery service: deterministic, Envoi n shows page n exactly, Sommaire returns the menu, no key sequence throws', () => {
    fc.assert(
      fc.property(galleryArb, fc.array(stepArb, { maxLength: 25 }), (g, steps) => {
        const run = (): string[] => {
          const opened = openGalerie(g);
          let s = opened[0];
          const out = opened[1];
          expect(out.pageId).toBe('galerie/menu');
          expect(out.input).toBeDefined();
          const trace = [out.pageId];
          for (const st of steps) {
            const [next, o] = galerieService.handle(s, { kind: 'key', key: st.key, text: st.text });
            if (st.key === 'Sommaire') expect(o?.pageId).toBe('galerie/menu');
            if (o && o.pageId.startsWith('galerie/') && /^galerie\/\d+$/.test(o.pageId)) {
              const k = Number(o.pageId.split('/')[1]);
              expect(Array.from(o.bytes)).toEqual(Array.from(g.pages[k - 1].bytes));
            }
            if (s.view.kind === 'menu' && st.key === 'Envoi' && /^\d{1,2}$/.test(st.text.trim())) {
              const k = Number(st.text.trim());
              if (k >= 1 && k <= g.pages.length) expect(o?.pageId).toBe(`galerie/${k}`);
            }
            s = next;
            trace.push(o ? `${o.pageId}:${o.bytes.length}` : '-');
          }
          return trace;
        };
        expect(run()).toEqual(run());
      }),
      { numRuns: 200, seed: 2026_1208 },
    );
  });

  it('without a gallery, 3615 GALERIE explains how to get one and lets the router take a 3615 code', () => {
    const [s, out] = galerieService.init();
    expect(out.pageId).toBe('galerie/vide');
    expect(out.input).toBeDefined();
    expect(galerieService.handle(s, { kind: 'key', key: 'Envoi', text: 'LIBRE' })[1]).toBeNull();
    const r = stepRouterKey({ activeServiceId: 'GALERIE', serviceState: s, lastOutput: out, inputBuffer: 'LIBRE' }, 'Envoi');
    expect(r.state?.activeServiceId).toBe('LIBRE');
    expect(resolveServiceCode('3615 galerie')).toBe('GALERIE');
    expect(resolveServiceCode('défi')).toBe('DEFI');
  });

  it('menu titles keep only Minitel characters, and the gallery store keeps 9 pages at most and survives a broken storage', () => {
    expect(toVideotexText('Été ☃ «chat»', 30)).toBe('Eté   "chat"');
    expect(toVideotexText('abcdef', 3)).toBe('abc');
    const menu = buildGalerieMenuPage({ kind: 'gallery', title: 'Mes ☃ pages', pages: [{ title: 'Un', bytes: Uint8Array.from([0x0c]) }] });
    const enc = encodePage(menu);
    expect(enc.ok && enc.value.warnings.length).toBe(0);
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const page = Uint8Array.from([0x0c, 0x41]);
    for (let i = 0; i < 9; i++) expect(addToGallery(storage, `Page ${i}`, page).ok).toBe(true);
    const full = addToGallery(storage, 'trop', page);
    expect(full.ok).toBe(false);
    if (!full.ok) expect(full.reason).toBe('full');
    expect(readGallery(storage)).toHaveLength(9);
    expect(removeFromGallery(storage, 0)).toHaveLength(8);
    expect(addToGallery(storage, 'x', Uint8Array.from([0x41])).ok).toBe(false); // not a page
    mem.set(GALLERY_STORAGE_KEY, '{oops');
    expect(readGallery(storage)).toEqual([]);
    const throwing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(readGallery(throwing)).toEqual([]);
    expect(addToGallery(throwing, 't', page).ok).toBe(false);
  });

  it('a shared gallery link opens 3615 GALERIE, a challenge link 3615 DEFI, a page link 3615 LIBRE', async () => {
    const page = Uint8Array.from([0x0c, 0x41, 0x42]);
    const g = await readShareFragment(await encodeShareLink({ kind: 'gallery', title: 'Amis', pages: [{ title: 'A', bytes: page }] }));
    expect(g && routerForSharedPayload(g).activeServiceId).toBe('GALERIE');
    const p = await readShareFragment(await encodeShareLink({ kind: 'page', bytes: page }));
    expect(p && routerForSharedPayload(p).lastOutput.bytes).toEqual(page);
    const res = buildChallenge({ title: 'T', word: 'Fantôme', hint: '', codeRow: 22, haunting: 1, draft: createBlankDraft(), salt: 'a'.repeat(32), seed: 1 });
    expect(res.ok).toBe(true);
    if (res.ok) expect(routerForSharedPayload(res.challenge).activeServiceId).toBe('DEFI');
  });
});

describe('neominitel-plus task 6: FANTOME challenges', () => {
  const salt = '0123456789abcdef0123456789abcdef';
  const wordArb = fc
    .array(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyzéèàçôABCDEFGHIJKLMNOPQRSTUVWXYZ'), { minLength: 3, maxLength: 16 })
    .map((a) => a.join(''));

  it('P5 challenge: link round-trip, the word is accepted with any case and accents and others are rejected, the word is not in the link', async () => {
    await fc.assert(
      fc.asyncProperty(wordArb, wordArb, fc.integer({ min: 0, max: 3 }), fc.integer({ min: 1, max: 24 }), async (word, other, haunting, codeRow) => {
        const res = buildChallenge({ title: 'Défi', word, hint: 'un indice', codeRow, haunting, draft: createBlankDraft(), salt, seed: 42 });
        expect(res.ok).toBe(true);
        if (!res.ok) return;
        const c = res.challenge;
        expect(checkChallengeWord(c, word)).toBe(true);
        expect(checkChallengeWord(c, `  ${word.toUpperCase()} `)).toBe(true);
        expect(checkChallengeWord(c, word.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))).toBe(true);
        if (normalizeFantomeCode(other) !== normalizeFantomeCode(word)) expect(checkChallengeWord(c, other)).toBe(false);
        const body = new TextDecoder('latin1').decode(encodeShareBody(c));
        expect(body).not.toContain(keyLineText(word));
        const frag = await encodeShareLink(c);
        expect(frag).not.toContain(word);
        const back = await readShareFragment(frag);
        expect(back?.kind).toBe('challenge');
        if (back?.kind === 'challenge') {
          expect(Array.from(back.bytes)).toEqual(Array.from(c.bytes));
          expect(back.hash).toBe(c.hash);
          // The page holds the key line on its row (forward hauntings) or is the short backward page.
          const text = rowToText(decodeBytes(back.bytes), HAUNTINGS[haunting].id === 'retour' && codeRow === 2 ? 4 : codeRow);
          expect(text).toContain(keyLineText(word));
        }
      }),
      { numRuns: 60, seed: 2026_1209 },
    );
    expect(buildChallenge({ title: 'x', word: 'ab', hint: '', codeRow: 3, haunting: 0, draft: createBlankDraft(), salt, seed: 1 }).ok).toBe(false);
    expect(buildChallenge({ title: 'x', word: 'abc', hint: '', codeRow: 30, haunting: 0, draft: createBlankDraft(), salt, seed: 1 }).ok).toBe(false);
    expect(buildChallenge({ title: 'x', word: 'abc', hint: '', codeRow: 3, haunting: 4, draft: createBlankDraft(), salt, seed: 1 }).ok).toBe(false);
  });

  it('every 3615 DEFI and GALERIE page built at run time encodes without error or warning, even with the longest texts', () => {
    const long = 'Wxyz abcdefghij klmnopqrstuv xy'.slice(0, 30);
    for (let haunting = 0; haunting < 4; haunting++) {
      const res = buildChallenge({ title: long, word: 'Abcdefghijklmnop', hint: 'indice '.repeat(17), codeRow: 2, haunting, draft: createBlankDraft(), salt, seed: 3 });
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      for (const page of [buildIntroPage(res.challenge), buildAnswerPage(res.challenge, false), buildAnswerPage(res.challenge, true), buildSuccessPage(res.challenge), buildHintPage(res.challenge)]) {
        const enc = encodePage(page);
        expect(enc.ok, `${page.id} ${HAUNTINGS[haunting].id} ${enc.ok ? '' : JSON.stringify(enc.error)}`).toBe(true);
        if (enc.ok) expect(enc.value.warnings, page.id).toEqual([]);
      }
    }
    const nine = Array.from({ length: 9 }, (_, i) => ({ title: `${i} ${long}`.slice(0, 30), bytes: Uint8Array.from([0x0c]) }));
    for (const pages of [nine, nine.slice(0, 1)]) {
      const enc = encodePage(buildGalerieMenuPage({ kind: 'gallery', title: long, pages }));
      expect(enc.ok && enc.value.warnings).toEqual([]);
    }
  });

  it('3615 DEFI: intro, haunted reception, code entry, wrong then right word', () => {
    const res = buildChallenge({ title: 'Mon défi', word: 'Revenant', hint: 'regardez en bas', codeRow: 22, haunting: 3, draft: createBlankDraft(), salt, seed: 9 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    let [s, out] = openDefi(res.challenge);
    expect(out.pageId).toBe('defi/intro');
    const press = (key: FunctionKey, text = ''): ServiceOutput | null => {
      const [n, o] = defiService.handle(s, { kind: 'key', key, text });
      s = n;
      return o;
    };
    out = press('Envoi') ?? out;
    expect(out.playHaunted?.haunting).toBe('retour');
    expect(out.playHaunted?.decoyBytes?.length).toBeGreaterThan(10);
    expect(Array.from(out.playHaunted?.bytes ?? [])).toEqual(Array.from(res.challenge.bytes));
    expect(press('Guide')?.pageId).toBe('defi/indice');
    expect(press('Retour')?.pageId).toBe('defi/intro');
    expect(press('Suite')?.pageId).toBe('defi/saisie');
    expect(press('Envoi', 'fantome')?.pageId).toBe('defi/faux');
    expect(press('Envoi', 'REVENANT')?.pageId).toBe('defi/reussi');
    expect(press('Sommaire')?.pageId).toBe('defi/intro');
    const [s0, vide] = defiService.init();
    expect(vide.pageId).toBe('defi/vide');
    expect(defiService.handle(s0, { kind: 'key', key: 'Envoi', text: '' })[1]).toBeNull();
    // The router copies playHaunted (Répétition replays the same haunted transmission).
    const routed = stepRouterKey({ activeServiceId: 'DEFI', serviceState: s0, lastOutput: receivingOutput(res.challenge), inputBuffer: '' }, 'Repetition');
    if (routed.effect.kind === 'transmit') expect(routed.effect.output.playHaunted?.seed).toBe(9);
  });

  it('P6 hauntings: the damages equal levels.json (L2..L5), and the synthesis is deterministic for a seed', () => {
    const levels = JSON.parse(readFileSync(resolve(process.cwd(), 'content/fantome/levels.json'), 'utf8')) as LevelSource[];
    const byId = new Map(levels.map((l) => [l.id, l.damage]));
    expect(byId.get('L2')).toEqual(HAUNT_DAMAGES.parasites);
    expect(byId.get('L3')).toEqual(HAUNT_DAMAGES.desaccord);
    expect(byId.get('L4')).toEqual(HAUNT_DAMAGES.murmure);
    const l5 = byId.get('L5');
    expect(l5?.kind).toBe('backward');
    if (l5?.kind === 'backward') expect(l5.ebN0Db).toBe(HAUNT_DAMAGES.retour.ebN0Db);
    expect(HAUNTINGS.map((h) => h.level)).toEqual(['L2', 'L3', 'L4', 'L5']);
    const bytes = Uint8Array.from([0x0c, ...Array.from('CLEF : ABC', (c) => c.charCodeAt(0))]);
    for (const haunting of HAUNTING_IDS.filter((h) => h !== 'murmure')) {
      const a = synthesizeHaunting({ bytes, haunting, seed: 77 });
      const b = synthesizeHaunting({ bytes, haunting, seed: 77 });
      const c = synthesizeHaunting({ bytes, haunting, seed: 78 });
      expect(Array.from(a)).toEqual(Array.from(b));
      expect(Array.from(a)).not.toEqual(Array.from(c));
      expect(Math.max(...Array.from(a, Math.abs))).toBeCloseTo(10 ** (-1 / 20), 3);
    }
  });

  it('P8 murmure passes: each letter of the word is wrong in exactly 3 of 7 passes, every pass has a wrong letter, nothing else changes', () => {
    fc.assert(
      fc.property(wordArb, fc.integer({ min: 1, max: 24 }), fc.integer({ min: 0, max: 0xffffffff }), (word, codeRow, seed) => {
        const res = buildChallenge({ title: 'T', word, hint: '', codeRow, haunting: 2, draft: createBlankDraft(), salt, seed });
        expect(res.ok).toBe(true);
        if (!res.ok) return;
        const ref = rowToText(decodeBytes(res.challenge.bytes), codeRow);
        const passes = murmurePasses(res.challenge.bytes, seed, 7).map((b) => decodeBytes(b));
        const n = Array.from(word).length;
        const start = keyLineText('').length + 1; // first word column (key line at column 1)
        const wrongCount = new Array<number>(n).fill(0);
        for (const screen of passes) {
          const row = rowToText(screen, codeRow);
          let wrongInPass = 0;
          for (let c = 0; c < 40; c++) {
            const inWord = c >= start - 1 && c < start - 1 + n;
            if (!inWord) expect(row[c], `col ${c}`).toBe(ref[c]);
            else if (row[c] !== ref[c]) {
              wrongCount[c - start + 1]++;
              wrongInPass++;
            }
          }
          expect(wrongInPass).toBeGreaterThan(0);
          for (let r = 0; r < 25; r++) if (r !== codeRow) expect(rowToText(screen, r)).toBe(rowToText(decodeBytes(res.challenge.bytes), r));
        }
        expect(wrongCount.every((k) => k === 3)).toBe(true);
        expect(murmurePasses(res.challenge.bytes, seed, 7).map((b) => Array.from(b))).toEqual(murmurePasses(res.challenge.bytes, seed, 7).map((b) => Array.from(b)));
      }),
      { numRuns: 60, seed: 2026_1210 },
    );
  });

  it('P7 hauntings need their feature: on two sample pages the key row is exact with the feature on, not with it off (desaccord, murmure, retour)', () => {
    let drawing = setTextLines(createBlankDraft(), [{ row: 2, text: ' MON DEFI HANTE', fg: 6 }]);
    for (let x = 0; x < 80; x += 2) for (let y = 12; y < 40; y += 3) drawing = setBlock(drawing, x, y + (x % 6), true, 1 + (x % 7));
    const drafts = [setTextLines(createBlankDraft(), [{ row: 3, text: 'Une page presque vide', fg: 7 }]), drawing];
    const modes: Record<string, { on: Parameters<typeof decodeWavWithAppPipeline>[1]; off: Parameters<typeof decodeWavWithAppPipeline>[1] }> = {
      desaccord: { on: { channel: 'forward', threshold: 'adaptive', voteOn: true }, off: { channel: 'forward', threshold: 'fixed', voteOn: true } },
      murmure: { on: { channel: 'forward', threshold: 'adaptive', voteOn: true }, off: { channel: 'forward', threshold: 'adaptive', voteOn: false } },
      retour: { on: { channel: 'backward', threshold: 'adaptive', voteOn: true }, off: { channel: 'forward', threshold: 'adaptive', voteOn: true } },
    };
    const word = 'Ectoplasme';
    const codeRow = 22;
    for (const [di, draft] of drafts.entries()) {
      for (const [name, m] of Object.entries(modes)) {
        const haunting = HAUNTING_IDS.indexOf(name as HauntingName);
        const res = buildChallenge({ title: 'Défi test', word, hint: '', codeRow, haunting, draft, salt, seed: 4242 + di });
        expect(res.ok).toBe(true);
        if (!res.ok) continue;
        const c = res.challenge;
        const out = receivingOutput(c);
        const h = out.playHaunted;
        if (!h) throw new Error('no playHaunted');
        const wav = synthesizeHauntingWav({ bytes: h.bytes, haunting: h.haunting, seed: h.seed, decoyBytes: h.decoyBytes });
        const row = name === 'retour' ? codeRow : codeRow;
        const on = rowToText(decodeWavWithAppPipeline(wav, m.on).finalScreen, row);
        const off = rowToText(decodeWavWithAppPipeline(wav, m.off).finalScreen, row);
        expect(on, `${name} page ${di} feature on`).toContain(keyLineText(word));
        expect(off, `${name} page ${di} feature off`).not.toContain(keyLineText(word));
      }
    }
  }, 120_000);
});
