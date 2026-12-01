import { COLOURS, type PageSource } from '../../../src/videotex';
import { DEFI_DECOY_PAGE, DEFI_VIDE_PAGE } from '../defi';

export const DEFI_VIDE_PAGE_EN: PageSource = {
  id: `${DEFI_VIDE_PAGE.id}@en`,
  status: '3615 DEFI                 NO DARE SENT',
  rows: [
    { row: 1, col: 1, segments: [{ text: ' 3615 DEFI - YOUR FRIENDS GHOSTS       ', fg: COLOURS.WHITE, bg: COLOURS.RED }] },
    { row: 4, col: 2, segments: [{ text: 'No haunted dare on the line.', fg: COLOURS.YELLOW }] },
    { row: 7, col: 2, segments: [{ text: 'A friend hides a secret word in a', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'page, haunts it with a FANTOME-level', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'disturbance, then sends you the', fg: COLOURS.WHITE }] },
    { row: 10, col: 2, segments: [{ text: 'link. Your job: read the word!', fg: COLOURS.WHITE }] },
    { row: 13, col: 2, segments: [{ text: 'Make a dare: 3615 LIBRE, draw, then', fg: COLOURS.GREEN }] },
    { row: 14, col: 2, segments: [{ text: 'Create a FANTOME dare.', fg: COLOURS.GREEN }] },
    { row: 17, col: 2, segments: [{ text: 'Static, detuned radio,', fg: COLOURS.MAGENTA }] },
    { row: 18, col: 2, segments: [{ text: 'murmur or voice from the back...', fg: COLOURS.MAGENTA }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' type LIBRE or FANTOME', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'Code 3615 : ..........', fg: COLOURS.CYAN }] },
  ],
};

export const DEFI_DECOY_PAGE_EN: PageSource = {
  id: `${DEFI_DECOY_PAGE.id}@en`,
  status: '3615 DEFI                 EMPTY CARRIER',
  mosaics: DEFI_DECOY_PAGE.mosaics,
  rows: [
    { row: 1, col: 1, segments: [{ text: ' NOTHING TO REPORT ON THE HIGH CHANNEL ', fg: COLOURS.BLACK, bg: COLOURS.BLUE }] },
    { row: 4, col: 2, segments: [{ text: 'All is calm here. Too calm.', fg: COLOURS.WHITE }] },
    { row: 14, col: 2, segments: [{ text: 'What if the ghost spoke lower,', fg: COLOURS.CYAN }] },
    { row: 15, col: 2, segments: [{ text: 'in the bass, at 75 baud?', fg: COLOURS.CYAN }] },
  ],
};

export const DEFI_PAGES_EN: readonly PageSource[] = [DEFI_VIDE_PAGE_EN, DEFI_DECOY_PAGE_EN];
