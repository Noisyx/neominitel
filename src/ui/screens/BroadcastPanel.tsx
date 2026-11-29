import type { ReactElement } from 'react';
import { QrCode } from '../qr/QrCode';

export interface BroadcastPanelProps {
  on: boolean;
  passes: number;
  /** Address of the site without fragment, for the audience QR code. */
  siteUrl: string;
  onToggle: () => void;
}

/** The site address without fragment or query (the QR code must not carry a shared page). */
export function siteAddress(href: string): string {
  try {
    const u = new URL(href);
    return `${u.origin}${u.pathname}`;
  } catch {
    return href.split('#')[0].split('?')[0];
  }
}

/**
 * "Mode salle" (neominitel-plus requirement 2): Serveur mode replays the page in a loop so a whole
 * room can receive it by microphone; the QR code brings the audience to the site.
 */
export function BroadcastPanel({ on, passes, siteUrl, onToggle }: BroadcastPanelProps): ReactElement {
  return (
    <div className="nm-server-bar nm-broadcast-bar" role="group" aria-label="Mode salle : diffusion en boucle">
      <button type="button" className="nm-btn" aria-pressed={on} onClick={onToggle}>
        {on ? 'Diffusion en boucle : activée' : 'Diffusion en boucle (mode salle)'}
      </button>
      {on && (
        <span className="nm-server-bar-label" aria-live="polite">
          {`Passage ${Math.max(1, passes)} · la page repart 1,5 s après la fin`}
        </span>
      )}
      {on && (
        <div className="nm-broadcast-audience">
          <QrCode text={siteUrl} label="QR code du site NeoMinitel pour le public" />
          {/* Text beside the QR code, so the panel stays short and the terminal fits the window. */}
          <div className="nm-broadcast-text">
            <p className="nm-share-tip">
              Ouvrez ce lien sur votre téléphone, choisissez Écoute, autorisez le micro et laissez Vote
              allumé : la page s&apos;améliore à chaque passage.
            </p>
            <p className="nm-share-tip nm-broadcast-url">{siteUrl}</p>
            {/^https?:\/\/(localhost|127\.0\.0\.1)/.test(siteUrl) && (
              <p className="nm-share-tip">
                Adresse locale : les téléphones ne peuvent pas l&apos;ouvrir. Utilisez le site publié en HTTPS
                (le micro l&apos;exige).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
