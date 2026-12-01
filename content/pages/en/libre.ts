import { COLOURS, type PageSource } from '../../../src/videotex';
import { LIBRE_ACCUEIL_PAGE, LIBRE_GUIDE_PAGE } from '../libre';

// Function keys keep their French names (printed on the keyboard).

export const LIBRE_ACCUEIL_PAGE_EN: PageSource = {
  id: `${LIBRE_ACCUEIL_PAGE.id}@en`,
  status: '3615 LIBRE              MOSAIC WORKSHOP',
  mosaics: LIBRE_ACCUEIL_PAGE.mosaics,
  rows: [
    { row: 1, col: 1, segments: [{ text: ' 3615 LIBRE - ACOUSTIC VIDEOTEX STUDIO', fg: COLOURS.BLACK, bg: COLOURS.GREEN }] },
    { row: 3, col: 2, segments: [{ text: 'Draw your 40 x 24 page', fg: COLOURS.GREEN }] },
    { row: 4, col: 2, segments: [{ text: 'with text and mosaic blocks.', fg: COLOURS.GREEN }] },
    { row: 8, col: 2, segments: [{ text: 'The studio opens under the Minitel:', fg: COLOURS.WHITE }] },
    { row: 10, col: 2, segments: [{ text: '- 80 x 72 sub-block graphic grid', fg: COLOURS.YELLOW }] },
    { row: 12, col: 2, segments: [{ text: '- Direct playback on the loudspeaker', fg: COLOURS.CYAN }] },
    { row: 14, col: 2, segments: [{ text: '- Export to a WAV audio file', fg: COLOURS.MAGENTA }] },
    { row: 16, col: 2, segments: [{ text: '- Share link with no server at all', fg: COLOURS.WHITE }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' format details ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' FIN ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' quit', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const LIBRE_GUIDE_PAGE_EN: PageSource = {
  id: `${LIBRE_GUIDE_PAGE.id}@en`,
  status: '3615 LIBRE - GUIDE      G1 STUM STANDARD',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' PAGE FORMAT IN 3615 LIBRE            ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW }] },
    { row: 4, col: 2, segments: [{ text: 'Each G1 semigraphic cell of the', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'Minitel is cut into 2 by 3 sub-blocks,', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: 'giving 64 patterns coded on 7 bits.', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'A full page fits in a few hundred', fg: COLOURS.GREEN }] },
    { row: 10, col: 2, segments: [{ text: 'bytes thanks to the REP code and', fg: COLOURS.GREEN }] },
    { row: 11, col: 2, segments: [{ text: 'crosses the room in 4 to 7 seconds', fg: COLOURS.GREEN }] },
    { row: 12, col: 2, segments: [{ text: 'at 1200 baud on the loudspeaker.', fg: COLOURS.GREEN }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' back to 3615 LIBRE home', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const LIBRE_PAGES_EN: readonly PageSource[] = [LIBRE_ACCUEIL_PAGE_EN, LIBRE_GUIDE_PAGE_EN];
