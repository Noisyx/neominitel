import {
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactElement,
  type ReactNode,
} from 'react';
import { CHANNELS, type QualityEvent } from '../../modem';
import { useTr } from '../i18n';
import { BerChart, type BerPoint } from './BerChart';
import { DiscriminatorTrace } from './DiscriminatorTrace';
import { EyeDiagram } from './EyeDiagram';
import type { HudSignalBuffer } from './hudStore';
import { QualityReadout } from './QualityReadout';
import { VoteCerPanel } from './VoteCerPanel';
import type { VoteProgressionReport } from './voteMetrics';
import { VotePanel, type ActiveVoteSummary } from './VotePanel';
import { Waterfall } from './Waterfall';

export type HudBenchTab = 'signal' | 'sim' | 'maths';

export interface MathHudProps {
  visible: boolean;
  onToggleVisible: () => void;
  thresholdMode: 'fixed' | 'adaptive';
  onToggleThreshold: () => void;
  /** Receive channel ("Écoute voie retour", 3615 FANTOME L5); the toggle shows when a handler is given. */
  rxChannel?: 'forward' | 'backward';
  onToggleRxChannel?: () => void;
  voteOn: boolean;
  onToggleVote: () => void;
  bufferRef: MutableRefObject<HudSignalBuffer>;
  quality?: QualityEvent;
  cps: number;
  parityErrors: number;
  framingErrors: number;
  voteSummary: ActiveVoteSummary | null;
  berPoints?: readonly BerPoint[];
  onClearBerPoints?: () => void;
  showBerChart?: boolean;
  voteProgression?: VoteProgressionReport | null;
  showVoteCerPanel?: boolean;
  canAutoRepeatVote?: boolean;
  autoRepeatingVote?: boolean;
  onRunSevenReceptions?: () => void;
  simSlot?: ReactNode;
}

/**
 * Side instrument rack displaying live V.23 DSP oscilloscopes, docked line simulator,
 * 3615 MATHS BER & Vote panels, and receiver toggles without vertical page overflow
 * (Requirements 6.2–6.4 & 8.1–8.4).
 */
export function MathHud({
  visible,
  onToggleVisible,
  thresholdMode,
  onToggleThreshold,
  rxChannel = 'forward',
  onToggleRxChannel,
  voteOn,
  onToggleVote,
  bufferRef,
  quality,
  cps,
  parityErrors,
  framingErrors,
  voteSummary,
  berPoints = [],
  onClearBerPoints,
  showBerChart = false,
  voteProgression = null,
  showVoteCerPanel = false,
  canAutoRepeatVote = false,
  autoRepeatingVote = false,
  onRunSevenReceptions,
  simSlot,
}: MathHudProps): ReactElement {
  const tr = useTr();
  const hasMathsPanels =
    showBerChart || berPoints.length > 0 || showVoteCerPanel;
  const hasSimTab = Boolean(simSlot);
  const [activeTab, setActiveTab] = useState<HudBenchTab>(
    showBerChart ? 'maths' : 'signal',
  );
  const prevShowBerChartRef = useRef(showBerChart);

  // Jump to the BER tab only when 3615 MATHS opens (false -> true), so the user
  // can still pick another tab afterwards. Unavailable tabs fall back to 'signal'
  // through `resolvedTab` below.
  useEffect(() => {
    if (showBerChart && !prevShowBerChartRef.current) {
      setActiveTab('maths');
    }
    prevShowBerChartRef.current = showBerChart;
  }, [showBerChart]);

  if (!visible) {
    return (
      <aside className="nm-hud-collapsed" aria-label={tr('Tableau de bord mathématique replié', 'Math dashboard collapsed')}>
        <button
          type="button"
          className="nm-btn"
          onClick={onToggleVisible}
        >
          {tr('Afficher le HUD mathématique', 'Show the math HUD')}
        </button>
      </aside>
    );
  }

  const resolvedTab: HudBenchTab =
    activeTab === 'maths' && hasMathsPanels
      ? 'maths'
      : activeTab === 'sim' && hasSimTab
        ? 'sim'
        : 'signal';

  return (
    <aside className="nm-hud" aria-label={tr('Tableau de bord mathématique du modem V.23', 'Math dashboard of the V.23 modem')}>
      <div className="nm-hud-header">
        <div className="nm-hud-header-left">
          <h2 className="nm-hud-title">{tr('Sous le capot · Signal V.23', 'Under the hood · V.23 signal')}</h2>
          {(hasSimTab || hasMathsPanels) && (
            <div className="nm-hud-tabs" role="tablist" aria-label={tr('Vues du laboratoire', 'Lab views')}>
              <button
                type="button"
                role="tab"
                aria-selected={resolvedTab === 'signal'}
                className="nm-hud-tab"
                onClick={() => setActiveTab('signal')}
              >
                {tr('Signal', 'Signal')}
              </button>
              {hasSimTab && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={resolvedTab === 'sim'}
                  className="nm-hud-tab"
                  onClick={() => setActiveTab('sim')}
                >
                  {tr('Perturber la ligne', 'Disturb the line')}
                </button>
              )}
              {hasMathsPanels && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={resolvedTab === 'maths'}
                  className="nm-hud-tab"
                  onClick={() => setActiveTab('maths')}
                >
                  {tr('Courbes BER & Vote', 'BER curves & Vote')}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="nm-hud-toggles" role="group" aria-label={tr('Traitements du récepteur', 'Receiver processing')}>
          <button
            type="button"
            className="nm-btn nm-hud-toggle"
            aria-pressed={thresholdMode === 'adaptive'}
            onClick={onToggleThreshold}
          >
            <span
              className="nm-status-dot"
              data-active={thresholdMode === 'adaptive' ? 'true' : 'false'}
              aria-hidden="true"
            />
            <span>{tr('Accord automatique', 'Auto tuning')}</span>
            <span className="nm-toggle-state">
              {thresholdMode === 'adaptive' ? tr('Activé', 'On') : tr('Fixe', 'Fixed')}
            </span>
          </button>

          <button
            type="button"
            className="nm-btn nm-hud-toggle"
            aria-pressed={voteOn}
            onClick={onToggleVote}
          >
            <span
              className="nm-status-dot"
              data-active={voteOn ? 'true' : 'false'}
              aria-hidden="true"
            />
            <span>{tr('Vote', 'Vote')}</span>
            <span className="nm-toggle-state">
              {voteOn ? tr('Activé', 'On') : tr('Arrêt', 'Off')}
            </span>
          </button>

          {onToggleRxChannel && (
            <button
              type="button"
              className="nm-btn nm-hud-toggle"
              aria-pressed={rxChannel === 'backward'}
              title={tr(
                `Écoute la voie retour à ${CHANNELS.backward.baud} bauds (${CHANNELS.backward.markHz} / ${CHANNELS.backward.spaceHz} Hz) au lieu de la voie aller`,
                `Listens to the return channel at ${CHANNELS.backward.baud} baud (${CHANNELS.backward.markHz} / ${CHANNELS.backward.spaceHz} Hz) instead of the forward channel`,
              )}
              onClick={onToggleRxChannel}
            >
              <span
                className="nm-status-dot"
                data-active={rxChannel === 'backward' ? 'true' : 'false'}
                aria-hidden="true"
              />
              <span>{tr('Écoute voie retour', 'Listen to return channel')}</span>
              <span className="nm-toggle-state">
                {rxChannel === 'backward' ? `${CHANNELS.backward.baud} bd` : tr('Arrêt', 'Off')}
              </span>
            </button>
          )}

          <button
            type="button"
            className="nm-btn nm-hud-hide-btn"
            onClick={onToggleVisible}
          >
            {tr('Masquer', 'Hide')}
          </button>
        </div>
      </div>

      <QualityReadout
        quality={quality}
        cps={cps}
        parityErrors={parityErrors}
        framingErrors={framingErrors}
      />

      <VotePanel voteOn={voteOn} summary={voteSummary} />

      {resolvedTab === 'sim' && (
        <div className="nm-hud-scopes">
          {simSlot}
          <DiscriminatorTrace bufferRef={bufferRef} />
        </div>
      )}

      {resolvedTab === 'maths' && (
        <div className="nm-hud-scopes">
          <div
            className="nm-hud-maths-grid"
            data-two-col={
              (showBerChart || berPoints.length > 0) && showVoteCerPanel
                ? 'true'
                : 'false'
            }
          >
            {(showBerChart || berPoints.length > 0) && (
              <BerChart points={berPoints} onClearPoints={onClearBerPoints} />
            )}
            {showVoteCerPanel && (
              <VoteCerPanel
                progression={voteProgression}
                canAutoRepeat={canAutoRepeatVote}
                autoRepeating={autoRepeatingVote}
                onRunSevenReceptions={onRunSevenReceptions}
              />
            )}
          </div>
        </div>
      )}

      {resolvedTab === 'signal' && (
        <div className="nm-hud-scopes">
          <Waterfall bufferRef={bufferRef} />
          <div className="nm-hud-scopes-pair">
            <DiscriminatorTrace bufferRef={bufferRef} />
            <EyeDiagram bufferRef={bufferRef} />
          </div>
        </div>
      )}
    </aside>
  );
}
