import { useEffect, useRef, type ReactElement } from 'react';
import { CHANNELS } from '../../modem';
import { useTr } from '../i18n';
import type { LineMode } from './ModeBar';

export interface StartScreenProps {
  mode?: Extract<LineMode, 'Seul' | 'Serveur'>;
  onConnect: () => void;
}

/**
 * Zero-friction entry screen seated over the CRT viewport (Requirement 1.1 & 2.3).
 * Invites the user to press *Connexion* with the historical 30 June 2012 switch-off line.
 */
export function StartScreen({
  mode = 'Seul',
  onConnect,
}: StartScreenProps): ReactElement {
  const tr = useTr();
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    buttonRef.current?.focus();
  }, [mode]);

  const isServer = mode === 'Serveur';

  return (
    <div
      className="nm-start-overlay"
      role="region"
      aria-label={tr("Écran d'accueil NeoMinitel", 'NeoMinitel welcome screen')}
    >
      <p className="nm-start-memorial">
        {tr('30 juin 2012 : la France débranche le Minitel.', 'June 30, 2012: France unplugs the Minitel.')}
      </p>
      <p className="nm-start-caption">
        {isServer
          ? tr(
              'Mode Serveur : cet appareil diffuse un signal V.23 pur sur son haut-parleur pour un terminal voisin placé en mode Écoute.',
              'Server mode: this device plays a clean V.23 signal on its speaker for a nearby terminal in Listen mode.',
            )
          : tr(
              `Ici, chaque page voyage à nouveau par le son d’un vrai modem V.23 à ${CHANNELS.forward.baud} bauds.`,
              `Here, every page travels by sound again, through a real V.23 modem at ${CHANNELS.forward.baud} baud.`,
            )}
      </p>
      <div className="nm-start-actions">
        <button
          ref={buttonRef}
          type="button"
          className="nm-btn nm-btn-connexion"
          onClick={onConnect}
        >
          {isServer ? tr('Connexion (Diffuser)', 'Connect (Broadcast)') : tr('Connexion', 'Connect')}
        </button>
        <span className="nm-kbd-hint">{tr('Touche Entrée ou Fin', 'Press Enter or End')}</span>
      </div>
    </div>
  );
}
