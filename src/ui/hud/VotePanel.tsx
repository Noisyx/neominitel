import type { ReactElement } from 'react';
import { useTr } from '../i18n';

export interface ActiveVoteSummary {
  pageId: string;
  receptions: number;
  unresolved: number;
  lastReceptionErrors: number;
}

export interface VotePanelProps {
  voteOn: boolean;
  summary: ActiveVoteSummary | null;
}

/**
 * Displays per-page majority vote reception count and remaining unresolved cells (Req 7.3).
 */
export function VotePanel({ voteOn, summary }: VotePanelProps): ReactElement {
  const tr = useTr();
  return (
    <div className="nm-vote-strip" role="region" aria-label={tr('État du vote majoritaire', 'Majority vote status')}>
      <div className="nm-vote-strip-main">
        <span className="nm-hud-card-title">{tr('Réparation par vote', 'Repair by vote')}</span>
        {summary ? (
          <div className="nm-vote-inline-stats">
            <span className="nm-vote-stat-item">
              {tr('Réceptions', 'Receptions')} <strong>{summary.receptions}</strong>
            </span>
            <span className="nm-vote-stat-item">
              {tr('Non résolues', 'Unresolved')}{' '}
              <strong data-error={summary.unresolved > 0 ? 'true' : 'false'}>
                {summary.unresolved}
              </strong>
            </span>
            {summary.receptions >= 2 &&
              summary.lastReceptionErrors > summary.unresolved && (
                <span className="nm-vote-repaired">
                  {tr(
                    `${summary.lastReceptionErrors - summary.unresolved} case(s) réparée(s)`,
                    `${summary.lastReceptionErrors - summary.unresolved} cell(s) repaired`,
                  )}
                </span>
              )}
          </div>
        ) : (
          <span className="nm-vote-note">
            {voteOn
              ? tr(
                  'Touche Répétition (Alt+R) pour combiner plusieurs écoutes',
                  'Press Répétition (Alt+R) to combine several receptions',
                )
              : tr('Vote majoritaire désactivé', 'Majority vote off')}
          </span>
        )}
      </div>
    </div>
  );
}
