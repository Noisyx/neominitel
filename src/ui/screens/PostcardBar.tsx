import type { ReactElement } from 'react';
import { useTr } from '../i18n';

/** A postcard file ready to share (neominitel-plus requirement 1). */
export interface PostcardFile {
  readonly pageId: string;
  /** Page bytes the file was made from (a LIBRE page keeps its id when edited). */
  readonly bytes: Uint8Array;
  readonly fileName: string;
  readonly blob: Blob;
}

export interface PostcardBarProps {
  /** Bytes of the page on screen. */
  pageBytes: Uint8Array;
  /** The prepared file (shown only when it was made from `pageBytes`). */
  postcard: PostcardFile | null;
  preparing: boolean;
  /** True when the browser can share files (navigator.canShare). */
  canShareFiles: boolean;
  onPrepare: () => void;
  onShare: () => void;
  onDownload: () => void;
}

/** File name of the postcard of a page: `neominitel-<page id>.wav`, `/` replaced by `-`. */
export function postcardFileName(pageId: string): string {
  const safe = pageId.replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return `neominitel-${safe || 'page'}.wav`;
}

/** Whether `navigator.share` accepts a WAV file here (mobile browsers, some desktops). */
export function browserCanShareFiles(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function' || typeof File === 'undefined') {
    return false;
  }
  try {
    return navigator.canShare({ files: [new File([new Uint8Array(44)], 'test.wav', { type: 'audio/wav' })] });
  } catch {
    return false;
  }
}

/**
 * "Carte postale sonore": prepares the page as a 16 kHz WAV (worker), then offers to share it
 * (second click, Safari needs a fresh user gesture) or to download it.
 */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function PostcardBar({ pageBytes, postcard, preparing, canShareFiles, onPrepare, onShare, onDownload }: PostcardBarProps): ReactElement {
  const tr = useTr();
  const ready = postcard !== null && sameBytes(postcard.bytes, pageBytes);
  return (
    <div
      className="nm-wav-bar nm-postcard-bar"
      role="group"
      aria-label={tr('Carte postale sonore', 'Sound postcard')}
    >
      <span className="nm-server-bar-label">
        {ready
          ? tr(
              `Carte postale prête (${Math.max(1, Math.round(postcard.blob.size / 1024))} ko) :`,
              `Postcard ready (${Math.max(1, Math.round(postcard.blob.size / 1024))} KB):`,
            )
          : tr(
              'Carte postale sonore : envoyez cette page en fichier audio.',
              'Sound postcard: send this page as an audio file.',
            )}
      </span>
      <div className="nm-wav-links">
        {!ready && (
          <button type="button" className="nm-btn" disabled={preparing} onClick={onPrepare}>
            {preparing ? tr('Préparation…', 'Preparing…') : tr('Préparer la carte postale', 'Prepare the postcard')}
          </button>
        )}
        {ready && canShareFiles && (
          <button type="button" className="nm-btn nm-btn-connexion" onClick={onShare}>
            {tr('Partager', 'Share')}
          </button>
        )}
        {ready && (
          <button type="button" className="nm-btn" onClick={onDownload}>
            {tr('Télécharger le .wav', 'Download the .wav')}
          </button>
        )}
      </div>
      {ready && (
        <span className="nm-postcard-tip">
          {tr(
            "Envoyez-la comme document (fichier), pas comme message vocal : la compression des messages vocaux abîme le signal. Votre ami l'ouvre en mode Fichier, ou la fait jouer près d'un appareil en mode Écoute.",
            'Send it as a document (file), not as a voice message: voice message compression damages the signal. Your friend opens it in File mode, or plays it near a device in Listen mode.',
          )}
        </span>
      )}
    </div>
  );
}
