import { COLOURS, type PageSource } from '../../src/videotex';

/** 3615 DEFI without a challenge link (neominitel-plus requirement 4). */
export const DEFI_VIDE_PAGE: PageSource = {
  id: 'defi/vide',
  status: '3615 DEFI              AUCUN DEFI RECU',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' 3615 DEFI - LES FANTOMES DE VOS AMIS   ', fg: COLOURS.WHITE, bg: COLOURS.RED }] },
    { row: 4, col: 2, segments: [{ text: 'Aucun défi hanté sur la ligne.', fg: COLOURS.YELLOW }] },
    { row: 7, col: 2, segments: [{ text: 'Un ami cache un mot secret dans une', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'page, la hante avec un parasite des', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'niveaux FANTOME, puis vous envoie le', fg: COLOURS.WHITE }] },
    { row: 10, col: 2, segments: [{ text: 'lien. A vous de lire le mot !', fg: COLOURS.WHITE }] },
    { row: 13, col: 2, segments: [{ text: 'Créer un défi : 3615 LIBRE, dessinez', fg: COLOURS.GREEN }] },
    { row: 14, col: 2, segments: [{ text: 'puis Créer un défi FANTOME.', fg: COLOURS.GREEN }] },
    { row: 17, col: 2, segments: [{ text: 'Parasites, radio désaccordée,', fg: COLOURS.MAGENTA }] },
    { row: 18, col: 2, segments: [{ text: 'murmure ou voix du retour...', fg: COLOURS.MAGENTA }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' tapez LIBRE ou FANTOME', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'Code 3615 : ..........', fg: COLOURS.CYAN }] },
  ],
};

/** Forward-channel decoy of the "Voix du retour" haunting: the real page is on the backward channel. */
export const DEFI_DECOY_PAGE: PageSource = {
  id: 'defi/leurre',
  status: '3615 DEFI               PORTEUSE VIDE',
  mosaics: [
    {
      row: 8,
      col: 14,
      fg: COLOURS.BLUE,
      bg: COLOURS.BLACK,
      bitmap: ['..######..', '.#......#.', '#..#..#..#', '#........#', '#.#.#.#.#.', '##.#.#.#.#'],
    },
  ],
  rows: [
    { row: 1, col: 1, segments: [{ text: ' RIEN A SIGNALER SUR LA VOIE AIGUE      ', fg: COLOURS.BLACK, bg: COLOURS.BLUE }] },
    { row: 4, col: 2, segments: [{ text: 'Ici, tout est calme. Trop calme.', fg: COLOURS.WHITE }] },
    { row: 14, col: 2, segments: [{ text: 'Et si le fantôme parlait plus bas,', fg: COLOURS.CYAN }] },
    { row: 15, col: 2, segments: [{ text: 'dans le grave, à 75 bauds ?', fg: COLOURS.CYAN }] },
  ],
};

export const DEFI_PAGES: readonly PageSource[] = [DEFI_VIDE_PAGE, DEFI_DECOY_PAGE];
