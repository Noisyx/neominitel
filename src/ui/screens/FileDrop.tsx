import {
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactElement,
} from 'react';
import { AUDIO_FILE_ACCEPT } from '../../audio/decode-any';
import { useTr } from '../i18n';

export type FileDecodeStatus =
  | 'idle'
  | 'decoding-fast'
  | 'playing-realtime'
  | 'done'
  | 'error';

export interface FileModeState {
  readonly status: FileDecodeStatus;
  readonly fileName: string | null;
  readonly progressPct: number;
  readonly realtime: boolean;
  readonly errorMessage: string | null;
}

export const INITIAL_FILE_MODE_STATE: FileModeState = {
  status: 'idle',
  fileName: null,
  progressPct: 0,
  realtime: false,
  errorMessage: null,
};

export interface FileDropProps {
  fileState: FileModeState;
  hasLoadedBuffer: boolean;
  onSelectWavFile: (file: File) => void;
  onToggleRealtime: (realtime: boolean) => void;
  onReplayFast: () => void;
  onReplayRealtime: () => void;
  onStopPlayback: () => void;
}

/**
 * CRT glass overlay shown in `Fichier` mode before a valid WAV has been decoded
 * (or when a file fails validation, displaying the plain-French error from `src/ui/errors.ts`).
 */
export function FileDrop({
  fileState,
  onSelectWavFile,
  onToggleRealtime,
}: Pick<
  FileDropProps,
  'fileState' | 'onSelectWavFile' | 'onToggleRealtime'
>): ReactElement {
  const tr = useTr();
  const inputId = useId();
  const realtimeId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    if (!dragActive) {
      setDragActive(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) {
      onSelectWavFile(dropped);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const picked = event.target.files?.[0];
    if (picked) {
      onSelectWavFile(picked);
    }
    event.target.value = '';
  };

  return (
    <div
      className="nm-start-overlay nm-filedrop-overlay"
      data-drag-active={dragActive ? 'true' : 'false'}
      role="region"
      aria-label={tr('Décodage de fichier audio', 'Audio file decoding')}
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <p className="nm-start-memorial">
        {tr("Décodage d'enregistrement audio V.23", 'Decoding a V.23 audio recording')}
      </p>
      <p className="nm-start-caption">
        {tr(
          <>
            Glissez-déposez un fichier <code>.wav</code> ou un message vocal (Opus, M4A, MP3…) sur l&apos;écran ou sélectionnez-le
            pour le démoduler plus vite que le temps réel (ou l&apos;écouter à cadence réelle).
          </>,
          <>
            Drag and drop a <code>.wav</code> file or a voice message (Opus, M4A, MP3…) onto the screen, or select it,
            to demodulate it faster than real time (or play it back at real speed).
          </>,
        )}
      </p>

      {fileState.errorMessage && (
        <div className="nm-banner nm-banner-warn nm-filedrop-error" role="alert">
          {fileState.errorMessage}
        </div>
      )}

      <label className="nm-filedrop-mode-toggle" htmlFor={realtimeId}>
        <input
          id={realtimeId}
          type="checkbox"
          checked={fileState.realtime}
          onChange={(e) => onToggleRealtime(e.target.checked)}
        />
        <span>{tr('Lecture en temps réel avec son du modem', 'Real-time playback with modem sound')}</span>
      </label>

      <div className="nm-permission-actions">
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept={AUDIO_FILE_ACCEPT}
          className="nm-sr-only"
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="nm-btn nm-btn-connexion"
          onClick={() => fileInputRef.current?.click()}
        >
          {tr('Choisir un fichier audio', 'Choose an audio file')}
        </button>
      </div>
    </div>
  );
}

/**
 * Footer control bar shown below the Minitel screen in `Fichier` mode:
 * displays decoding progress, fast re-decode, real-time audio playback, and file replacement.
 */
export function FileModeBar({
  fileState,
  hasLoadedBuffer,
  onSelectWavFile,
  onToggleRealtime,
  onReplayFast,
  onReplayRealtime,
  onStopPlayback,
}: FileDropProps): ReactElement {
  const tr = useTr();
  const pickerRef = useRef<HTMLInputElement | null>(null);
  const checkboxId = useId();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const picked = event.target.files?.[0];
    if (picked) {
      onSelectWavFile(picked);
    }
    event.target.value = '';
  };

  const isBusy =
    fileState.status === 'decoding-fast' ||
    fileState.status === 'playing-realtime';

  const statusText = (() => {
    if (fileState.status === 'decoding-fast') {
      return tr(
        `Décodage rapide en cours (${fileState.progressPct} %)…`,
        `Fast decoding in progress (${fileState.progressPct}%)…`,
      );
    }
    if (fileState.status === 'playing-realtime') {
      return tr(
        `Lecture temps réel : ${fileState.fileName ?? 'fichier.wav'}`,
        `Real-time playback: ${fileState.fileName ?? 'file.wav'}`,
      );
    }
    if (fileState.status === 'done') {
      return tr(
        `Fichier décodé : ${fileState.fileName ?? 'fichier.wav'} (100 %)`,
        `File decoded: ${fileState.fileName ?? 'file.wav'} (100%)`,
      );
    }
    if (fileState.status === 'error') {
      return tr(
        `Échec lecture : ${fileState.fileName ?? 'fichier.wav'}`,
        `Playback failed: ${fileState.fileName ?? 'file.wav'}`,
      );
    }
    return tr('Aucun fichier audio chargé', 'No audio file loaded');
  })();

  return (
    <div
      className="nm-file-panel"
      role="group"
      aria-label={tr('Commandes du mode Fichier', 'File mode controls')}
    >
      <div className="nm-file-panel-top">
        <span className="nm-server-bar-label">{statusText}</span>

        <label className="nm-file-inline-check" htmlFor={checkboxId}>
          <input
            id={checkboxId}
            type="checkbox"
            checked={fileState.realtime}
            onChange={(e) => onToggleRealtime(e.target.checked)}
          />
          <span>{tr('Temps réel au prochain import', 'Real time on next import')}</span>
        </label>
      </div>

      {(fileState.status === 'decoding-fast' || fileState.status === 'done') && (
        <div className="nm-file-progress-wrap">
          <progress
            className="nm-file-progress"
            max={100}
            value={fileState.progressPct}
            aria-label={tr('Progression du décodage', 'Decoding progress')}
          />
          <span className="nm-file-progress-pct">
            {tr(`${fileState.progressPct} %`, `${fileState.progressPct}%`)}
          </span>
        </div>
      )}

      <div className="nm-file-actions">
        <input
          ref={pickerRef}
          type="file"
          accept={AUDIO_FILE_ACCEPT}
          className="nm-sr-only"
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="nm-btn"
          onClick={() => pickerRef.current?.click()}
        >
          {tr('Charger un fichier audio…', 'Load an audio file…')}
        </button>

        {hasLoadedBuffer && (
          <>
            <button
              type="button"
              className="nm-btn"
              disabled={fileState.status === 'decoding-fast'}
              onClick={onReplayFast}
            >
              {tr('Décoder rapidement', 'Decode fast')}
            </button>

            {fileState.status === 'playing-realtime' ? (
              <button
                type="button"
                className="nm-btn nm-btn-fin"
                onClick={onStopPlayback}
              >
                {tr('Arrêter la lecture', 'Stop playback')}
              </button>
            ) : (
              <button
                type="button"
                className="nm-btn"
                disabled={isBusy}
                onClick={onReplayRealtime}
              >
                {tr('Écouter en temps réel', 'Play in real time')}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
