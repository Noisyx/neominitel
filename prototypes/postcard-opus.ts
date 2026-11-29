// neominitel-plus task 2: does a sound postcard survive a lossy voice codec?
// Records postcards through the browser's Opus encoder (MediaRecorder, audio/webm;codecs=opus) at
// several bitrates in headless Edge, decodes them back with Web Audio, then runs the app's WAV
// decode path (line engine) and compares the screen with the page.
//
// Run: npx tsx prototypes/postcard-opus.ts
// Needs puppeteer-core installed in NMQA_DIR and Edge (paths below). Results: stdout + JSON file.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { MATHS_COURS_PAGES } from '../content/pages/maths';
import { sommaireService } from '../src/services/sommaire';
import { writeWav } from '../src/modem';
import { cellErrorRate, decodeBytes, encodePage, type Screen } from '../src/videotex';
import { createLineEngine } from '../src/workers/line-engine';
import { POSTCARD_SAMPLE_RATE, type TimedEvent } from '../src/workers/protocol';

const NMQA_DIR = process.env.NMQA_DIR ?? 'C:/Users/fonto/AppData/Local/Temp/nmqa';
const EDGE = process.env.EDGE_PATH ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const OUT = process.env.OUT_JSON ?? 'prototypes/results-postcard-opus.json';
const BITRATES = (process.env.BITRATES ?? '6000,8000,12000,16000,24000,32000,40000,48000,64000,96000')
  .split(',')
  .map(Number);
const MAX_CASES = Number(process.env.MAX_CASES ?? 3);
const DECODE_RATE = 48000;

const require = createRequire(`${NMQA_DIR}/package.json`);
// eslint-disable-next-line @typescript-eslint/no-require-imports
const puppeteer = require('puppeteer-core') as typeof import('puppeteer-core');

// Plain JavaScript run in the page (a string, so the TypeScript transpiler adds no helpers).
const BROWSER_RECORD = String.raw`async (b64, bitrates, rate) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const raw = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
  const ctx = new AudioContext({ sampleRate: rate });
  await ctx.resume();
  const buf = await ctx.decodeAudioData(raw.buffer);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const recs = bitrates.map((br) => {
    const dest = ctx.createMediaStreamDestination();
    src.connect(dest);
    const rec = new MediaRecorder(dest.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: br });
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((r) => (rec.onstop = () => r()));
    return { br, rec, chunks, stopped };
  });
  for (const r of recs) r.rec.start();
  await sleep(300);
  const ended = new Promise((r) => (src.onended = () => r()));
  src.start();
  await ended;
  await sleep(400);
  for (const r of recs) r.rec.stop();
  const out = [];
  for (const r of recs) {
    await r.stopped;
    const blob = new Blob(r.chunks, { type: 'audio/webm' });
    const ab = await blob.arrayBuffer();
    const off = new OfflineAudioContext(1, 1, rate);
    const dec = await off.decodeAudioData(ab.slice(0));
    const ch = dec.getChannelData(0);
    const bytes = new Uint8Array(ch.buffer, ch.byteOffset, ch.byteLength);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    out.push({ br: r.br, fileBytes: ab.byteLength, samples: btoa(s), rate: dec.sampleRate, mime: r.rec.mimeType });
  }
  await ctx.close();
  return out;
}`;

interface PageCase {
  name: string;
  bytes: Uint8Array;
}

function cases(): PageCase[] {
  const out: PageCase[] = [{ name: 'sommaire', bytes: sommaireService.init()[1].bytes }];
  for (const p of MATHS_COURS_PAGES.slice(0, 2)) {
    const enc = encodePage(p);
    if (enc.ok) out.push({ name: p.id, bytes: enc.value.bytes });
  }
  return out;
}

function lastScreen(events: readonly TimedEvent[]): Screen | null {
  let s: Screen | null = null;
  for (const e of events) if (e.e === 'pageEnd') s = e.screen;
  return s;
}

interface DecodeStats {
  screen: Screen | null;
  pageEnds: number;
  chars: number;
  parityErrors: number;
  framingErrors: number;
}

function decodeSamples(samples: Float32Array, rate: number, threshold: 'fixed' | 'adaptive'): DecodeStats {
  const out: DecodeStats = { screen: null, pageEnds: 0, chars: 0, parityErrors: 0, framingErrors: 0 };
  const wav = writeWav(samples, rate);
  if (!wav.ok) return out;
  const engine = createLineEngine();
  engine.init(rate);
  engine.setThreshold(threshold);
  const res = engine.decodeWavFast(wav.value);
  if (res.t !== 'live') return out;
  out.screen = lastScreen(res.events);
  for (const e of res.events) {
    if (e.e === 'pageEnd') out.pageEnds++;
    if (e.e === 'rxStats') {
      out.chars = e.chars;
      out.parityErrors = e.parityErrors;
      out.framingErrors = e.framingErrors;
    }
  }
  return out;
}

async function main(): Promise<void> {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  await page.goto('about:blank');
  const rows: Record<string, unknown>[] = [];
  const engine = createLineEngine();

  for (const c of cases().slice(0, MAX_CASES)) {
    const wav = engine.exportPageWav(c.bytes, POSTCARD_SAMPLE_RATE);
    if (wav.t !== 'ok') throw new Error('export failed');
    const reference = decodeBytes(c.bytes);
    const wavB64 = Buffer.from(wav.data).toString('base64');

    const recorded = (await page.evaluate(`(${BROWSER_RECORD})(${JSON.stringify(wavB64)}, ${JSON.stringify(BITRATES)}, ${DECODE_RATE})`)) as {
      br: number;
      fileBytes: number;
      samples: string;
      rate: number;
      mime: string;
    }[];

    for (const r of recorded) {
      const buf = Buffer.from(r.samples, 'base64');
      const samples = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4).slice();
      const row: Record<string, unknown> = {
        page: c.name,
        bitrate: r.br,
        fileKB: Math.round(r.fileBytes / 102.4) / 10,
        seconds: Math.round((samples.length / r.rate) * 10) / 10,
      };
      for (const th of ['fixed', 'adaptive'] as const) {
        const s = decodeSamples(samples, r.rate, th);
        row[`cer_${th}`] = s.screen ? Math.round(cellErrorRate(s.screen, reference) * 10000) / 10000 : null;
        row[`chars_${th}`] = s.chars;
        row[`parity_${th}`] = s.parityErrors;
        row[`framing_${th}`] = s.framingErrors;
        row[`pageEnds_${th}`] = s.pageEnds;
      }
      row.bytes = c.bytes.length;
      rows.push(row);
      console.log(JSON.stringify(row));
    }
  }
  await browser.close();
  writeFileSync(OUT, JSON.stringify({ when: new Date().toISOString(), codec: 'Opus in WebM (Edge MediaRecorder)', rows }, null, 2));
}

void main();
