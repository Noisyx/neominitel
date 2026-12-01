// neominitel-plus requirements 3 and 4: the share panels of the 3615 LIBRE editor (page link with
// QR code, personal gallery, FANTOME challenge).
import { useMemo, useState, type ReactElement } from 'react';
import { CHANNELS, FRAME } from '../../modem';
import { buildChallenge, DEFI_WORD_MAX, hauntingText, HAUNTINGS } from '../../services/defi';
import { encodeDraft, type LibreDraft } from '../../services/libre-editor';

const CHARS_PER_SECOND = CHANNELS.forward.baud / FRAME.bitsPerFrame;
import { encodeShareLink, MAX_GALLERY_PAGES, MAX_HINT_CHARS, MAX_TITLE_CHARS, type SharedChallenge, type SharePayload } from '../../services/share-codec';
import { addToGallery, browserGalleryStorage, readGallery, removeFromGallery, type GalleryStorage } from '../gallery-store';
import { useLang, useTr } from '../i18n';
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
  const tr = useTr();
  return (
    <div className="nm-share-result">
      <input type="text" readOnly className="nm-libre-link" value={url} aria-label={label} />
      <span className="nm-share-tip">{tr(`${url.length} caractères`, `${url.length} characters`)}</span>
      <QrCode text={url} label={tr(`QR code : ${label}`, `QR code: ${label}`)} />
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
  const tr = useTr();
  const store = storage === undefined ? browserGalleryStorage() : storage;
  const [list, setList] = useState(() => readGallery(store));
  const [title, setTitle] = useState('');
  const [galleryTitle, setGalleryTitle] = useState(() => tr('Ma galerie 3615', 'My 3615 gallery'));
  const [url, setUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function add(): void {
    if (!bytes) return;
    const res = addToGallery(store, title, bytes);
    setList(res.list);
    setUrl(null);
    if (res.ok) {
      setTitle('');
      setNotice(tr(`Page ajoutée (${res.list.length}/${MAX_GALLERY_PAGES}).`, `Page added (${res.list.length}/${MAX_GALLERY_PAGES}).`));
    } else {
      setNotice(
        res.reason === 'full'
          ? tr(`Galerie pleine : ${MAX_GALLERY_PAGES} pages au plus.`, `Gallery full: ${MAX_GALLERY_PAGES} pages at most.`)
          : res.reason === 'storage'
            ? tr(
                'Ce navigateur ne peut pas garder la galerie (stockage local indisponible).',
                'This browser cannot keep the gallery (local storage unavailable).',
              )
            : tr('Page invalide.', 'Invalid page.'),
      );
    }
  }

  async function share(): Promise<void> {
    if (list.length === 0) return;
    const link = await linkFor(shareBaseUrl ?? defaultShareBase(), { kind: 'gallery', title: galleryTitle.slice(0, MAX_TITLE_CHARS), pages: list });
    setUrl(link);
    setNotice(
      (await copy(link))
        ? tr('Lien de la galerie copié : vos amis ouvrent 3615 GALERIE.', 'Gallery link copied: your friends open 3615 GALLERY.')
        : tr('Copiez le lien ci-dessous.', 'Copy the link below.'),
    );
  }

  return (
    <fieldset className="nm-libre-lines nm-share-panel">
      <legend>
        {tr(
          `Ma galerie (${list.length}/${MAX_GALLERY_PAGES} pages, gardées dans ce navigateur)`,
          `My gallery (${list.length}/${MAX_GALLERY_PAGES} pages, kept in this browser)`,
        )}
      </legend>
      <div className="nm-libre-row">
        <input
          type="text"
          maxLength={MAX_TITLE_CHARS}
          value={title}
          placeholder={tr('Titre de la page', 'Page title')}
          aria-label={tr('Titre de la page dans la galerie', 'Page title in the gallery')}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="button" className="nm-btn" disabled={!bytes || list.length >= MAX_GALLERY_PAGES} onClick={add}>
          {tr('Ajouter à ma galerie', 'Add to my gallery')}
        </button>
      </div>
      {list.length > 0 && (
        <ol className="nm-share-list">
          {list.map((e, i) => (
            <li key={`${i}-${e.title}`}>
              <span>{tr(`${e.title} · ${e.bytes.length} octets`, `${e.title} · ${e.bytes.length} bytes`)}</span>{' '}
              <button
                type="button"
                className="nm-btn"
                onClick={() => {
                  setList(removeFromGallery(store, i));
                  setUrl(null);
                }}
              >
                {tr('Retirer', 'Remove')}
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="nm-libre-row">
        <input type="text" maxLength={MAX_TITLE_CHARS} value={galleryTitle} aria-label={tr('Titre de la galerie', 'Gallery title')} onChange={(e) => setGalleryTitle(e.target.value)} />
        <button type="button" className="nm-btn" disabled={list.length === 0} onClick={() => void share()}>
          {tr('Partager ma galerie', 'Share my gallery')}
        </button>
      </div>
      {url && <LinkResult url={url} label={tr('Lien de la galerie', 'Gallery link')} />}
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
  const tr = useTr();
  const lang = useLang();
  const [title, setTitle] = useState(() => tr('Mon défi hanté', 'My haunted challenge'));
  const [word, setWord] = useState('');
  const [hint, setHint] = useState('');
  const [row, setRow] = useState(22);
  const [haunting, setHaunting] = useState(1);
  const [challenge, setChallenge] = useState<SharedChallenge | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pageBytes = useMemo(() => encodeDraft(draft, lang)?.length ?? 0, [draft, lang]);

  function make(): SharedChallenge | null {
    const { salt, seed } = randomSaltAndSeed();
    const res = buildChallenge({ title, word, hint, codeRow: row, haunting, draft, salt, seed, lang });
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
        ? tr(
            'Lien du défi copié. Honnêtement : un petit malin peut lire le mot dans le lien, ce n est pas un coffre-fort.',
            'Challenge link copied. Honestly: a clever player can read the word in the link, it is not a vault.',
          )
        : tr('Copiez le lien ci-dessous.', 'Copy the link below.'),
    );
  }

  function edit(): void {
    setChallenge(null);
    setUrl(null);
  }

  return (
    <fieldset className="nm-libre-lines nm-share-panel">
      <legend>{tr('Créer un défi FANTOME', 'Create a GHOST challenge')}</legend>
      <div className="nm-libre-row">
        <input type="text" maxLength={MAX_TITLE_CHARS} value={title} aria-label={tr('Titre du défi', 'Challenge title')} onChange={(e) => { setTitle(e.target.value); edit(); }} />
        <input
          type="text"
          maxLength={DEFI_WORD_MAX}
          value={word}
          placeholder={tr('Mot secret', 'Secret word')}
          aria-label={tr('Mot secret (3 à 16 caractères)', 'Secret word (3 to 16 characters)')}
          onChange={(e) => { setWord(e.target.value); edit(); }}
        />
        <label>
          {tr('Rangée', 'Row')}{' '}
          <input type="number" min={1} max={24} value={row} onChange={(e) => { setRow(Number(e.target.value)); edit(); }} />
        </label>
      </div>
      <div className="nm-libre-row">
        <select value={haunting} aria-label={tr('Hantise', 'Haunting')} onChange={(e) => { setHaunting(Number(e.target.value)); edit(); }}>
          {HAUNTINGS.map((h, i) => (
            <option key={h.id} value={i}>{`${hauntingText(h, lang).name} (${h.level})`}</option>
          ))}
        </select>
        <input
          type="text"
          maxLength={MAX_HINT_CHARS}
          value={hint}
          placeholder={tr('Indice pour votre ami', 'Hint for your friend')}
          aria-label={tr('Indice (120 caractères au plus)', 'Hint (120 characters at most)')}
          onChange={(e) => { setHint(e.target.value); edit(); }}
        />
      </div>
      <p className="nm-share-tip">
        {HAUNTINGS[haunting]?.id === 'retour'
          ? tr(
              'Voix du retour : seuls le titre et la clef partent, à 75 bauds dans le grave.',
              'Return voice: only the title and the key are sent, at 75 baud in the low register.',
            )
          : tr(
              `La clef s'écrit en jaune sur la rangée ${row} de votre dessin.`,
              `The key is written in yellow on row ${row} of your drawing.`,
            )}
      </p>
      {HAUNTINGS[haunting]?.id === 'murmure' && (
        <p className="nm-share-tip">
          {tr(
            `Murmure : la page passe 7 fois et le fantôme souffle de fausses lettres, jamais les mêmes. Durée : environ ${Math.round(7 * (pageBytes / CHARS_PER_SECOND + 0.8))} s (une page légère passe plus vite).`,
            `Whisper: the page plays 7 times and the ghost whispers false letters, never the same ones. Duration: about ${Math.round(7 * (pageBytes / CHARS_PER_SECOND + 0.8))} s (a light page plays faster).`,
          )}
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
          {tr('Essayer mon défi', 'Try my challenge')}
        </button>
        <button type="button" className="nm-btn" onClick={() => void share()}>
          {tr('Partager le défi', 'Share the challenge')}
        </button>
      </div>
      {url && <LinkResult url={url} label={tr('Lien du défi', 'Challenge link')} />}
      {notice && (
        <p className="nm-vote-note" role="status">
          {notice}
        </p>
      )}
    </fieldset>
  );
}
