import type { ReactElement } from 'react';
import { DEFAULT_SIM_PARAMS, type SimParams } from '../../workers/protocol';
import { useTr } from '../i18n';

export interface SimControlsProps {
  sim: SimParams;
  canReplay: boolean;
  disabled?: boolean;
  onChangeSim: (next: SimParams) => void;
  onReplaySeeded: () => void;
}

const DEFAULT_NOISE_DB = 14;

function formatSigned(val: number, unit: string, decimals = 0): string {
  const fixed = val.toFixed(decimals);
  return val > 0 ? `+${fixed} ${unit}` : `${fixed} ${unit}`;
}

/**
 * Interactive line simulator controls for `Seul` mode: Eb/N0 (0..30 dB + "Propre"),
 * carrier frequency offset (-500..+500 Hz), bit-clock offset (-3%..+3%), 50 Hz mains hum,
 * Poisson noise bursts, and deterministic RNG seed replay (Requirements 3.1–3.3).
 */
export function SimControls({
  sim,
  canReplay,
  disabled = false,
  onChangeSim,
  onReplaySeeded,
}: SimControlsProps): ReactElement {
  const tr = useTr();
  const isCleanNoise = sim.ebN0Db === null;
  const sliderEbN0 = sim.ebN0Db ?? DEFAULT_NOISE_DB;

  const handleResetClean = (): void => {
    onChangeSim({
      ...DEFAULT_SIM_PARAMS,
      seed: sim.seed,
    });
  };

  const handleToggleNoiseClean = (): void => {
    onChangeSim({
      ...sim,
      ebN0Db: isCleanNoise ? DEFAULT_NOISE_DB : null,
    });
  };

  return (
    <section
      className="nm-sim-panel"
      data-disabled={disabled ? 'true' : 'false'}
      aria-label={tr('Simulateur de ligne téléphonique', 'Phone line simulator')}
    >
      <div className="nm-sim-header">
        <span className="nm-sim-title">
          {disabled
            ? tr(
                'Simulateur suspendu (transmission hantée FANTOME ou DEFI en lecture)',
                'Simulator paused (haunted FANTOME or DEFI transmission playing)',
              )
            : tr('Simulateur de ligne (mode Seul)', 'Line simulator (Solo mode)')}
        </span>
        <div className="nm-sim-actions">
          <button
            type="button"
            className="nm-hud-mini-btn"
            disabled={disabled}
            onClick={handleResetClean}
          >
            {tr('Ligne propre', 'Clean line')}
          </button>
          <button
            type="button"
            className="nm-hud-mini-btn"
            disabled={disabled || !canReplay}
            onClick={onReplaySeeded}
          >
            {tr('Rejouer la graine', 'Replay the seed')}
          </button>
        </div>
      </div>

      <fieldset className="nm-sim-fieldset" disabled={disabled}>

      <div className="nm-sim-sliders">
        {/* Eb/N0: 0..30 dB + clean */}
        <div className="nm-sim-row">
          <div className="nm-sim-row-top">
            <label htmlFor="nm-sim-ebn0" className="nm-sim-label">
              {tr('Rapport Eb/N0', 'Eb/N0 ratio')}
            </label>
            <div className="nm-sim-readout-group">
              <span className="nm-sim-value">
                {isCleanNoise ? tr('Propre', 'Clean') : `${sim.ebN0Db?.toFixed(1)} dB`}
              </span>
              <button
                type="button"
                className="nm-hud-mini-btn"
                aria-pressed={!isCleanNoise}
                onClick={handleToggleNoiseClean}
              >
                {isCleanNoise ? tr('Activer bruit', 'Add noise') : tr('Propre', 'Clean')}
              </button>
            </div>
          </div>
          <input
            id="nm-sim-ebn0"
            type="range"
            className="nm-sim-range"
            min={0}
            max={30}
            step={0.5}
            value={sliderEbN0}
            aria-valuetext={
              isCleanNoise ? tr('Ligne propre', 'Clean line') : `${sliderEbN0.toFixed(1)} dB`
            }
            onChange={(e) =>
              onChangeSim({
                ...sim,
                ebN0Db: Number(e.target.value),
              })
            }
          />
        </div>

        {/* Frequency offset: -500..+500 Hz */}
        <div className="nm-sim-row">
          <div className="nm-sim-row-top">
            <label htmlFor="nm-sim-offset" className="nm-sim-label">
              {tr('Décalage de fréquence', 'Frequency offset')}
            </label>
            <div className="nm-sim-readout-group">
              <span className="nm-sim-value">
                {formatSigned(sim.offsetHz, 'Hz', 0)}
              </span>
              {sim.offsetHz !== 0 && (
                <button
                  type="button"
                  className="nm-hud-mini-btn"
                  onClick={() => onChangeSim({ ...sim, offsetHz: 0 })}
                >
                  0 Hz
                </button>
              )}
            </div>
          </div>
          <input
            id="nm-sim-offset"
            type="range"
            className="nm-sim-range"
            min={-500}
            max={500}
            step={10}
            value={sim.offsetHz}
            onChange={(e) =>
              onChangeSim({
                ...sim,
                offsetHz: Number(e.target.value),
              })
            }
          />
        </div>

        {/* Clock offset: -3%..+3% */}
        <div className="nm-sim-row">
          <div className="nm-sim-row-top">
            <label htmlFor="nm-sim-clock" className="nm-sim-label">
              {tr("Décalage d'horloge", 'Clock offset')}
            </label>
            <div className="nm-sim-readout-group">
              <span className="nm-sim-value">
                {formatSigned(sim.clockPct, '%', 1)}
              </span>
              {sim.clockPct !== 0 && (
                <button
                  type="button"
                  className="nm-hud-mini-btn"
                  onClick={() => onChangeSim({ ...sim, clockPct: 0 })}
                >
                  {tr('0 %', '0%')}
                </button>
              )}
            </div>
          </div>
          <input
            id="nm-sim-clock"
            type="range"
            className="nm-sim-range"
            min={-3}
            max={3}
            step={0.1}
            value={sim.clockPct}
            onChange={(e) =>
              onChangeSim({
                ...sim,
                clockPct: Number(e.target.value),
              })
            }
          />
        </div>
      </div>

      <div className="nm-sim-footer">
        <div className="nm-sim-toggles" role="group" aria-label={tr('Perturbations additionnelles', 'Additional disturbances')}>
          <button
            type="button"
            className="nm-btn nm-sim-chip"
            aria-pressed={sim.hum}
            onClick={() => onChangeSim({ ...sim, hum: !sim.hum })}
          >
            {tr('Ronflette 50 Hz', '50 Hz mains hum')}
          </button>
          <button
            type="button"
            className="nm-btn nm-sim-chip"
            aria-pressed={sim.bursts}
            onClick={() => onChangeSim({ ...sim, bursts: !sim.bursts })}
          >
            {tr('Salves parasites', 'Noise bursts')}
          </button>
        </div>

        <label className="nm-sim-seed">
          <span>{tr('Graine :', 'Seed:')}</span>
          <input
            type="number"
            className="nm-sim-seed-input"
            aria-label={tr('Graine aléatoire du simulateur', 'Simulator random seed')}
            value={sim.seed}
            onChange={(e) => {
              const parsed = Number.parseInt(e.target.value, 10);
              onChangeSim({
                ...sim,
                seed: Number.isFinite(parsed) ? parsed >>> 0 : 0,
              });
            }}
          />
        </label>
      </div>
      </fieldset>
    </section>
  );
}
