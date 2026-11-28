// Renders the six 3615 MATHS course pages to PNG (review only; not part of the app).
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { MATHS_COURS_PAGES } from '../content/pages/maths';
import { decodeBytes, encodePage, renderScreenToRgba, SCREEN_HEIGHT_PX, SCREEN_WIDTH_PX } from '../src/videotex';
import { lintPages } from '../src/services';

const OUT = 'C:/Users/fonto/AppData/Local/Temp/nmqa/maths';
mkdirSync(OUT, { recursive: true });
const SCALE = 3;

function crc32(buf: Buffer): number {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(rgba: Uint8ClampedArray, w: number, h: number): Buffer {
  const W = w * SCALE;
  const H = h * SCALE;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const s = ((Math.floor(y / SCALE) * w) + Math.floor(x / SCALE)) * 4;
      const d = y * (W * 4 + 1) + 1 + x * 4;
      raw[d] = rgba[s]; raw[d + 1] = rgba[s + 1]; raw[d + 2] = rgba[s + 2]; raw[d + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const lint = lintPages([...MATHS_COURS_PAGES]);
console.log('lint', JSON.stringify(lint.issues));
MATHS_COURS_PAGES.forEach((p, i) => {
  const enc = encodePage(p);
  if (!enc.ok) { console.log(p.id, 'ENCODE ERROR', JSON.stringify(enc.error)); return; }
  console.log(`${p.id}: ${enc.value.bytes.length} bytes, ${(enc.value.bytes.length / 120).toFixed(1)} s, warnings ${JSON.stringify(enc.value.warnings)}`);
  const screen = decodeBytes(enc.value.bytes);
  writeFileSync(`${OUT}/${i + 1}-${p.id.split('/')[1]}.png`, png(renderScreenToRgba(screen), SCREEN_WIDTH_PX, SCREEN_HEIGHT_PX));
});
