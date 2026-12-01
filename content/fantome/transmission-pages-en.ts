import { COLOURS, type PageSource } from '../../src/videotex';
import {
  buildTransmissionPage,
  FANTOME_DECOY_L5_PAGE,
  formatCodeBanner,
} from './transmission-pages';

/**
 * English transmission pages (ids `<french id>@en`) for `scripts/generate-transmissions.ts`.
 * Same layout, colours and mosaics as the French pages; only the text differs.
 *
 * Offline-only like `transmission-pages.ts`: NEVER import this file from `src/` so the secret
 * codes never enter `dist/` (Property H4). These pages are deliberately NOT part of `EN_PAGES`
 * (`content/pages/en/`): they take the secret code as a parameter and are never served as text.
 */

export const EN_TX_SUFFIX = '@en';

/** Status line of exactly 40 characters: `left`, spaces, `right`. */
function status(left: string, right: string): string {
  return left + ' '.repeat(Math.max(1, 40 - left.length - right.length)) + right;
}

/** Banner text padded to 40 characters. */
function bar(text: string): string {
  return text.padEnd(40);
}

function line(row: number, col: number, text: string, fg: number) {
  return { row, col, segments: [{ text, fg }] };
}

export function buildTransmissionPageEn(
  transmissionPageId: string,
  code: string,
  codeRow: number,
): PageSource {
  const baseId = transmissionPageId.endsWith(EN_TX_SUFFIX)
    ? transmissionPageId.slice(0, -EN_TX_SUFFIX.length)
    : transmissionPageId;
  // The French builder gives the mosaics (and the colours) so they are identical by construction.
  const fr = buildTransmissionPage(baseId, code, codeRow);
  const banner = (bg: number) => ({
    row: codeRow,
    col: 1,
    segments: [{ text: formatCodeBanner('KEY', code), fg: COLOURS.BLACK, bg }],
  });

  switch (baseId) {
    case 'fantome/tx-l1':
      return {
        id: `${baseId}${EN_TX_SUFFIX}`,
        status: status('3615 GHOST', 'ARCHIVE CHANNEL 01'),
        mosaics: fr.mosaics,
        rows: [
          {
            row: 1,
            col: 1,
            segments: [
              { text: bar(' DISPATCH I - VELIZY MODEM ROOM'), fg: COLOURS.BLACK, bg: COLOURS.CYAN },
            ],
          },
          line(3, 9, 'This is the exchange watchman.', COLOURS.CYAN),
          line(4, 9, 'You hear me loud and clear.', COLOURS.WHITE),
          line(8, 2, 'Here is the first access key to the', COLOURS.WHITE),
          line(9, 2, 'sealed archives of June 30, 2012:', COLOURS.WHITE),
          banner(COLOURS.CYAN),
          line(18, 2, 'Press NEXT then type this password', COLOURS.YELLOW),
          line(19, 2, 'to open relay 2.', COLOURS.YELLOW),
        ],
      };

    case 'fantome/tx-l2':
      return {
        id: `${baseId}${EN_TX_SUFFIX}`,
        status: status('3615 GHOST', 'ARCHIVE CHANNEL 02'),
        mosaics: fr.mosaics,
        rows: [
          {
            row: 1,
            col: 1,
            segments: [
              { text: bar(' DISPATCH II - BOULEVARD GALLERY'), fg: COLOURS.BLACK, bg: COLOURS.GREEN },
            ],
          },
          line(3, 2, 'Lightning scratches copper,', COLOURS.GREEN),
          line(4, 2, 'yet parity isolates each hit.', COLOURS.WHITE),
          line(7, 2, 'Ignore the scattered hatched squares', COLOURS.YELLOW),
          line(8, 2, 'and read the line left intact:', COLOURS.YELLOW),
          banner(COLOURS.GREEN),
          line(17, 2, 'A single check bit was enough to', COLOURS.CYAN),
          line(18, 2, 'unmask the corrupted bytes.', COLOURS.CYAN),
        ],
      };

    case 'fantome/tx-l3':
      return {
        id: `${baseId}${EN_TX_SUFFIX}`,
        status: status('3615 GHOST', 'ARCHIVE CHANNEL 03'),
        mosaics: fr.mosaics,
        rows: [
          {
            row: 1,
            col: 1,
            segments: [
              { text: bar(' DISPATCH III - DRIFTING RADIO RELAY'), fg: COLOURS.BLACK, bg: COLOURS.YELLOW },
            ],
          },
          line(3, 9, 'The aging crystal has slid', COLOURS.YELLOW),
          line(4, 9, 'up by +380 hertz!', COLOURS.WHITE),
          line(8, 2, 'Thanks to the automatic threshold', COLOURS.CYAN),
          line(9, 2, 'tuning, the ghost spectrum reads again:', COLOURS.CYAN),
          banner(COLOURS.YELLOW),
          line(18, 2, 'The discriminator now follows the', COLOURS.GREEN),
          line(19, 2, 'two tones despite the drift.', COLOURS.GREEN),
        ],
      };

    case 'fantome/tx-l4':
      return {
        id: `${baseId}${EN_TX_SUFFIX}`,
        status: status('3615 GHOST', 'ARCHIVE CHANNEL 04'),
        mosaics: fr.mosaics,
        rows: [
          {
            row: 1,
            col: 1,
            segments: [
              { text: bar(' DISPATCH IV - UNDERGROUND ECHO CHAMBER'), fg: COLOURS.WHITE, bg: COLOURS.RED },
            ],
          },
          line(3, 2, 'Seven whispers lost in noise', COLOURS.RED),
          line(4, 2, 'merged cell after cell.', COLOURS.WHITE),
          line(8, 2, 'Where a single listen failed,', COLOURS.YELLOW),
          line(9, 2, 'the majority vote reveals the secret:', COLOURS.YELLOW),
          banner(COLOURS.CYAN),
          line(18, 2, 'Failure probability: p to the 7th.', COLOURS.CYAN),
          line(19, 2, 'Enter this last code to conclude.', COLOURS.WHITE),
        ],
      };

    case 'fantome/tx-l5':
    default:
      return {
        id: `${'fantome/tx-l5'}${EN_TX_SUFFIX}`,
        status: status('3615 GHOST', 'RETURN CHANNEL 75BD'),
        mosaics: fr.mosaics,
        rows: [
          {
            row: 1,
            col: 1,
            segments: [
              { text: bar(' DISPATCH V - UPSTREAM CHANNEL 75 BAUD'), fg: COLOURS.BLACK, bg: COLOURS.MAGENTA },
            ],
          },
          line(3, 9, 'You saw through the high decoy!', COLOURS.MAGENTA),
          line(4, 9, 'The real voice runs at 75 baud.', COLOURS.WHITE),
          line(8, 2, 'Final seal of the ghost exchange:', COLOURS.YELLOW),
          banner(COLOURS.MAGENTA),
          line(18, 2, 'Asymmetric duplex gives up its secret.', COLOURS.CYAN),
        ],
      };
  }
}

export const FANTOME_DECOY_L5_PAGE_EN: PageSource = {
  id: `fantome/decoy-l5${EN_TX_SUFFIX}`,
  status: status('3615 GHOST', 'MUTE LINE'),
  rows: [
    {
      row: 1,
      col: 1,
      segments: [
        { text: bar(' END OF ARCHIVES - LINE DISABLED'), fg: COLOURS.WHITE, bg: COLOURS.BLUE },
      ],
    },
    line(6, 4, 'CIRCUIT DEAD SINCE JUNE 2012', COLOURS.YELLOW),
    line(10, 6, 'There is nothing here...', COLOURS.WHITE),
    line(14, 2, 'Why listen only to the high tones?', COLOURS.CYAN),
    line(16, 2, 'Another voice murmurs in the bass.', COLOURS.GREEN),
    {
      row: 21,
      col: 1,
      segments: [
        { text: bar(' END OF APPARENT CONNECTION - P.T.T.'), fg: COLOURS.WHITE, bg: COLOURS.RED },
      ],
    },
  ],
};

/** Builds the French or English transmission page according to the `@en` suffix of the id. */
export function buildAnyTransmissionPage(
  transmissionPageId: string,
  code: string,
  codeRow: number,
): PageSource {
  return transmissionPageId.endsWith(EN_TX_SUFFIX)
    ? buildTransmissionPageEn(transmissionPageId, code, codeRow)
    : buildTransmissionPage(transmissionPageId, code, codeRow);
}

/** The decoy page of level 5 for a decoy page id (`fantome/decoy-l5` or `fantome/decoy-l5@en`). */
export function decoyPageFor(decoyPageId: string): PageSource {
  return decoyPageId.endsWith(EN_TX_SUFFIX) ? FANTOME_DECOY_L5_PAGE_EN : FANTOME_DECOY_L5_PAGE;
}
