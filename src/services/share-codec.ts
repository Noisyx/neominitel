// neominitel-plus requirement 3: share links without a server. A link fragment `#n=<base64url>`
// holds one page, a gallery of pages or a FANTOME challenge, compressed with DEFLATE.
// Pure: no DOM. CompressionStream / DecompressionStream are web standards (browsers, Node >= 21.2);
// without them the body is stored uncompressed.
import { C0 } from '../videotex';

/** Fragment key of a share link: `#n=<base64url(wrapper)>`. */
export const SHARE_KEY = 'n';
/** Fragment key of the first LIBRE links (`neominitel-app` task 16), still read. */
export const LEGACY_LIBRE_KEY = 'libre';
export const SHARE_VERSION = 1;
export const MAX_INFLATED_BYTES = 65536;
export const MAX_PAGE_BYTES = 8192;
export const MAX_GALLERY_PAGES = 9;
export const MAX_TITLE_CHARS = 30;
export const MAX_HINT_CHARS = 120;
export const HAUNTING_COUNT = 4;

const METHOD_STORED = 0;
const METHOD_DEFLATE_RAW = 1;
const KIND_PAGE = 1;
const KIND_GALLERY = 2;
const KIND_CHALLENGE = 3;

export interface SharedPage {
  readonly kind: 'page';
  readonly bytes: Uint8Array;
}

export interface GalleryEntry {
  readonly title: string;
  readonly bytes: Uint8Array;
}

export interface SharedGallery {
  readonly kind: 'gallery';
  readonly title: string;
  readonly pages: readonly GalleryEntry[];
}

export interface SharedChallenge {
  readonly kind: 'challenge';
  readonly title: string;
  /** Index in HAUNTINGS (0 parasites, 1 desaccord, 2 murmure, 3 retour). */
  readonly haunting: number;
  readonly seed: number;
  /** 32 lowercase hex digits. */
  readonly salt: string;
  /** hex(SHA-256(salt + normalised word)), 64 lowercase hex digits. */
  readonly hash: string;
  readonly hint: string;
  /** The page in clear; it is obfuscated inside the link. */
  readonly bytes: Uint8Array;
}

export type SharePayload = SharedPage | SharedGallery | SharedChallenge;

// ---------------------------------------------------------------- base64url

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function toBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = i + 2 < bytes.length ? 4 : i + 1 < bytes.length ? 3 : 2;
    for (let k = 0; k < chars; k++) out += B64[(n >> (18 - 6 * k)) & 63];
  }
  return out;
}

export function fromBase64Url(s: string): Uint8Array | null {
  if (s.length % 4 === 1) return null;
  const vals: number[] = [];
  for (const ch of s) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    vals.push(v);
  }
  const out: number[] = [];
  for (let i = 0; i < vals.length; i += 4) {
    const n = (vals[i] << 18) | ((vals[i + 1] ?? 0) << 12) | ((vals[i + 2] ?? 0) << 6) | (vals[i + 3] ?? 0);
    out.push((n >> 16) & 255);
    if (i + 2 < vals.length) out.push((n >> 8) & 255);
    if (i + 3 < vals.length) out.push(n & 255);
  }
  return Uint8Array.from(out);
}

// ---------------------------------------------------------------- validation

/** A page accepted in a link: 1..8192 bytes, all 7-bit, starting with FF. */
export function isValidPageBytes(bytes: Uint8Array): boolean {
  if (bytes.length === 0 || bytes.length > MAX_PAGE_BYTES || bytes[0] !== C0.FF) return false;
  for (const b of bytes) if (b > 127) return false;
  return true;
}

function charCount(s: string): number {
  return Array.from(s).length;
}

function isValidTitle(s: string): boolean {
  return charCount(s) <= MAX_TITLE_CHARS;
}

const HEX32 = /^[0-9a-f]{32}$/;
const HEX64 = /^[0-9a-f]{64}$/;

/** True when the payload respects every limit of requirement 3.6. */
export function isValidPayload(p: SharePayload): boolean {
  switch (p.kind) {
    case 'page':
      return isValidPageBytes(p.bytes);
    case 'gallery':
      return (
        isValidTitle(p.title) &&
        p.pages.length >= 1 &&
        p.pages.length <= MAX_GALLERY_PAGES &&
        p.pages.every((e) => isValidTitle(e.title) && isValidPageBytes(e.bytes))
      );
    case 'challenge':
      return (
        isValidTitle(p.title) &&
        Number.isInteger(p.haunting) &&
        p.haunting >= 0 &&
        p.haunting < HAUNTING_COUNT &&
        Number.isInteger(p.seed) &&
        p.seed >= 0 &&
        p.seed <= 0xffffffff &&
        HEX32.test(p.salt) &&
        HEX64.test(p.hash) &&
        charCount(p.hint) <= MAX_HINT_CHARS &&
        isValidPageBytes(p.bytes)
      );
  }
}

// ---------------------------------------------------------------- obfuscation

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/**
 * XOR of the bytes with a keystream seeded by the first 8 hex digits of the hash (an involution).
 * It only hides the secret word from a glance at the link; it is not protection.
 */
export function obfuscate(bytes: Uint8Array, hashHex: string): Uint8Array {
  const rng = mulberry32(Number.parseInt(hashHex.slice(0, 8), 16) || 0);
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ (rng() & 0xff);
  return out;
}

// ---------------------------------------------------------------- body codec

class Writer {
  private readonly parts: number[] = [];
  u8(v: number): void {
    this.parts.push(v & 0xff);
  }
  u16(v: number): void {
    this.u8(v >> 8);
    this.u8(v);
  }
  u32(v: number): void {
    this.u16(Math.floor(v / 65536));
    this.u16(v % 65536);
  }
  bytes(b: Uint8Array): void {
    this.u16(b.length);
    for (const x of b) this.parts.push(x);
  }
  str(s: string): void {
    this.bytes(new TextEncoder().encode(s));
  }
  done(): Uint8Array {
    return Uint8Array.from(this.parts);
  }
}

class Reader {
  private pos = 0;
  constructor(private readonly buf: Uint8Array) {}
  u8(): number {
    if (this.pos >= this.buf.length) throw new RangeError('eof');
    return this.buf[this.pos++];
  }
  u16(): number {
    return (this.u8() << 8) | this.u8();
  }
  u32(): number {
    return this.u16() * 65536 + this.u16();
  }
  bytes(): Uint8Array {
    const n = this.u16();
    if (this.pos + n > this.buf.length) throw new RangeError('eof');
    const out = this.buf.slice(this.pos, this.pos + n);
    this.pos += n;
    return out;
  }
  str(): string {
    return new TextDecoder('utf-8', { fatal: true }).decode(this.bytes());
  }
  atEnd(): boolean {
    return this.pos === this.buf.length;
  }
}

/** Binary body of a payload (before compression). The payload must be valid. */
export function encodeShareBody(p: SharePayload): Uint8Array {
  const w = new Writer();
  w.u8(SHARE_VERSION);
  switch (p.kind) {
    case 'page':
      w.u8(KIND_PAGE);
      w.bytes(p.bytes);
      break;
    case 'gallery':
      w.u8(KIND_GALLERY);
      w.str(p.title);
      w.u8(p.pages.length);
      for (const e of p.pages) {
        w.str(e.title);
        w.bytes(e.bytes);
      }
      break;
    case 'challenge':
      w.u8(KIND_CHALLENGE);
      w.str(p.title);
      w.u8(p.haunting);
      w.u32(p.seed);
      w.str(p.salt);
      w.str(p.hash);
      w.str(p.hint);
      w.bytes(obfuscate(p.bytes, p.hash));
      break;
  }
  return w.done();
}

/** The payload of a body, or null when anything is wrong. Never throws. */
export function decodeShareBody(body: Uint8Array): SharePayload | null {
  try {
    if (body.length > MAX_INFLATED_BYTES) return null;
    const r = new Reader(body);
    if (r.u8() !== SHARE_VERSION) return null;
    const kind = r.u8();
    let p: SharePayload;
    if (kind === KIND_PAGE) {
      p = { kind: 'page', bytes: r.bytes() };
    } else if (kind === KIND_GALLERY) {
      const title = r.str();
      const n = r.u8();
      if (n < 1 || n > MAX_GALLERY_PAGES) return null;
      const pages: GalleryEntry[] = [];
      for (let i = 0; i < n; i++) {
        const t = r.str();
        pages.push({ title: t, bytes: r.bytes() });
      }
      p = { kind: 'gallery', title, pages };
    } else if (kind === KIND_CHALLENGE) {
      const title = r.str();
      const haunting = r.u8();
      const seed = r.u32();
      const salt = r.str();
      const hash = r.str();
      const hint = r.str();
      const bytes = obfuscate(r.bytes(), hash);
      p = { kind: 'challenge', title, haunting, seed, salt, hash, hint, bytes };
    } else {
      return null;
    }
    if (!r.atEnd() || !isValidPayload(p)) return null;
    return p;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- compression

async function readAll(stream: ReadableStream<Uint8Array>, maxBytes: number): Promise<Uint8Array | null> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

function hasCompression(): boolean {
  return typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';
}

function streamOf(bytes: Uint8Array): ReadableStream<BufferSource> {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return new ReadableStream<BufferSource>({
    start(controller) {
      controller.enqueue(copy);
      controller.close();
    },
  });
}

async function deflateRaw(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (!hasCompression()) return null;
  try {
    return await readAll(streamOf(bytes).pipeThrough(new CompressionStream('deflate-raw')), Number.MAX_SAFE_INTEGER);
  } catch {
    return null;
  }
}

async function inflateRaw(bytes: Uint8Array, maxBytes: number): Promise<Uint8Array | null> {
  if (!hasCompression()) return null;
  try {
    return await readAll(streamOf(bytes).pipeThrough(new DecompressionStream('deflate-raw')), maxBytes);
  } catch {
    return null;
  }
}

/** Wrapper bytes (method byte + body), compressed when that is smaller. */
export async function wrapBody(body: Uint8Array): Promise<Uint8Array> {
  const z = await deflateRaw(body);
  if (z && z.length < body.length) {
    const out = new Uint8Array(z.length + 1);
    out[0] = METHOD_DEFLATE_RAW;
    out.set(z, 1);
    return out;
  }
  const out = new Uint8Array(body.length + 1);
  out[0] = METHOD_STORED;
  out.set(body, 1);
  return out;
}

/** Body of wrapper bytes, or null (unknown method, bad DEFLATE data, more than 64 KiB). */
export async function unwrapBody(wrapper: Uint8Array): Promise<Uint8Array | null> {
  if (wrapper.length < 1) return null;
  const data = wrapper.subarray(1);
  if (wrapper[0] === METHOD_STORED) return data.length <= MAX_INFLATED_BYTES ? data.slice() : null;
  if (wrapper[0] === METHOD_DEFLATE_RAW) return inflateRaw(data, MAX_INFLATED_BYTES);
  return null;
}

/** The fragment (without '#') of a share link: `n=<base64url>`. The payload must be valid. */
export async function encodeShareLink(p: SharePayload): Promise<string> {
  return `${SHARE_KEY}=${toBase64Url(await wrapBody(encodeShareBody(p)))}`;
}

/**
 * The payload of a URL fragment (with or without '#'), or null. Reads `n=` links and the first
 * LIBRE links (`libre=<base64url page bytes>`, uncompressed) as a page. Never throws.
 */
export async function readShareFragment(fragment: string): Promise<SharePayload | null> {
  const raw = fragment.startsWith('#') ? fragment.slice(1) : fragment;
  for (const part of raw.split('&')) {
    const eq = part.indexOf('=');
    if (eq < 0) continue;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (key === LEGACY_LIBRE_KEY) {
      const bytes = fromBase64Url(value);
      return bytes && isValidPageBytes(bytes) ? { kind: 'page', bytes } : null;
    }
    if (key === SHARE_KEY) {
      const wrapper = fromBase64Url(value);
      if (!wrapper) return null;
      const body = await unwrapBody(wrapper);
      return body ? decodeShareBody(body) : null;
    }
  }
  return null;
}
