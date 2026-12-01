export type FantomeLevelId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5';

export type FantomeFeature =
  | 'none'
  | 'parity'
  | 'adaptive'
  | 'vote'
  | 'backward';

export type LevelDamage =
  | { readonly kind: 'clean' }
  | { readonly kind: 'noise'; readonly ebN0Db: number }
  | {
      readonly kind: 'offset';
      readonly offsetHz: number;
      readonly ebN0Db: number;
    }
  | {
      readonly kind: 'whisper';
      readonly ebN0Db: number;
      readonly repeats: number;
      readonly gapMs: number;
      /**
       * Optional periodic interference burst wave (constant frequency across the WAV with a +3/7
       * beat per repetition): ensures >= 50% single-pass code-row CER while keeping clean spans
       * at high Eb/N0 so acoustic playback preserves wide SNR/clock/echo margin.
       */
      readonly burstWave?: {
        readonly cyclesPerPass: number;
        readonly duty: number;
        readonly burstEbN0Db: number;
      };
    }
  | {
      readonly kind: 'backward';
      readonly decoyPage: string;
      readonly ebN0Db: number;
    };

/** English variant of a level: own transmission page, secret code and seed. Damage is shared. */
export interface LevelSourceEn {
  readonly transmissionPage: string;
  readonly code: string;
  readonly seed: number;
  /** Level 5 only: English decoy page id (`fantome/decoy-l5@en`). */
  readonly decoyPage?: string;
}

export interface LevelSource {
  readonly id: FantomeLevelId;
  readonly title: string;
  readonly storyPage: string;
  readonly transmissionPage: string;
  readonly codeRow: number;
  readonly code: string;
  readonly hint: string;
  readonly damage: LevelDamage;
  readonly feature: FantomeFeature;
  readonly seed: number;
  /** Optional English recording (3615 GHOST in English mode). */
  readonly en?: LevelSourceEn;
}

/** English recording of a level in the manifest (same salt as the French code hash). */
export interface ManifestLevelEn {
  readonly wav: string;
  readonly codeHash: string;
  readonly seedUsed: number;
}

export interface ManifestLevel {
  readonly id: FantomeLevelId;
  readonly title: string;
  readonly hint: string;
  readonly storyPage: string;
  readonly wav: string;
  readonly feature: FantomeFeature;
  readonly codeHash: string;
  readonly seedUsed: number;
  /** English recording; absent: English mode falls back to the French recording. */
  readonly en?: ManifestLevelEn;
}

export interface FantomeManifest {
  readonly version: 1;
  readonly salt: string;
  readonly levels: readonly ManifestLevel[];
}
