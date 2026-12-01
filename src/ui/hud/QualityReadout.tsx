import type { ReactElement } from 'react';
import type { QualityEvent } from '../../modem';
import { useTr } from '../i18n';

export interface QualityReadoutProps {
  quality?: QualityEvent;
  cps: number;
  parityErrors: number;
  framingErrors: number;
}

function formatDb(value: number | undefined): string {
  if (value === undefined || Number.isNaN(value)) {
    return '—';
  }
  if (!Number.isFinite(value)) {
    return value > 0 ? '> 40 dB' : '< -10 dB';
  }
  return `${value.toFixed(1)} dB`;
}

function formatSignedHz(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) {
    return '0 Hz';
  }
  const rounded = Math.round(value);
  return rounded > 0 ? `+${rounded} Hz` : `${rounded} Hz`;
}

/**
 * Numeric readout of M2M4 SNR, Eb/N0, carrier frequency offset, characters/s, and UART errors
 * (Requirements 8.1 & 8.4).
 */
export function QualityReadout({
  quality,
  cps,
  parityErrors,
  framingErrors,
}: QualityReadoutProps): ReactElement {
  const tr = useTr();
  return (
    <div className="nm-hud-stats" role="region" aria-label={tr('Mesures de qualité du signal', 'Signal quality measurements')}>
      <div className="nm-stat-cell">
        <span className="nm-stat-label">SNR (3 kHz)</span>
        <span className="nm-stat-value">{formatDb(quality?.snr3kDb)}</span>
      </div>
      <div className="nm-stat-cell">
        <span className="nm-stat-label">{tr('Eb/N0 reçu', 'Received Eb/N0')}</span>
        <span className="nm-stat-value">{formatDb(quality?.ebN0Db)}</span>
      </div>
      <div className="nm-stat-cell">
        <span className="nm-stat-label">{tr('Décalage fréq.', 'Freq. offset')}</span>
        <span className="nm-stat-value">{formatSignedHz(quality?.offsetHz)}</span>
      </div>
      <div className="nm-stat-cell">
        <span className="nm-stat-label">{tr('Débit reçu', 'Received rate')}</span>
        <span className="nm-stat-value">{tr(`${cps.toFixed(0)} car/s`, `${cps.toFixed(0)} char/s`)}</span>
      </div>
      <div className="nm-stat-cell">
        <span className="nm-stat-label">{tr('Err. parité', 'Parity err.')}</span>
        <span
          className="nm-stat-value"
          data-error={parityErrors > 0 ? 'true' : 'false'}
        >
          {parityErrors}
        </span>
      </div>
      <div className="nm-stat-cell">
        <span className="nm-stat-label">{tr('Err. cadrage', 'Framing err.')}</span>
        <span
          className="nm-stat-value"
          data-error={framingErrors > 0 ? 'true' : 'false'}
        >
          {framingErrors}
        </span>
      </div>
    </div>
  );
}
