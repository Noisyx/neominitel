import { COLOURS, type PageSource } from '../../../src/videotex';
import {
  SOMMAIRE_ACCUEIL_PAGE,
  SOMMAIRE_ERREUR_PAGE,
  SOMMAIRE_GUIDE_PAGE,
  SOMMAIRE_SUITE_PAGE,
} from '../sommaire';

// The Minitel function keys keep their real French labels (ENVOI, SUITE, RETOUR...): they are
// printed on the keyboard. The pages explain them in English.

/** Same input field position as the French page: "Service code : " is 15 characters like "Code service : ". */
const CODE_ROW = {
  row: 22,
  col: 2,
  segments: [
    { text: 'Service code : ', fg: COLOURS.YELLOW },
    { text: '............', fg: COLOURS.CYAN },
    { text: ' + ', fg: COLOURS.WHITE },
    { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
  ],
};

export const SOMMAIRE_ACCUEIL_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_ACCUEIL_PAGE.id}@en`,
  status: '3615 SOMMAIRE             1200/75 V.23',
  mosaics: SOMMAIRE_ACCUEIL_PAGE.mosaics,
  rows: [
    { row: 2, col: 18, segments: [{ text: ' NEOMINITEL DIRECTORY  ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW }] },
    { row: 3, col: 18, segments: [{ text: ' Videotex over sound   ', fg: COLOURS.WHITE, bg: COLOURS.BLUE }] },
    { row: 5, col: 1, segments: [{ text: '========================================', fg: COLOURS.BLUE }] },
    { row: 7, col: 2, segments: [{ text: 'Teletel services open on this line:', fg: COLOURS.WHITE }] },
    {
      row: 9,
      col: 2,
      segments: [
        { text: ' MATHS   ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' FSK modem, noise and curves', fg: COLOURS.CYAN, bg: COLOURS.BLACK },
      ],
    },
    { row: 10, col: 11, segments: [{ text: 'Live bit error rate bench', fg: COLOURS.WHITE }] },
    {
      row: 12,
      col: 2,
      segments: [
        { text: ' FANTOME ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' Five haunted V.23 calls', fg: COLOURS.MAGENTA, bg: COLOURS.BLACK },
      ],
    },
    { row: 13, col: 11, segments: [{ text: 'Decode the network ghosts', fg: COLOURS.WHITE }] },
    {
      row: 15,
      col: 2,
      segments: [
        { text: ' LIBRE   ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' Mosaic page studio', fg: COLOURS.GREEN, bg: COLOURS.BLACK },
      ],
    },
    { row: 16, col: 11, segments: [{ text: 'Draw a page, send it as sound', fg: COLOURS.WHITE }] },
    {
      row: 18,
      col: 2,
      segments: [
        { text: ' GALERIE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' DEFI ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' shared pages and dares', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 19,
      col: 2,
      segments: [
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
        { text: ' how to use ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
        { text: ' the story', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 21, col: 1, segments: [{ text: '----------------------------------------', fg: COLOURS.BLUE }] },
    CODE_ROW,
  ],
};

export const SOMMAIRE_SUITE_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_SUITE_PAGE.id}@en`,
  status: '3615 SOMMAIRE - STORY          PAGE 2/2',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' THE RESURRECTION OF THE TELETEL NETWORK', fg: COLOURS.BLACK, bg: COLOURS.CYAN }] },
    { row: 3, col: 2, segments: [{ text: 'On 30 June 2012, nine million Minitel', fg: COLOURS.YELLOW }] },
    { row: 4, col: 2, segments: [{ text: 'terminals in France went silent after', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'thirty years of online life.', fg: COLOURS.YELLOW }] },
    { row: 7, col: 2, segments: [{ text: 'NeoMinitel rebuilds the exact physical', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'layer of the ITU-T V.23 standard:', fg: COLOURS.WHITE }] },
    { row: 10, col: 3, segments: [{ text: '* Downlink: 1200 baud FSK', fg: COLOURS.GREEN }] },
    { row: 11, col: 3, segments: [{ text: '* Tones: 1300 Hz and 2100 Hz', fg: COLOURS.GREEN }] },
    { row: 12, col: 3, segments: [{ text: '* Framing: 7 bits, even parity', fg: COLOURS.GREEN }] },
    { row: 13, col: 3, segments: [{ text: '* Screen speed: 120 characters/s', fg: COLOURS.GREEN }] },
    { row: 15, col: 2, segments: [{ text: 'A phone next to the microphone is all', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'it takes to send a page through the air', fg: COLOURS.CYAN }] },
    { row: 17, col: 2, segments: [{ text: 'with no server and no network.', fg: COLOURS.CYAN }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' RETOUR ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' or ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' to go back', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    CODE_ROW,
  ],
};

export const SOMMAIRE_GUIDE_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_GUIDE_PAGE.id}@en`,
  status: '3615 SOMMAIRE - GUIDE         V.23 HELP',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' THE KEYS OF THE MINITEL TERMINAL       ', fg: COLOURS.WHITE, bg: COLOURS.BLUE }] },
    { row: 3, col: 2, segments: [{ text: 'ENVOI      (Enter)    Send the code', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'SUITE      (PgDn)     Next page', fg: COLOURS.WHITE }] },
    { row: 7, col: 2, segments: [{ text: 'RETOUR     (PgUp)     Previous page', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'SOMMAIRE   (Home)     Service home', fg: COLOURS.CYAN }] },
    { row: 11, col: 2, segments: [{ text: 'REPETITION (Alt+R)   Send page again', fg: COLOURS.GREEN }] },
    { row: 13, col: 2, segments: [{ text: 'CORRECTION (Bksp)    Delete 1 letter', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'ANNULATION (Esc)     Clear the input', fg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: 'GUIDE      (Alt+G)   Open this help', fg: COLOURS.MAGENTA }] },
    { row: 19, col: 2, segments: [{ text: 'CONNEX/FIN (End)     Hang up the line', fg: COLOURS.RED }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: 'Press ', fg: COLOURS.WHITE },
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' to go back.', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const SOMMAIRE_ERREUR_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_ERREUR_PAGE.id}@en`,
  status: '3615 SOMMAIRE - UNKNOWN CODE     ERROR',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' UNKNOWN SERVICE CODE ON THIS NETWORK   ', fg: COLOURS.WHITE, bg: COLOURS.RED }] },
    { row: 4, col: 2, segments: [{ text: 'The Teletel server does not know the', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'code that you sent.', fg: COLOURS.YELLOW }] },
    { row: 8, col: 2, segments: [{ text: 'Valid codes open right now:', fg: COLOURS.WHITE }] },
    { row: 10, col: 2, segments: [{ text: ' -> MATHS    (signal laboratory)       ', fg: COLOURS.CYAN, bg: COLOURS.BLUE }] },
    { row: 12, col: 2, segments: [{ text: ' -> FANTOME  (acoustic riddles)        ', fg: COLOURS.YELLOW, bg: COLOURS.RED }] },
    { row: 14, col: 2, segments: [{ text: ' -> LIBRE    (mosaic studio)           ', fg: COLOURS.BLACK, bg: COLOURS.GREEN }] },
    { row: 16, col: 2, segments: [{ text: ' -> SOMMAIRE (main directory)          ', fg: COLOURS.BLACK, bg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: ' -> GALERIE, DEFI (shared by friends)  ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA }] },
    { row: 19, col: 2, segments: [{ text: 'Check the spelling or press', fg: COLOURS.WHITE }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' to see the directory.', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    CODE_ROW,
  ],
};

export const SOMMAIRE_PAGES_EN: readonly PageSource[] = [
  SOMMAIRE_ACCUEIL_PAGE_EN,
  SOMMAIRE_SUITE_PAGE_EN,
  SOMMAIRE_GUIDE_PAGE_EN,
  SOMMAIRE_ERREUR_PAGE_EN,
];
