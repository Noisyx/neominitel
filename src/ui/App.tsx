import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type DragEvent,
  type ReactElement,
} from 'react';
import {
  startMicrophoneCapture,
  type ActiveMicCapture,
} from '../audio/capture';
import { createGaplessPlayer, type GaplessPlayer } from '../audio/playback';
import { audioFileToWav } from '../audio/decode-any';
import { ANSWER_TONE_HZ, CHANNELS, FRAME } from '../modem';
import {
  ALL_SERVICE_IDS,
  basePageId,
  connectRouter,
  getServiceById,
  serviceCode,
  stepRouterChar,
  stepRouterKey,
  stepRouterSetInput,
  type RouterEffect,
  type RouterState,
  type ServiceId,
  type ServiceOutput,
} from '../services';
import { encodeKey, type FunctionKey } from '../videotex';
import { backwardBytesForChar } from '../workers/back-keys';
import {
  POSTCARD_SAMPLE_RATE,
  type FromWorker,
  type SimParams,
  type TimedEvent,
  type ToWorker,
} from '../workers/protocol';
import { BROADCAST_GAP_MS, shouldRepeatBroadcast, type BroadcastContext } from './broadcast';
import { BroadcastPanel, siteAddress } from './screens/BroadcastPanel';
import {
  browserCanShareFiles,
  PostcardBar,
  postcardFileName,
  type PostcardFile,
} from './screens/PostcardBar';
import {
  activeInputSpec,
  createInitialUiState,
  executeModeSwitch,
  NO_CARRIER_TIMEOUT_MS,
  resolvePublicAssetUrl,
  streamedOutputKey,
  uiReducer,
  type UiState,
} from './app-state';
import { formatModemErrorFr } from './errors';
import {
  createHudSignalBuffer,
  pushDiagToHudBuffer,
  resetHudSignalBuffer,
  type HudSignalBuffer,
} from './hud/hudStore';
import { MathHud } from './hud/MathHud';
import {
  createEventScheduler,
  startRafScheduler,
  type EventScheduler,
} from './scheduler';
import { FileDrop, FileModeBar } from './screens/FileDrop';
import { MicPermission } from './screens/MicPermission';
import { ModeBar, type LineMode } from './screens/ModeBar';
import {
  decodePageSourceToScreen,
  standbyPageSource,
} from './screens/previewPages';
import { initialLang, LangProvider, saveLang, trFor, type Lang } from './i18n';
import { SimControls } from './screens/SimControls';
import { StartScreen } from './screens/StartScreen';
import { LibreEditor } from './screens/LibreEditor';
import { LIBRE_PAGE_ID } from '../services/libre-editor';
import { readShareFragment, type SharedChallenge, type SharePayload } from '../services/share-codec';
import { routerForChallenge, routerForSharedPayload } from './shared-entry';
import {
  FunctionKeys,
  mapKeyboardEventToMinitel,
} from './terminal/FunctionKeys';
import { InputOverlay } from './terminal/InputOverlay';
import { MinitelShell } from './terminal/MinitelShell';
import { ScreenCanvas } from './terminal/ScreenCanvas';
import {
  getActiveVoteProgression,
  getActiveVoteSummary,
} from './vote-manager';

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function browserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** The browser's preferred languages, or undefined outside a browser (Node, tests, server rendering). */
export function browserLanguages(): readonly string[] | undefined {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return undefined;
  return navigator.languages;
}

export function App(): ReactElement {
  // i18n spec: start language = saved choice, else the browser's language (French or English).
  // Only a real browser (window present) is asked: Node also has a global `navigator` whose
  // language is the machine locale, which would make server rendering and tests depend on it.
  const [startLang] = useState<Lang>(() => initialLang(browserStorage(), browserLanguages()));

  const [state, dispatch] = useReducer(uiReducer, startLang, (lang: Lang) =>
    createInitialUiState(decodePageSourceToScreen(standbyPageSource(lang)), lang),
  );

  const standbyScreen = useMemo(
    () => decodePageSourceToScreen(standbyPageSource(state.lang)),
    [state.lang],
  );

  const stateRef = useRef<UiState>(state);
  stateRef.current = state;
  const tr = trFor(state.lang);

  useEffect(() => {
    saveLang(browserStorage(), state.lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = state.lang;
      document.title =
        state.lang === 'en' ? 'NeoMinitel — 3615 by sound' : 'NeoMinitel — 3615 par le son';
    }
  }, [state.lang]);

  const handleSetLang = useCallback(
    (lang: Lang): void => {
      dispatch({ type: 'SET_LANG', lang, standby: decodePageSourceToScreen(standbyPageSource(lang)) });
    },
    [],
  );

  const playerRef = useRef<GaplessPlayer | null>(null);
  const micCaptureRef = useRef<ActiveMicCapture | null>(null);
  // Backward keyboard (task 17): server-side microphone, terminal-side playback cursor, and the
  // handler that applies a received key or character (set once the router handlers exist).
  const backCaptureRef = useRef<ActiveMicCapture | null>(null);
  const backAudioCursorRef = useRef<number>(0);
  const backInputRef = useRef<((ev: TimedEvent) => void) | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const workerInitializedRef = useRef<boolean>(false);
  const lastStreamWasWavRef = useRef<boolean>(false);
  const loadedWavRef = useRef<{ name: string; bytes: Uint8Array } | null>(null);
  const schedulerRef = useRef<EventScheduler<TimedEvent>>(
    createEventScheduler<TimedEvent>(),
  );
  const txIdRef = useRef<number>(0);
  const hudBufferRef = useRef<HudSignalBuffer>(createHudSignalBuffer());
  // neominitel-plus: sound postcard of the page on screen.
  const [postcard, setPostcard] = useState<PostcardFile | null>(null);
  const [postcardPreparing, setPostcardPreparing] = useState<boolean>(false);
  const postcardPendingRef = useRef<{ pageId: string; bytes: Uint8Array } | null>(null);
  // True while the LIBRE author tries a challenge in 3615 DEFI (the editor stays mounted).
  const [libreTrying, setLibreTrying] = useState<boolean>(false);
  useEffect(() => {
    const id = state.router?.activeServiceId;
    if (libreTrying && id !== 'LIBRE' && id !== 'DEFI') setLibreTrying(false);
  }, [libreTrying, state.router?.activeServiceId]);
  const canShareFiles = useMemo(() => browserCanShareFiles(), []);
  // neominitel-plus: payload of the share link in the address, read once (and on hashchange).
  const sharedEntryRef = useRef<Promise<SharePayload | null> | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const read = (): void => {
      sharedEntryRef.current = readShareFragment(window.location.hash);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const siteUrl = useMemo(
    () => (typeof window !== 'undefined' ? siteAddress(window.location.href) : ''),
    [],
  );
  // neominitel-plus 2: broadcast loop (the repeat action is set once the key handler exists).
  const broadcastRepeatRef = useRef<(() => void) | null>(null);
  const broadcastContext = useCallback(
    (): BroadcastContext => ({
      on: stateRef.current.broadcast.on,
      mode: stateRef.current.mode,
      session: stateRef.current.session,
      currentTxId: txIdRef.current,
    }),
    [],
  );

  const postToWorker = useCallback(
    (msg: ToWorker, transfer?: Transferable[]): void => {
      if (!workerRef.current) return;
      if (transfer && transfer.length > 0) {
        workerRef.current.postMessage(msg, transfer);
      } else {
        workerRef.current.postMessage(msg);
      }
    },
    [],
  );

  const stopAllPipelines = useCallback((): void => {
    txIdRef.current += 1;
    if (micCaptureRef.current) {
      micCaptureRef.current.stop();
      micCaptureRef.current = null;
      postToWorker({ t: 'stopCapture' });
    }
    postToWorker({ t: 'stopTransmit' });
    playerRef.current?.stopAll();
    schedulerRef.current.clear();
  }, [postToWorker]);

  const spawnLineWorker = useCallback((): Worker | null => {
    if (typeof Worker === 'undefined') {
      return null;
    }
    const worker = new Worker(
      new URL('../workers/line.worker.ts', import.meta.url),
      { type: 'module' },
    );

    worker.onmessage = (event: MessageEvent<FromWorker>): void => {
      const msg = event.data;
      switch (msg.t) {
        case 'block': {
          if (msg.id !== txIdRef.current) {
            return;
          }
          // Enqueue all events (including diag) so HUD canvases draw in exact sync with audio playback
          if (msg.events.length > 0) {
            schedulerRef.current.enqueue(msg.events);
          }

          const isFinalBlock = Boolean(msg.done);
          playerRef.current?.scheduleBlock({
            id: msg.id,
            audio: msg.audio,
            startSample: msg.startSample,
            sampleRate: msg.sampleRate,
            onEnded: (endedId) => {
              if (endedId === txIdRef.current) {
                worker.postMessage({ t: 'ackBlock', id: endedId } satisfies ToWorker);
                if (isFinalBlock && stateRef.current.mode === 'Fichier') {
                  dispatch({ type: 'FILE_REALTIME_ENDED' });
                }
                // neominitel-plus 2: broadcast loop, next pass after the gap.
                if (shouldRepeatBroadcast(broadcastContext(), endedId, isFinalBlock)) {
                  window.setTimeout(() => {
                    if (shouldRepeatBroadcast(broadcastContext(), endedId, true)) {
                      broadcastRepeatRef.current?.();
                    }
                  }, BROADCAST_GAP_MS);
                }
              }
            },
          });
          break;
        }

        case 'live': {
          const currentMode = stateRef.current.mode;
          if (currentMode === 'Serveur') {
            // Backward keyboard: keys and characters sent by the terminal device.
            for (const ev of msg.events) {
              if (ev.e === 'key' || ev.e === 'keyChar') backInputRef.current?.(ev);
            }
            return;
          }
          if (currentMode !== 'Ecoute' && currentMode !== 'Fichier') {
            return;
          }
          const nonDiag: TimedEvent[] = [];
          for (const ev of msg.events) {
            if (ev.e === 'diag') {
              pushDiagToHudBuffer(
                hudBufferRef.current,
                ev.d,
                ev.spectrumDb,
                ev.sampleRate,
              );
            } else {
              nonDiag.push(ev);
            }
          }
          if (currentMode === 'Fichier') {
            dispatch({ type: 'FILE_FAST_COMPLETE', events: nonDiag });
          } else if (nonDiag.length > 0) {
            dispatch({ type: 'APPLY_TIMED_EVENTS', events: nonDiag });
          }
          break;
        }

        case 'error': {
          const frenchMessage = formatModemErrorFr(msg.error, stateRef.current.lang);
          stopAllPipelines();
          workerInitializedRef.current = false;
          resetHudSignalBuffer(hudBufferRef.current);
          if (stateRef.current.mode === 'Fichier') {
            dispatch({ type: 'FILE_ERROR', message: frenchMessage });
          } else {
            dispatch({
              type: 'DISCONNECT',
              standby: standbyScreen,
              notice: frenchMessage,
            });
          }
          break;
        }

        case 'fileProgress':
          dispatch({
            type: 'FILE_PROGRESS',
            done: msg.done,
            total: msg.total,
          });
          break;

        case 'backAudio': {
          // Backward keyboard, terminal side: play the 75 baud burst, queued after the previous one.
          const player = playerRef.current;
          if (!player) break;
          if (player.currentSample() >= backAudioCursorRef.current) {
            player.stopAll();
            backAudioCursorRef.current = 0;
          }
          player.scheduleBlock({ id: msg.id, audio: msg.audio, startSample: backAudioCursorRef.current, sampleRate: msg.sampleRate });
          backAudioCursorRef.current += msg.audio.length;
          break;
        }

        case 'wavExport': {
          const blob = new Blob([msg.data], { type: 'audio/wav' });
          if (msg.purpose === 'postcard') {
            // neominitel-plus 1.2: keep the file; sharing needs a new click (user gesture).
            const pending = postcardPendingRef.current;
            postcardPendingRef.current = null;
            setPostcardPreparing(false);
            if (pending !== null) {
              setPostcard({ ...pending, fileName: postcardFileName(pending.pageId), blob });
            }
            break;
          }
          // 3615 LIBRE: download the WAV built by the worker.
          downloadBlob(blob, 'neominitel-libre.wav');
          break;
        }
      }
    };

    worker.onerror = (): void => {
      worker.terminate();
      workerRef.current = null;
      workerInitializedRef.current = false;
      stopAllPipelines();
      resetHudSignalBuffer(hudBufferRef.current);
      dispatch({
        type: 'DISCONNECT',
        standby: standbyScreen,
        notice: trFor(stateRef.current.lang)('Ligne coupée, reconnexion…', 'Line cut, reconnecting…'),
      });
    };

    workerRef.current = worker;
    workerInitializedRef.current = false;
    return worker;
  }, [broadcastContext, standbyScreen, stopAllPipelines]);

  useEffect(() => {
    playerRef.current = createGaplessPlayer(stateRef.current.muted);
    const scheduler = schedulerRef.current;

    const rafLoop = startRafScheduler(
      scheduler,
      () => playerRef.current?.currentSample() ?? 0,
      (dueEvents) => {
        const reducerEvents: TimedEvent[] = [];
        for (const ev of dueEvents) {
          if (ev.e === 'diag') {
            pushDiagToHudBuffer(
              hudBufferRef.current,
              ev.d,
              ev.spectrumDb,
              ev.sampleRate,
            );
          } else {
            reducerEvents.push(ev);
          }
        }
        if (reducerEvents.length > 0) {
          dispatch({ type: 'APPLY_TIMED_EVENTS', events: reducerEvents });
        }
      },
    );

    const unlockSpeakerOnGesture = (): void => {
      if (stateRef.current.mode !== 'Ecoute') {
        playerRef.current?.unlockFromGesture();
      }
    };
    window.addEventListener('pointerdown', unlockSpeakerOnGesture, {
      passive: true,
    });
    window.addEventListener('keydown', unlockSpeakerOnGesture);

    return () => {
      window.removeEventListener('pointerdown', unlockSpeakerOnGesture);
      window.removeEventListener('keydown', unlockSpeakerOnGesture);
      rafLoop.stop();
      scheduler.clear();
      micCaptureRef.current?.stop();
      micCaptureRef.current = null;
      workerRef.current?.terminate();
      workerRef.current = null;
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    playerRef.current?.setMuted(state.muted);
  }, [state.muted]);

  // Requirement 10.3: 10 s no-carrier hint in Écoute mode
  useEffect(() => {
    if (
      state.mode !== 'Ecoute' ||
      state.micState !== 'on' ||
      state.carrierOn
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      dispatch({ type: 'SHOW_NO_CARRIER_HINT' });
    }, NO_CARRIER_TIMEOUT_MS);

    return () => window.clearTimeout(timer);
  }, [state.mode, state.micState, state.carrierOn, state.carrierEpoch]);

  const startEcouteMicrophone = useCallback(async (): Promise<void> => {
    stopAllPipelines();
    dispatch({ type: 'MIC_ASKING' });

    const captureRes = await startMicrophoneCapture(stateRef.current.lang);
    // Guard against mode switch while user was answering the browser prompt
    if (stateRef.current.mode !== 'Ecoute') {
      if (captureRes.ok) {
        captureRes.value.stop();
      }
      return;
    }

    if (!captureRes.ok) {
      dispatch({ type: 'MIC_DENIED', message: captureRes.error.message });
      return;
    }

    const capture = captureRes.value;
    micCaptureRef.current = capture;

    const worker = workerRef.current ?? spawnLineWorker();
    if (!worker) {
      capture.stop();
      micCaptureRef.current = null;
      dispatch({
        type: 'MIC_DENIED',
        message: trFor(stateRef.current.lang)(
          'Web Worker indisponible sur ce navigateur.',
          'Web Worker unavailable in this browser.',
        ),
      });
      return;
    }

    workerInitializedRef.current = false;
    resetHudSignalBuffer(hudBufferRef.current);
    postToWorker(
      {
        t: 'capturePort',
        port: capture.workerPort,
        sampleRate: capture.sampleRate,
      },
      [capture.workerPort],
    );
    postToWorker({ t: 'setThreshold', mode: stateRef.current.threshold });
    postToWorker({ t: 'setRxChannel', channel: stateRef.current.rxChannel });

    dispatch({
      type: 'MIC_STARTED',
      rawOk: capture.rawCheck.rawOk,
      rawAudioWarning: capture.rawCheck.warningMessage,
    });
  }, [postToWorker, spawnLineWorker, stopAllPipelines]);

  const handleSelectMode = useCallback(
    (nextMode: LineMode): void => {
      const leavingMicMode =
        micCaptureRef.current !== null || stateRef.current.mode === 'Ecoute';
      loadedWavRef.current = null;
      executeModeSwitch(stateRef.current, nextMode, standbyScreen, {
        stopCapture: () => {
          if (micCaptureRef.current) {
            micCaptureRef.current.stop();
            micCaptureRef.current = null;
            postToWorker({ t: 'stopCapture' });
          }
        },
        stopTransmit: () => {
          txIdRef.current += 1;
          postToWorker({ t: 'stopTransmit' });
        },
        stopPlayer: () => {
          playerRef.current?.stopAll();
        },
        clearScheduler: () => {
          schedulerRef.current.clear();
        },
        resetWorker: () => {
          postToWorker({ t: 'reset' });
          workerInitializedRef.current = false;
          resetHudSignalBuffer(hudBufferRef.current);
        },
      });

      if (leavingMicMode && nextMode !== 'Ecoute') {
        playerRef.current?.resetContext();
      }
      if (nextMode === 'Seul' || nextMode === 'Serveur') {
        playerRef.current?.unlockFromGesture();
      }

      dispatch({ type: 'SWITCH_MODE', mode: nextMode, standby: standbyScreen });

      if (nextMode === 'Ecoute') {
        void startEcouteMicrophone();
      }
    },
    [postToWorker, standbyScreen, startEcouteMicrophone],
  );

  const runWavBufferDecode = useCallback(
    async (
      fileName: string,
      wavBytes: Uint8Array,
      realtime: boolean,
    ): Promise<void> => {
      stopAllPipelines();
      resetHudSignalBuffer(hudBufferRef.current);
      dispatch({ type: 'FILE_START', fileName, realtime });

      if (realtime && playerRef.current) {
        playerRef.current.unlockFromGesture();
        await playerRef.current.ensureStarted();
      }

      const worker = workerRef.current ?? spawnLineWorker();
      if (!worker) {
        dispatch({
          type: 'FILE_ERROR',
          fileName,
          message: trFor(stateRef.current.lang)(
            'Web Worker indisponible sur ce navigateur.',
            'Web Worker unavailable in this browser.',
          ),
        });
        return;
      }

      const nextId = txIdRef.current + 1;
      txIdRef.current = nextId;
      lastStreamWasWavRef.current = true;
      const transferCopy = wavBytes.slice().buffer;
      postToWorker({ t: 'setThreshold', mode: stateRef.current.threshold });
      postToWorker({ t: 'setRxChannel', channel: stateRef.current.rxChannel });
      postToWorker(
        {
          t: 'decodeFile',
          id: nextId,
          data: transferCopy,
          realtime,
        },
        [transferCopy],
      );
    },
    [postToWorker, spawnLineWorker, stopAllPipelines],
  );

  const handleSelectWavFile = useCallback(
    (file: File): void => {
      const wantRealtime = stateRef.current.file.realtime;
      if (wantRealtime) {
        playerRef.current?.unlockFromGesture();
      }
      void (async () => {
        try {
          const arrayBuffer = await file.arrayBuffer();
          if (stateRef.current.mode !== 'Fichier') {
            return;
          }
          // neominitel-plus 1.3: voice notes and other audio files become a mono WAV first.
          const converted = await audioFileToWav(
            new Uint8Array(arrayBuffer),
            stateRef.current.lang,
          );
          if (stateRef.current.mode !== 'Fichier') {
            return;
          }
          if (!converted.ok) {
            dispatch({ type: 'FILE_ERROR', fileName: file.name, message: converted.message });
            return;
          }
          const bytes = converted.wav;
          loadedWavRef.current = { name: file.name, bytes };
          await runWavBufferDecode(file.name, bytes, wantRealtime);
        } catch {
          dispatch({
            type: 'FILE_ERROR',
            fileName: file.name,
            message: trFor(stateRef.current.lang)(
              'Impossible de lire le fichier sélectionné depuis le disque.',
              'Cannot read the selected file from the disk.',
            ),
          });
        }
      })();
    },
    [runWavBufferDecode],
  );

  const handleToggleFileRealtime = useCallback((realtime: boolean): void => {
    if (realtime) {
      playerRef.current?.unlockFromGesture();
    }
    dispatch({ type: 'FILE_SET_REALTIME', realtime });
  }, []);

  const handleReplayWavFast = useCallback((): void => {
    const loaded = loadedWavRef.current;
    if (!loaded || stateRef.current.mode !== 'Fichier') return;
    void runWavBufferDecode(loaded.name, loaded.bytes, false);
  }, [runWavBufferDecode]);

  const handleReplayWavRealtime = useCallback((): void => {
    const loaded = loadedWavRef.current;
    if (!loaded || stateRef.current.mode !== 'Fichier') return;
    playerRef.current?.unlockFromGesture();
    void runWavBufferDecode(loaded.name, loaded.bytes, true);
  }, [runWavBufferDecode]);

  const handleStopWavPlayback = useCallback((): void => {
    stopAllPipelines();
    dispatch({ type: 'FILE_REALTIME_ENDED' });
  }, [stopAllPipelines]);

  const handleViewportDrop = useCallback(
    (event: DragEvent<HTMLDivElement>): void => {
      if (stateRef.current.mode !== 'Fichier') return;
      event.preventDefault();
      const dropped = event.dataTransfer.files?.[0];
      if (dropped) {
        handleSelectWavFile(dropped);
      }
    },
    [handleSelectWavFile],
  );

  const transmitServiceOutput = useCallback(
    async (
      output: ServiceOutput,
      withConnectionSequence: boolean,
      forceReinit = false,
    ): Promise<void> => {
      const player = playerRef.current;
      if (!player) return;

      player.stopAll();
      schedulerRef.current.clear();

      const isServerMode = stateRef.current.mode === 'Serveur';
      if (isServerMode) {
        player.setMuted(false);
      }

      const sampleRate = await player.ensureStarted();
      const worker = workerRef.current ?? spawnLineWorker();
      if (!worker) return;

      const nextId = txIdRef.current + 1;
      txIdRef.current = nextId;

      if (output.playHaunted) {
        // 3615 DEFI: the worker haunts the page and streams it like a FANTOME level file.
        lastStreamWasWavRef.current = true;
        postToWorker({ t: 'stopTransmit' });
        postToWorker({ t: 'setThreshold', mode: stateRef.current.threshold });
        postToWorker({ t: 'setRxChannel', channel: stateRef.current.rxChannel });
        const h = output.playHaunted;
        postToWorker({
          t: 'transmitHaunted',
          id: nextId,
          bytes: h.bytes.slice(),
          haunting: h.haunting,
          seed: h.seed,
          ...(h.decoyBytes ? { decoyBytes: h.decoyBytes.slice() } : {}),
        });
        return;
      }

      if (output.playWav) {
        try {
          const response = await fetch(resolvePublicAssetUrl(output.playWav));
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const wavBuffer = await response.arrayBuffer();
          if (txIdRef.current !== nextId) {
            return;
          }
          lastStreamWasWavRef.current = true;
          postToWorker({ t: 'stopTransmit' });
          postToWorker({ t: 'setThreshold', mode: stateRef.current.threshold });
          postToWorker({ t: 'setRxChannel', channel: stateRef.current.rxChannel });
          postToWorker(
            {
              t: 'decodeFile',
              id: nextId,
              data: wavBuffer,
              realtime: true,
            },
            [wavBuffer],
          );
        } catch {
          if (txIdRef.current === nextId) {
            dispatch({
              type: 'DISCONNECT',
              standby: standbyScreen,
              notice: trFor(stateRef.current.lang)(
                'Impossible de charger le fichier audio de cette transmission.',
                'Cannot load the audio file of this transmission.',
              ),
            });
          }
        }
        return;
      }

      if (
        !workerInitializedRef.current ||
        withConnectionSequence ||
        forceReinit ||
        lastStreamWasWavRef.current
      ) {
        postToWorker({ t: 'init', sampleRate });
        workerInitializedRef.current = true;
        lastStreamWasWavRef.current = false;
      } else {
        postToWorker({ t: 'stopTransmit' });
      }

      postToWorker({ t: 'setThreshold', mode: stateRef.current.threshold });
      // Pages modulated here are on the forward channel: decode them there whatever the toggle.
      postToWorker({ t: 'setRxChannel', channel: 'forward' });
      postToWorker({ t: 'setSim', sim: stateRef.current.sim });
      postToWorker({
        t: 'transmit',
        id: nextId,
        bytes: output.bytes.slice(),
        pageId: output.pageId,
        // Serveur mode plays clean V.23 audio on the speaker; Seul mode runs through the simulator
        simulate: !isServerMode,
        withConnectionSequence,
        testPattern: output.testPattern,
      });
    },
    [postToWorker, spawnLineWorker, standbyScreen],
  );

  const handleDisconnect = useCallback((): void => {
    stopAllPipelines();
    postToWorker({ t: 'reset' });
    workerInitializedRef.current = false;
    resetHudSignalBuffer(hudBufferRef.current);
    dispatch({ type: 'DISCONNECT', standby: standbyScreen });
  }, [postToWorker, standbyScreen, stopAllPipelines]);

  const handleConnect = useCallback(async (): Promise<void> => {
    const isServerMode = stateRef.current.mode === 'Serveur';
    if (isServerMode) {
      playerRef.current?.setMuted(false);
    }
    playerRef.current?.unlockFromGesture();
    // Share links (neominitel-plus): the session opens on the shared page (3615 LIBRE), gallery
    // (3615 GALERIE) or challenge (3615 DEFI) instead of SOMMAIRE.
    const shared = await (sharedEntryRef.current ?? Promise.resolve(null));
    const sharedRouter = shared ? routerForSharedPayload(shared, stateRef.current.lang) : null;
    if (sharedRouter) {
      dispatch({ type: 'BEGIN_SESSION', router: sharedRouter, unmuteSpeaker: isServerMode });
      await transmitServiceOutput(sharedRouter.lastOutput, true);
      return;
    }
    const { state: nextRouter, effect } = connectRouter(stateRef.current.lang);
    dispatch({
      type: 'BEGIN_SESSION',
      router: nextRouter,
      unmuteSpeaker: isServerMode,
    });
    if (effect.kind === 'transmit') {
      await transmitServiceOutput(effect.output, effect.withConnectionSequence);
    }
  }, [transmitServiceOutput]);

  // 3615 LIBRE editor: send the composed page by sound (same path as a service page).
  const handleLibreSend = useCallback(
    (bytes: Uint8Array): void => {
      const current = stateRef.current.router;
      if (!current || (current.activeServiceId !== 'LIBRE' && current.activeServiceId !== 'DEFI')) return;
      playerRef.current?.unlockFromGesture();
      const output: ServiceOutput = { pageId: LIBRE_PAGE_ID, bytes };
      // From a challenge being tried (3615 DEFI), sending the page goes back to 3615 LIBRE.
      const base: RouterState =
        current.activeServiceId === 'LIBRE'
          ? current
          : {
              activeServiceId: 'LIBRE',
              serviceState: getServiceById('LIBRE').init(stateRef.current.lang)[0],
              lastOutput: output,
              inputBuffer: '',
              lang: stateRef.current.lang,
            };
      dispatch({ type: 'UPDATE_ROUTER_FOR_TRANSMIT', router: { ...base, lastOutput: output } });
      void transmitServiceOutput(output, false);
    },
    [transmitServiceOutput],
  );

  // neominitel-plus 4.6: the author tries the challenge in 3615 DEFI on this device.
  const handleTryChallenge = useCallback(
    (challenge: SharedChallenge): void => {
      const current = stateRef.current;
      if (!current.router || (current.router.activeServiceId !== 'LIBRE' && current.router.activeServiceId !== 'DEFI')) return;
      playerRef.current?.unlockFromGesture();
      setLibreTrying(true);
      const router = routerForChallenge(challenge, stateRef.current.lang);
      dispatch({ type: 'UPDATE_ROUTER_FOR_TRANSMIT', router });
      void transmitServiceOutput(router.lastOutput, false);
    },
    [transmitServiceOutput],
  );

  const handleLibreExportWav = useCallback(
    (bytes: Uint8Array): void => {
      const worker = workerRef.current ?? spawnLineWorker();
      if (!worker) return;
      postToWorker({ t: 'exportWav', id: txIdRef.current, bytes: bytes.slice() });
    },
    [postToWorker, spawnLineWorker],
  );

  // neominitel-plus 1: postcard of the page on screen (16 kHz WAV built by the worker).
  const handlePreparePostcard = useCallback((): void => {
    const out = stateRef.current.router?.lastOutput;
    if (!out || streamedOutputKey(out) !== undefined) return;
    const worker = workerRef.current ?? spawnLineWorker();
    if (!worker) return;
    postcardPendingRef.current = { pageId: out.pageId, bytes: out.bytes.slice() };
    setPostcardPreparing(true);
    postToWorker({
      t: 'exportWav',
      id: txIdRef.current,
      bytes: out.bytes.slice(),
      sampleRate: POSTCARD_SAMPLE_RATE,
      purpose: 'postcard',
    });
  }, [postToWorker, spawnLineWorker]);

  const handleSharePostcard = useCallback((): void => {
    if (!postcard) return;
    const file = new File([postcard.blob], postcard.fileName, { type: 'audio/wav' });
    void navigator
      .share({
        files: [file],
        title: 'NeoMinitel',
        text: trFor(stateRef.current.lang)(
          'Une page Minitel en son : ouvrez ce fichier sur NeoMinitel (mode Fichier).',
          'A Minitel page as sound: open this file in NeoMinitel (File mode).',
        ),
      })
      .catch(() => undefined);
  }, [postcard]);

  const handleDownloadPostcard = useCallback((): void => {
    if (postcard) downloadBlob(postcard.blob, postcard.fileName);
  }, [postcard]);

  const applyRouterOutcome = useCallback(
    (nextRouter: RouterState | null, effect: RouterEffect): void => {
      switch (effect.kind) {
        case 'disconnect':
          handleDisconnect();
          break;
        case 'transmit':
          playerRef.current?.unlockFromGesture();
          if (nextRouter) {
            dispatch({ type: 'UPDATE_ROUTER_FOR_TRANSMIT', router: nextRouter });
          }
          void transmitServiceOutput(effect.output, effect.withConnectionSequence);
          break;
        case 'localEcho':
          if (nextRouter) {
            dispatch({ type: 'UPDATE_LOCAL_ECHO', router: nextRouter });
          }
          break;
        case 'none':
          if (nextRouter && nextRouter !== stateRef.current.router) {
            dispatch({ type: 'UPDATE_LOCAL_ECHO', router: nextRouter });
          }
          break;
      }
    },
    [handleDisconnect, transmitServiceOutput],
  );

  const handleQuickLaunchService = useCallback(
    (serviceId: ServiceId): void => {
      playerRef.current?.unlockFromGesture();
      const targetSvc = getServiceById(serviceId);
      const lang = stateRef.current.lang;
      const [serviceState, output] = targetSvc.init(lang);
      const nextRouter: RouterState = {
        activeServiceId: serviceId,
        serviceState,
        lastOutput: output,
        inputBuffer: '',
        lang,
      };
      dispatch({ type: 'UPDATE_ROUTER_FOR_TRANSMIT', router: nextRouter });
      void transmitServiceOutput(output, false);
    },
    [transmitServiceOutput],
  );

  // Backward keyboard, terminal side: the worker modulates the bytes at 75 baud ('backAudio').
  const sendBackward = useCallback(
    (bytes: Uint8Array): void => {
      if (bytes.length === 0) return;
      const player = playerRef.current;
      if (!player) return;
      player.unlockFromGesture();
      void player.ensureStarted().then((sampleRate) => {
        if (!workerRef.current && !spawnLineWorker()) return;
        postToWorker({ t: 'sendBackward', id: txIdRef.current, bytes: bytes.slice(), sampleRate });
      });
    },
    [postToWorker, spawnLineWorker],
  );

  const handleFunctionKey = useCallback(
    (key: FunctionKey): void => {
      const current = stateRef.current;
      if (current.mode === 'Ecoute') {
        if (key === 'ConnexionFin') {
          if (current.micState === 'on') {
            handleDisconnect();
          } else {
            void startEcouteMicrophone();
          }
        } else if (current.backKeys && current.micState === 'on') {
          sendBackward(encodeKey(key));
        }
        return;
      }
      if (current.mode === 'Fichier') {
        return;
      }

      playerRef.current?.unlockFromGesture();
      if (current.session === 'start' || current.router === null) {
        // The standby screen says "Touche Entrée ou Fin": both keys connect.
        if (key === 'ConnexionFin' || (key === 'Envoi' && current.session === 'start')) {
          void handleConnect();
        }
        return;
      }
      const { state: nextRouter, effect } = stepRouterKey(current.router, key);
      applyRouterOutcome(nextRouter, effect);
    },
    [applyRouterOutcome, handleConnect, handleDisconnect, sendBackward, startEcouteMicrophone],
  );

  // Backward keyboard, server side: a key or character received from the terminal device acts
  // exactly like a local key press or keystroke.
  useEffect(() => {
    backInputRef.current = (ev: TimedEvent): void => {
      const current = stateRef.current;
      if (current.mode !== 'Serveur' || !current.backKeys) return;
      if (ev.e === 'key') {
        handleFunctionKey(ev.key);
      } else if (ev.e === 'keyChar' && current.session === 'online' && current.router?.lastOutput.input) {
        const { state: nextRouter, effect } = stepRouterChar(current.router, ev.char);
        applyRouterOutcome(nextRouter, effect);
      }
    };
  }, [applyRouterOutcome, handleFunctionKey]);

  // neominitel-plus 2: a broadcast pass is a Répétition (byte-identical bytes, property A2).
  useEffect(() => {
    broadcastRepeatRef.current = (): void => {
      dispatch({ type: 'BROADCAST_PASS' });
      handleFunctionKey('Repetition');
    };
  }, [handleFunctionKey]);

  const handleToggleBroadcast = useCallback((): void => {
    const current = stateRef.current;
    const turningOn = !current.broadcast.on;
    dispatch({ type: 'TOGGLE_BROADCAST' });
    stateRef.current = { ...current, broadcast: { ...current.broadcast, on: turningOn } };
    // Turned on while the page is already on screen: start the loop now.
    if (turningOn && current.mode === 'Serveur' && current.session === 'online' && current.pageComplete) {
      broadcastRepeatRef.current?.();
    }
  }, []);

  // Backward keyboard, server side: listen on the microphone while the toggle is on in Serveur.
  useEffect(() => {
    const wanted = state.mode === 'Serveur' && state.backKeys && state.session !== 'start';
    if (!wanted) {
      if (backCaptureRef.current) {
        backCaptureRef.current.stop();
        backCaptureRef.current = null;
        postToWorker({ t: 'stopBackCapture' });
      }
      return;
    }
    if (backCaptureRef.current) return;
    let cancelled = false;
    void startMicrophoneCapture(stateRef.current.lang).then((res) => {
      if (cancelled) {
        if (res.ok) res.value.stop();
        return;
      }
      if (!res.ok) {
        dispatch({ type: 'BACK_KEYS_FAILED', message: res.error.message });
        return;
      }
      if (!workerRef.current && !spawnLineWorker()) {
        res.value.stop();
        return;
      }
      backCaptureRef.current = res.value;
      postToWorker({ t: 'backCapturePort', port: res.value.workerPort, sampleRate: res.value.sampleRate }, [res.value.workerPort]);
    });
    return () => {
      cancelled = true;
    };
  }, [state.mode, state.backKeys, state.session, postToWorker, spawnLineWorker]);

  const handleToggleBackKeys = useCallback((): void => {
    const current = stateRef.current;
    if (!current.backKeys && current.mode === 'Ecoute') {
      playerRef.current?.unlockFromGesture();
      if (current.muted) {
        playerRef.current?.setMuted(false);
        dispatch({ type: 'TOGGLE_MUTE' });
      }
    }
    dispatch({ type: 'TOGGLE_BACK_KEYS' });
  }, []);

  const handleSetInputText = useCallback(
    (rawText: string): void => {
      const current = stateRef.current;
      if (!current.router) return;
      const { state: nextRouter, effect } = stepRouterSetInput(
        current.router,
        rawText,
      );
      applyRouterOutcome(nextRouter, effect);
    },
    [applyRouterOutcome],
  );

  const handleToggleMute = useCallback((): void => {
    const nextMuted = !stateRef.current.muted;
    if (!nextMuted) {
      playerRef.current?.unlockFromGesture();
    }
    playerRef.current?.setMuted(nextMuted);
    dispatch({ type: 'TOGGLE_MUTE' });
  }, []);

  const handleToggleThreshold = useCallback((): void => {
    const nextMode =
      stateRef.current.threshold === 'adaptive' ? 'fixed' : 'adaptive';
    postToWorker({ t: 'setThreshold', mode: nextMode });
    dispatch({ type: 'TOGGLE_THRESHOLD' });
  }, [postToWorker]);

  // "Écoute voie retour" (3615 FANTOME L5): applies to WAV and microphone input from the next
  // start; locally transmitted pages are always decoded on the forward channel.
  const handleToggleRxChannel = useCallback((): void => {
    const next = stateRef.current.rxChannel === 'backward' ? 'forward' : 'backward';
    if (lastStreamWasWavRef.current || stateRef.current.micState === 'on') {
      postToWorker({ t: 'setRxChannel', channel: next });
    }
    dispatch({ type: 'TOGGLE_RX_CHANNEL' });
  }, [postToWorker]);

  const handleToggleVote = useCallback((): void => {
    dispatch({ type: 'TOGGLE_VOTE' });
  }, []);

  const handleToggleHudVisible = useCallback((): void => {
    dispatch({ type: 'TOGGLE_HUD_VISIBLE' });
  }, []);

  // Fullscreen: hiding the browser chrome gives the CRT the height it needs to fill its casing
  // (the tube is height-budgeted, see MinitelShell). Escape leaves fullscreen, so the Minitel
  // Annulation key (Esc) also exits it — F11 works too, as on any page.
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onChange = (): void => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback((): void => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
      return;
    }
    const root = document.documentElement as HTMLElement & {
      requestFullscreen?: () => Promise<void>;
      webkitRequestFullscreen?: () => Promise<void>;
    };
    const request = root.requestFullscreen ?? root.webkitRequestFullscreen;
    if (request) {
      try {
        Promise.resolve(request.call(root)).catch(() => {});
      } catch {
        // refused (iframe without allow-fullscreen, lock screen...): stay windowed
      }
    }
  }, []);

  const handleChangeSim = useCallback(
    (nextSim: SimParams): void => {
      stateRef.current = { ...stateRef.current, sim: nextSim };
      dispatch({ type: 'SET_SIM', sim: nextSim });
      postToWorker({ t: 'setSim', sim: nextSim });
    },
    [postToWorker],
  );

  const handleReplaySeeded = useCallback((): void => {
    const current = stateRef.current;
    if (current.mode !== 'Seul' || !current.router) {
      return;
    }
    resetHudSignalBuffer(hudBufferRef.current);
    dispatch({
      type: 'UPDATE_ROUTER_FOR_TRANSMIT',
      router: current.router,
      resetVote: true,
    });
    void transmitServiceOutput(current.router.lastOutput, false, true);
  }, [transmitServiceOutput]);

  const handleClearBerPoints = useCallback((): void => {
    dispatch({ type: 'CLEAR_BER_POINTS' });
  }, []);

  const handleRunSevenReceptions = useCallback((): void => {
    const current = stateRef.current;
    if (current.mode !== 'Seul' || !current.router) {
      return;
    }
    dispatch({ type: 'START_AUTO_REPEAT', target: 7 });
    if (current.pageComplete) {
      const { state: nextRouter, effect } = stepRouterKey(
        current.router,
        'Repetition',
      );
      applyRouterOutcome(nextRouter, effect);
    }
  }, [applyRouterOutcome]);

  // Automatic repetition loop when measuring 1/3/5/7 vote receptions in Seul mode
  useEffect(() => {
    if (
      state.mode !== 'Seul' ||
      state.session !== 'online' ||
      !state.pageComplete ||
      state.autoRepeatTarget <= 0 ||
      !state.router
    ) {
      return;
    }
    const doneCount = getActiveVoteSummary(state.votes)?.receptions ?? 0;
    if (doneCount >= state.autoRepeatTarget) {
      return;
    }
    const timer = window.setTimeout(() => {
      handleFunctionKey('Repetition');
    }, 80);
    return () => window.clearTimeout(timer);
  }, [
    handleFunctionKey,
    state.autoRepeatTarget,
    state.mode,
    state.pageComplete,
    state.router,
    state.session,
    state.votes,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target;
      const isInputElem =
        typeof HTMLInputElement !== 'undefined' &&
        target instanceof HTMLInputElement;
      const isTextAreaElem =
        typeof HTMLTextAreaElement !== 'undefined' &&
        target instanceof HTMLTextAreaElement;
      const isTerminalTextBar =
        isInputElem && target.classList.contains('nm-input-field');

      // Do not hijack keys inside non-terminal inputs (seed number, range sliders, checkboxes, file pickers)
      if ((isInputElem && !isTerminalTextBar) || isTextAreaElem) {
        return;
      }

      const onInteractiveControl =
        (typeof HTMLButtonElement !== 'undefined' &&
          target instanceof HTMLButtonElement) ||
        (typeof HTMLAnchorElement !== 'undefined' &&
          target instanceof HTMLAnchorElement);

      if (
        onInteractiveControl &&
        (event.code === 'Enter' ||
          event.code === 'NumpadEnter' ||
          event.code === 'Space')
      ) {
        return;
      }

      const mapped = mapKeyboardEventToMinitel(event, {
        insideTextInput: isTerminalTextBar,
      });
      if (!mapped) return;

      if (mapped.kind === 'functionKey') {
        event.preventDefault();
        handleFunctionKey(mapped.key);
        return;
      }

      const current = stateRef.current;
      if (current.mode === 'Ecoute' && current.backKeys && current.micState === 'on') {
        // Backward keyboard: a real Minitel sends every typed character on the backward channel.
        event.preventDefault();
        sendBackward(backwardBytesForChar(mapped.char));
        return;
      }
      if (
        (current.mode === 'Seul' || current.mode === 'Serveur') &&
        current.session === 'online' &&
        current.router &&
        current.router.lastOutput.input
      ) {
        event.preventDefault();
        const { state: nextRouter, effect } = stepRouterChar(
          current.router,
          mapped.char,
        );
        applyRouterOutcome(nextRouter, effect);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyRouterOutcome, handleFunctionKey, sendBackward]);

  const currentField = activeInputSpec(state.router);
  const serviceBadge = state.router
    ? `3615 ${serviceCode(state.router.activeServiceId, state.lang)}`
    : state.mode === 'Ecoute'
      ? tr('Écoute micro', 'Mic listening')
      : tr('Veille', 'Standby');

  const statusLabel = (() => {
    if (state.mode === 'Ecoute') {
      if (state.micState !== 'on') {
        return tr('Micro en attente', 'Waiting for microphone');
      }
      return state.carrierOn
        ? tr(
            `Réception micro · Porteuse V.23 (${CHANNELS.forward.baud / FRAME.bitsPerFrame} car/s)`,
            `Mic reception · V.23 carrier (${CHANNELS.forward.baud / FRAME.bitsPerFrame} char/s)`,
          )
        : tr('Écoute micro · En attente de porteuse', 'Mic listening · Waiting for carrier');
    }
    if (state.mode === 'Fichier') {
      if (state.file.status === 'decoding-fast') {
        return tr(
          `Mode Fichier · Décodage (${state.file.progressPct} %)`,
          `File mode · Decoding (${state.file.progressPct}%)`,
        );
      }
      if (state.file.status === 'playing-realtime') {
        return tr(
          `Mode Fichier · Lecture V.23 (${CHANNELS.forward.baud} bd)`,
          `File mode · V.23 playback (${CHANNELS.forward.baud} bd)`,
        );
      }
      if (state.file.status === 'done') {
        return tr(
          `Mode Fichier · ${state.file.fileName ?? 'fichier décodé'}`,
          `File mode · ${state.file.fileName ?? 'decoded file'}`,
        );
      }
      return tr('Mode Fichier', 'File mode');
    }
    const prefix = state.mode === 'Serveur' ? tr('Serveur HP · ', 'Speaker server · ') : '';
    if (state.session === 'start') {
      return `${prefix}${tr('Veille', 'Standby')}`;
    }
    if (state.session === 'connecting') {
      return `${prefix}${tr('Appel V.23', 'V.23 call')} · ${ANSWER_TONE_HZ} Hz…`;
    }
    return state.carrierOn
      ? `${prefix}${serviceBadge} · ${CHANNELS.forward.baud} bd`
      : `${prefix}${serviceBadge} · ${tr('En ligne', 'Online')}`;
  })();

  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const topbarRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!settingsOpen) return;
    const onPointerDown = (event: PointerEvent): void => {
      if (topbarRef.current && !topbarRef.current.contains(event.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [settingsOpen]);

  const isInteractiveServiceMode =
    state.mode === 'Seul' || state.mode === 'Serveur';
  // The LIBRE editor stays open (and keeps its drawing) while its author tries a challenge.
  const showLibreEditor =
    state.session !== 'start' &&
    (state.router?.activeServiceId === 'LIBRE' ||
      (libreTrying && state.router?.activeServiceId === 'DEFI'));
  const showFileDropOverlay =
    state.mode === 'Fichier' &&
    (state.file.status === 'idle' || state.file.status === 'error');

  return (
    <LangProvider lang={state.lang}>
    <div className="nm-app">
      <a href="#nm-terminal-main" className="nm-skip-link">
        {tr('Aller directement au terminal Minitel', 'Skip to the Minitel terminal')}
      </a>
      <header
        className="nm-topbar"
        ref={topbarRef}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && settingsOpen) {
            event.stopPropagation();
            setSettingsOpen(false);
          }
        }}
      >
        <div className="nm-brand">
          <h1 className="nm-brand-title">NeoMinitel</h1>
          <span className="nm-brand-meta">
            {`V.23 · ${CHANNELS.forward.baud} / ${CHANNELS.backward.baud} ${tr('bauds', 'baud')}`}
          </span>
          <div className="nm-lang-switch" role="group" aria-label={tr('Langue', 'Language')}>
            <button
              type="button"
              className="nm-btn"
              lang="fr"
              aria-pressed={state.lang === 'fr'}
              title="Français"
              onClick={() => handleSetLang('fr')}
            >
              FR
            </button>
            <button
              type="button"
              className="nm-btn"
              lang="en"
              aria-pressed={state.lang === 'en'}
              title="English"
              onClick={() => handleSetLang('en')}
            >
              EN
            </button>
          </div>
        </div>

        <button
          type="button"
          className="nm-btn nm-settings-btn"
          aria-expanded={settingsOpen}
          aria-controls="nm-toolbar"
          aria-haspopup="true"
          onClick={() => setSettingsOpen((open) => !open)}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          {tr('Réglages', 'Settings')}
        </button>

        <ModeBar
          mode={state.mode}
          onSelectMode={(mode) => {
            setSettingsOpen(false);
            handleSelectMode(mode);
          }}
        />

        <div
          id="nm-toolbar"
          className="nm-toolbar"
          role="toolbar"
          aria-label={tr('Réglages du terminal', 'Terminal settings')}
          data-open={settingsOpen ? 'true' : 'false'}
        >
          <button
            type="button"
            className="nm-btn nm-fullscreen-btn"
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? tr('Quitter le plein écran', 'Exit fullscreen') : tr('Plein écran', 'Fullscreen')}
            title={tr('Masque les barres du navigateur : le terminal gagne la hauteur qui lui manque', 'Hides the browser bars: the terminal gains the height it was missing')}
            onClick={handleToggleFullscreen}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              {isFullscreen ? (
                <path d="M6 2v4H2M10 14v-4h4M6 2 2 6M14 10l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              ) : (
                <path d="M2 6V2h4M14 10v4h-4M2 6l4-4M14 10l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
              )}
            </svg>
            {isFullscreen ? (
              <span className="nm-fullscreen-label">{tr('Quitter le plein écran', 'Exit fullscreen')}</span>
            ) : (
              <span className="nm-fullscreen-label">{tr('Plein écran', 'Fullscreen')}</span>
            )}
          </button>

          {state.mode !== 'Ecoute' && (
            <button
              type="button"
              className="nm-btn"
              aria-pressed={state.muted}
              onClick={handleToggleMute}
            >
              {state.muted ? tr('Son : Muet', 'Sound: Muted') : tr('Son : Activé', 'Sound: On')}
            </button>
          )}

          <button
            type="button"
            className="nm-btn"
            aria-pressed={state.palette === 'nb'}
            onClick={() => dispatch({ type: 'TOGGLE_PALETTE' })}
          >
            {state.palette === 'couleur'
              ? tr('Palette : Couleur', 'Palette: Colour')
              : tr('Palette : N&B Minitel 1', 'Palette: B&W Minitel 1')}
          </button>

          <button
            type="button"
            className="nm-btn"
            aria-pressed={state.crtEnabled}
            onClick={() => dispatch({ type: 'TOGGLE_CRT' })}
          >
            {tr('Tube cathodique', 'CRT tube')}
          </button>

          <button
            type="button"
            className="nm-btn"
            aria-pressed={state.hudVisible}
            onClick={handleToggleHudVisible}
          >
            {state.hudVisible ? tr('Fermer le capot', 'Close the hood') : tr('Sous le capot', 'Under the hood')}
          </button>
        </div>
      </header>

      {(state.rawAudioWarning || state.noCarrierHint || state.notice) && (
        <div className="nm-banners">
          {state.rawAudioWarning && state.mode === 'Ecoute' && (
            <div className="nm-banner nm-banner-warn" role="status">
              {state.rawAudioWarning}
            </div>
          )}
          {state.noCarrierHint && state.mode === 'Ecoute' && (
            <div className="nm-banner nm-banner-hint" role="status">
              {tr(
                "Aucune porteuse V.23 entendue depuis 10 s : montez le volume de l'appareil serveur et rapprochez son haut-parleur du microphone.",
                'No V.23 carrier heard for 10 s: turn up the volume of the server device and move its speaker closer to the microphone.',
              )}
            </div>
          )}
          {state.notice && (
            <div className="nm-banner nm-banner-warn" role="alert">
              {state.notice}
            </div>
          )}
        </div>
      )}

      <main className="nm-stage">
        <div
          className="nm-workspace"
          data-hud-open={state.hudVisible || showLibreEditor ? 'true' : 'false'}
        >
          <MinitelShell
            online={state.session === 'online'}
            statusLabel={statusLabel}
            chinControls={
              <div
                className="nm-chin-switches"
                role="group"
                aria-label={tr('Aides de réception du terminal', 'Terminal reception aids')}
              >
                <button
                  type="button"
                  className="nm-chin-switch"
                  aria-pressed={state.threshold === 'adaptive'}
                  title={tr(
                    'Recale automatiquement la radio si l’émetteur est déréglé',
                    'Retunes the radio automatically if the transmitter is off-tune',
                  )}
                  onClick={handleToggleThreshold}
                >
                  <span
                    className="nm-chin-dot"
                    data-active={state.threshold === 'adaptive' ? 'true' : 'false'}
                    aria-hidden="true"
                  />
                  <span>{tr('Accord auto', 'Auto tuning')}</span>
                </button>
                <button
                  type="button"
                  className="nm-chin-switch"
                  aria-pressed={state.rxChannel === 'backward'}
                  title={tr(
                    `Écoute la voie retour (${CHANNELS.backward.baud} bauds, ${CHANNELS.backward.markHz}/${CHANNELS.backward.spaceHz} Hz) sur les fichiers audio et au microphone`,
                    `Listens to the return channel (${CHANNELS.backward.baud} baud, ${CHANNELS.backward.markHz}/${CHANNELS.backward.spaceHz} Hz) on audio files and on the microphone`,
                  )}
                  onClick={handleToggleRxChannel}
                >
                  <span
                    className="nm-chin-dot"
                    data-active={state.rxChannel === 'backward' ? 'true' : 'false'}
                    aria-hidden="true"
                  />
                  <span>{tr('Écoute voie retour', 'Listen to return channel')}</span>
                </button>
                {(state.mode === 'Ecoute' || state.mode === 'Serveur') && (
                  <button
                    type="button"
                    className="nm-chin-switch"
                    aria-pressed={state.backKeys}
                    title={
                      state.mode === 'Ecoute'
                        ? tr(
                            `Envoie vos touches au serveur par le son, à ${CHANNELS.backward.baud} bauds`,
                            `Sends your keys to the server by sound, at ${CHANNELS.backward.baud} baud`,
                          )
                        : tr(
                            `Écoute au micro les touches envoyées par le terminal, à ${CHANNELS.backward.baud} bauds`,
                            `Listens on the microphone for the keys sent by the terminal, at ${CHANNELS.backward.baud} baud`,
                          )
                    }
                    onClick={handleToggleBackKeys}
                  >
                    <span
                      className="nm-chin-dot"
                      data-active={state.backKeys ? 'true' : 'false'}
                      aria-hidden="true"
                    />
                    <span>{tr('Clavier voie retour', 'Return channel keyboard')}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="nm-chin-switch"
                  aria-pressed={state.voteOn}
                  title={tr(
                    'Répare la page en combinant plusieurs écoutes (touche Répétition)',
                    'Repairs the page by combining several receptions (Repeat key)',
                  )}
                  onClick={handleToggleVote}
                >
                  <span
                    className="nm-chin-dot"
                    data-active={state.voteOn ? 'true' : 'false'}
                    aria-hidden="true"
                  />
                  <span>
                    {(getActiveVoteSummary(state.votes)?.receptions ?? 0) >= 2
                      ? `Vote (${getActiveVoteSummary(state.votes)?.receptions}×)`
                      : 'Vote'}
                  </span>
                </button>
              </div>
            }
            footerSlot={
              <div className="nm-terminal-controls">
                {state.mode === 'Serveur' && state.session !== 'start' && (
                  <div
                    className="nm-server-bar"
                    role="group"
                    aria-label={tr('Diffusion rapide mode Serveur', 'Quick broadcast in Server mode')}
                  >
                    <span className="nm-server-bar-label">
                      {tr('Diffuser sur haut-parleur :', 'Play on the speaker:')}
                    </span>
                    <div className="nm-server-pills">
                      {ALL_SERVICE_IDS.map((svcId) => (
                        <button
                          key={svcId}
                          type="button"
                          className="nm-btn"
                          aria-pressed={state.router?.activeServiceId === svcId}
                          onClick={() => handleQuickLaunchService(svcId)}
                        >
                          3615 {serviceCode(svcId, state.lang)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {state.mode === 'Serveur' && state.session !== 'start' && (
                  <BroadcastPanel
                    on={state.broadcast.on}
                    passes={state.broadcast.passes}
                    siteUrl={siteUrl}
                    onToggle={handleToggleBroadcast}
                  />
                )}

                {isInteractiveServiceMode &&
                  state.session === 'online' &&
                  state.router?.lastOutput.downloadWav && (
                    <div
                      className="nm-wav-bar"
                      role="group"
                      aria-label={tr('Écoute sur un second appareil', 'Listen on a second device')}
                    >
                      <span className="nm-server-bar-label">
                        {tr(
                          `Archive audio (${state.router.lastOutput.downloadWav.label}) :`,
                          `Audio archive (${state.router.lastOutput.downloadWav.label}):`,
                        )}
                      </span>
                      <div className="nm-wav-links">
                        <a
                          className="nm-btn nm-wav-link"
                          href={resolvePublicAssetUrl(
                            state.router.lastOutput.downloadWav.url,
                          )}
                          download={state.router.lastOutput.downloadWav.filename}
                        >
                          {tr('Télécharger le .wav', 'Download the .wav')}
                        </a>
                        <a
                          className="nm-btn nm-wav-link"
                          href={resolvePublicAssetUrl(
                            state.router.lastOutput.downloadWav.url,
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {tr('Lire sur un autre appareil', 'Play on another device')}
                        </a>
                      </div>
                    </div>
                  )}

                {isInteractiveServiceMode &&
                  state.session === 'online' &&
                  state.pageComplete &&
                  state.router &&
                  streamedOutputKey(state.router.lastOutput) === undefined &&
                  state.router.lastOutput.bytes.length > 1 && (
                    <PostcardBar
                      pageBytes={state.router.lastOutput.bytes}
                      postcard={postcard}
                      preparing={postcardPreparing}
                      canShareFiles={canShareFiles}
                      onPrepare={handlePreparePostcard}
                      onShare={handleSharePostcard}
                      onDownload={handleDownloadPostcard}
                    />
                  )}

                {isInteractiveServiceMode &&
                  state.session === 'online' &&
                  currentField &&
                  state.router && (
                    <InputOverlay
                      field={currentField}
                      value={state.router.inputBuffer}
                      onChangeText={handleSetInputText}
                      onSubmitEnvoi={() => handleFunctionKey('Envoi')}
                    />
                  )}

                {isInteractiveServiceMode && (
                  <FunctionKeys
                    online={state.session !== 'start'}
                    onPressKey={handleFunctionKey}
                  />
                )}

                {state.mode === 'Ecoute' && state.micState === 'on' && (
                  <div className="nm-server-bar">
                    <span className="nm-server-bar-label">
                      {tr(
                        'Microphone actif — les pages V.23 reçues se dessinent automatiquement.',
                        'Microphone on: received V.23 pages draw themselves automatically.',
                      )}
                    </span>
                    <button
                      type="button"
                      className="nm-btn nm-btn-fin"
                      onClick={handleDisconnect}
                    >
                      {tr("Couper l'écoute", 'Stop listening')}
                    </button>
                  </div>
                )}

                {state.mode === 'Fichier' && (
                  <FileModeBar
                    fileState={state.file}
                    hasLoadedBuffer={loadedWavRef.current !== null}
                    onSelectWavFile={handleSelectWavFile}
                    onToggleRealtime={handleToggleFileRealtime}
                    onReplayFast={handleReplayWavFast}
                    onReplayRealtime={handleReplayWavRealtime}
                    onStopPlayback={handleStopWavPlayback}
                  />
                )}
              </div>
            }
          >
            <div
              style={{ position: 'relative' }}
              onDragOver={
                state.mode === 'Fichier'
                  ? (e) => e.preventDefault()
                  : undefined
              }
              onDrop={state.mode === 'Fichier' ? handleViewportDrop : undefined}
            >
              <ScreenCanvas
                screen={state.shown}
                palette={state.palette}
                crt={state.crtEnabled}
                ariaSummary={state.completedAriaSummary}
              />

              {(state.mode === 'Seul' || state.mode === 'Serveur') &&
                state.session === 'start' && (
                  <StartScreen
                    mode={state.mode}
                    onConnect={() => void handleConnect()}
                  />
                )}

              {state.mode === 'Ecoute' && state.micState !== 'on' && (
                <MicPermission
                  micState={state.micState}
                  errorMessage={state.micError}
                  onRequestMic={() => void startEcouteMicrophone()}
                  onFallbackSeul={() => handleSelectMode('Seul')}
                />
              )}

              {showFileDropOverlay && (
                <FileDrop
                  fileState={state.file}
                  onSelectWavFile={handleSelectWavFile}
                  onToggleRealtime={handleToggleFileRealtime}
                />
              )}
            </div>
          </MinitelShell>

          {(showLibreEditor || state.hudVisible) && (
            <div className="nm-side-column">
              {showLibreEditor && (
                <LibreEditor
                  onSend={handleLibreSend}
                  onExportWav={handleLibreExportWav}
                  onTryChallenge={handleTryChallenge}
                />
              )}

              {state.hudVisible && (
                <MathHud
                  visible={state.hudVisible}
                  onToggleVisible={handleToggleHudVisible}
                  thresholdMode={state.threshold}
                  onToggleThreshold={handleToggleThreshold}
                  rxChannel={state.rxChannel}
                  onToggleRxChannel={handleToggleRxChannel}
                  voteOn={state.voteOn}
                  onToggleVote={handleToggleVote}
                  bufferRef={hudBufferRef}
                  quality={state.quality}
                  cps={state.cps}
                  parityErrors={state.errors.parity}
                  framingErrors={state.errors.framing}
                  voteSummary={getActiveVoteSummary(state.votes)}
                  berPoints={state.berPoints}
                  onClearBerPoints={handleClearBerPoints}
                  showBerChart={state.router?.activeServiceId === 'MATHS'}
                  voteProgression={getActiveVoteProgression(state.votes)}
                  showVoteCerPanel={
                    (state.router ? basePageId(state.router.lastOutput.pageId) === 'maths/vote' : false) ||
                    (getActiveVoteSummary(state.votes)?.receptions ?? 0) >= 2
                  }
                  canAutoRepeatVote={
                    state.mode === 'Seul' &&
                    state.session !== 'start' &&
                    state.router !== null
                  }
                  autoRepeatingVote={state.autoRepeatTarget > 0}
                  onRunSevenReceptions={handleRunSevenReceptions}
                  simSlot={
                    state.mode === 'Seul' ? (
                      <SimControls
                        sim={state.sim}
                        canReplay={
                          state.session !== 'start' && state.router !== null
                        }
                        disabled={state.router ? streamedOutputKey(state.router.lastOutput) !== undefined : false}
                        onChangeSim={handleChangeSim}
                        onReplaySeeded={handleReplaySeeded}
                      />
                    ) : undefined
                  }
                />
              )}
            </div>
          )}
        </div>
      </main>
    </div>
    </LangProvider>
  );
}
