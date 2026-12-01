import captureWorkletUrl from './capture.worklet?worker&url';

export const RAW_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};

export interface RawAudioSettingsSummary {
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
  sampleRate?: number;
  channelCount?: number;
}

export interface RawAudioCheckResult {
  rawOk: boolean;
  settings: RawAudioSettingsSummary;
  /** Explanation (French, or English with `lang: 'en'`) of ignored raw-audio constraints when `rawOk === false`. */
  warningMessage: string | null;
}

/** Language of the messages built here (`fr` when missing). Local pick: src/audio stays free of src/ui. */
export type CaptureLang = 'fr' | 'en';
function pick(lang: CaptureLang | undefined, fr: string, en: string): string {
  return lang === 'en' ? en : fr;
}

function formatFlagFr(val: boolean | undefined, lang?: CaptureLang): string {
  if (val === true) return pick(lang, 'activé', 'on');
  if (val === false) return pick(lang, 'désactivé', 'off');
  return pick(lang, 'inconnu', 'unknown');
}

/**
 * Pure check inspecting `MediaTrackSettings` returned by the browser after requesting
 * `{ echoCancellation: false, noiseSuppression: false, autoGainControl: false }` (Req 10.2).
 */
export function evaluateRawAudioSettings(
  rawSettings: MediaTrackSettings | RawAudioSettingsSummary,
  lang?: CaptureLang,
): RawAudioCheckResult {
  const settings: RawAudioSettingsSummary = {
    echoCancellation: rawSettings.echoCancellation,
    noiseSuppression: rawSettings.noiseSuppression,
    autoGainControl: rawSettings.autoGainControl,
    sampleRate: rawSettings.sampleRate,
    channelCount: rawSettings.channelCount,
  };

  const ignored =
    settings.echoCancellation === true ||
    settings.noiseSuppression === true ||
    settings.autoGainControl === true;

  if (!ignored) {
    return {
      rawOk: true,
      settings,
      warningMessage: null,
    };
  }

  const details = [
    `${pick(lang, 'annulation d’écho : ', 'echo cancellation: ')}${formatFlagFr(settings.echoCancellation, lang)}`,
    `${pick(lang, 'réduction de bruit : ', 'noise suppression: ')}${formatFlagFr(settings.noiseSuppression, lang)}`,
    `${pick(lang, 'gain automatique : ', 'auto gain: ')}${formatFlagFr(settings.autoGainControl, lang)}`,
  ].join(', ');

  return {
    rawOk: false,
    settings,
    warningMessage: pick(
      lang,
      `Attention : le navigateur applique un traitement audio qui peut dégrader le signal V.23 (${details}).`,
      `Warning: the browser applies audio processing that may degrade the V.23 signal (${details}).`,
    ),
  };
}

export type CaptureErrorKind =
  | 'denied'
  | 'no-device'
  | 'insecure-context'
  | 'unsupported'
  | 'unknown';

export interface CaptureFailure {
  kind: CaptureErrorKind;
  message: string;
}

export function classifyCaptureError(err: unknown, lang?: CaptureLang): CaptureFailure {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return {
      kind: 'insecure-context',
      message: pick(
        lang,
        'L’accès au microphone nécessite une page servie en HTTPS (ou localhost en développement).',
        'Microphone access requires a page served over HTTPS (or localhost in development).',
      ),
    };
  }

  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError'
  ) {
    return {
      kind: 'denied',
      message: pick(
        lang,
        'L’autorisation d’utiliser le microphone a été refusée.',
        'Permission to use the microphone was denied.',
      ),
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      kind: 'no-device',
      message: pick(
        lang,
        'Aucun microphone n’a été détecté sur cet appareil.',
        'No microphone was detected on this device.',
      ),
    };
  }
  return {
    kind: 'unknown',
    message:
      err instanceof Error
        ? pick(
            lang,
            `Impossible d’ouvrir le microphone (${err.message}).`,
            `Could not open the microphone (${err.message}).`,
          )
        : pick(lang, 'Impossible d’ouvrir le microphone.', 'Could not open the microphone.'),
  };
}

export interface ActiveMicCapture {
  /** Port to transfer directly to `line.worker.ts` (`{ t: 'capturePort', port, sampleRate }`). */
  workerPort: MessagePort;
  sampleRate: number;
  rawCheck: RawAudioCheckResult;
  stop(): void;
}

export type StartCaptureResult =
  | { ok: true; value: ActiveMicCapture }
  | { ok: false; error: CaptureFailure };

type AudioContextConstructor = typeof AudioContext;

function getAudioContextCtor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & { webkitAudioContext?: AudioContextConstructor };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * Requests raw microphone audio, checks `track.getSettings()`, instantiates the capture
 * `AudioWorkletNode`, and wires a direct `MessageChannel` to the DSP Web Worker.
 */
export async function startMicrophoneCapture(lang?: CaptureLang): Promise<StartCaptureResult> {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return {
      ok: false,
      error: {
        kind: 'insecure-context',
        message: pick(
          lang,
          'L’accès au microphone nécessite HTTPS (ou localhost en développement).',
          'Microphone access requires HTTPS (or localhost in development).',
        ),
      },
    };
  }

  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return {
      ok: false,
      error: {
        kind: 'unsupported',
        message: pick(
          lang,
          'Ce navigateur ne prend pas en charge la capture microphone WebRTC.',
          'This browser does not support WebRTC microphone capture.',
        ),
      },
    };
  }

  const Ctor = getAudioContextCtor();
  if (!Ctor) {
    return {
      ok: false,
      error: {
        kind: 'unsupported',
        message: pick(lang, 'Web Audio API indisponible sur ce navigateur.', 'Web Audio API unavailable in this browser.'),
      },
    };
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: RAW_AUDIO_CONSTRAINTS,
      video: false,
    });
  } catch (err) {
    return { ok: false, error: classifyCaptureError(err, lang) };
  }

  const track = stream.getAudioTracks()[0];
  const rawSettings = track && typeof track.getSettings === 'function'
    ? track.getSettings()
    : {};
  const rawCheck = evaluateRawAudioSettings(rawSettings, lang);

  let ctx: AudioContext | null = null;
  try {
    ctx = new Ctor();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (!ctx.audioWorklet) {
      throw new Error(pick(lang, 'AudioWorklet non pris en charge', 'AudioWorklet not supported'));
    }

    await ctx.audioWorklet.addModule(captureWorkletUrl);

    const sourceNode = ctx.createMediaStreamSource(stream);
    const workletNode = new AudioWorkletNode(
      ctx,
      'neominitel-capture-processor',
      {
        numberOfInputs: 1,
        numberOfOutputs: 0,
        channelCount: 1,
      },
    );

    const channel = new MessageChannel();
    workletNode.port.postMessage(
      { t: 'attachPort', port: channel.port1 },
      [channel.port1],
    );
    sourceNode.connect(workletNode);

    let stopped = false;
    const activeCtx = ctx;

    return {
      ok: true,
      value: {
        workerPort: channel.port2,
        sampleRate: activeCtx.sampleRate,
        rawCheck,
        stop(): void {
          if (stopped) return;
          stopped = true;
          try {
            workletNode.port.postMessage({ t: 'stop' });
          } catch {
            // Port may already be closed
          }
          sourceNode.disconnect();
          workletNode.disconnect();
          for (const t of stream.getTracks()) {
            t.stop();
          }
          void activeCtx.close();
        },
      },
    };
  } catch (err) {
    for (const t of stream.getTracks()) {
      t.stop();
    }
    if (ctx) {
      void ctx.close();
    }
    return { ok: false, error: classifyCaptureError(err, lang) };
  }
}
