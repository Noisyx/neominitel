import type { ReactElement } from 'react';
import { useTr } from '../i18n';
import type { VoteProgressionReport } from './voteMetrics';

export interface VoteCerPanelProps {
  progression: VoteProgressionReport | null;
  canAutoRepeat: boolean;
  autoRepeating: boolean;
  onRunSevenReceptions?: () => void;
}

function formatPct(rate: number | null, en = false): string {
  if (rate === null) return '—';
  if (en) {
    if (rate === 0) return '0.00%';
    if (rate < 0.0001) return '< 0.01%';
    return `${(rate * 100).toFixed(2)}%`;
  }
  if (rate === 0) return '0,00 %';
  if (rate < 0.0001) return '< 0,01 %';
  return `${(rate * 100).toFixed(2).replace('.', ',')} %`;
}

/**
 * Displays measured cell error rate (CER) after 1, 3, 5 and 7 receptions side by side with
 * the erasure (`p^N`) and plain-majority (`sum C(N,k) q^k (1-q)^(N-k)`) formulas from
 * `videotex/design.md` (Requirement 6.4 & 8.4).
 */
export function VoteCerPanel({
  progression,
  canAutoRepeat,
  autoRepeating,
  onRunSevenReceptions,
}: VoteCerPanelProps): ReactElement {
  const tr = useTr();
  const en = tr(false, true);
  const pct = (rate: number | null): string => formatPct(rate, en);
  const srSummary = progression
    ? tr(
        `Comparaison Vote 1/3/5/7 (${progression.totalReceptions} réception(s)) : taux d'effacement mesuré p = ${pct(progression.measuredErasureRate)}, erreurs non détectées q = ${pct(progression.measuredUndetectedRate)}. ` +
            progression.rows
              .map(
                (r) =>
                  `N=${r.receptions} : mesuré ${pct(r.measuredCer)}, formule p^N ${pct(r.erasureFormulaCer)}, majorité ${pct(r.majorityFormulaCer)}.`,
              )
              .join(' '),
        `Vote comparison 1/3/5/7 (${progression.totalReceptions} reception(s)): measured erasure rate p = ${pct(progression.measuredErasureRate)}, undetected errors q = ${pct(progression.measuredUndetectedRate)}. ` +
            progression.rows
              .map(
                (r) =>
                  `N=${r.receptions}: measured ${pct(r.measuredCer)}, formula p^N ${pct(r.erasureFormulaCer)}, majority ${pct(r.majorityFormulaCer)}.`,
              )
              .join(' '),
      )
    : tr(
        'Comparaison théorique du vote majoritaire sur 1, 3, 5 et 7 réceptions : en attente de réceptions.',
        'Theoretical comparison of the majority vote over 1, 3, 5 and 7 receptions: waiting for receptions.',
      );

  return (
    <div
      className="nm-hud-card nm-vote-cer-card"
      role="region"
      aria-label={tr(
        "Taux d'erreur cellule sur 1, 3, 5 et 7 réceptions face aux formules",
        'Cell error rate over 1, 3, 5 and 7 receptions against the formulas',
      )}
    >
      <div className="nm-hud-card-header">
        <span className="nm-hud-card-title">{tr('Vote 1 / 3 / 5 / 7 vs formules', 'Vote 1 / 3 / 5 / 7 vs formulas')}</span>
        {canAutoRepeat && onRunSevenReceptions && (
          <button
            type="button"
            className="nm-hud-mini-btn"
            disabled={autoRepeating}
            onClick={onRunSevenReceptions}
          >
            {autoRepeating ? tr('Série en cours…', 'Run in progress…') : tr('Mesurer 7 reçus', 'Measure 7 receptions')}
          </button>
        )}
      </div>

      {progression ? (
        <>
          <div className="nm-vote-rates">
            <span>{tr(`Effacements p = ${pct(progression.measuredErasureRate)}`, `Erasures p = ${pct(progression.measuredErasureRate)}`)}</span>
            <span>{tr(`Non détectées q = ${pct(progression.measuredUndetectedRate)}`, `Undetected q = ${pct(progression.measuredUndetectedRate)}`)}</span>
          </div>

          <table className="nm-cer-table">
            <thead>
              <tr>
                <th scope="col">N</th>
                <th scope="col">{tr('CER mesuré', 'Measured CER')}</th>
                <th scope="col">{tr('Effac. p^N', 'Erasure p^N')}</th>
                <th scope="col">{tr('Majorité q', 'Majority q')}</th>
              </tr>
            </thead>
            <tbody>
              {progression.rows.map((row) => (
                <tr key={row.receptions}>
                  <td>{row.receptions}</td>
                  <td data-ready={row.measuredCer !== null ? 'true' : 'false'}>
                    {pct(row.measuredCer)}
                  </td>
                  <td>{pct(row.erasureFormulaCer)}</td>
                  <td>{pct(row.majorityFormulaCer)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="nm-vote-note">
            {tr(
              'Parité 7E1 : 1 bit détecte toute erreur simple · P(non détectée) ≈ 28·ε²',
              '7E1 parity: 1 bit catches any single error · P(undetected) ≈ 28·ε²',
            )}
          </p>
        </>
      ) : (
        <p className="nm-vote-note">
          {tr(
            'Cumulez plusieurs réceptions en mode Seul pour comparer le taux mesuré aux formules p^N et majorité',
            'Accumulate several receptions in Solo mode to compare the measured rate with the p^N and majority formulas',
          )}
        </p>
      )}

      <p className="nm-sr-only">{srSummary}</p>
    </div>
  );
}
