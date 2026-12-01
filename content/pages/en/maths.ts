import { COLOURS, type PageSource } from '../../../src/videotex';
import {
  MATHS_COURS_BER_PAGE,
  MATHS_COURS_DISCRI_PAGE,
  MATHS_COURS_FSK_PAGE,
  MATHS_COURS_SEUIL_PAGE,
  MATHS_COURS_TRAME_PAGE,
  MATHS_COURS_VOTE_PAGE,
} from '../maths';

// English 3615 MATHS. Mosaic diagrams are reused by reference from the French pages; only the text
// is translated. The Minitel function keys keep their French names (printed on the keyboard).
// The pages of src/services/maths.ts (menu, FSK, bench, vote, guide) are static, so their English
// versions live here too, under the id `<french id>@en` (importing the service would be a cycle).

/** Title bar: 40 characters wide like the French ones (a background colour fills the row). */
const bar = (text: string): string => text.padEnd(40, ' ');

// ---- The six course pages (content/pages/maths.ts) ----

export const MATHS_COURS_FSK_PAGE_EN: PageSource = {
  id: `${MATHS_COURS_FSK_PAGE.id}@en`,
  status: '3615 MATHS - COURSE 1/6        FSK V.23',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' 1. TWO TONES, ONE CONTINUOUS PHASE'), fg: COLOURS.BLACK, bg: COLOURS.CYAN }],
    },
    { row: 3, col: 2, segments: [{ text: 'Each bit lasts 1/1200 s and becomes', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'a pure tone:', fg: COLOURS.WHITE }] },
    {
      row: 6,
      col: 3,
      segments: [
        { text: ' 1 ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' mark  = 1300 Hz (low)', fg: COLOURS.GREEN, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 7,
      col: 3,
      segments: [
        { text: ' 0 ', fg: COLOURS.WHITE, bg: COLOURS.BLUE },
        { text: ' space = 2100 Hz (high)', fg: COLOURS.CYAN, bg: COLOURS.BLACK },
      ],
    },
    { row: 9, col: 32, segments: [{ text: '0 high', fg: COLOURS.CYAN }] },
    { row: 10, col: 32, segments: [{ text: '1 low', fg: COLOURS.GREEN }] },
    { row: 11, col: 3, segments: [{ text: ' 1   1   0   1   0   0   1', fg: COLOURS.WHITE }] },
    { row: 13, col: 2, segments: [{ text: 'The tone changes with no phase jump:', fg: COLOURS.WHITE }] },
    { row: 14, col: 2, segments: [{ text: 'no click, just a continuous whistle.', fg: COLOURS.WHITE }] },
    { row: 16, col: 2, segments: [{ text: 'Modulation index:', fg: COLOURS.YELLOW }] },
    { row: 17, col: 4, segments: [{ text: 'h = 800 Hz x 1/1200 s = 2/3', fg: COLOURS.YELLOW }] },
    { row: 19, col: 2, segments: [{ text: 'Within one bit, the two tones are not', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: 'orthogonal: correlation 0.41. This', fg: COLOURS.WHITE }] },
    { row: 21, col: 2, segments: [{ text: 'costs signal-to-noise ratio.', fg: COLOURS.WHITE }] },
    {
      row: 23,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' frame and parity', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: MATHS_COURS_FSK_PAGE.mosaics,
};

export const MATHS_COURS_TRAME_PAGE_EN: PageSource = {
  id: `${MATHS_COURS_TRAME_PAGE.id}@en`,
  status: '3615 MATHS - COURSE 2/6    7E1 FRAMING',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' 2. ONE CHARACTER = 10 LINE BITS'), fg: COLOURS.BLACK, bg: COLOURS.YELLOW }],
    },
    {
      row: 3,
      col: 2,
      segments: [
        { text: 'start', fg: COLOURS.WHITE },
        { text: '  7 data bits', fg: COLOURS.CYAN },
        { text: 'parity', fg: COLOURS.GREEN },
        { text: '  stop', fg: COLOURS.WHITE },
      ],
    },
    { row: 4, col: 2, segments: [{ text: '  0    LSB        even     1', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: '       first', fg: COLOURS.WHITE }] },
    { row: 7, col: 2, segments: [{ text: 'Example: the letter A = 1000001', fg: COLOURS.CYAN }] },
    { row: 9, col: 34, segments: [{ text: '0 high', fg: COLOURS.YELLOW }] },
    { row: 10, col: 34, segments: [{ text: '1 low', fg: COLOURS.YELLOW }] },
    {
      row: 11,
      col: 3,
      segments: [
        { text: ' 0 ', fg: COLOURS.WHITE },
        { text: ' 1  0  0  0  0  0  1 ', fg: COLOURS.CYAN },
        { text: ' 0 ', fg: COLOURS.GREEN },
        { text: ' 1', fg: COLOURS.WHITE },
      ],
    },
    { row: 14, col: 2, segments: [{ text: '1200 bits/s / 10 = 120 characters/s:', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'a 1000-byte page in 8.3 s.', fg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: 'Even parity detects any 1-bit error,', fg: COLOURS.GREEN }] },
    { row: 18, col: 2, segments: [{ text: 'but no 2-bit error.', fg: COLOURS.GREEN }] },
    { row: 19, col: 2, segments: [{ text: 'Each frame resyncs on its start bit:', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: 'clock tolerance: plus or minus 2 %.', fg: COLOURS.WHITE }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' the discriminator', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: MATHS_COURS_TRAME_PAGE.mosaics,
};

export const MATHS_COURS_DISCRI_PAGE_EN: PageSource = {
  id: `${MATHS_COURS_DISCRI_PAGE.id}@en`,
  status: '3615 MATHS - COURSE 3/6  DISCRIMINATOR',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' 3. READING FREQUENCY IN THE NOISE'), fg: COLOURS.WHITE, bg: COLOURS.BLUE }],
    },
    { row: 3, col: 2, segments: [{ text: 'Step 1: shift the whole band so that', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: '1800 Hz becomes 0 Hz.', fg: COLOURS.WHITE }] },
    { row: 5, col: 4, segments: [{ text: 'mark -> -500 Hz, space -> +300 Hz', fg: COLOURS.CYAN }] },
    { row: 7, col: 2, segments: [{ text: 'Step 2: low-pass filter, -6 dB at', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: '1100 Hz. Back channel, 50 Hz: -52 dB.', fg: COLOURS.WHITE }] },
    { row: 10, col: 27, segments: [{ text: 'mark and space', fg: COLOURS.CYAN }] },
    { row: 11, col: 27, segments: [{ text: 'in the filter', fg: COLOURS.CYAN }] },
    { row: 12, col: 8, segments: [{ text: '-500  0 +300 Hz', fg: COLOURS.CYAN }] },
    { row: 14, col: 2, segments: [{ text: 'Step 3: frequency is the rotation', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'speed of the signal phase:', fg: COLOURS.WHITE }] },
    { row: 16, col: 4, segments: [{ text: 'f = 1800 + angle(z(n) z*(n-1))', fg: COLOURS.YELLOW }] },
    { row: 17, col: 13, segments: [{ text: 'x fs / (2 pi)', fg: COLOURS.YELLOW }] },
    { row: 19, col: 2, segments: [{ text: 'Step 4: average f over the middle half', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: 'of the bit, then compare to threshold.', fg: COLOURS.WHITE }] },
    { row: 21, col: 2, segments: [{ text: 'Error on a pure tone: under 1 Hz.', fg: COLOURS.GREEN }] },
    {
      row: 23,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.WHITE, bg: COLOURS.BLUE },
        { text: ' the adaptive threshold', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: MATHS_COURS_DISCRI_PAGE.mosaics,
};

export const MATHS_COURS_SEUIL_PAGE_EN: PageSource = {
  id: `${MATHS_COURS_SEUIL_PAGE.id}@en`,
  status: '3615 MATHS - COURSE 4/6 ADAPT THRESHOLD',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' 4. AUTOMATIC RECEIVER TUNING'), fg: COLOURS.BLACK, bg: COLOURS.GREEN }],
    },
    { row: 3, col: 2, segments: [{ text: 'Fixed threshold: 1700 Hz, mid-tones.', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'Radio mistuned by +380 Hz: mark moves', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'to 1680 Hz, only 20 Hz from threshold!', fg: COLOURS.WHITE }] },
    { row: 7, col: 31, segments: [{ text: '2480 space', fg: COLOURS.GREEN }] },
    { row: 8, col: 31, segments: [{ text: '2080 limit', fg: COLOURS.YELLOW }] },
    { row: 9, col: 31, segments: [{ text: '1680 mark', fg: COLOURS.GREEN }] },
    { row: 11, col: 2, segments: [{ text: 'Adaptive threshold learns the tones:', fg: COLOURS.GREEN }] },
    { row: 12, col: 3, segments: [{ text: '- mark = average of 20 ms of idle', fg: COLOURS.WHITE }] },
    { row: 13, col: 3, segments: [{ text: '- space = mark + 800 Hz at start', fg: COLOURS.WHITE }] },
    { row: 14, col: 3, segments: [{ text: '- after each bit, its tone follows:', fg: COLOURS.WHITE }] },
    { row: 15, col: 5, segments: [{ text: 'm <- 0.95 m + 0.05 f', fg: COLOURS.YELLOW }] },
    { row: 16, col: 3, segments: [{ text: '- threshold = (mark + space) / 2', fg: COLOURS.WHITE }] },
    { row: 18, col: 2, segments: [{ text: 'Measured from -400 to +400 Hz, 20 dB:', fg: COLOURS.CYAN }] },
    { row: 19, col: 2, segments: [{ text: 'no wrong byte, offset estimated', fg: COLOURS.CYAN }] },
    { row: 20, col: 2, segments: [{ text: 'to within 11 Hz at worst.', fg: COLOURS.CYAN }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' BER and Eb/N0', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: MATHS_COURS_SEUIL_PAGE.mosaics,
};

export const MATHS_COURS_BER_PAGE_EN: PageSource = {
  id: `${MATHS_COURS_BER_PAGE.id}@en`,
  status: '3615 MATHS - COURSE 5/6     BER & EB/N0',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' 5. COUNTING ERRORS AGAINST NOISE'), fg: COLOURS.WHITE, bg: COLOURS.RED }],
    },
    { row: 3, col: 2, segments: [{ text: 'Eb/N0: energy of one line bit over', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'the white noise density.', fg: COLOURS.WHITE }] },
    { row: 6, col: 21, segments: [{ text: 'BER (log scale)', fg: COLOURS.YELLOW }] },
    { row: 7, col: 21, segments: [{ text: 'errors / bits', fg: COLOURS.WHITE }] },
    { row: 8, col: 21, segments: [{ text: 'drops when', fg: COLOURS.WHITE }] },
    { row: 9, col: 21, segments: [{ text: 'Eb/N0 rises', fg: COLOURS.WHITE }] },
    { row: 11, col: 3, segments: [{ text: '0 dB  Eb/N0  18 dB', fg: COLOURS.YELLOW }] },
    { row: 13, col: 2, segments: [{ text: '1: orthogonal FSK, 1/2 exp(-Eb/2N0)', fg: COLOURS.GREEN }] },
    { row: 14, col: 2, segments: [{ text: '2: tones correlated at 0.41 (Marcum Q1)', fg: COLOURS.CYAN }] },
    { row: 15, col: 2, segments: [{ text: '3: our discriminator, simulated', fg: COLOURS.YELLOW }] },
    { row: 16, col: 2, segments: [{ text: '4: correlator receiver, simulated', fg: COLOURS.MAGENTA }] },
    { row: 18, col: 2, segments: [{ text: 'Test: PN9 sequence (x9+x5+1, 511 bits)', fg: COLOURS.WHITE }] },
    { row: 19, col: 2, segments: [{ text: 'and 95 % Wilson interval.', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: '1 wrong bit in 1000 near 14.7 dB;', fg: COLOURS.WHITE }] },
    { row: 21, col: 2, segments: [{ text: 'guaranteed over 20 trials at 16.5 dB.', fg: COLOURS.WHITE }] },
    {
      row: 23,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' the vote', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: MATHS_COURS_BER_PAGE.mosaics,
};

export const MATHS_COURS_VOTE_PAGE_EN: PageSource = {
  id: `${MATHS_COURS_VOTE_PAGE.id}@en`,
  status: '3615 MATHS - COURSE 6/6  MAJORITY VOTE',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' 6. REPAIRING A PAGE BY VOTING'), fg: COLOURS.WHITE, bg: COLOURS.MAGENTA }],
    },
    { row: 3, col: 2, segments: [{ text: 'REPETITION sends the page again. For', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'each cell, the terminal votes among', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'all the receptions.', fg: COLOURS.WHITE }] },
    {
      row: 7,
      col: 2,
      segments: [
        { text: 'copy 1 ', fg: COLOURS.WHITE },
        { text: 'H', fg: COLOURS.YELLOW },
        { text: '?', fg: COLOURS.RED },
        { text: 'LLO', fg: COLOURS.YELLOW },
        { text: '   copy 2 ', fg: COLOURS.WHITE },
        { text: 'HEL', fg: COLOURS.YELLOW },
        { text: '?', fg: COLOURS.RED },
        { text: 'O', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 8,
      col: 2,
      segments: [
        { text: 'copy 3 ', fg: COLOURS.WHITE },
        { text: 'HELL', fg: COLOURS.YELLOW },
        { text: '?', fg: COLOURS.RED },
        { text: '   vote   ', fg: COLOURS.WHITE },
        { text: 'HELLO', fg: COLOURS.GREEN },
      ],
    },
    { row: 10, col: 2, segments: [{ text: '? = cell seen wrong (parity): ignored.', fg: COLOURS.GREEN }] },
    { row: 11, col: 2, segments: [{ text: 'Failure if all N copies are wrong:', fg: COLOURS.GREEN }] },
    { row: 12, col: 5, segments: [{ text: 'p x p x ... x p  (N times)', fg: COLOURS.YELLOW }] },
    { row: 14, col: 2, segments: [{ text: 'Hidden error (2 wrong bits): we take', fg: COLOURS.CYAN }] },
    { row: 15, col: 2, segments: [{ text: 'the majority. Probability of a hidden', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'error: about 28 x BER squared.', fg: COLOURS.CYAN }] },
    { row: 18, col: 2, segments: [{ text: 'p = 10 % and N = 5: 1 in 100000.', fg: COLOURS.WHITE }] },
    { row: 19, col: 2, segments: [{ text: 'Measured at 14 dB: 5 receptions bring', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: '3 % of wrong cells down to 0.01 %.', fg: COLOURS.WHITE }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA },
        { text: ' MATHS menu', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

// ---- Pages defined in src/services/maths.ts (static, so translated here) ----

export const MATHS_ACCUEIL_PAGE_EN: PageSource = {
  id: 'maths/accueil@en',
  status: '3615 MATHS                SIGNAL & MODEM',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' 3615 MATHS - V.23 MODEM LABORATORY'), fg: COLOURS.BLACK, bg: COLOURS.CYAN }],
    },
    { row: 4, col: 2, segments: [{ text: 'Explore the theory and measure live', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'the FSK receiver in the Math HUD:', fg: COLOURS.WHITE }] },
    {
      row: 8,
      col: 3,
      segments: [
        { text: ' 1 ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' FSK modulation, index h = 2/3', fg: COLOURS.CYAN, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 11,
      col: 3,
      segments: [
        { text: ' 2 ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' BENCH: PN9 frames & BER curves', fg: COLOURS.YELLOW, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 14,
      col: 3,
      segments: [
        { text: ' 3 ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' VOTE: error with 1/3/5/7 copies', fg: COLOURS.GREEN, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 16,
      col: 3,
      segments: [
        { text: ' 4 ', fg: COLOURS.BLACK, bg: COLOURS.WHITE },
        { text: ' COURSE: the 6 pages explained', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 18,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' browse ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' GUIDE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' help', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 22,
      col: 2,
      // "Choice or code: " is 16 characters like "Choix ou code : ": the input field stays at col 18.
      segments: [{ text: 'Choice or code: ........', fg: COLOURS.YELLOW }],
    },
  ],
};

export const MATHS_FSK_PAGE_EN: PageSource = {
  id: 'maths/fsk@en',
  status: '3615 MATHS - FSK V.23          PAGE 2/4',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' TWO FREQUENCIES TO CODE THE BITS'), fg: COLOURS.BLACK, bg: COLOURS.YELLOW }],
    },
    { row: 4, col: 2, segments: [{ text: 'On the Minitel downlink, each bit', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'becomes a pure tone:', fg: COLOURS.WHITE }] },
    {
      row: 8,
      col: 4,
      segments: [{ text: ' Bit 1 (mark)  -> low tone  ', fg: COLOURS.BLACK, bg: COLOURS.GREEN }],
    },
    {
      row: 10,
      col: 4,
      segments: [{ text: ' Bit 0 (space) -> high tone ', fg: COLOURS.WHITE, bg: COLOURS.BLUE }],
    },
    { row: 13, col: 2, segments: [{ text: 'Modulation index: h = 2 / 3', fg: COLOURS.CYAN }] },
    { row: 14, col: 2, segments: [{ text: 'Tone correlation |rho| = 0.4135.', fg: COLOURS.CYAN }] },
    {
      row: 19,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' BER bench  ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' menu', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const MATHS_BANC_PAGE_EN: PageSource = {
  id: 'maths/banc@en',
  status: '3615 MATHS - TEST BENCH        PAGE 3/4',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' TEST BENCH: PN9 SEQUENCE & BER'), fg: COLOURS.BLACK, bg: COLOURS.GREEN }],
    },
    { row: 4, col: 2, segments: [{ text: 'Continuous PN9 frames (x9+x5+1)', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'sent right after this page is shown.', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: 'In the Math HUD panel on the right:', fg: COLOURS.YELLOW }] },
    { row: 10, col: 3, segments: [{ text: '- Curve 1: ideal orthogonal FSK', fg: COLOURS.GREEN }] },
    { row: 12, col: 3, segments: [{ text: '- Curve 2: correlated FSK (Marcum Q1)', fg: COLOURS.CYAN }] },
    { row: 14, col: 3, segments: [{ text: '- Curve 3: simulated discriminator', fg: COLOURS.YELLOW }] },
    { row: 15, col: 3, segments: [{ text: '- Curve 4: simulated correlators', fg: COLOURS.MAGENTA }] },
    { row: 17, col: 2, segments: [{ text: 'Vary Eb/N0: a new BER point', fg: COLOURS.WHITE }] },
    { row: 18, col: 2, segments: [{ text: 'with 95% interval arrives in < 2 s.', fg: COLOURS.WHITE }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' REPETITION ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' restart ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' Vote', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const MATHS_VOTE_PAGE_EN: PageSource = {
  id: 'maths/vote@en',
  status: '3615 MATHS - MAJORITY VOTE      PAGE 4/4',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' REPAIR BY VOTE: 1, 3, 5, 7 COPIES'), fg: COLOURS.WHITE, bg: COLOURS.MAGENTA }],
    },
    { row: 4, col: 2, segments: [{ text: 'A parity bit detects any single error', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: '(erasure p), not a double one:', fg: COLOURS.WHITE }] },
    { row: 7, col: 3, segments: [{ text: 'P(undetected) ~ 28 * eps^2 (q)', fg: COLOURS.CYAN }] },
    { row: 10, col: 3, segments: [{ text: 'Erasures only: P_fail = p^N', fg: COLOURS.GREEN }] },
    { row: 12, col: 3, segments: [{ text: 'Raw majority: Sum C(N,k) q^k', fg: COLOURS.YELLOW }] },
    { row: 16, col: 2, segments: [{ text: 'Set Eb/N0 near 12-14 dB and run', fg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: '7 receptions against the HUD formulas.', fg: COLOURS.WHITE }] },
    {
      row: 21,
      col: 2,
      segments: [
        { text: ' REPETITION ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA },
        { text: ' +1 copy ', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
        { text: ' SOMMAIRE ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA },
        { text: ' menu', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const MATHS_GUIDE_PAGE_EN: PageSource = {
  id: 'maths/guide@en',
  status: '3615 MATHS - GUIDE            LAB HELP',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: bar(' HELP FOR THE 3615 MATHS SERVICE'), fg: COLOURS.WHITE, bg: COLOURS.BLUE }],
    },
    { row: 4, col: 2, segments: [{ text: '- Type 1 to 4 then ENVOI (4 = COURSE)', fg: COLOURS.WHITE }] },
    { row: 6, col: 2, segments: [{ text: '- On BENCH: move the Eb/N0 slider', fg: COLOURS.CYAN }] },
    { row: 7, col: 2, segments: [{ text: '  to plot the points on the HUD.', fg: COLOURS.CYAN }] },
    { row: 9, col: 2, segments: [{ text: '- On VOTE: accumulate 1, 3, 5, 7 copies', fg: COLOURS.YELLOW }] },
    { row: 10, col: 2, segments: [{ text: '  against p^N and majority formulas.', fg: COLOURS.YELLOW }] },
    {
      row: 19,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' back to the MATHS menu', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

export const MATHS_PAGES_EN: readonly PageSource[] = [
  MATHS_COURS_FSK_PAGE_EN,
  MATHS_COURS_TRAME_PAGE_EN,
  MATHS_COURS_DISCRI_PAGE_EN,
  MATHS_COURS_SEUIL_PAGE_EN,
  MATHS_COURS_BER_PAGE_EN,
  MATHS_COURS_VOTE_PAGE_EN,
  MATHS_ACCUEIL_PAGE_EN,
  MATHS_FSK_PAGE_EN,
  MATHS_BANC_PAGE_EN,
  MATHS_VOTE_PAGE_EN,
  MATHS_GUIDE_PAGE_EN,
];
