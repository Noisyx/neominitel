// 3615 DEFI (neominitel-plus requirement 4): FANTOME challenges made by players for their friends.
// Pure: building a challenge, checking a word, and the service state machine. The haunted audio
// is made by the worker (`src/workers/haunt.ts`) from `ServiceOutput.playHaunted`.
import { DEFI_DECOY_PAGE, DEFI_VIDE_PAGE } from '../../content/pages/defi';
import { checkFantomeCodeSync, normalizeFantomeCode, sha256HexSync } from '../fantome';
import { COLOURS, encodePage, PAGE_FIRST_ROW, PAGE_LAST_ROW, type PageSource } from '../videotex';
import { encodeDraft, setTextLines, type LibreDraft } from './libre-editor';
import { toVideotexText } from './galerie';
import { HAUNTING_COUNT, MAX_HINT_CHARS, MAX_TITLE_CHARS, type SharedChallenge } from './share-codec';
import { localizedId, localizePage, tr } from './localize';
import { DEFI_KEY_PREFIXES, type HauntingName, type Lang, type InputFieldSpec, type Service, type ServiceInput, type ServiceOutput } from './types';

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
  /** English name shown to players. */
  readonly nameEn: string;
  /** English advice: the feature that beats it. */
  readonly featureEn: string;
}

export const HAUNTINGS: readonly HauntingInfo[] = [
  {
    id: 'parasites', name: 'Parasites', level: 'L2', feature: 'Lisez à travers les cases hachurées : la parité 7E1 isole les octets abîmés.',
    nameEn: 'Static', featureEn: 'Read through the hatched cells: 7E1 parity isolates the damaged bytes.',
  },
  {
    id: 'desaccord', name: 'Radio désaccordée', level: 'L3', feature: 'Activez Accord auto puis réécoutez : le seuil se recale sur l émetteur.',
    nameEn: 'Mistuned radio', featureEn: 'Turn on Auto tuning then listen again: the threshold re-centres on the sender.',
  },
  {
    id: 'murmure', name: 'Murmure', level: 'L4', feature: 'Laissez Vote allumé jusqu à la fin des 7 passages.',
    nameEn: 'Whisper', featureEn: 'Leave Vote on until the 7 passes are over.',
  },
  {
    id: 'retour', name: 'Voix du retour', level: 'L5', feature: 'Activez Écoute voie retour : le message passe dans le grave à 75 bauds.',
    nameEn: 'Return voice', featureEn: 'Turn on Listen to return channel: the message runs low, at 75 baud.',
  },
];

/** Name and advice of a haunting in `lang` (French by default). */
export function hauntingText(h: HauntingInfo, lang?: Lang): { readonly name: string; readonly feature: string } {
  return { name: tr(lang, h.name, h.nameEn), feature: tr(lang, h.feature, h.featureEn) };
}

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
  /** Language of the key line and of the error messages (default French). */
  readonly lang?: Lang;
}

export type ChallengeResult = { ok: true; challenge: SharedChallenge } | { ok: false; message: string };

/** The secret word is valid: 3..16 characters, all printable on the Minitel, not only spaces. */
export function isValidWord(word: string): boolean {
  const w = word.trim();
  const n = Array.from(w).length;
  return n >= DEFI_WORD_MIN && n <= DEFI_WORD_MAX && toVideotexText(w, DEFI_WORD_MAX) === w && normalizeFantomeCode(w).length > 0;
}

/** Text of the key line written on the challenge page. */
export function keyLineText(word: string, lang?: Lang): string {
  return `${DEFI_KEY_PREFIXES[lang === 'en' ? 'en' : 'fr']}${word.trim()}`;
}

/** Short page sent at 75 baud for the "Voix du retour" haunting: the title and the key line. */
export function backwardChallengePage(title: string, word: string, codeRow: number, lang?: Lang): PageSource {
  return {
    id: localizedId('defi/retour', lang),
    rows: [
      { row: 2, col: 2, segments: [{ text: toVideotexText(title || tr(lang, 'Défi', 'Dare'), MAX_TITLE_CHARS), fg: COLOURS.CYAN }] },
      // Row 2 holds the title; a key asked on row 2 moves to row 4.
      { row: codeRow === 2 ? 4 : codeRow, col: 2, segments: [{ text: keyLineText(word, lang), fg: COLOURS.YELLOW }] },
    ],
  };
}

/** Builds a challenge from the LIBRE draft (requirement 4.1-4.2). */
export function buildChallenge(input: ChallengeInput): ChallengeResult {
  const lang = input.lang;
  const word = input.word.trim();
  if (!isValidWord(word)) {
    return {
      ok: false,
      message: tr(
        lang,
        `Le mot secret doit faire ${DEFI_WORD_MIN} à ${DEFI_WORD_MAX} caractères affichables.`,
        `The secret word must be ${DEFI_WORD_MIN} to ${DEFI_WORD_MAX} displayable characters.`,
      ),
    };
  }
  if (!Number.isInteger(input.codeRow) || input.codeRow < PAGE_FIRST_ROW || input.codeRow > PAGE_LAST_ROW) {
    return { ok: false, message: tr(lang, 'La rangée du mot doit être entre 1 et 24.', 'The word row must be between 1 and 24.') };
  }
  if (!Number.isInteger(input.haunting) || input.haunting < 0 || input.haunting >= HAUNTING_COUNT) {
    return { ok: false, message: tr(lang, 'Choisissez une hantise.', 'Choose a haunting.') };
  }
  if (!/^[0-9a-f]{32}$/.test(input.salt)) return { ok: false, message: tr(lang, 'Sel invalide.', 'Invalid salt.') };
  const title = toVideotexText(input.title.trim(), MAX_TITLE_CHARS) || tr(lang, 'Défi FANTOME', 'GHOST dare');
  const hint = Array.from(input.hint.trim()).slice(0, MAX_HINT_CHARS).join('');

  let bytes: Uint8Array | null;
  if (HAUNTING_IDS[input.haunting] === 'retour') {
    const enc = encodePage(backwardChallengePage(title, word, input.codeRow, lang));
    bytes = enc.ok ? enc.value.bytes : null;
  } else {
    const lines = input.draft.lines.filter((l) => l.row !== input.codeRow);
    const withKey = setTextLines(input.draft, [...lines, { row: input.codeRow, text: keyLineText(word, lang), fg: COLOURS.YELLOW }]);
    // setTextLines keeps at most 8 lines: make sure the key line survived.
    bytes = withKey.lines.some((l) => l.row === input.codeRow) ? encodeDraft(withKey, lang) : null;
  }
  if (!bytes) {
    return {
      ok: false,
      message: tr(lang, 'La page du défi ne peut pas être encodée (trop de lignes de texte ?).', 'The dare page cannot be encoded (too many text lines?).'),
    };
  }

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

export function buildIntroPage(c: SharedChallenge, lang?: Lang): PageSource {
  const h = hauntingOf(c);
  const name = hauntingText(h, lang).name;
  return {
    id: localizedId('defi/intro', lang),
    status: tr(lang, '3615 DEFI            TRANSMISSION HANTEE', '3615 DARE          HAUNTED TRANSMISSION'),
    rows: [
      {
        row: 1,
        col: 1,
        segments: [{ text: tr(lang, ' 3615 DEFI - UN AMI VOUS DEFIE          ', ' 3615 DARE - A FRIEND DARES YOU'.padEnd(40)), fg: COLOURS.WHITE, bg: COLOURS.RED }],
      },
      { row: 4, col: 2, segments: [{ text: c.title, fg: COLOURS.YELLOW }] },
      { row: 7, col: 2, segments: [{ text: tr(lang, 'Un mot secret est caché dans cette', 'A secret word is hidden in this'), fg: COLOURS.WHITE }] },
      { row: 8, col: 2, segments: [{ text: tr(lang, 'transmission, mais un esprit la hante :', 'transmission, but a spirit haunts it:'), fg: COLOURS.WHITE }] },
      { row: 10, col: 4, segments: [{ text: ` ${name} (${h.level}) `, fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }] },
      { row: 13, col: 2, segments: [{ text: tr(lang, 'Trouvez le bon réglage du terminal,', 'Find the right terminal setting,'), fg: COLOURS.CYAN }] },
      { row: 14, col: 2, segments: [{ text: tr(lang, 'lisez la CLEF puis tapez-la.', 'read the KEY then type it.'), fg: COLOURS.CYAN }] },
      {
        row: 19,
        col: 2,
        segments: [
          { text: tr(lang, ' ENVOI ', ' SEND '), fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          { text: tr(lang, ' écouter ', ' listen '), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
          { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
          { text: tr(lang, ' indice', ' hint'), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
      { row: 21, col: 2, segments: [{ text: tr(lang, 'SUITE : saisir directement la clef', 'NEXT: type the key directly'), fg: COLOURS.WHITE }] },
    ],
  };
}

export function buildAnswerPage(c: SharedChallenge, retry: boolean, lang?: Lang): PageSource {
  return {
    id: localizedId(retry ? 'defi/faux' : 'defi/saisie', lang),
    status: tr(lang, '3615 DEFI               IDENTIFICATION', '3615 DARE                     ANSWER'),
    rows: [
      {
        row: 1,
        col: 1,
        segments: [
          retry
            ? { text: tr(lang, ' CE N EST PAS LE BON MOT...             ', ' THAT IS NOT THE RIGHT WORD...'.padEnd(40)), fg: COLOURS.WHITE, bg: COLOURS.RED }
            : { text: tr(lang, ' SAISIE DE LA CLEF                      ', ' ENTER THE KEY'.padEnd(40)), fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        ],
      },
      { row: 4, col: 2, segments: [{ text: c.title, fg: COLOURS.YELLOW }] },
      {
        row: 7,
        col: 2,
        segments: [
          {
            text: retry
              ? tr(lang, 'Réessayez, ou RETOUR pour réécouter.', 'Try again, or BACK to listen again.')
              : tr(lang, 'Tapez la clef lue dans le signal', 'Type the key read in the signal'),
            fg: COLOURS.WHITE,
          },
        ],
      },
      { row: 8, col: 2, segments: [{ text: tr(lang, '(majuscules et accents ignorés) :', '(case and accents ignored):'), fg: COLOURS.CYAN }] },
      { row: 15, col: 2, segments: [{ text: tr(lang, 'Clef :      ................', 'Key :       ................'), fg: COLOURS.YELLOW }] },
      {
        row: 20,
        col: 2,
        segments: [
          { text: tr(lang, ' ENVOI ', ' SEND '), fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          { text: tr(lang, ' valider ', ' submit '), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
          { text: tr(lang, ' RETOUR ', ' BACK '), fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
          { text: tr(lang, ' réécouter', ' listen again'), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
    ],
  };
}

export function buildSuccessPage(c: SharedChallenge, lang?: Lang): PageSource {
  return {
    id: localizedId('defi/reussi', lang),
    status: tr(lang, '3615 DEFI                  EXORCISE !', '3615 DARE                  EXORCISED!'),
    rows: [
      {
        row: 1,
        col: 1,
        segments: [{ text: tr(lang, ' DEFI RELEVE - LE FANTOME S EN VA       ', ' DARE MET - THE GHOST LEAVES'.padEnd(40)), fg: COLOURS.BLACK, bg: COLOURS.GREEN }],
      },
      { row: 4, col: 2, segments: [{ text: c.title, fg: COLOURS.YELLOW }] },
      {
        row: 7,
        col: 2,
        segments: [{ text: tr(lang, `Vous avez vaincu : ${hauntingOf(c).name}.`, `You defeated: ${hauntingOf(c).nameEn}.`), fg: COLOURS.GREEN }],
      },
      { row: 10, col: 2, segments: [{ text: tr(lang, 'A votre tour : 3615 LIBRE, dessinez,', 'Your turn: 3615 STUDIO, draw,'), fg: COLOURS.WHITE }] },
      { row: 11, col: 2, segments: [{ text: tr(lang, 'cachez un mot et renvoyez un défi.', 'hide a word and send a dare back.'), fg: COLOURS.WHITE }] },
      {
        row: 20,
        col: 2,
        segments: [
          { text: tr(lang, ' SOMMAIRE ', ' MENU '), fg: COLOURS.BLACK, bg: COLOURS.GREEN },
          { text: tr(lang, ' revoir le défi', ' see the dare again'), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        ],
      },
    ],
  };
}

export function buildHintPage(c: SharedChallenge, lang?: Lang): PageSource {
  const h = hauntingOf(c);
  const ht = hauntingText(h, lang);
  const hintLines = c.hint ? wrap(c.hint, 36, 4) : [tr(lang, '(pas d indice de votre ami)', '(no hint from your friend)')];
  const featureLines = wrap(ht.feature, 36, 3);
  return {
    id: localizedId('defi/indice', lang),
    status: tr(lang, '3615 DEFI                 AIDE RADIO', '3615 DARE                 RADIO HELP'),
    rows: [
      { row: 1, col: 1, segments: [{ text: tr(lang, ' INDICE DU DEFI                         ', ' DARE HINT'.padEnd(40)), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }] },
      { row: 3, col: 2, segments: [{ text: tr(lang, 'Le mot de votre ami :', 'Your friend\'s word:'), fg: COLOURS.YELLOW }] },
      ...hintLines.map((t, i) => ({ row: 5 + i, col: 2, segments: [{ text: t, fg: COLOURS.WHITE }] })),
      { row: 11, col: 2, segments: [{ text: tr(lang, `Contre ${ht.name} :`, `Against ${ht.name}:`), fg: COLOURS.CYAN }] },
      ...featureLines.map((t, i) => ({ row: 13 + i, col: 2, segments: [{ text: t, fg: COLOURS.CYAN }] })),
      {
        row: 20,
        col: 2,
        segments: [
          { text: tr(lang, ' RETOUR ', ' BACK '), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
          { text: tr(lang, ' revenir au défi', ' back to the dare'), fg: COLOURS.WHITE, bg: COLOURS.BLACK },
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

const decoyBytesCache: Record<Lang, Uint8Array | null> = { fr: null, en: null };
function decoyBytes(lang: Lang | undefined): Uint8Array {
  const key: Lang = lang === 'en' ? 'en' : 'fr';
  let cached = decoyBytesCache[key];
  if (!cached) {
    const enc = encodePage(localizePage(DEFI_DECOY_PAGE, key));
    cached = enc.ok ? enc.value.bytes : new Uint8Array([0x0c]);
    decoyBytesCache[key] = cached;
  }
  return cached.slice();
}

export function receivingOutput(c: SharedChallenge, lang?: Lang): ServiceOutput {
  const h = hauntingOf(c);
  return {
    pageId: localizedId(`defi/rx-${h.id}`, lang),
    bytes: new Uint8Array([0x0c]),
    playHaunted: {
      bytes: c.bytes.slice(),
      haunting: h.id,
      seed: c.seed,
      ...(h.id === 'retour' ? { decoyBytes: decoyBytes(lang) } : {}),
    },
  };
}

function viewOutput(c: SharedChallenge, view: DefiView, lang?: Lang): ServiceOutput {
  switch (view) {
    case 'intro':
      return toOutput(buildIntroPage(c, lang));
    case 'receiving':
      return receivingOutput(c, lang);
    case 'answer':
      return toOutput(buildAnswerPage(c, false, lang), DEFI_CODE_INPUT);
    case 'wrong':
      return toOutput(buildAnswerPage(c, true, lang), DEFI_CODE_INPUT);
    case 'success':
      return toOutput(buildSuccessPage(c, lang));
    case 'guide':
      return toOutput(buildHintPage(c, lang));
  }
}

/** Opens 3615 DEFI on a challenge received in a link (or made in LIBRE to try it). */
export function openDefi(challenge: SharedChallenge, lang?: Lang): [DefiState, ServiceOutput] {
  return [{ challenge, view: 'intro', back: 'intro' }, viewOutput(challenge, 'intro', lang)];
}

export const defiService: Service<DefiState> = {
  id: 'DEFI',

  init(lang?: Lang): [DefiState, ServiceOutput] {
    return [{ challenge: null, view: 'intro', back: 'intro' }, toOutput(localizePage(DEFI_VIDE_PAGE, lang), DEFI_VIDE_INPUT)];
  },

  handle(state: DefiState, input: ServiceInput): [DefiState, ServiceOutput | null] {
    const c = state.challenge;
    if (!c) return [state, null];
    const go = (view: DefiView, back: DefiView = state.back): [DefiState, ServiceOutput] => [{ challenge: c, view, back }, viewOutput(c, view, input.lang)];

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
