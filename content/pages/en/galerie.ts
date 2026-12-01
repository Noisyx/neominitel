import { COLOURS, type PageSource } from '../../../src/videotex';
import { GALERIE_VIDE_PAGE } from '../galerie';

export const GALERIE_VIDE_PAGE_EN: PageSource = {
  id: `${GALERIE_VIDE_PAGE.id}@en`,
  status: '3615 GALERIE            NO GALLERY',
  mosaics: GALERIE_VIDE_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 3615 GALERIE - YOUR FRIENDS 3615       ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }],
    },
    { row: 3, col: 2, segments: [{ text: 'No gallery on the line.', fg: COLOURS.YELLOW }] },
    { row: 6, col: 2, segments: [{ text: 'A whole gallery fits in a link', fg: COLOURS.WHITE }] },
    { row: 7, col: 2, segments: [{ text: 'or in a QR code: no server,', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'no account.', fg: COLOURS.WHITE }] },
    { row: 11, col: 2, segments: [{ text: 'To receive one:', fg: COLOURS.CYAN }] },
    { row: 12, col: 2, segments: [{ text: '  open the link sent by a friend', fg: COLOURS.CYAN }] },
    { row: 13, col: 2, segments: [{ text: '  then press Connexion.', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'To create your own:', fg: COLOURS.GREEN }] },
    { row: 17, col: 2, segments: [{ text: '  3615 LIBRE, draw, then', fg: COLOURS.GREEN }] },
    { row: 18, col: 2, segments: [{ text: '  Add to my gallery (9 pages).', fg: COLOURS.GREEN }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' type LIBRE or SOMMAIRE', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'Code 3615 : ..........', fg: COLOURS.YELLOW }] },
  ],
};

export const GALERIE_PAGES_EN: readonly PageSource[] = [GALERIE_VIDE_PAGE_EN];
