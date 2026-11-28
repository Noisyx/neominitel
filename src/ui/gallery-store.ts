// neominitel-plus requirement 3.2: the personal gallery of 3615 LIBRE pages, kept in localStorage.
// The storage is injected so that tests run without a browser; a broken or full storage gives an
// empty list and never throws.
import { fromBase64Url, isValidPageBytes, MAX_GALLERY_PAGES, MAX_TITLE_CHARS, toBase64Url, type GalleryEntry } from '../services/share-codec';

export const GALLERY_STORAGE_KEY = 'neominitel.galerie.v1';

export interface GalleryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** A title cut to MAX_TITLE_CHARS characters, spaces trimmed. */
export function cleanTitle(title: string): string {
  return Array.from(title.trim()).slice(0, MAX_TITLE_CHARS).join('').trim();
}

export function readGallery(storage: GalleryStorage | null): GalleryEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(GALLERY_STORAGE_KEY);
    if (!raw) return [];
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const out: GalleryEntry[] = [];
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const { title, bytes } = item as { title?: unknown; bytes?: unknown };
      if (typeof title !== 'string' || typeof bytes !== 'string') continue;
      const decoded = fromBase64Url(bytes);
      if (!decoded || !isValidPageBytes(decoded)) continue;
      out.push({ title: cleanTitle(title), bytes: decoded });
      if (out.length >= MAX_GALLERY_PAGES) break;
    }
    return out;
  } catch {
    return [];
  }
}

function writeGallery(storage: GalleryStorage | null, list: readonly GalleryEntry[]): boolean {
  if (!storage) return false;
  try {
    storage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(list.map((e) => ({ title: e.title, bytes: toBase64Url(e.bytes) }))));
    return true;
  } catch {
    return false;
  }
}

export type AddResult = { ok: true; list: GalleryEntry[] } | { ok: false; reason: 'full' | 'invalid' | 'storage'; list: GalleryEntry[] };

/** Adds a page at the end of the gallery (at most MAX_GALLERY_PAGES pages). */
export function addToGallery(storage: GalleryStorage | null, title: string, bytes: Uint8Array): AddResult {
  const list = readGallery(storage);
  if (!isValidPageBytes(bytes)) return { ok: false, reason: 'invalid', list };
  if (list.length >= MAX_GALLERY_PAGES) return { ok: false, reason: 'full', list };
  const next = [...list, { title: cleanTitle(title) || `Page ${list.length + 1}`, bytes: bytes.slice() }];
  return writeGallery(storage, next) ? { ok: true, list: next } : { ok: false, reason: 'storage', list };
}

export function removeFromGallery(storage: GalleryStorage | null, index: number): GalleryEntry[] {
  const list = readGallery(storage);
  const next = list.filter((_, i) => i !== index);
  writeGallery(storage, next);
  return readGallery(storage);
}

/** The browser's localStorage, or null when it is not available (private mode, tests). */
export function browserGalleryStorage(): GalleryStorage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}
