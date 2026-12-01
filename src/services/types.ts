import type { FunctionKey } from '../videotex';

export type { FunctionKey };

export type ServiceId = 'SOMMAIRE' | 'MATHS' | 'FANTOME' | 'LIBRE' | 'GALERIE' | 'DEFI';

/**
 * Language of the pages and of the interface (i18n spec). French is the original; English is a
 * translation. A missing language means French.
 */
export type Lang = 'fr' | 'en';
export const LANGS: readonly Lang[] = ['fr', 'en'];

/** Start of the key line of a 3615 DEFI page; the worker finds the secret word right after it. */
export const DEFI_KEY_PREFIX = 'CLEF : ';
/** Key line prefixes in every language (the worker looks for any of them). */
export const DEFI_KEY_PREFIXES: Readonly<Record<Lang, string>> = { fr: DEFI_KEY_PREFIX, en: 'KEY : ' };

/** Ids of the FANTOME hauntings a challenge can use (neominitel-plus). */
export type HauntingName = 'parasites' | 'desaccord' | 'murmure' | 'retour';

export interface ServiceInput {
  kind: 'key';
  key: FunctionKey;
  /** Current text of the terminal's local input field. */
  text: string;
  /** Language of the page to send back (default French). */
  lang?: Lang;
}

export interface InputFieldSpec {
  /** 1-indexed page row (1..24). */
  row: number;
  /** 1-indexed starting column (1..40). */
  col: number;
  /** Maximum number of characters accepted in this field. */
  maxLength: number;
}

export interface ServiceOutput {
  /** Stable page identifier used for per-page majority voting. */
  pageId: string;
  /** 7-bit Videotex stream produced by `encodePage`. */
  bytes: Uint8Array;
  /** Optional local-echo input field active on this page. */
  input?: InputFieldSpec;
  /** 3615 MATHS bench: append PN9 test frames after the page. */
  testPattern?: { frames: number };
  /** 3615 FANTOME: stream and decode this WAV path instead of `bytes` (simulator off). */
  playWav?: string;
  /**
   * 3615 DEFI (neominitel-plus): the worker synthesizes this page with a FANTOME haunting and
   * streams it like `playWav` (simulator off). `decoyBytes` go on the forward channel for `retour`.
   */
  playHaunted?: {
    readonly bytes: Uint8Array;
    readonly haunting: HauntingName;
    readonly seed: number;
    readonly decoyBytes?: Uint8Array;
  };
  /** 3615 FANTOME: optional direct WAV link so the player can play it from another device. */
  downloadWav?: {
    readonly url: string;
    readonly filename: string;
    readonly label: string;
  };
}

export interface Service<S> {
  id: ServiceId;
  /** First page of the service, in `lang` (default French). */
  init(lang?: Lang): [S, ServiceOutput];
  handle(s: S, input: ServiceInput): [S, ServiceOutput | null];
}
