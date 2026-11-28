// 3615 DEFI (neominitel-plus requirement 4): FANTOME challenges made by players for their friends.
// Pure: building a challenge, checking a word, and the service state machine. The haunted audio
// is made by the worker (`src/workers/haunt.ts`) from `ServiceOutput.playHaunted`.
import { DEFI_DECOY_PAGE, DEFI_VIDE_PAGE } from '../../content/pages/defi';
import { checkFantomeCodeSync, normalizeFantomeCode, sha256HexSync } from '../fantome';
import { COLOURS, encodePage, PAGE_FIRST_ROW, PAGE_LAST_ROW, type PageSource } from '../videotex';
import { encodeDraft, setTextLines, type LibreDraft } from './libre-editor';
import { toVideotexText } from './galerie';
import { HAUNTING_COUNT, MAX_HINT_CHARS, MAX_TITLE_CHARS, type SharedChallenge } from './share-codec';
import { DEFI_KEY_PREFIX, type HauntingName, type InputFieldSpec, type Service, type ServiceInput, type ServiceOutput } from './types';

/** Haunting ids, in link order (index 0..3). The damage parameters live in `src/workers/haunt.ts`. */
export const HAUNTING_IDS: readonly HauntingName[] = ['parasites', 'desaccord', 'murmure', 'retour'];
export type HauntingId = HauntingName;

export interface HauntingInfo {
  readonly id: HauntingId;
  /** French name shown to players. */
  readonly name: string;
  /** FANTOME level whose damage it copies. */
  readonly level: string;
  /** French advice: the feature that beats it. */
  readonly feature: string;
}

export const HAUNTINGS: readonly HauntingInfo[] = [
  { id: 'parasites', name: 'Parasites', level: 'L2', feature: 'Lisez à travers les cases hachurées : la parité 7E1 isole les octets abîmés.' },
  { id: 'desaccord', name: 'Radio désaccordée', level: 'L3', feature: 'Activez Accord auto puis réécoutez : le seuil se recale sur l émetteur.' },
  { id: 'murmure', name: 'Murmure', level: 'L4', feature: 'Laissez Vote allumé jusqu à la fin des 7 passages.' },
  { id: 'retour', name: 'Voix du retour', level: 'L5', feature: 'Activez Écoute voie retour : le message passe dans le grave à 75 bauds.' },
];

if (HAUNTINGS.length !== HAUNTING_COUNT) throw new Error('HAUNTINGS and HAUNTING_COUNT disagree');

export const DEFI_CODE_INPUT: InputFieldSpec = { row: 15, col: 14, maxLength: 16 };
export const DEFI_VIDE_INPUT: InputFieldSpec = { row: 23, col: 14, maxLength: 10 };
export const DEFI_WORD_MIN = 3;
export const DEFI_WORD_MAX = 16;

export interface ChallengeInput {
  readonly title: string;
  readonly word: string;
  readonly hint: string;
  /** Page row 1..24 of the key line. */
  readonly codeRow: number;
  /** Index in HAUNTINGS. */
  readonly haunting: number;
  readonly draft: LibreDraft;
  /** 32 lowercase hex digits (16 random bytes, from crypto.getRandomValues in the UI). */
  readonly salt: string;
  readonly seed: number;
}

export type ChallengeResult = { ok: true; challenge: SharedChallenge } | { ok: false; message: string };

/** The secret word is valid: 3..16 characters, all printable on the Minitel, not only spaces. */
export function isValidWord(word: string): boolean {
  const w = word.trim();
  const n = Array.from(w).length;
  return n >= DEFI_WORD_MIN && n <= DEFI_WORD_MAX && toVideotexText(w, DEFI_WORD_MAX) === w && normalizeFantomeCode(w).length > 0;
}

/** Text of the key line written on the challenge page. */
export function keyLineText(word: string): string {
  return `${DEFI_KEY_PREFIX}${word.trim()}`;
}

/** Short page sent at 75 baud for the "Voix du retour" haunting: the title and the key line. */
export function backwardChallengePage(title: string, word: string, codeRow: number): PageSource {
  return {
    id: 'defi/retour',
    rows: [
      { row: 2, col: 2, segments: [{ text: toVideotexText(title || 'Défi', MAX_TITLE_CHARS), fg: COLOURS.CYAN }] },
      // Row 2 holds the title; a key asked on row 2 moves to row 4.
      { row: codeRow === 2 ? 4 : codeRow, col: 2, segments: [{ text: keyLineText(word), fg: COLOURS.YELLOW }] },
    ],
  };
}

/** Builds a challenge from the LIBRE draft (requirement 4.1-4.2). */
export function buildChallenge(input: ChallengeInput): ChallengeResult {
  const word = input.word.trim();
  if (!isValidWord(word)) return { ok: false, message: `Le mot secret doit faire ${DEFI_WORD_MIN} à ${DEFI_WORD_MAX} caractères affichables.` };
  if (!Number.isInteger(input.codeRow) || input.codeRow < PAGE_FIRST_ROW || input.codeRow > PAGE_LAST_ROW) {
    return { ok: false, message: 'La rangée du mot doit être entre 1 et 24.' };
  }
  if (!Number.isInteger(input.haunting) || input.haunting < 0 || input.haunting >= HAUNTING_COUNT) {
    return { ok: false, message: 'Choisissez une hantise.' };
  }
  if (!/^[0-9a-f]{32}$/.test(input.salt)) return { ok: false, message: 'Sel invalide.' };
  const title = toVideotexText(input.title.trim(), MAX_TITLE_CHARS) || 'Défi FANTOME';
  const hint = Array.from(input.hint.trim()).slice(0, MAX_HINT_CHARS).join('');

  let bytes: Uint8Array | null;
  if (HAUNTING_IDS[input.haunting] === 'retour') {
    const enc = encodePage(backwardChallengePage(title, word, input.codeRow));
    bytes = enc.ok ? enc.value.bytes : null;
  } else {
    const lines = input.draft.lines.filter((l) => l.row !== input.codeRow);
    const withKey = setTextLines(input.draft, [...lines, { row: input.codeRow, text: keyLineText(word), fg: COLOURS.YELLOW }]);
    // setTextLines keeps at most 8 lines: make sure the key line survived.
    bytes = withKey.lines.some((l) => l.row === input.codeRow) ? encodeDraft(withKey) : null;
  }
  if (!bytes) return { ok: false, message: 'La page du défi ne peut pas être encodée (trop de lignes de texte ?).' };

  return {
    ok: true,
    challenge: {
      kind: 'challenge',
      title,
      haunting: input.haunting,
      seed: input.seed >>> 0,
      salt: input.salt,
      hash: sha256HexSync(`${input.salt}${normalizeFantomeCode(word)}`),
      hint,
      bytes,
    },
  };
}

/** Same check as 3615 FANTOME: case, accents and extra spaces are ignored. */
export function checkChallengeWord(c: SharedChallenge, attempt: string): boolean {
  return checkFantomeCodeSync(attempt, c.salt, c.hash);
}

// ---------------------------------------------------------------- pages

function wrap(text: string, width: number, maxLines: number): string[] {
  const words = toVideotexText(text, 400).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const word = w.slice(0, width);
    if (!cur) cur = word;
    else if (cur.length + 1 + word.length <= width) cur += ` ${word}`;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function hauntingOf(c: SharedChallenge): HauntingInfo {
  return HAUNTINGS[c.haunting] ?? HAUNTINGS[0];
}

export function buildIntroPage(c: SharedChallenge): PageSource {
  const h = hauntingOf(c);
  return {
    id: 'defi/intro',
    status: '3615 DEFI            TRANSMISSION HANTEE',
    rows: [
      { row: 1, col: 1, segments: [{ text: ' 3615 DEFI - UN AMI VOUS DEFIE          ', fg: COLOURS.WHITE, bg: COLOURS.RED }] },
      { row: 4, col: 2, segments: [{ text: c.title, fg: COLOURS.YELLOW }] },
      { row: 7, col: 2, segments: [{ text: 'Un mot secret est caché dans cette', fg: COLOURS.WHITE }] },
      { row: 8, col: 2, segments: [{ text: 'transmission, mais un esprit la hante :', fg: COLOURS.WHITE }] },
      { row: 10, col: 4, segments: [{ text: ` ${h.name} (${h.level}) `, fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }] },
      { row: 13, col: 2, segments: [{ text: 'Trouvez le bon réglage du terminal,', fg: COLOURS.CYAN }] },
      { row: 14, col: 2, segments: [{ text: 'lisez la CLEF puis tapez-la.', fg: COLOURS.CYAN }] },
      {
        row: 19,
        col: 2,
        segments: [
          { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          { text: ' écouter ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
          { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
          { text: ' indice', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
      { row: 21, col: 2, segments: [{ text: 'SUITE : saisir directement la clef', fg: COLOURS.WHITE }] },
    ],
  };
}

export function buildAnswerPage(c: SharedChallenge, retry: boolean): PageSource {
  return {
    id: retry ? 'defi/faux' : 'defi/saisie',
    status: '3615 DEFI               IDENTIFICATION',
    rows: [
      {
        row: 1,
        col: 1,
        segments: [
          retry
            ? { text: ' CE N EST PAS LE BON MOT...             ', fg: COLOURS.WHITE, bg: COLOURS.RED }
            : { text: ' SAISIE DE LA CLEF                      ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        ],
      },
      { row: 4, col: 2, segments: [{ text: c.title, fg: COLOURS.YELLOW }] },
      { row: 7, col: 2, segments: [{ text: retry ? 'Réessayez, ou RETOUR pour réécouter.' : 'Tapez la clef lue dans le signal', fg: COLOURS.WHITE }] },
      { row: 8, col: 2, segments: [{ text: '(majuscules et accents ignorés) :', fg: COLOURS.CYAN }] },
      { row: 15, col: 2, segments: [{ text: 'Clef :      ................', fg: COLOURS.YELLOW }] },
      {
        row: 20,
        col: 2,
        segments: [
          { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          { text: ' valider ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
          { text: ' RETOUR ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
          { text: ' réécouter', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
    ],
  };
}

export function buildSuccessPage(c: SharedChallenge): PageSource {
  return {
    id: 'defi/reussi',
    status: '3615 DEFI                  EXORCISE !',
    rows: [
      { row: 1, col: 1, segments: [{ text: ' DEFI RELEVE - LE FANTOME S EN VA       ', fg: COLOURS.BLACK, bg: COLOURS.GREEN }] },
      { row: 4, col: 2, segments: [{ text: c.title, fg: COLOURS.YELLOW }] },
      { row: 7, col: 2, segments: [{ text: `Vous avez vaincu : ${hauntingOf(c).name}.`, fg: COLOURS.GREEN }] },
      { row: 10, col: 2, segments: [{ text: 'A votre tour : 3615 LIBRE, dessinez,', fg: COLOURS.WHITE }] },
      { row: 11, col: 2, segments: [{ text: 'cachez un mot et renvoyez un défi.', fg: COLOURS.WHITE }] },
      {
        row: 20,
        col: 2,
        segments: [
          { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          { text: ' revoir le défi', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
    ],
  };
}

export function buildHintPage(c: SharedChallenge): PageSource {
  const h = hauntingOf(c);
  const hintLines = c.hint ? wrap(c.hint, 36, 4) : ['(pas d indice de votre ami)'];
  const featureLines = wrap(h.feature, 36, 3);
  return {
    id: 'defi/indice',
    status: '3615 DEFI                 AIDE RADIO',
    rows: [
      { row: 1, col: 1, segments: [{ text: ' INDICE DU DEFI                         ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }] },
      { row: 3, col: 2, segments: [{ text: 'Le mot de votre ami :', fg: COLOURS.YELLOW }] },
      ...hintLines.map((t, i) => ({ row: 5 + i, col: 2, segments: [{ text: t, fg: COLOURS.WHITE }] })),
      { row: 11, col: 2, segments: [{ text: `Contre ${h.name} :`, fg: COLOURS.CYAN }] },
      ...featureLines.map((t, i) => ({ row: 13 + i, col: 2, segments: [{ text: t, fg: COLOURS.CYAN }] })),
      {
        row: 20,
        col: 2,
        segments: [
          { text: ' RETOUR ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
          { text: ' revenir au défi', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------- service

export type DefiView = 'intro' | 'receiving' | 'answer' | 'wrong' | 'success' | 'guide';

export interface DefiState {
  readonly challenge: SharedChallenge | null;
  readonly view: DefiView;
  /** View to go back to from the guide. */
  readonly back: DefiView;
}

function toOutput(page: PageSource, input?: InputFieldSpec): ServiceOutput {
  const res = encodePage(page);
  return { pageId: page.id, bytes: res.ok ? res.value.bytes : new Uint8Array([0x0c]), ...(input ? { input } : {}) };
}

let decoyBytesCache: Uint8Array | null = null;
function decoyBytes(): Uint8Array {
  if (!decoyBytesCache) {
    const enc = encodePage(DEFI_DECOY_PAGE);
    decoyBytesCache = enc.ok ? enc.value.bytes : new Uint8Array([0x0c]);
  }
  return decoyBytesCache.slice();
}

export function receivingOutput(c: SharedChallenge): ServiceOutput {
  const h = hauntingOf(c);
  return {
    pageId: `defi/rx-${h.id}`,
    bytes: new Uint8Array([0x0c]),
    playHaunted: {
      bytes: c.bytes.slice(),
      haunting: h.id,
      seed: c.seed,
      ...(h.id === 'retour' ? { decoyBytes: decoyBytes() } : {}),
    },
  };
}

function viewOutput(c: SharedChallenge, view: DefiView): ServiceOutput {
  switch (view) {
    case 'intro':
      return toOutput(buildIntroPage(c));
    case 'receiving':
      return receivingOutput(c);
    case 'answer':
      return toOutput(buildAnswerPage(c, false), DEFI_CODE_INPUT);
    case 'wrong':
      return toOutput(buildAnswerPage(c, true), DEFI_CODE_INPUT);
    case 'success':
      return toOutput(buildSuccessPage(c));
    case 'guide':
      return toOutput(buildHintPage(c));
  }
}

/** Opens 3615 DEFI on a challenge received in a link (or made in LIBRE to try it). */
export function openDefi(challenge: SharedChallenge): [DefiState, ServiceOutput] {
  return [{ challenge, view: 'intro', back: 'intro' }, viewOutput(challenge, 'intro')];
}

export const defiService: Service<DefiState> = {
  id: 'DEFI',

  init(): [DefiState, ServiceOutput] {
    return [{ challenge: null, view: 'intro', back: 'intro' }, toOutput(DEFI_VIDE_PAGE, DEFI_VIDE_INPUT)];
  },

  handle(state: DefiState, input: ServiceInput): [DefiState, ServiceOutput | null] {
    const c = state.challenge;
    if (!c) return [state, null];
    const go = (view: DefiView, back: DefiView = state.back): [DefiState, ServiceOutput] => [{ challenge: c, view, back }, viewOutput(c, view)];

    if (input.key === 'Sommaire') return go('intro', 'intro');
    if (input.key === 'Guide') return state.view === 'guide' ? [state, null] : go('guide', state.view === 'receiving' ? 'intro' : state.view);

    switch (state.view) {
      case 'intro':
        if (input.key === 'Envoi') return go('receiving');
        if (input.key === 'Suite') return go('answer');
        return [state, null];
      case 'receiving':
        if (input.key === 'Envoi' || input.key === 'Suite') return go('answer');
        if (input.key === 'Retour') return go('intro');
        return [state, null];
      case 'answer':
      case 'wrong':
        if (input.key === 'Envoi') return go(checkChallengeWord(c, input.text) ? 'success' : 'wrong');
        if (input.key === 'Retour') return go('receiving');
        return [state, null];
      case 'success':
        if (input.key === 'Retour' || input.key === 'Suite') return go('intro');
        return [state, null];
      case 'guide':
        if (input.key === 'Retour' || input.key === 'Suite') return go(state.back);
        return [state, null];
    }
  },
};
