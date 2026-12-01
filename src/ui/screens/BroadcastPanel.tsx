import type { ReactElement } from 'react';
import { useTr } from '../i18n';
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
  const tr = useTr();
  return (
    <div
      className="nm-server-bar nm-broadcast-bar"
      role="group"
      aria-label={tr('Mode salle : diffusion en boucle', 'Room mode: looped broadcast')}
    >
      <button type="button" className="nm-btn" aria-pressed={on} onClick={onToggle}>
        {on
          ? tr('Diffusion en boucle : activée', 'Looped broadcast: on')
          : tr('Diffusion en boucle (mode salle)', 'Looped broadcast (room mode)')}
      </button>
      {on && (
        <span className="nm-server-bar-label" aria-live="polite">
          {tr(
            `Passage ${Math.max(1, passes)} · la page repart 1,5 s après la fin`,
            `Pass ${Math.max(1, passes)} · the page restarts 1.5 s after the end`,
          )}
        </span>
      )}
      {on && (
        <div className="nm-broadcast-audience">
          <QrCode
            text={siteUrl}
            label={tr('QR code du site NeoMinitel pour le public', 'QR code of the NeoMinitel site for the audience')}
          />
          {/* Text beside the QR code, so the panel stays short and the terminal fits the window. */}
          <div className="nm-broadcast-text">
            <p className="nm-share-tip">
              {tr(
                "Ouvrez ce lien sur votre téléphone, choisissez Écoute, autorisez le micro et laissez Vote allumé : la page s'améliore à chaque passage.",
                'Open this link on your phone, choose Listen, allow the microphone and leave Vote on: the page gets better on every pass.',
              )}
            </p>
            <p className="nm-share-tip nm-broadcast-url">{siteUrl}</p>
            {/^https?:\/\/(localhost|127\.0\.0\.1)/.test(siteUrl) && (
              <p className="nm-share-tip">
                {tr(
                  "Adresse locale : les téléphones ne peuvent pas l'ouvrir. Utilisez le site publié en HTTPS (le micro l'exige).",
                  'Local address: phones cannot open it. Use the published HTTPS site (the microphone requires it).',
                )}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
