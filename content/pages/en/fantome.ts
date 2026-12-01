import { COLOURS, type PageSource } from '../../../src/videotex';
import {
  FANTOME_ACCUEIL_PAGE,
  FANTOME_FINAL_PAGE,
  FANTOME_GUIDE_PAGE,
  FANTOME_STORY_L1_PAGE,
  FANTOME_STORY_L2_PAGE,
  FANTOME_STORY_L3_PAGE,
  FANTOME_STORY_L4_PAGE,
  FANTOME_STORY_L5_PAGE,
} from '../fantome';

// The Minitel function keys keep their real French labels (ENVOI, SUITE, GUIDE, SOMMAIRE...).
// The level recordings stay French: the pages say so where it matters.

/** Status line of exactly 40 characters: `left`, spaces, `right`. */
function status(left: string, right: string): string {
  return left + ' '.repeat(Math.max(1, 40 - left.length - right.length)) + right;
}

/** Banner text padded to `width` characters. */
function bar(text: string, width = 40): string {
  return text.padEnd(width);
}

export const FANTOME_ACCUEIL_PAGE_EN: PageSource = {
  id: `${FANTOME_ACCUEIL_PAGE.id}@en`,
  status: status('3615 FANTOME', 'DARK FREQUENCY'),
  mosaics: FANTOME_ACCUEIL_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [
        { text: bar(' 3615 FANTOME - HAUNTED P.T.T. FILES'), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
      ],
    },
    { row: 3, col: 9, segments: [{ text: 'June 30, 2012, midnight: the', fg: COLOURS.MAGENTA }] },
    { row: 4, col: 9, segments: [{ text: 'Teletel network goes dark, save', fg: COLOURS.MAGENTA }] },
    { row: 5, col: 9, segments: [{ text: 'one forgotten server in Velizy.', fg: COLOURS.MAGENTA }] },
    { row: 8, col: 2, segments: [{ text: 'Five transmissions from beyond the', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'grave await you on the phone line:', fg: COLOURS.WHITE }] },
    { row: 11, col: 2, segments: [{ text: '1. First contact         [Clear line]', fg: COLOURS.CYAN }] },
    { row: 13, col: 2, segments: [{ text: '2. Interference          [7E1 parity]', fg: COLOURS.GREEN }] },
    { row: 15, col: 2, segments: [{ text: '3. The mistuned radio    [Auto tuning]', fg: COLOURS.YELLOW }] },
    { row: 17, col: 2, segments: [{ text: '4. The whisper           [Vote x 7]', fg: COLOURS.RED }] },
    { row: 19, col: 2, segments: [{ text: '5. The return voice      [75 baud]', fg: COLOURS.MAGENTA }] },
    // Label is 15 characters like 'Niveau (1-5) : ': the input field does not move.
    { row: 21, col: 2, segments: [{ text: 'Level (1-5) :  ..', fg: COLOURS.YELLOW }] },
    {
      row: 23,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' continue   ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' manual', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const FANTOME_STORY_L1_PAGE_EN: PageSource = {
  id: `${FANTOME_STORY_L1_PAGE.id}@en`,
  status: status('3615 FANTOME - LEVEL 1', 'CONTACT'),
  mosaics: FANTOME_STORY_L1_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' LEVEL 1: FIRST CONTACT'), fg: COLOURS.BLACK, bg: COLOURS.CYAN }],
    },
    { row: 3, col: 2, segments: [{ text: '12:04 AM, July 1st, 2012.', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'In the V.23 equipment room,', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: 'every light is off.', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'Yet a handset left on the desk', fg: COLOURS.CYAN }] },
    { row: 9, col: 2, segments: [{ text: 'starts to sing: the intact', fg: COLOURS.CYAN }] },
    { row: 10, col: 2, segments: [{ text: 'carrier of a guardian.', fg: COLOURS.CYAN }] },
    {
      row: 13,
      col: 2,
      segments: [
        { text: ' Radio anomaly: no interference ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
      ],
    },
    { row: 15, col: 2, segments: [{ text: 'Listen to the FSK modulation draw the', fg: COLOURS.WHITE }] },
    { row: 16, col: 2, segments: [{ text: 'first dispatch and read its code.', fg: COLOURS.WHITE }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' tune in ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' hint', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'P.T.T. Archive #01 - Downlink', fg: COLOURS.MAGENTA }] },
  ],
};

export const FANTOME_STORY_L2_PAGE_EN: PageSource = {
  id: `${FANTOME_STORY_L2_PAGE.id}@en`,
  status: status('3615 FANTOME - LEVEL 2', 'NOISE'),
  mosaics: FANTOME_STORY_L2_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' LEVEL 2: STATIC ON THE COPPER'), fg: COLOURS.BLACK, bg: COLOURS.GREEN }],
    },
    { row: 4, col: 10, segments: [{ text: 'Damp is eating the lead sheaths', fg: COLOURS.WHITE }] },
    { row: 5, col: 10, segments: [{ text: 'under Boulevard Brune.', fg: COLOURS.WHITE }] },
    { row: 7, col: 10, segments: [{ text: 'Sparks crackle on the line and', fg: COLOURS.GREEN }] },
    { row: 8, col: 10, segments: [{ text: 'flip bits.', fg: COLOURS.GREEN }] },
    {
      row: 12,
      col: 2,
      segments: [
        { text: ' Anomaly: moderate thermal noise ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
      ],
    },
    { row: 14, col: 2, segments: [{ text: 'The 7E1 even parity bit flags the', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'bytes hurt by a hatched block,', fg: COLOURS.WHITE }] },
    { row: 16, col: 2, segments: [{ text: 'keeping damage away from the word.', fg: COLOURS.CYAN }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' tune L2    ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' hint', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'P.T.T. Archive #02 - Parity check', fg: COLOURS.YELLOW }] },
  ],
};

export const FANTOME_STORY_L3_PAGE_EN: PageSource = {
  id: `${FANTOME_STORY_L3_PAGE.id}@en`,
  status: status('3615 FANTOME - LEVEL 3', 'DETUNED'),
  mosaics: FANTOME_STORY_L3_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' LEVEL 3: THE MISTUNED RADIO'), fg: COLOURS.BLACK, bg: COLOURS.YELLOW }],
    },
    { row: 3, col: 2, segments: [{ text: 'No cable reaches this relay:', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'a hidden SSB transmitter sends the', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'modem through the night mist.', fg: COLOURS.WHITE }] },
    {
      row: 7,
      col: 2,
      segments: [
        { text: ' Anomaly: crystal drift +380 Hz ', fg: COLOURS.WHITE, bg: COLOURS.RED },
      ],
    },
    { row: 10, col: 2, segments: [{ text: 'With a fixed threshold the', fg: COLOURS.YELLOW }] },
    { row: 11, col: 2, segments: [{ text: 'two tones sit above it:', fg: COLOURS.YELLOW }] },
    { row: 12, col: 2, segments: [{ text: 'it all comes out garbled!', fg: COLOURS.YELLOW }] },
    { row: 15, col: 2, segments: [{ text: 'Watch the HUD spectrogram', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'and retune the receiver.', fg: COLOURS.CYAN }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' tune L3    ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' hint', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'P.T.T. Archive #03 - Carrier drift', fg: COLOURS.RED }] },
  ],
};

export const FANTOME_STORY_L4_PAGE_EN: PageSource = {
  id: `${FANTOME_STORY_L4_PAGE.id}@en`,
  status: status('3615 FANTOME - LEVEL 4', 'WHISPER'),
  mosaics: FANTOME_STORY_L4_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' LEVEL 4: THE WHISPER IN THE NOISE'), fg: COLOURS.WHITE, bg: COLOURS.RED }],
    },
    { row: 4, col: 2, segments: [{ text: 'In the flooded gallery,', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'an endless-tape machine', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: 'repeats its call 7 times.', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'Hiss almost drowns the voice:', fg: COLOURS.RED }] },
    { row: 10, col: 2, segments: [{ text: 'a single listen is torn', fg: COLOURS.RED }] },
    { row: 11, col: 2, segments: [{ text: 'to shreds.', fg: COLOURS.RED }] },
    {
      row: 14,
      col: 2,
      segments: [
        { text: ' Anomaly: critical Eb/N0, 7 loops ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
      ],
    },
    { row: 16, col: 2, segments: [{ text: 'Let the seven passes merge cell', fg: COLOURS.YELLOW }] },
    { row: 17, col: 2, segments: [{ text: 'by cell to save the message.', fg: COLOURS.YELLOW }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' tune L4    ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' GUIDE ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' hint', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'P.T.T. Archive #04 - Seven repeats', fg: COLOURS.CYAN }] },
  ],
};

export const FANTOME_STORY_L5_PAGE_EN: PageSource = {
  id: `${FANTOME_STORY_L5_PAGE.id}@en`,
  status: status('3615 FANTOME - LEVEL 5', 'RETURN VOICE'),
  mosaics: FANTOME_STORY_L5_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' LEVEL 5: VOICE OF THE RETURN CHANNEL'), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA }],
    },
    { row: 4, col: 10, segments: [{ text: 'The main page claims there is', fg: COLOURS.WHITE }] },
    { row: 5, col: 10, segments: [{ text: 'nothing left here...', fg: COLOURS.WHITE }] },
    { row: 7, col: 10, segments: [{ text: 'But under this decoy, a second', fg: COLOURS.MAGENTA }] },
    { row: 8, col: 10, segments: [{ text: 'deep voice murmurs at 75 baud.', fg: COLOURS.MAGENTA }] },
    {
      row: 12,
      col: 2,
      segments: [
        { text: ' Anomaly: hidden message, return path ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
      ],
    },
    { row: 15, col: 2, segments: [{ text: 'Listen closely to the low', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'frequencies of the upstream channel.', fg: COLOURS.CYAN }] },
    {
      row: 20,
      col: 2,
      segments: [
        { text: ' ENVOI ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' listen L5  ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
        { text: ' hint', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 23, col: 2, segments: [{ text: 'P.T.T. Archive #05 - Asymmetric duplex', fg: COLOURS.GREEN }] },
  ],
};

export const FANTOME_GUIDE_PAGE_EN: PageSource = {
  id: `${FANTOME_GUIDE_PAGE.id}@en`,
  status: status('3615 FANTOME - GUIDE', 'RADIO HELP'),
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' GHOST WAVE HUNTER MANUAL'), fg: COLOURS.WHITE, bg: COLOURS.BLUE }],
    },
    { row: 4, col: 2, segments: [{ text: 'Each ghost hides a password in an', fg: COLOURS.YELLOW }] },
    { row: 5, col: 2, segments: [{ text: 'altered audio transmission.', fg: COLOURS.YELLOW }] },
    { row: 6, col: 2, segments: [{ text: '(French recordings: no accents needed)', fg: COLOURS.CYAN }] },
    { row: 8, col: 2, segments: [{ text: 'If the whole page looks unreadable:', fg: COLOURS.MAGENTA }] },
    { row: 9, col: 3, segments: [{ text: 'turn on Auto tuning (threshold)', fg: COLOURS.WHITE }] },
    { row: 10, col: 3, segments: [{ text: 'to compensate the shift in Hz.', fg: COLOURS.WHITE }] },
    { row: 13, col: 2, segments: [{ text: 'If hatched blocks punch the word:', fg: COLOURS.CYAN }] },
    { row: 14, col: 3, segments: [{ text: 'turn on Majority vote and let several', fg: COLOURS.WHITE }] },
    { row: 15, col: 3, segments: [{ text: 'receptions repair the screen.', fg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: 'If a deep voice shadows a decoy:', fg: COLOURS.GREEN }] },
    { row: 18, col: 3, segments: [{ text: 'switch to 75 bd return channel.', fg: COLOURS.WHITE }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' back to the FANTOME archives', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const FANTOME_FINAL_PAGE_EN: PageSource = {
  id: `${FANTOME_FINAL_PAGE.id}@en`,
  status: status('3615 FANTOME - EPILOGUE', 'CLEAR DAWN'),
  mosaics: FANTOME_FINAL_PAGE.mosaics,
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' EPILOGUE: THE LAST V.23 WATCHMAN'), fg: COLOURS.BLACK, bg: COLOURS.GREEN }],
    },
    { row: 6, col: 2, segments: [{ text: 'All the ghost relays are at peace.', fg: COLOURS.GREEN }] },
    { row: 8, col: 2, segments: [{ text: 'This server was no curse:', fg: COLOURS.WHITE }] },
    { row: 9, col: 2, segments: [{ text: 'a former P.T.T. engineer left a rack', fg: COLOURS.WHITE }] },
    { row: 10, col: 2, segments: [{ text: 'on standby so nobody would forget', fg: COLOURS.WHITE }] },
    { row: 11, col: 2, segments: [{ text: 'how sound becomes writing.', fg: COLOURS.CYAN }] },
    {
      row: 14,
      col: 1,
      segments: [
        { text: bar(' To understand every tool you used:'), fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
      ],
    },
    {
      row: 16,
      col: 3,
      segments: [
        { text: 'Open ', fg: COLOURS.WHITE },
        { text: ' 3615 MATHS ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' and explore FSK,', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    { row: 17, col: 3, segments: [{ text: '7E1 parity, adaptive threshold, vote!', fg: COLOURS.YELLOW }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' replay the FANTOME archives', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const FANTOME_PAGES_EN: readonly PageSource[] = [
  FANTOME_ACCUEIL_PAGE_EN,
  FANTOME_STORY_L1_PAGE_EN,
  FANTOME_STORY_L2_PAGE_EN,
  FANTOME_STORY_L3_PAGE_EN,
  FANTOME_STORY_L4_PAGE_EN,
  FANTOME_STORY_L5_PAGE_EN,
  FANTOME_GUIDE_PAGE_EN,
  FANTOME_FINAL_PAGE_EN,
];
