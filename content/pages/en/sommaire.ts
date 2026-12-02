import { COLOURS, type PageSource } from '../../../src/videotex';
import {
  SOMMAIRE_ACCUEIL_PAGE,
  SOMMAIRE_ERREUR_PAGE,
  SOMMAIRE_GUIDE_HUD_PAGE,
  SOMMAIRE_GUIDE_PAGE,
  SOMMAIRE_SUITE_PAGE,
  SOMMAIRE_TOUCHE_PAGE,
} from '../sommaire';

/** Same input field position as the French page: "Service code : " is 15 characters like "Code service : ". */
const CODE_ROW = {
  row: 22,
  col: 2,
  segments: [
    { text: 'Service code : ', fg: COLOURS.YELLOW },
    { text: '............', fg: COLOURS.CYAN },
    { text: ' + ', fg: COLOURS.WHITE },
    { text: ' SEND ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
  ],
};

export const SOMMAIRE_ACCUEIL_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_ACCUEIL_PAGE.id}@en`,
  status: '3615 MENU                1200/75 V.23',
  mosaics: SOMMAIRE_ACCUEIL_PAGE.mosaics,
  rows: [
    { row: 2, col: 18, segments: [{ text: ' NEOMINITEL DIRECTORY  ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW }] },
    { row: 3, col: 18, segments: [{ text: ' Videotex over sound   ', fg: COLOURS.WHITE, bg: COLOURS.BLUE }] },
    { row: 4, col: 1, segments: [{ text: '========================================', fg: COLOURS.BLUE }] },
    { row: 5, col: 2, segments: [{ text: 'Teletel services open on this line:', fg: COLOURS.WHITE }] },
    {
      row: 7,
      col: 2,
      segments: [
        { text: ' MATHS   ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' FSK modem, noise and curves', fg: COLOURS.CYAN, bg: COLOURS.BLACK },
      ],
    },
    { row: 8, col: 11, segments: [{ text: 'Live bit error rate bench', fg: COLOURS.WHITE }] },
    {
      row: 10,
      col: 2,
      segments: [
        { text: ' GHOST   ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' Five haunted V.23 calls', fg: COLOURS.MAGENTA, bg: COLOURS.BLACK },
      ],
    },
    { row: 11, col: 11, segments: [{ text: 'Decode the network ghosts', fg: COLOURS.WHITE }] },
    {
      row: 13,
      col: 2,
      segments: [
        { text: ' STUDIO  ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' Mosaic page studio', fg: COLOURS.GREEN, bg: COLOURS.BLACK },
      ],
    },
    { row: 14, col: 11, segments: [{ text: 'Draw a page, send it as sound', fg: COLOURS.WHITE }] },
    {
      row: 16,
      col: 2,
      segments: [
        { text: ' GALLERY ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' Pages shared by a friend', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 18,
      col: 2,
      segments: [
        { text: ' DARE    ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' Haunted page, find the word', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 20,
      col: 2,
      segments: [
        { text: 'Keys:', fg: COLOURS.WHITE },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
        { text: ' help ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' NEXT ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
        { text: ' the story', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 21, col: 1, segments: [{ text: '----------------------------------------', fg: COLOURS.BLUE }] },
    CODE_ROW,
  ],
};

export const SOMMAIRE_SUITE_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_SUITE_PAGE.id}@en`,
  status: '3615 MENU - STORY              PAGE 2/2',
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
        { text: ' BACK ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' or ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' MENU ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' to go back', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    CODE_ROW,
  ],
};

export const SOMMAIRE_GUIDE_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_GUIDE_PAGE.id}@en`,
  status: '3615 MENU - GUIDE            V.23 HELP',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' THE KEYS OF THE MINITEL TERMINAL       ', fg: COLOURS.WHITE, bg: COLOURS.BLUE }] },
    { row: 3, col: 2, segments: [{ text: 'SEND        (Enter)    Send the code', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'NEXT        (PgDn)     Next page', fg: COLOURS.WHITE }] },
    { row: 7, col: 2, segments: [{ text: 'BACK        (PgUp)     Previous page', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'MENU        (Home)     Service home', fg: COLOURS.CYAN }] },
    { row: 11, col: 2, segments: [{ text: 'REPEAT      (Alt+R)    Send page again', fg: COLOURS.GREEN }] },
    { row: 13, col: 2, segments: [{ text: 'DELETE      (Backspace) Erase 1 letter', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'CANCEL      (Esc)      Clear the input', fg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: 'GUIDE       (Alt+G)    Open this help', fg: COLOURS.MAGENTA }] },
    { row: 19, col: 2, segments: [{ text: 'CONNECT/END (End)      Hang up the line', fg: COLOURS.RED }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' NEXT ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' read the under-the-hood HUD', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 22,
      col: 2,
      segments: [
        { text: 'Press ', fg: COLOURS.WHITE },
        { text: ' MENU ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' to go back.', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const SOMMAIRE_GUIDE_HUD_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_GUIDE_HUD_PAGE.id}@en`,
  status: '3615 MENU - HUD GUIDE     UNDER THE HOOD',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' READING THE HUD: UNDER THE HOOD'.padEnd(40), fg: COLOURS.WHITE, bg: COLOURS.BLUE }] },
    { row: 3, col: 2, segments: [{ text: 'SPECTROGRAM: the two tones', fg: COLOURS.CYAN }] },
    { row: 4, col: 2, segments: [{ text: '1300 Hz = bit 1, 2100 Hz = bit 0.', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: 'DISCRIMINATOR: measured frequency', fg: COLOURS.YELLOW }] },
    { row: 7, col: 2, segments: [{ text: 'Below the THRESHOLD (1700 Hz) = 1,', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'otherwise 0.', fg: COLOURS.WHITE }] },
    { row: 10, col: 2, segments: [{ text: 'EYE: opening between the two tones.', fg: COLOURS.GREEN }] },
    { row: 11, col: 2, segments: [{ text: 'Closed = noise, uncertain bits.', fg: COLOURS.WHITE }] },
    { row: 13, col: 2, segments: [{ text: 'PARITY: a 1-bit error is caught.', fg: COLOURS.MAGENTA }] },
    { row: 14, col: 2, segments: [{ text: 'FRAMING: start or stop misplaced.', fg: COLOURS.WHITE }] },
    { row: 16, col: 2, segments: [{ text: 'VOTE: REPEAT combines the copies', fg: COLOURS.CYAN }] },
    { row: 17, col: 2, segments: [{ text: 'to repair the wrong cells.', fg: COLOURS.WHITE }] },
    { row: 19, col: 2, segments: [{ text: 'AUTO TUNING: moves the threshold', fg: COLOURS.YELLOW }] },
    { row: 20, col: 2, segments: [{ text: 'when the line shifts frequencies.', fg: COLOURS.WHITE }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: ' BACK ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' keys  ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' MENU ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' menu', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const SOMMAIRE_ERREUR_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_ERREUR_PAGE.id}@en`,
  status: '3615 MENU - UNKNOWN CODE        ERROR',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' UNKNOWN SERVICE CODE ON THIS NETWORK   ', fg: COLOURS.WHITE, bg: COLOURS.RED }] },
    { row: 4, col: 2, segments: [{ text: 'The Teletel server does not know the', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'code that you sent.', fg: COLOURS.YELLOW }] },
    { row: 8, col: 2, segments: [{ text: 'Valid codes open right now:', fg: COLOURS.WHITE }] },
    { row: 10, col: 2, segments: [{ text: ' -> MATHS   (signal laboratory)       ', fg: COLOURS.CYAN, bg: COLOURS.BLUE }] },
    { row: 12, col: 2, segments: [{ text: ' -> GHOST   (acoustic riddles)        ', fg: COLOURS.YELLOW, bg: COLOURS.RED }] },
    { row: 14, col: 2, segments: [{ text: ' -> STUDIO  (mosaic studio)           ', fg: COLOURS.BLACK, bg: COLOURS.GREEN }] },
    { row: 16, col: 2, segments: [{ text: ' -> MENU    (main directory)          ', fg: COLOURS.BLACK, bg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: ' -> GALLERY, DARE (shared by friends) ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA }] },
    { row: 19, col: 2, segments: [{ text: 'Check the spelling or press', fg: COLOURS.WHITE }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' MENU ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' to see the directory.', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    CODE_ROW,
  ],
};

export const SOMMAIRE_TOUCHE_PAGE_EN: PageSource = {
  id: `${SOMMAIRE_TOUCHE_PAGE.id}@en`,
  status: '3615 MENU - KEY                   HELP',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' IT IS A KEY, NOT A CODE'.padEnd(40), fg: COLOURS.WHITE, bg: COLOURS.BLUE }] },
    { row: 4, col: 2, segments: [{ text: 'You typed the name of a key.', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'Press the key itself instead,', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: 'below the screen or on the keyboard:', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'GUIDE      (Alt+G)   how to use', fg: COLOURS.MAGENTA }] },
    { row: 10, col: 2, segments: [{ text: 'NEXT       (PgDn)    next page', fg: COLOURS.CYAN }] },
    { row: 12, col: 2, segments: [{ text: 'BACK       (PgUp)    previous page', fg: COLOURS.CYAN }] },
    { row: 14, col: 2, segments: [{ text: 'SEND       (Enter)   send the code', fg: COLOURS.GREEN }] },
    { row: 16, col: 2, segments: [{ text: 'All the keys: press GUIDE.', fg: COLOURS.WHITE }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' MENU ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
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
  SOMMAIRE_GUIDE_HUD_PAGE_EN,
  SOMMAIRE_ERREUR_PAGE_EN,
  SOMMAIRE_TOUCHE_PAGE_EN,
];
