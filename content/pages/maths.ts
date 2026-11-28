// 3615 MATHS: the six explanation pages written by the mathematician (Role B), requirement 6.1 of
// neominitel-app and task 11.1. Every figure comes from the v23-modem spec, docs/math.md or
// docs/calibration.md. Mosaic diagrams are 2x3 G1 sub-blocks ('#' = foreground); every diagram
// has text labels next to it (axes, tones, bit values) so it can be read without the course.
import { COLOURS, type PageSource, type Segment } from '../../src/videotex';

/** Bitmap of a two-level line signal: each bit is `w` sub-blocks wide, 1 = top line, 0 = bottom. */
function levelsBitmap(bits: readonly number[], w: number, height: number): string[] {
  const rows: string[][] = Array.from({ length: height }, () => []);
  bits.forEach((b, i) => {
    const prev = i > 0 ? bits[i - 1] : b;
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < height; y++) {
        const edge = x === 0 && prev !== b;
        const on = edge || (b === 1 ? y === 0 : y === height - 1);
        rows[y].push(on ? '#' : '.');
      }
    }
  });
  return rows.map((r) => r.join(''));
}

/** Bitmap of a falling curve y = f(x) on a w x h grid, with axes on the left and bottom. */
function curveBitmap(w: number, h: number, f: (x: number) => number): string[] {
  const g: string[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  for (let y = 0; y < h; y++) g[y][0] = '#';
  for (let x = 0; x < w; x++) g[h - 1][x] = '#';
  let prevY = -1;
  for (let x = 1; x < w; x++) {
    const y = Math.max(0, Math.min(h - 2, Math.round(f(x / (w - 1)) * (h - 2))));
    const from = prevY < 0 ? y : Math.min(prevY, y);
    const to = prevY < 0 ? y : Math.max(prevY, y);
    for (let yy = from; yy <= to; yy++) g[yy][x] = '#';
    prevY = y;
  }
  return g.map((r) => r.join(''));
}

/** Two horizontal tone lines (rows yMark and ySpace) and a dashed threshold line between them. */
function tonesBitmap(w: number, h: number, yMark: number, ySpace: number, yThr: number): string[] {
  const g: string[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  for (let x = 0; x < w; x++) {
    g[yMark][x] = '#';
    g[ySpace][x] = '#';
    if (x % 4 < 2) g[yThr][x] = '#';
  }
  return g.map((r) => r.join(''));
}

/**
 * Spectrum after the shift to 0 Hz (page 3): the filter passband as a box from -1100 to +1100 Hz
 * (sub-blocks 4..39 of 44) and the two tones as 2-wide bars at their true place on that scale.
 */
function spectrumBitmap(): string[] {
  const w = 44;
  const h = 6;
  const x0 = 4;
  const x1 = 39;
  const centre = (x0 + x1) / 2; // 0 Hz
  const perHz = (x1 - x0) / 2200;
  const bar = (hz: number): number => Math.floor(centre + hz * perHz);
  const bars = [bar(-500), bar(300)]; // mark 1300 - 1800, space 2100 - 1800
  const g: string[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  for (let x = 0; x < w; x++) g[h - 1][x] = '#';
  for (let x = x0; x <= x1; x++) g[0][x] = '#';
  for (let y = 0; y < h; y++) {
    g[y][x0] = '#';
    g[y][x1] = '#';
  }
  for (const b of bars) for (let y = 1; y < h - 1; y++) for (const x of [b, b + 1]) g[y][x] = '#';
  return g.map((r) => r.join(''));
}

/** One digit per bit, centred under a diagram whose bits are `cells` cells wide. */
function bitDigits(bits: readonly number[], cells: number, fg: number): Segment {
  const pad = Math.floor((cells - 1) / 2);
  const text = bits.map((b) => ' '.repeat(pad) + String(b) + ' '.repeat(cells - 1 - pad)).join('');
  return { text: text.replace(/\s+$/, ''), fg };
}

// Bits 1 1 0 1 0 0 1 drawn as frequency: top line = 2100 Hz = bit 0, bottom = 1300 Hz = bit 1.
const BITS_1101001 = [1, 1, 0, 1, 0, 0, 1];
const HIGH_TONE_OF_1101001 = BITS_1101001.map((b) => 1 - b);

// 'A' = 0x41: start 0, data bits LSB first 1000001, even parity 0, stop 1. Drawn like page 1, as
// frequency: top line = 2100 Hz = bit 0, bottom line = 1300 Hz = bit 1.
const LETTER_A_LINE_BITS = [0, 1, 0, 0, 0, 0, 0, 1, 0, 1];
const HIGH_TONE_OF_LETTER_A = LETTER_A_LINE_BITS.map((b) => 1 - b);

export const MATHS_COURS_FSK_PAGE: PageSource = {
  id: 'maths/cours-fsk',
  status: '3615 MATHS - COURS 1/6         FSK V.23',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 1. DEUX TONS, UNE PHASE CONTINUE       ', fg: COLOURS.BLACK, bg: COLOURS.CYAN }],
    },
    { row: 3, col: 2, segments: [{ text: 'Chaque bit dure 1/1200 s et devient', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'une tonalité pure :', fg: COLOURS.WHITE }] },
    {
      row: 6,
      col: 3,
      segments: [
        { text: ' 1 ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' mark  = 1300 Hz (grave)', fg: COLOURS.GREEN, bg: COLOURS.BLACK },
      ],
    },
    {
      row: 7,
      col: 3,
      segments: [
        { text: ' 0 ', fg: COLOURS.WHITE, bg: COLOURS.BLUE },
        { text: ' space = 2100 Hz (aigu)', fg: COLOURS.CYAN, bg: COLOURS.BLACK },
      ],
    },
    // Diagram rows 9-10 (cols 3-30): frequency of the bits 1101001, labelled on the right.
    { row: 9, col: 32, segments: [{ text: '0 aigu', fg: COLOURS.CYAN }] },
    { row: 10, col: 32, segments: [{ text: '1 grave', fg: COLOURS.GREEN }] },
    { row: 11, col: 3, segments: [bitDigits(BITS_1101001, 4, COLOURS.WHITE)] },
    { row: 13, col: 2, segments: [{ text: 'Le ton change sans saut de phase :', fg: COLOURS.WHITE }] },
    { row: 14, col: 2, segments: [{ text: 'pas de clic, un sifflement continu.', fg: COLOURS.WHITE }] },
    { row: 16, col: 2, segments: [{ text: 'Indice de modulation :', fg: COLOURS.YELLOW }] },
    { row: 17, col: 4, segments: [{ text: 'h = 800 Hz x 1/1200 s = 2/3', fg: COLOURS.YELLOW }] },
    { row: 19, col: 2, segments: [{ text: 'Sur un bit, les deux tons ne sont pas', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: 'orthogonaux : corrélation 0,41. Cela', fg: COLOURS.WHITE }] },
    { row: 21, col: 2, segments: [{ text: 'coûte du rapport signal/bruit.', fg: COLOURS.WHITE }] },
    {
      row: 23,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.CYAN },
        { text: ' trame et parité', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: [
    {
      row: 9,
      col: 3,
      fg: COLOURS.GREEN,
      bg: COLOURS.BLACK,
      bitmap: levelsBitmap(HIGH_TONE_OF_1101001, 8, 6),
    },
  ],
};

export const MATHS_COURS_TRAME_PAGE: PageSource = {
  id: 'maths/cours-trame',
  status: '3615 MATHS - COURS 2/6        TRAME 7E1',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 2. UN CARACTERE = 10 BITS DE LIGNE     ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW }],
    },
    {
      row: 3,
      col: 2,
      segments: [
        { text: 'start', fg: COLOURS.WHITE },
        { text: '  7 données  ', fg: COLOURS.CYAN },
        { text: 'parité', fg: COLOURS.GREEN },
        { text: '  stop', fg: COLOURS.WHITE },
      ],
    },
    { row: 4, col: 2, segments: [{ text: '  0    poids      paire    1', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: '       faible en tête', fg: COLOURS.WHITE }] },
    { row: 7, col: 2, segments: [{ text: 'Exemple : la lettre A = 1000001', fg: COLOURS.CYAN }] },
    // Diagram rows 9-10 (cols 3-32): the 10 line bits of A, labelled on the right.
    { row: 9, col: 34, segments: [{ text: '0 aigu', fg: COLOURS.YELLOW }] },
    { row: 10, col: 34, segments: [{ text: '1 grave', fg: COLOURS.YELLOW }] },
    {
      row: 11,
      col: 3,
      segments: [
        // One digit under each 3-cell bit, coloured like its field in row 3.
        { text: ' 0 ', fg: COLOURS.WHITE },
        { text: ' 1  0  0  0  0  0  1 ', fg: COLOURS.CYAN },
        { text: ' 0 ', fg: COLOURS.GREEN },
        { text: ' 1', fg: COLOURS.WHITE },
      ],
    },
    { row: 14, col: 2, segments: [{ text: '1200 bits/s / 10 = 120 caractères/s :', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'une page de 1000 octets en 8,3 s.', fg: COLOURS.WHITE }] },
    { row: 17, col: 2, segments: [{ text: 'La parité paire détecte toute erreur', fg: COLOURS.GREEN }] },
    { row: 18, col: 2, segments: [{ text: 'sur 1 bit, mais aucune sur 2 bits.', fg: COLOURS.GREEN }] },
    { row: 19, col: 2, segments: [{ text: 'Chaque trame se recale sur son start :', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: 'horloge tolérée à plus ou moins 2 %.', fg: COLOURS.WHITE }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
        { text: ' le discriminateur', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: [
    {
      row: 9,
      col: 3,
      fg: COLOURS.YELLOW,
      bg: COLOURS.BLACK,
      bitmap: levelsBitmap(HIGH_TONE_OF_LETTER_A, 6, 6),
    },
  ],
};

export const MATHS_COURS_DISCRI_PAGE: PageSource = {
  id: 'maths/cours-discri',
  status: '3615 MATHS - COURS 3/6   DISCRIMINATEUR',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 3. LIRE LA FREQUENCE DANS LE BRUIT     ', fg: COLOURS.WHITE, bg: COLOURS.BLUE }],
    },
    { row: 3, col: 2, segments: [{ text: 'Etape 1 : décaler toute la bande pour', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'que 1800 Hz devienne 0 Hz.', fg: COLOURS.WHITE }] },
    { row: 5, col: 4, segments: [{ text: 'mark -> -500 Hz, space -> +300 Hz', fg: COLOURS.CYAN }] },
    { row: 7, col: 2, segments: [{ text: 'Etape 2 : filtre passe-bas, -6 dB à', fg: COLOURS.WHITE }] },
    { row: 8, col: 2, segments: [{ text: '1100 Hz. Voie retour et 50 Hz : -52 dB.', fg: COLOURS.WHITE }] },
    // Diagram rows 10-11 (cols 3-24): passband from -1100 to +1100 Hz and the two tones.
    { row: 10, col: 27, segments: [{ text: 'mark et space', fg: COLOURS.CYAN }] },
    { row: 11, col: 27, segments: [{ text: 'dans le filtre', fg: COLOURS.CYAN }] },
    { row: 12, col: 8, segments: [{ text: '-500  0 +300 Hz', fg: COLOURS.CYAN }] },
    { row: 14, col: 2, segments: [{ text: 'Etape 3 : la fréquence est la vitesse', fg: COLOURS.WHITE }] },
    { row: 15, col: 2, segments: [{ text: 'de rotation de la phase du signal :', fg: COLOURS.WHITE }] },
    { row: 16, col: 4, segments: [{ text: 'f = 1800 + angle(z(n) z*(n-1))', fg: COLOURS.YELLOW }] },
    { row: 17, col: 13, segments: [{ text: 'x fs / (2 pi)', fg: COLOURS.YELLOW }] },
    { row: 19, col: 2, segments: [{ text: 'Etape 4 : moyenne de f sur la moitié', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: 'centrale du bit, comparée au seuil.', fg: COLOURS.WHITE }] },
    { row: 21, col: 2, segments: [{ text: 'Erreur sur un ton pur : moins de 1 Hz.', fg: COLOURS.GREEN }] },
    {
      row: 23,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.WHITE, bg: COLOURS.BLUE },
        { text: ' le seuil adaptatif', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: [
    {
      row: 10,
      col: 3,
      fg: COLOURS.CYAN,
      bg: COLOURS.BLACK,
      bitmap: spectrumBitmap(),
    },
  ],
};

export const MATHS_COURS_SEUIL_PAGE: PageSource = {
  id: 'maths/cours-seuil',
  status: '3615 MATHS - COURS 4/6  SEUIL ADAPTATIF',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 4. ACCORD AUTOMATIQUE DU RECEPTEUR     ', fg: COLOURS.BLACK, bg: COLOURS.GREEN }],
    },
    { row: 3, col: 2, segments: [{ text: 'Seuil fixe : 1700 Hz, milieu des tons.', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'Radio désaccordée de +380 Hz : le mark', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'passe à 1680 Hz, à 20 Hz du seuil !', fg: COLOURS.WHITE }] },
    // Diagram rows 7-9 (cols 3-29): the shifted tones and the adaptive threshold between them.
    { row: 7, col: 31, segments: [{ text: '2480 space', fg: COLOURS.GREEN }] },
    { row: 8, col: 31, segments: [{ text: '2080 seuil', fg: COLOURS.YELLOW }] },
    { row: 9, col: 31, segments: [{ text: '1680 mark', fg: COLOURS.GREEN }] },
    { row: 11, col: 2, segments: [{ text: 'Le seuil adaptatif apprend les tons :', fg: COLOURS.GREEN }] },
    { row: 12, col: 3, segments: [{ text: '- mark = moyenne de 20 ms de repos', fg: COLOURS.WHITE }] },
    { row: 13, col: 3, segments: [{ text: '- space = mark + 800 Hz au départ', fg: COLOURS.WHITE }] },
    { row: 14, col: 3, segments: [{ text: '- après chaque bit, son ton suit :', fg: COLOURS.WHITE }] },
    { row: 15, col: 5, segments: [{ text: 'm <- 0,95 m + 0,05 f', fg: COLOURS.YELLOW }] },
    { row: 16, col: 3, segments: [{ text: '- seuil = (mark + space) / 2', fg: COLOURS.WHITE }] },
    { row: 18, col: 2, segments: [{ text: 'Mesuré de -400 à +400 Hz, 20 dB :', fg: COLOURS.CYAN }] },
    { row: 19, col: 2, segments: [{ text: 'aucun octet faux, décalage estimé', fg: COLOURS.CYAN }] },
    { row: 20, col: 2, segments: [{ text: 'à 11 Hz près au pire.', fg: COLOURS.CYAN }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.BLACK, bg: COLOURS.GREEN },
        { text: ' BER et Eb/N0', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: [
    {
      row: 7,
      col: 3,
      fg: COLOURS.GREEN,
      bg: COLOURS.BLACK,
      // Space line (top), adaptive threshold (dashed), offset mark line (bottom).
      bitmap: tonesBitmap(54, 9, 0, 8, 4),
    },
  ],
};

export const MATHS_COURS_BER_PAGE: PageSource = {
  id: 'maths/cours-ber',
  status: '3615 MATHS - COURS 5/6     BER ET EB/N0',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 5. COMPTER LES ERREURS FACE AU BRUIT   ', fg: COLOURS.WHITE, bg: COLOURS.RED }],
    },
    { row: 3, col: 2, segments: [{ text: 'Eb/N0 : énergie d un bit de ligne sur', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'la densité du bruit blanc.', fg: COLOURS.WHITE }] },
    // Diagram rows 6-10 (cols 3-18): log BER against Eb/N0, axes labelled.
    { row: 6, col: 21, segments: [{ text: 'BER (échelle log)', fg: COLOURS.YELLOW }] },
    { row: 7, col: 21, segments: [{ text: 'erreurs / bits', fg: COLOURS.WHITE }] },
    { row: 8, col: 21, segments: [{ text: 'baisse quand', fg: COLOURS.WHITE }] },
    { row: 9, col: 21, segments: [{ text: 'Eb/N0 monte', fg: COLOURS.WHITE }] },
    { row: 11, col: 3, segments: [{ text: '0 dB  Eb/N0  18 dB', fg: COLOURS.YELLOW }] },
    { row: 13, col: 2, segments: [{ text: '1 : FSK orthogonal, 1/2 exp(-Eb/2N0)', fg: COLOURS.GREEN }] },
    { row: 14, col: 2, segments: [{ text: '2 : tons corrélés à 0,41 (Marcum Q1)', fg: COLOURS.CYAN }] },
    { row: 15, col: 2, segments: [{ text: '3 : notre discriminateur, simulé', fg: COLOURS.YELLOW }] },
    { row: 16, col: 2, segments: [{ text: '4 : récepteur à corrélateurs, simulé', fg: COLOURS.MAGENTA }] },
    { row: 18, col: 2, segments: [{ text: 'Mesure : suite PN9 (x9+x5+1, 511 bits)', fg: COLOURS.WHITE }] },
    { row: 19, col: 2, segments: [{ text: 'et intervalle de Wilson à 95 %.', fg: COLOURS.WHITE }] },
    // White, not red: red and magenta are almost the same colour on screen (curve 4 is magenta).
    { row: 20, col: 2, segments: [{ text: '1 bit faux sur mille vers 14,7 dB ;', fg: COLOURS.WHITE }] },
    { row: 21, col: 2, segments: [{ text: 'garanti sur 20 essais à 16,5 dB.', fg: COLOURS.WHITE }] },
    {
      row: 23,
      col: 2,
      segments: [
        { text: ' SUITE ', fg: COLOURS.WHITE, bg: COLOURS.RED },
        { text: ' le vote', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
  mosaics: [
    {
      row: 6,
      col: 3,
      fg: COLOURS.YELLOW,
      bg: COLOURS.BLACK,
      // log BER against Eb/N0: a falling, steepening curve.
      bitmap: curveBitmap(32, 15, (x) => x * x * 1.1),
    },
  ],
};

export const MATHS_COURS_VOTE_PAGE: PageSource = {
  id: 'maths/cours-vote',
  status: '3615 MATHS - COURS 6/6    VOTE MAJORITE',
  rows: [
    {
      row: 1,
      col: 1,
      segments: [{ text: ' 6. REPARER UNE PAGE PAR LE VOTE        ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA }],
    },
    { row: 3, col: 2, segments: [{ text: 'REPETITION renvoie la page. Pour', fg: COLOURS.WHITE }] },
    { row: 4, col: 2, segments: [{ text: 'chaque case, le terminal vote entre', fg: COLOURS.WHITE }] },
    { row: 5, col: 2, segments: [{ text: 'toutes les réceptions.', fg: COLOURS.WHITE }] },
    {
      row: 7,
      col: 2,
      segments: [
        { text: 'reçu 1 ', fg: COLOURS.WHITE },
        { text: 'B', fg: COLOURS.YELLOW },
        { text: '?', fg: COLOURS.RED },
        { text: 'NJOUR', fg: COLOURS.YELLOW },
        { text: '   reçu 2 ', fg: COLOURS.WHITE },
        { text: 'BONJ', fg: COLOURS.YELLOW },
        { text: '?', fg: COLOURS.RED },
        { text: 'UR', fg: COLOURS.YELLOW },
      ],
    },
    {
      row: 8,
      col: 2,
      segments: [
        { text: 'reçu 3 ', fg: COLOURS.WHITE },
        { text: 'BONJOU', fg: COLOURS.YELLOW },
        { text: '?', fg: COLOURS.RED },
        { text: '   vote   ', fg: COLOURS.WHITE },
        { text: 'BONJOUR', fg: COLOURS.GREEN },
      ],
    },
    { row: 10, col: 2, segments: [{ text: '? = case vue fausse (parité) : ignorée.', fg: COLOURS.GREEN }] },
    { row: 11, col: 2, segments: [{ text: 'Echec si les N copies sont fausses :', fg: COLOURS.GREEN }] },
    { row: 12, col: 5, segments: [{ text: 'p x p x ... x p  (N fois)', fg: COLOURS.YELLOW }] },
    { row: 14, col: 2, segments: [{ text: 'Erreur cachée (2 bits faux) : on prend', fg: COLOURS.CYAN }] },
    { row: 15, col: 2, segments: [{ text: 'la majorité. Probabilité d une erreur', fg: COLOURS.CYAN }] },
    { row: 16, col: 2, segments: [{ text: 'cachée : environ 28 x BER au carré.', fg: COLOURS.CYAN }] },
    { row: 18, col: 2, segments: [{ text: 'p = 10 % et N = 5 : 1 sur 100000.', fg: COLOURS.WHITE }] },
    { row: 19, col: 2, segments: [{ text: 'Mesuré à 14 dB : 5 réceptions font', fg: COLOURS.WHITE }] },
    { row: 20, col: 2, segments: [{ text: 'passer 3 % de cases fausses à 0,01 %.', fg: COLOURS.WHITE }] },
    {
      row: 22,
      col: 2,
      segments: [
        { text: ' SOMMAIRE ', fg: COLOURS.WHITE, bg: COLOURS.MAGENTA },
        { text: ' menu MATHS', fg: COLOURS.WHITE, bg: COLOURS.BLACK },
      ],
    },
  ],
};

/** The six explanation pages, in reading order (requirement 6.1). */
export const MATHS_COURS_PAGES: readonly PageSource[] = [
  MATHS_COURS_FSK_PAGE,
  MATHS_COURS_TRAME_PAGE,
  MATHS_COURS_DISCRI_PAGE,
  MATHS_COURS_SEUIL_PAGE,
  MATHS_COURS_BER_PAGE,
  MATHS_COURS_VOTE_PAGE,
];
