import type { ReactElement } from 'react';
import { CHANNELS } from '../../modem';
import { useTr } from '../i18n';

export type MicState = 'off' | 'asking' | 'on' | 'denied';

export interface MicPermissionProps {
  micState: Exclude<MicState, 'on'>;
  errorMessage?: string;
  onRequestMic: () => void;
  onFallbackSeul: () => void;
}

/**
 * Microphone onboarding and permission-recovery overlay for `Écoute` mode (Requirement 10.1).
 */
export function MicPermission({
  micState,
  errorMessage,
  onRequestMic,
  onFallbackSeul,
}: MicPermissionProps): ReactElement {
  const tr = useTr();
  if (micState === 'asking') {
    return (
      <div className="nm-start-overlay" role="status" aria-live="polite">
        <p className="nm-start-memorial">
          {tr('Autorisation du microphone en attente', 'Waiting for microphone permission')}
        </p>
        <p className="nm-start-caption">
          {tr(
            'Acceptez la demande du navigateur pour écouter les tonalités V.23 en direct. Aucun son ne quitte votre appareil.',
            'Accept the browser prompt to listen to the V.23 tones live. No sound leaves your device.',
          )}
        </p>
      </div>
    );
  }

  if (micState === 'denied') {
    return (
      <div
        className="nm-start-overlay"
        role="alert"
        aria-label={tr('Accès au microphone refusé', 'Microphone access denied')}
      >
        <p className="nm-start-memorial">
          {errorMessage ?? tr('Accès au microphone refusé', 'Microphone access denied')}
        </p>
        <p className="nm-start-caption">
          {tr(
            "Pour activer l'écoute acoustique : cliquez sur l'icône de cadenas ou de microphone dans la barre d'adresse (Chrome, Safari ou Firefox), autorisez le microphone pour ce site (servi en HTTPS ou localhost), puis réessayez.",
            'To enable acoustic listening: click the padlock or microphone icon in the address bar (Chrome, Safari or Firefox), allow the microphone for this site (served over HTTPS or localhost), then try again.',
          )}
        </p>
        <div className="nm-permission-actions">
          <button
            type="button"
            className="nm-btn nm-btn-connexion"
            onClick={onFallbackSeul}
          >
            {tr('Passer en mode Seul', 'Switch to Solo mode')}
          </button>
          <button
            type="button"
            className="nm-btn"
            onClick={onRequestMic}
          >
            {tr('Réessayer le microphone', 'Try the microphone again')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="nm-start-overlay"
      role="region"
      aria-label={tr('Activation du mode Écoute', 'Turning on Listen mode')}
    >
      <p className="nm-start-memorial">
        {tr(
          `Mode Écoute acoustique (${CHANNELS.forward.baud} bauds)`,
          `Acoustic Listen mode (${CHANNELS.forward.baud} baud)`,
        )}
      </p>
      <p className="nm-start-caption">
        {tr(
          'Ce terminal écoute le microphone brut et décode en direct les pages jouées par un autre appareil en mode Serveur.',
          'This terminal listens to the raw microphone and decodes live the pages played by another device in Server mode.',
        )}
      </p>
      <div className="nm-permission-actions">
        <button
          type="button"
          className="nm-btn nm-btn-connexion"
          onClick={onRequestMic}
        >
          {tr('Activer le microphone', 'Turn on the microphone')}
        </button>
        <button
          type="button"
          className="nm-btn"
          onClick={onFallbackSeul}
        >
          {tr('Mode Seul', 'Solo mode')}
        </button>
      </div>
    </div>
  );
}
