import {
  FANTOME_ACCUEIL_PAGE,
  FANTOME_FINAL_PAGE,
  FANTOME_GUIDE_PAGE,
  FANTOME_STORY_L1_PAGE,
  FANTOME_STORY_L2_PAGE,
  FANTOME_STORY_L3_PAGE,
  FANTOME_STORY_L4_PAGE,
  FANTOME_STORY_L5_PAGE,
} from '../../content/pages/fantome';
import defaultManifestJson from '../fantome/manifest.json';
import {
  checkFantomeCodeSync,
  createFantomeProgressStore,
  type FantomeManifest,
  type FantomeProgressStore,
  type ManifestLevel,
} from '../fantome';
import { COLOURS, encodePage, type PageSource } from '../videotex';
import { localizedId, localizePage, tr } from './localize';
import type { InputFieldSpec, Lang, Service, ServiceInput, ServiceOutput } from './types';

export const FANTOME_MENU_INPUT: InputFieldSpec = {
  row: 21,
  col: 17,
  maxLength: 2,
};

export const FANTOME_CODE_INPUT: InputFieldSpec = {
  row: 15,
  col: 14,
  maxLength: 16,
};

const STORY_PAGES_BY_ID: Readonly<Record<string, PageSource>> = {
  'fantome/story-l1': FANTOME_STORY_L1_PAGE,
  'fantome/story-l2': FANTOME_STORY_L2_PAGE,
  'fantome/story-l3': FANTOME_STORY_L3_PAGE,
  'fantome/story-l4': FANTOME_STORY_L4_PAGE,
  'fantome/story-l5': FANTOME_STORY_L5_PAGE,
};

export type FantomeReturnView = 'menu' | 'story' | 'receiving' | 'answer' | 'wrong';

export type FantomeViewState =
  | { readonly kind: 'menu' }
  | { readonly kind: 'locked'; readonly attemptedLevel: number }
  | { readonly kind: 'story'; readonly levelIndex: number }
  | { readonly kind: 'receiving'; readonly levelIndex: number }
  | { readonly kind: 'answer'; readonly levelIndex: number }
  | { readonly kind: 'wrong'; readonly levelIndex: number }
  | { readonly kind: 'success'; readonly levelIndex: number }
  | {
      readonly kind: 'guide';
      readonly returnTo: FantomeReturnView;
      readonly levelIndex: number | null;
    }
  | { readonly kind: 'final' };

export interface FantomeState {
  /** Number of cleared levels (`0..levels.length`); highest accessible level is `unlocked + 1`. */
  readonly unlocked: number;
  readonly view: FantomeViewState;
}

function wrapTextWords(text: string, maxCols: number): string[] {
  const normalized = text.replace(/[«»]/g, '"').replace(/’/g, ' ');
  const words = normalized.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const cleanWord = word.replace(/'/g, ' ');
    if (current.length === 0) {
      current = cleanWord.slice(0, maxCols);
    } else if (current.length + 1 + cleanWord.length <= maxCols) {
      current += ` ${cleanWord}`;
    } else {
      lines.push(current);
      current = cleanWord.slice(0, maxCols);
    }
  }
  if (current.length > 0) {
    lines.push(current);
  }
  return lines;
}

/**
 * English titles and hints of the levels, keyed by level id (the manifest ones are French).
 * The secret codes never appear here.
 */
const LEVEL_TEXT_EN: Readonly<Record<string, { readonly title: string; readonly hint: string }>> = {
  L1: {
    title: 'First contact',
    hint:
      'No radio anomaly on this first watch: let the page display fully and read the key on the cyan banner.',
  },
  L2: {
    title: 'Interference',
    hint:
      'The 7E1 parity bit flags bytes damaged by hatched blocks without shifting the rest of the page: ' +
      'just read the green banner left intact.',
  },
  L3: {
    title: 'The mistuned radio',
    hint:
      'The transmitter drifts by +380 Hz: turn on "Auto tuning" under the Minitel screen (or in ' +
      '"Under the hood"), then listen again to recenter the threshold.',
  },
  L4: {
    title: 'The whisper',
    hint:
      'A single listen is drowned in hiss, but the tape repeats the page 7 times: keep "Vote" on ' +
      'under the screen until all 7 passes are over.',
  },
  L5: {
    title: 'The return voice',
    hint:
      'The high page is a decoy: the real message runs at 75 baud in the low band. ' +
      'Turn on "Listen to return channel" under the screen, then listen again.',
  },
};

function levelTitle(level: ManifestLevel, lang: Lang | undefined): string {
  return lang === 'en' ? (LEVEL_TEXT_EN[level.id]?.title ?? level.title) : level.title;
}

function levelHint(level: ManifestLevel, lang: Lang | undefined): string {
  return lang === 'en' ? (LEVEL_TEXT_EN[level.id]?.hint ?? level.hint) : level.hint;
}

/** Status line of exactly 40 characters (English pages only). */
function statusEn(left: string, right: string): string {
  return left + ' '.repeat(Math.max(1, 40 - left.length - right.length)) + right;
}

/** Recording of a level in `lang`: the English one in English mode, French when the level has none. */
function levelRecording(level: ManifestLevel, lang?: Lang): { wav: string; suffix: string } {
  return lang === 'en' && level.en !== undefined
    ? { wav: level.en.wav, suffix: '.en' }
    : { wav: level.wav, suffix: '' };
}

function downloadMeta(
  level: ManifestLevel,
  lang?: Lang,
): NonNullable<ServiceOutput['downloadWav']> {
  const rec = levelRecording(level, lang);
  const cleanRel = rec.wav.replace(/^\/+/, '');
  return {
    url: `/${cleanRel}`,
    filename: `neominitel-${level.id.toLowerCase()}${rec.suffix}.wav`,
    label: `${level.id} · ${levelTitle(level, lang)}`,
  };
}

function encodePageToOutput(
  source: PageSource,
  lang?: Lang,
  extras?: Partial<Omit<ServiceOutput, 'pageId' | 'bytes'>>,
): ServiceOutput {
  const page = localizePage(source, lang);
  const res = encodePage(page);
  return {
    pageId: page.id,
    bytes: res.ok ? res.value.bytes : new Uint8Array([0x0c]),
    ...extras,
  };
}

function buildLockedPage(attemptedLevel: number, maxAllowed: number, lang?: Lang): PageSource {
  return {
    id: localizedId(`fantome/locked-${attemptedLevel}`, lang),
    status: tr(lang, '3615 FANTOME          RELAIS SCELLE', statusEn('3615 GHOST', 'SEALED RELAY')),
    rows: [
      {
        row: 1,
        col: 1,
        segments: [
          {
            text: tr(lang, ' ACCES REFUSE - RELAIS ENCORE VERROUILLE', ' ACCESS DENIED - RELAY STILL LOCKED'),
            fg: COLOURS.WHITE,
            bg: COLOURS.RED,
          },
        ],
      },
      {
        row: 6,
        col: 2,
        segments: [
          {
            text: tr(
              lang,
              `La transmission ${attemptedLevel} reste scellée.`,
              `Transmission ${attemptedLevel} is still sealed.`,
            ),
            fg: COLOURS.YELLOW,
          },
        ],
      },
      {
        row: 9,
        col: 2,
        segments: [
          {
            text: tr(
              lang,
              `Résolvez d abord le niveau ${maxAllowed}`,
              `Solve level ${maxAllowed} first`,
            ),
            fg: COLOURS.WHITE,
          },
        ],
      },
      {
        row: 10,
        col: 2,
        segments: [
          {
            text: tr(lang, 'pour ouvrir la suite des archives.', 'to open the rest of the archives.'),
            fg: COLOURS.WHITE,
          },
        ],
      },
      {
        row: 19,
        col: 2,
        segments: [
          { text: tr(lang, ' SUITE ', ' NEXT '), fg: COLOURS.BLACK, bg: COLOURS.CYAN },
          {
            text: tr(lang, ` ouvrir niveau ${maxAllowed} `, ` open level ${maxAllowed} `),
            fg: COLOURS.WHITE,
            bg: COLOURS.BLACK,
          },
          { text: tr(lang, ' SOMMAIRE ', ' MENU '), fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        ],
      },
    ],
  };
}

function buildAnswerPage(level: ManifestLevel, isRetry: boolean, lang?: Lang): PageSource {
  const headerText = isRetry
    ? tr(
        lang,
        ' LES ESPRITS RESTENT MUETS...           ',
        ' THE SPIRITS STAY SILENT...             ',
      )
    : tr(
        lang,
        ` SAISIE DU CODE - ${level.id}                    `,
        ` CODE ENTRY - ${level.id}                         `,
      ).slice(0, 40);

  return {
    id: localizedId(
      isRetry
        ? `fantome/wrong-${level.id.toLowerCase()}`
        : `fantome/answer-${level.id.toLowerCase()}`,
      lang,
    ),
    status: tr(
      lang,
      `3615 FANTOME - ${level.id}       IDENTIFICATION`,
      statusEn(`3615 GHOST - ${level.id}`, 'CODE ENTRY'),
    ),
    rows: [
      {
        row: 1,
        col: 1,
        segments: [
          {
            text: headerText,
            fg: isRetry ? COLOURS.WHITE : COLOURS.BLACK,
            bg: isRetry ? COLOURS.RED : COLOURS.CYAN,
          },
        ],
      },
      {
        row: 4,
        col: 2,
        segments: [
          {
            text: isRetry
              ? tr(lang, 'Ce mot ne réveille pas le répartiteur.', 'This word does not wake the router.')
              : tr(
                  lang,
                  `Transmission : ${level.title}`,
                  `Transmission: ${levelTitle(level, lang)}`,
                ).slice(0, 38),
            fg: isRetry ? COLOURS.YELLOW : COLOURS.WHITE,
          },
        ],
      },
      {
        row: 6,
        col: 2,
        segments: [
          {
            text: isRetry
              ? tr(lang, 'Essayez à nouveau (casse et accents', 'Try again (case and accents')
              : tr(
                  lang,
                  'Inscrivez la clef lue dans le signal',
                  'Write the key read in the signal',
                ),
            fg: COLOURS.WHITE,
          },
        ],
      },
      {
        row: 7,
        col: 2,
        segments: [
          {
            text: isRetry
              ? tr(lang, 'ignorés) ou réécoutez avec RETOUR :', 'ignored) or replay with BACK:')
              : tr(lang, '(majuscules et accents ignorés) :', '(case and accents ignored):'),
            fg: COLOURS.CYAN,
          },
        ],
      },
      {
        row: 15,
        col: 2,
        segments: [
          // Both labels are 12 characters: the input field does not move.
          {
            text: tr(lang, 'Code lu :   ', 'Code read : ') + '................',
            fg: COLOURS.YELLOW,
          },
        ],
      },
      {
        row: 20,
        col: 2,
        segments: [
          { text: tr(lang, ' ENVOI ', ' SEND '), fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          { text: tr(lang, ' valider ', ' validate '), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
          { text: tr(lang, ' RETOUR ', ' BACK '), fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
          { text: tr(lang, ' réécouter', ' replay'), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
      {
        row: 22,
        col: 2,
        segments: [
          { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
          {
            text: tr(lang, ' indice radio du niveau', ' radio hint for this level'),
            fg: COLOURS.WHITE,
            bg: COLOURS.BLACK,
          },
        ],
      },
    ],
  };
}

function buildSuccessPage(
  level: ManifestLevel,
  hasNextLevel: boolean,
  lang?: Lang,
): PageSource {
  return {
    id: localizedId(`fantome/success-${level.id.toLowerCase()}`, lang),
    status: tr(
      lang,
      `3615 FANTOME - ${level.id}          DEVERROUILLE`,
      statusEn(`3615 GHOST - ${level.id}`, 'UNLOCKED'),
    ),
    rows: [
      {
        row: 1,
        col: 1,
        segments: [
          {
            text: tr(
              lang,
              ` RELAIS ${level.id} APAISE - CLEF RECONNUE       `,
              ` RELAY ${level.id} AT PEACE - KEY ACCEPTED       `,
            ).slice(0, 40),
            fg: COLOURS.BLACK,
            bg: COLOURS.GREEN,
          },
        ],
      },
      {
        row: 5,
        col: 2,
        segments: [
          {
            text: tr(
              lang,
              `Le spectre "${level.title}"`,
              `The spectre "${levelTitle(level, lang)}"`,
            ).slice(0, 38),
            fg: COLOURS.GREEN,
          },
        ],
      },
      {
        row: 6,
        col: 2,
        segments: [
          {
            text: tr(lang, 'vous ouvre le passage suivant.', 'opens the next passage for you.'),
            fg: COLOURS.WHITE,
          },
        ],
      },
      {
        row: 11,
        col: 2,
        segments: [
          {
            text: hasNextLevel
              ? tr(lang, 'Une nouvelle porteuse s éveille plus', 'A new carrier wakes up farther')
              : tr(lang, 'Toutes les transmissions ont livré', 'All the transmissions have given'),
            fg: COLOURS.CYAN,
          },
        ],
      },
      {
        row: 12,
        col: 2,
        segments: [
          {
            text: hasNextLevel
              ? tr(lang, 'loin sur le câble souterrain...', 'along the underground cable...')
              : tr(lang, 'leur secret. Découvrez l épilogue !', 'up their secret. Read the epilogue!'),
            fg: COLOURS.CYAN,
          },
        ],
      },
      {
        row: 19,
        col: 2,
        segments: [
          { text: tr(lang, ' SUITE ', ' NEXT '), fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          {
            text: hasNextLevel
              ? tr(lang, ' niveau suivant ', ' next level ')
              : tr(lang, ' lire épilogue ', ' read epilogue '),
            fg: COLOURS.WHITE,
            bg: COLOURS.BLACK,
          },
          { text: tr(lang, ' SOMMAIRE ', ' MENU '), fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        ],
      },
    ],
  };
}

function buildLevelHintPage(level: ManifestLevel, lang?: Lang): PageSource {
  const wrapped = wrapTextWords(levelHint(level, lang), 36).slice(0, 6);
  return {
    id: localizedId(`fantome/hint-${level.id.toLowerCase()}`, lang),
    status: tr(
      lang,
      `3615 FANTOME - INDICE ${level.id}     AIDE RADIO`,
      statusEn(`3615 GHOST - HINT ${level.id}`, 'RADIO HELP'),
    ),
    rows: [
      {
        row: 1,
        col: 1,
        segments: [
          {
            text: tr(
              lang,
              ` INDICE RADIO - ${level.id}                      `,
              ` RADIO HINT - ${level.id}                        `,
            ).slice(0, 40),
            fg: COLOURS.BLACK,
            bg: COLOURS.MAGENTA,
          },
        ],
      },
      {
        row: 4,
        col: 2,
        segments: [
          { text: levelTitle(level, lang).slice(0, 38), fg: COLOURS.YELLOW },
        ],
      },
      ...wrapped.map((line, idx) => ({
        row: 7 + idx * 2,
        col: 2,
        segments: [{ text: line, fg: COLOURS.WHITE }],
      })),
      {
        row: 21,
        col: 2,
        segments: [
          { text: tr(lang, ' RETOUR ', ' BACK '), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
          {
            text: tr(lang, ' revenir au niveau ', ' back to the level '),
            fg: COLOURS.WHITE,
            bg: COLOURS.BLACK,
          },
          { text: tr(lang, ' SOMMAIRE ', ' MENU '), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        ],
      },
    ],
  };
}

function parseRequestedLevelNumber(raw: string): number | null {
  const cleaned = raw.trim().toUpperCase().replace(/^L/, '');
  if (!/^[1-9]$/.test(cleaned)) {
    return null;
  }
  return Number.parseInt(cleaned, 10);
}

export interface FantomeServiceOptions {
  readonly manifest?: FantomeManifest;
  readonly progressStore?: FantomeProgressStore | null;
}

/**
 * Pure state-machine factory for `3615 FANTOME` (`fantome` Task 4.2 & Properties H5, H6).
 */
export function createFantomeService(
  options?: FantomeServiceOptions,
): Service<FantomeState> {
  const manifest =
    options?.manifest ?? (defaultManifestJson as unknown as FantomeManifest);
  const progressStore = options?.progressStore ?? null;
  const levels = manifest.levels;

  function clampIndex(idx: number): number {
    return Math.max(0, Math.min(levels.length - 1, idx));
  }

  function maxAccessibleLevelNumber(unlocked: number): number {
    return Math.min(levels.length, Math.max(0, unlocked) + 1);
  }

  function storyOutput(levelIndex: number, lang?: Lang): ServiceOutput {
    const lvl = levels[clampIndex(levelIndex)];
    const page = STORY_PAGES_BY_ID[lvl.storyPage] ?? FANTOME_STORY_L1_PAGE;
    return encodePageToOutput(page, lang, { downloadWav: downloadMeta(lvl, lang) });
  }

  // English mode plays the English recording (French when the level has none).
  function receivingOutput(levelIndex: number, lang?: Lang): ServiceOutput {
    const lvl = levels[clampIndex(levelIndex)];
    return {
      pageId: `fantome/rx-${lvl.id.toLowerCase()}`,
      bytes: new Uint8Array([0x0c]),
      playWav: `/${levelRecording(lvl, lang).wav.replace(/^\/+/, '')}`,
      downloadWav: downloadMeta(lvl, lang),
    };
  }

  function answerOutput(levelIndex: number, isRetry: boolean, lang?: Lang): ServiceOutput {
    const lvl = levels[clampIndex(levelIndex)];
    return encodePageToOutput(buildAnswerPage(lvl, isRetry, lang), lang, {
      input: FANTOME_CODE_INPUT,
      downloadWav: downloadMeta(lvl, lang),
    });
  }

  function menuOutput(lang?: Lang): ServiceOutput {
    return encodePageToOutput(FANTOME_ACCUEIL_PAGE, lang, {
      input: FANTOME_MENU_INPUT,
    });
  }

  return {
    id: 'FANTOME',

    init(lang?: Lang): [FantomeState, ServiceOutput] {
      const initialUnlocked = progressStore ? progressStore.readUnlocked() : 0;
      return [
        {
          unlocked: Math.min(levels.length, Math.max(0, initialUnlocked)),
          view: { kind: 'menu' },
        },
        menuOutput(lang),
      ];
    },

    handle(
      state: FantomeState,
      input: ServiceInput,
    ): [FantomeState, ServiceOutput | null] {
      const lang = input.lang;
      const syncedUnlocked = progressStore
        ? Math.max(state.unlocked, progressStore.readUnlocked())
        : state.unlocked;
      const maxLevelNum = maxAccessibleLevelNumber(syncedUnlocked);

      if (input.key === 'Sommaire') {
        return [
          { unlocked: syncedUnlocked, view: { kind: 'menu' } },
          menuOutput(lang),
        ];
      }

      if (input.key === 'Guide') {
        const v = state.view;
        if (
          v.kind === 'story' ||
          v.kind === 'receiving' ||
          v.kind === 'answer' ||
          v.kind === 'wrong'
        ) {
          const lvl = levels[clampIndex(v.levelIndex)];
          return [
            {
              unlocked: syncedUnlocked,
              view: {
                kind: 'guide',
                returnTo: v.kind,
                levelIndex: v.levelIndex,
              },
            },
            encodePageToOutput(buildLevelHintPage(lvl, lang), lang, {
              downloadWav: downloadMeta(lvl, lang),
            }),
          ];
        }
        return [
          {
            unlocked: syncedUnlocked,
            view: { kind: 'guide', returnTo: 'menu', levelIndex: null },
          },
          encodePageToOutput(FANTOME_GUIDE_PAGE, lang),
        ];
      }

      switch (state.view.kind) {
        case 'menu': {
          if (input.key === 'Envoi') {
            if (input.text.trim().length === 0) {
              if (syncedUnlocked >= levels.length) {
                return [
                  { unlocked: syncedUnlocked, view: { kind: 'final' } },
                  encodePageToOutput(FANTOME_FINAL_PAGE, lang),
                ];
              }
              const frontierIdx = clampIndex(syncedUnlocked);
              return [
                {
                  unlocked: syncedUnlocked,
                  view: { kind: 'story', levelIndex: frontierIdx },
                },
                storyOutput(frontierIdx, lang),
              ];
            }

            const reqNum = parseRequestedLevelNumber(input.text);
            if (reqNum === null || reqNum > maxLevelNum || reqNum > levels.length) {
              const attempted = reqNum ?? maxLevelNum + 1;
              return [
                {
                  unlocked: syncedUnlocked,
                  view: { kind: 'locked', attemptedLevel: attempted },
                },
                encodePageToOutput(buildLockedPage(attempted, maxLevelNum, lang), lang),
              ];
            }
            const idx = reqNum - 1;
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'story', levelIndex: idx },
              },
              storyOutput(idx, lang),
            ];
          }

          if (input.key === 'Suite') {
            if (syncedUnlocked >= levels.length) {
              return [
                { unlocked: syncedUnlocked, view: { kind: 'final' } },
                encodePageToOutput(FANTOME_FINAL_PAGE, lang),
              ];
            }
            const frontierIdx = clampIndex(syncedUnlocked);
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'story', levelIndex: frontierIdx },
              },
              storyOutput(frontierIdx, lang),
            ];
          }
          return [state, null];
        }

        case 'locked': {
          if (input.key === 'Suite' || input.key === 'Envoi') {
            const frontierIdx = clampIndex(maxLevelNum - 1);
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'story', levelIndex: frontierIdx },
              },
              storyOutput(frontierIdx, lang),
            ];
          }
          if (input.key === 'Retour') {
            return [
              { unlocked: syncedUnlocked, view: { kind: 'menu' } },
              menuOutput(lang),
            ];
          }
          return [state, null];
        }

        case 'story': {
          const idx = clampIndex(state.view.levelIndex);
          if (input.key === 'Envoi') {
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'receiving', levelIndex: idx },
              },
              receivingOutput(idx, lang),
            ];
          }
          if (input.key === 'Suite') {
            // Allows jumping straight to code entry when playing the WAV from a second device
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'answer', levelIndex: idx },
              },
              answerOutput(idx, false, lang),
            ];
          }
          if (input.key === 'Retour') {
            return [
              { unlocked: syncedUnlocked, view: { kind: 'menu' } },
              menuOutput(lang),
            ];
          }
          return [state, null];
        }

        case 'receiving': {
          const idx = clampIndex(state.view.levelIndex);
          if (input.key === 'Suite' || input.key === 'Envoi') {
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'answer', levelIndex: idx },
              },
              answerOutput(idx, false, lang),
            ];
          }
          if (input.key === 'Retour') {
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'story', levelIndex: idx },
              },
              storyOutput(idx, lang),
            ];
          }
          return [state, null];
        }

        case 'answer':
        case 'wrong': {
          const idx = clampIndex(state.view.levelIndex);
          const lvl = levels[idx];
          if (input.key === 'Envoi') {
            // English mode accepts the English code and also the French one (a French player in
            // English mode is not stuck); French mode checks the French hash only.
            const matched =
              checkFantomeCodeSync(input.text, manifest.salt, lvl.codeHash) ||
              (lang === 'en' &&
                lvl.en !== undefined &&
                checkFantomeCodeSync(input.text, manifest.salt, lvl.en.codeHash));
            if (matched) {
              const nextUnlocked = Math.min(
                levels.length,
                Math.max(syncedUnlocked, idx + 1),
              );
              progressStore?.recordUnlocked(nextUnlocked);
              return [
                {
                  unlocked: nextUnlocked,
                  view: { kind: 'success', levelIndex: idx },
                },
                encodePageToOutput(
                  buildSuccessPage(lvl, idx + 1 < levels.length, lang),
                  lang,
                ),
              ];
            }
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'wrong', levelIndex: idx },
              },
              answerOutput(idx, true, lang),
            ];
          }
          if (input.key === 'Retour') {
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'story', levelIndex: idx },
              },
              storyOutput(idx, lang),
            ];
          }
          return [state, null];
        }

        case 'success': {
          const idx = clampIndex(state.view.levelIndex);
          if (input.key === 'Suite' || input.key === 'Envoi') {
            if (idx + 1 < levels.length) {
              const nextIdx = idx + 1;
              return [
                {
                  unlocked: syncedUnlocked,
                  view: { kind: 'story', levelIndex: nextIdx },
                },
                storyOutput(nextIdx, lang),
              ];
            }
            return [
              { unlocked: syncedUnlocked, view: { kind: 'final' } },
              encodePageToOutput(FANTOME_FINAL_PAGE, lang),
            ];
          }
          if (input.key === 'Retour') {
            return [
              { unlocked: syncedUnlocked, view: { kind: 'menu' } },
              menuOutput(lang),
            ];
          }
          return [state, null];
        }

        case 'guide': {
          if (input.key === 'Retour' || input.key === 'Suite') {
            const lvlIdx = state.view.levelIndex;
            if (lvlIdx === null || state.view.returnTo === 'menu') {
              return [
                { unlocked: syncedUnlocked, view: { kind: 'menu' } },
                menuOutput(lang),
              ];
            }
            if (state.view.returnTo === 'receiving') {
              return [
                {
                  unlocked: syncedUnlocked,
                  view: { kind: 'receiving', levelIndex: lvlIdx },
                },
                receivingOutput(lvlIdx, lang),
              ];
            }
            if (
              state.view.returnTo === 'answer' ||
              state.view.returnTo === 'wrong'
            ) {
              return [
                {
                  unlocked: syncedUnlocked,
                  view: {
                    kind: state.view.returnTo,
                    levelIndex: lvlIdx,
                  },
                },
                answerOutput(lvlIdx, state.view.returnTo === 'wrong', lang),
              ];
            }
            return [
              {
                unlocked: syncedUnlocked,
                view: { kind: 'story', levelIndex: lvlIdx },
              },
              storyOutput(lvlIdx, lang),
            ];
          }
          return [state, null];
        }

        case 'final': {
          if (input.key === 'Retour' || input.key === 'Suite') {
            return [
              { unlocked: syncedUnlocked, view: { kind: 'menu' } },
              menuOutput(lang),
            ];
          }
          return [state, null];
        }
      }
    },
  };
}

const browserProgressStore =
  typeof window !== 'undefined'
    ? createFantomeProgressStore(() => window.localStorage)
    : null;

export const fantomeService: Service<FantomeState> = createFantomeService({
  progressStore: browserProgressStore,
});
