import type { ReactElement } from 'react';
import { useTr } from '../i18n';

export type LineMode = 'Seul' | 'Ecoute' | 'Serveur' | 'Fichier';

interface ModeOption {
  id: LineMode;
  label: string;
  description: string;
}

export const LINE_MODE_OPTIONS: readonly ModeOption[] = [
  {
    id: 'Seul',
    label: 'Seul',
    description: 'Un seul appareil, ligne V.23 simulée',
  },
  {
    id: 'Ecoute',
    label: 'Écoute',
    description: 'Réception en direct par le microphone',
  },
  {
    id: 'Serveur',
    label: 'Serveur',
    description: 'Émission propre sur le haut-parleur',
  },
  {
    id: 'Fichier',
    label: 'Fichier',
    description: 'Décodage d’un enregistrement audio',
  },
] as const;

/** English label and description of each mode (the ids and the French options stay as they are). */
const MODE_EN: Record<LineMode, { label: string; description: string }> = {
  Seul: { label: 'Solo', description: 'One device, simulated V.23 line' },
  Ecoute: { label: 'Listen', description: 'Live reception through the microphone' },
  Serveur: { label: 'Server', description: 'Clean transmission on the speaker' },
  Fichier: { label: 'File', description: 'Decode an audio recording' },
};

export interface ModeBarProps {
  mode: LineMode;
  onSelectMode: (mode: LineMode) => void;
}

/**
 * Mode selector bar allowing live switching between `Seul`, `Écoute`, `Serveur` and `Fichier`
 * without reloading the page (Requirement 2.5).
 */
export function ModeBar({ mode, onSelectMode }: ModeBarProps): ReactElement {
  const tr = useTr();
  return (
    <nav className="nm-modebar" aria-label={tr('Mode de ligne téléphonique', 'Phone line mode')}>
      {LINE_MODE_OPTIONS.map((opt) => {
        const active = opt.id === mode;
        return (
          <button
            key={opt.id}
            type="button"
            className="nm-mode-btn"
            aria-pressed={active}
            title={tr(opt.description, MODE_EN[opt.id].description)}
            onClick={() => {
              if (opt.id !== mode) {
                onSelectMode(opt.id);
              }
            }}
          >
            {tr(opt.label, MODE_EN[opt.id].label)}
          </button>
        );
      })}
    </nav>
  );
}
