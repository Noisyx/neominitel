import type { ChannelId, DiagEvent, ModemError, QualityEvent } from '../modem';
import type { Cell, FunctionKey, Screen } from '../videotex';
import type { HauntingName } from '../services/types';

export interface SimParams {
  ebN0Db: number | null;
  offsetHz: number;
  clockPct: number;
  hum: boolean;
  bursts: boolean;
  seed: number;
}

export const DEFAULT_SIM_PARAMS: SimParams = {
  ebN0Db: null,
  offsetHz: 0,
  clockPct: 0,
  hum: false,
  bursts: false,
  seed: 0x1985_3615,
};

/** What a WAV export is for: the LIBRE download (48 kHz) or a sound postcard (16 kHz, neominitel-plus). */
export type WavExportPurpose = 'libre' | 'postcard';

/** Sample rate of a sound postcard: 16 kHz, like the FANTOME files (about 32 kB per second). */
export const POSTCARD_SAMPLE_RATE = 16000;

export type ToWorker =
  | { t: 'init'; sampleRate: number }
  | {
      t: 'transmit';
      id: number;
      bytes: Uint8Array;
      pageId: string;
      simulate: boolean;
      /** When true, prepend the V.23 connection sequence (2100 Hz answer tone + carrier) before the page. */
      withConnectionSequence?: boolean;
      /** 3615 MATHS bench: stream this many PN9 frames right after the Videotex page completes. */
      testPattern?: { frames: number };
    }
  | { t: 'ackBlock'; id: number }
  | { t: 'stopTransmit' }
  | { t: 'setSim'; sim: SimParams }
  | { t: 'setThreshold'; mode: 'fixed' | 'adaptive' }
  /** Receive channel of the demodulator (3615 FANTOME L5, "Écoute voie retour"); default 'forward'. */
  | { t: 'setRxChannel'; channel: ChannelId }
  | { t: 'capturePort'; port: MessagePort; sampleRate: number }
  | { t: 'stopCapture' }
  | { t: 'decodeFile'; id?: number; data: ArrayBuffer; realtime: boolean }
  /** 3615 DEFI: synthesize a haunted transmission and stream it in real time (simulator off). */
  | { t: 'transmitHaunted'; id: number; bytes: Uint8Array; haunting: HauntingName; seed: number; decoyBytes?: Uint8Array }
  /** 3615 LIBRE: modulate a page (with the connection sequence) into a 16-bit WAV file. */
  | { t: 'exportWav'; id: number; bytes: Uint8Array; sampleRate?: number; purpose?: WavExportPurpose }
  /** Backward keyboard, terminal side: modulate these bytes at 75 baud for the speaker. */
  | { t: 'sendBackward'; id: number; bytes: Uint8Array; sampleRate: number }
  /** Backward keyboard, server side: microphone port for the backward key receiver. */
  | { t: 'backCapturePort'; port: MessagePort; sampleRate: number }
  | { t: 'stopBackCapture' }
  | { t: 'reset' };

export type TimedEvent = { atSample: number } & (
  | { e: 'diff'; cells: [row: number, col: number, cell: Cell][] }
  | {
      e: 'rxStats';
      chars: number;
      parityErrors: number;
      framingErrors: number;
      sampleRate: number;
    }
  | { e: 'pageStart' }
  | { e: 'pageEnd'; screen: Screen; visitedMask?: Uint8Array }
  | { e: 'carrier'; on: boolean }
  | { e: 'connect' }
  | { e: 'quality'; q: QualityEvent }
  | { e: 'diag'; d: DiagEvent; spectrumDb: Float32Array; sampleRate: number }
  | {
      e: 'ber';
      ebN0Db: number;
      bits: number;
      errors: number;
      lo: number;
      hi: number;
    }
  | { e: 'key'; key: FunctionKey }
  /** Backward keyboard (task 17): a character typed on the terminal device. */
  | { e: 'keyChar'; char: string }
);

export type WorkerError = ModemError | { kind: 'internal'; message: string };

export type FromWorker =
  | {
      t: 'block';
      id: number;
      audio: Float32Array;
      startSample: number;
      sampleRate?: number;
      events: TimedEvent[];
      done?: boolean;
    }
  | { t: 'live'; events: TimedEvent[] }
  | { t: 'fileProgress'; done: number; total: number }
  | { t: 'wavExport'; id: number; data: ArrayBuffer; purpose: WavExportPurpose }
  | { t: 'backAudio'; id: number; audio: Float32Array; sampleRate: number }
  | { t: 'error'; error: WorkerError };
