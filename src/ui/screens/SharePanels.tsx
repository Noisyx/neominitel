// neominitel-plus requirements 3 and 4: the share panels of the 3615 LIBRE editor (page link with
// QR code, personal gallery, FANTOME challenge).
import { useMemo, useState, type ReactElement } from 'react';
import { CHANNELS, FRAME } from '../../modem';
import { buildChallenge, DEFI_WORD_MAX, HAUNTINGS } from '../../services/defi';
import { encodeDraft, type LibreDraft } from '../../services/libre-editor';

const CHARS_PER_SECOND = CHANNELS.forward.baud / FRAME.bitsPerFrame;
import { encodeShareLink, MAX_GALLERY_PAGES, MAX_HINT_CHARS, MAX_TITLE_CHARS, type SharedChallenge, type SharePayload } from '../../services/share-codec';
import { addToGallery, browserGalleryStorage, readGallery, removeFromGallery, type GalleryStorage } from '../gallery-store';
import { QrCode } from '../qr/QrCode';

/** The page URL without its fragment (base of every share link). */
export function defaultShareBase(): string {
  return typeof window !== 'undefined' ? window.location.href.split('#')[0] : '';
}

/** 16 random bytes as 32 hex digits, and a random u32 seed (Web Crypto, with a Math.random fallback). */
export function randomSaltAndSeed(): { salt: string; seed: number } {
  const bytes = new Uint8Array(20);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  const salt = Array.from(bytes.subarray(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
  const seed = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
  return { salt, seed };
}

async function copy(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

interface LinkResultProps {
  url: string;
  label: string;
}

/** A share link with its QR code. */
export function LinkResult({ url, label }: LinkResultProps): ReactElement {
  return (
    <div className="nm-share-result">
      <input type="text" readOnly className="nm-libre-link" value={url} aria-label={label} />
      <span className="nm-share-tip">{`${url.length} caractères`}</span>
      <QrCode text={url} label={`QR code : ${label}`} />
    </div>
  );
}

async function linkFor(base: string, p: SharePayload): Promise<string> {
  return `${base}#${await encodeShareLink(p)}`;
}

export interface GalleryPanelProps {
  bytes: Uint8Array | null;
  shareBaseUrl?: string;
  /** Injected in tests; the browser localStorage otherwise. */
  storage?: GalleryStorage | null;
}

/** "Ma galerie": up to 9 pages kept in this browser, shared as one link (3615 GALERIE). */
export function GalleryPanel({ bytes, shareBaseUrl, storage }: GalleryPanelProps): ReactElement {
  const store = storage === undefined ? browserGalleryStorage() : storage;
  const [list, setList] = useState(() => readGallery(store));
  const [title, setTitle] = useState('');
  const [galleryTitle, setGalleryTitle] = useState('Ma galerie 3615');
  const [url, setUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function add(): void {
    if (!bytes) return;
    const res = addToGallery(store, title, bytes);
    setList(res.list);
    setUrl(null);
    if (res.ok) {
      setTitle('');
      setNotice(`Page ajoutée (${res.list.length}/${MAX_GALLERY_PAGES}).`);
    } else {
      setNotice(
        res.reason === 'full'
          ? `Galerie pleine : ${MAX_GALLERY_PAGES} pages au plus.`
          : res.reason === 'storage'
            ? 'Ce navigateur ne peut pas garder la galerie (stockage local indisponible).'
            : 'Page invalide.',
      );
    }
  }

  async function share(): Promise<void> {
    if (list.length === 0) return;
    const link = await linkFor(shareBaseUrl ?? defaultShareBase(), { kind: 'gallery', title: galleryTitle.slice(0, MAX_TITLE_CHARS), pages: list });
    setUrl(link);
    setNotice((await copy(link)) ? 'Lien de la galerie copié : vos amis ouvrent 3615 GALERIE.' : 'Copiez le lien ci-dessous.');
  }

  return (
    <fieldset className="nm-libre-lines nm-share-panel">
      <legend>{`Ma galerie (${list.length}/${MAX_GALLERY_PAGES} pages, gardées dans ce navigateur)`}</legend>
      <div className="nm-libre-row">
        <input type="text" maxLength={MAX_TITLE_CHARS} value={title} placeholder="Titre de la page" aria-label="Titre de la page dans la galerie" onChange={(e) => setTitle(e.target.value)} />
        <button type="button" className="nm-btn" disabled={!bytes || list.length >= MAX_GALLERY_PAGES} onClick={add}>
          Ajouter à ma galerie
        </button>
      </div>
      {list.length > 0 && (
        <ol className="nm-share-list">
          {list.map((e, i) => (
            <li key={`${i}-${e.title}`}>
              <span>{`${e.title} · ${e.bytes.length} octets`}</span>{' '}
              <button
                type="button"
                className="nm-btn"
                onClick={() => {
                  setList(removeFromGallery(store, i));
                  setUrl(null);
                }}
              >
                Retirer
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="nm-libre-row">
        <input type="text" maxLength={MAX_TITLE_CHARS} value={galleryTitle} aria-label="Titre de la galerie" onChange={(e) => setGalleryTitle(e.target.value)} />
        <button type="button" className="nm-btn" disabled={list.length === 0} onClick={() => void share()}>
          Partager ma galerie
        </button>
      </div>
      {url && <LinkResult url={url} label="Lien de la galerie" />}
      {notice && (
        <p className="nm-vote-note" role="status">
          {notice}
        </p>
      )}
    </fieldset>
  );
}

export interface ChallengePanelProps {
  draft: LibreDraft;
  shareBaseUrl?: string;
  /** Opens 3615 DEFI on the challenge, on this device. */
  onTry?: (c: SharedChallenge) => void;
}

/** "Créer un défi FANTOME": a secret word on the page, haunted by a FANTOME level damage. */
export function ChallengePanel({ draft, shareBaseUrl, onTry }: ChallengePanelProps): ReactElement {
  const [title, setTitle] = useState('Mon défi hanté');
  const [word, setWord] = useState('');
  const [hint, setHint] = useState('');
  const [row, setRow] = useState(22);
  const [haunting, setHaunting] = useState(1);
  const [challenge, setChallenge] = useState<SharedChallenge | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pageBytes = useMemo(() => encodeDraft(draft)?.length ?? 0, [draft]);

  function make(): SharedChallenge | null {
    const { salt, seed } = randomSaltAndSeed();
    const res = buildChallenge({ title, word, hint, codeRow: row, haunting, draft, salt, seed });
    if (!res.ok) {
      setNotice(res.message);
      return null;
    }
    setChallenge(res.challenge);
    return res.challenge;
  }

  async function share(): Promise<void> {
    const c = challenge ?? make();
    if (!c) return;
    const link = await linkFor(shareBaseUrl ?? defaultShareBase(), c);
    setUrl(link);
    setNotice(
      (await copy(link))
        ? 'Lien du défi copié. Honnêtement : un petit malin peut lire le mot dans le lien, ce n est pas un coffre-fort.'
        : 'Copiez le lien ci-dessous.',
    );
  }

  function edit(): void {
    setChallenge(null);
    setUrl(null);
  }

  return (
    <fieldset className="nm-libre-lines nm-share-panel">
      <legend>Créer un défi FANTOME</legend>
      <div className="nm-libre-row">
        <input type="text" maxLength={MAX_TITLE_CHARS} value={title} aria-label="Titre du défi" onChange={(e) => { setTitle(e.target.value); edit(); }} />
        <input type="text" maxLength={DEFI_WORD_MAX} value={word} placeholder="Mot secret" aria-label="Mot secret (3 à 16 caractères)" onChange={(e) => { setWord(e.target.value); edit(); }} />
        <label>
          Rangée{' '}
          <input type="number" min={1} max={24} value={row} onChange={(e) => { setRow(Number(e.target.value)); edit(); }} />
        </label>
      </div>
      <div className="nm-libre-row">
        <select value={haunting} aria-label="Hantise" onChange={(e) => { setHaunting(Number(e.target.value)); edit(); }}>
          {HAUNTINGS.map((h, i) => (
            <option key={h.id} value={i}>{`${h.name} (${h.level})`}</option>
          ))}
        </select>
        <input type="text" maxLength={MAX_HINT_CHARS} value={hint} placeholder="Indice pour votre ami" aria-label="Indice (120 caractères au plus)" onChange={(e) => { setHint(e.target.value); edit(); }} />
      </div>
      <p className="nm-share-tip">
        {HAUNTINGS[haunting]?.id === 'retour'
          ? 'Voix du retour : seuls le titre et la clef partent, à 75 bauds dans le grave.'
          : `La clef s'écrit en jaune sur la rangée ${row} de votre dessin.`}
      </p>
      {HAUNTINGS[haunting]?.id === 'murmure' && (
        <p className="nm-share-tip">
          {`Murmure : la page passe 7 fois et le fantôme souffle de fausses lettres, jamais les mêmes. Durée : environ ${Math.round(7 * (pageBytes / CHARS_PER_SECOND + 0.8))} s (une page légère passe plus vite).`}
        </p>
      )}
      <div className="nm-libre-row">
        <button
          type="button"
          className="nm-btn"
          disabled={!onTry}
          onClick={() => {
            const c = challenge ?? make();
            if (c && onTry) onTry(c);
          }}
        >
          Essayer mon défi
        </button>
        <button type="button" className="nm-btn" onClick={() => void share()}>
          Partager le défi
        </button>
      </div>
      {url && <LinkResult url={url} label="Lien du défi" />}
      {notice && (
        <p className="nm-vote-note" role="status">
          {notice}
        </p>
      )}
    </fieldset>
  );
}
