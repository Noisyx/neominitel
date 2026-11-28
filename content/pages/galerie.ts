import { COLOURS, type PageSource } from '../../src/videotex';

/** 3615 GALERIE without a gallery link (neominitel-plus requirement 3.5). */
export const GALERIE_VIDE_PAGE: PageSource = {
  id: 'galerie/vide',
  status: '3615 GALERIE          AUCUNE GALERIE',
  mosaics: [
    {
      row: 3,
      col: 31,
      fg: COLOURS.MAGENTA,
      bg: COLOURS.BLACK,
      bitmap: [
        '################',
        '#..##..##..##..#',
        '#..##..##..##..#',
        '################',
        '#..##..##..##..#',
        '################',
      ],
    },
  ],
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 3615 GALERIE - LE 3615 DE VOS AMIS     ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }],
    },
    { row: 3, col: 2, segments: [{ text: 'Aucune galerie sur cette ligne.', fg: COLOURS.YELLOW }] },
    { row: 6, col: 2, segments: [{ text: 'Une galerie tient tout entière', fg: COLOURS.WHITE }] },
    { row: 7, col: 2, segments: [{ text: 'dans un lien ou un QR code :', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'pas de serveur, pas de compte.', fg: COLOURS.WHITE }] },
    { row: 11, col: 2, segments: [{ text: 'Pour en recevoir une :', fg: COLOURS.CYAN }] },
    { row: 12, col: 2, segments: [{ text: '  ouvrez le lien envoyé par un ami', fg: COLOURS.CYAN }] },
    { row: 13, col: 2, segments: [{ text: '  puis appuyez sur Connexion.', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'Pour créer la vôtre :', fg: COLOURS.GREEN }] },
    { row: 17, col: 2, segments: [{ text: '  3615 LIBRE, dessinez, puis', fg: COLOURS.GREEN }] },
    { row: 18, col: 2, segments: [{ text: '  Ajouter à ma galerie (9 pages).', fg: COLOURS.GREEN }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' tapez LIBRE ou SOMMAIRE', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'Code 3615 : ..........', fg: COLOURS.YELLOW }] },
  ],
};

export const GALERIE_PAGES: readonly PageSource[] = [GALERIE_VIDE_PAGE];
