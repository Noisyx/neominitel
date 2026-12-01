// QR code of a link (neominitel-plus requirements 2.4 and 3.2-3.3), drawn as an SVG path.
// Encoder: qrcode-generator (Kazuhiko Arase, MIT), error correction L, automatic version.
import { useMemo, type ReactElement } from 'react';
import qrcode from 'qrcode-generator';
import { useTr } from '../i18n';

/** Above this length the QR code still works but gets dense on a small screen. */
export const QR_DENSE_CHARS = 1000;

/** Dark modules of the QR code of `text` (row-major), or null when it does not fit (version 40). */
export function qrMatrix(text: string): boolean[][] | null {
  if (text.length === 0) return null;
  try {
    const qr = qrcode(0, 'L');
    qr.addData(text, 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    const rows: boolean[][] = [];
    for (let r = 0; r < n; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < n; c++) row.push(qr.isDark(r, c));
      rows.push(row);
    }
    return rows;
  } catch {
    return null;
  }
}

/** SVG path data with one 1x1 square per dark module, offset by a 4-module quiet zone. */
export function qrPath(matrix: readonly (readonly boolean[])[]): string {
  let d = '';
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    }
  }
  return d;
}

export interface QrCodeProps {
  text: string;
  /** Accessible name, in French. */
  label: string;
}

export function QrCode({ text, label }: QrCodeProps): ReactElement {
  const tr = useTr();
  const matrix = useMemo(() => qrMatrix(text), [text]);
  if (!matrix) {
    return (
      <p className="nm-share-tip">
        {tr('Trop long pour un QR code : partagez le lien.', 'Too long for a QR code: share the link.')}
      </p>
    );
  }
  const size = matrix.length + 8;
  return (
    <>
      <svg className="nm-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <rect width={size} height={size} fill="#fff" />
        <path d={qrPath(matrix)} fill="#000" />
      </svg>
      {text.length > QR_DENSE_CHARS && (
        <p className="nm-share-tip">
          {tr(
            'QR code dense : approchez bien le téléphone, ou partagez le lien.',
            'Dense QR code: hold the phone close, or share the link.',
          )}
        </p>
      )}
    </>
  );
}
