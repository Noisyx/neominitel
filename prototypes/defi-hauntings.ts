// neominitel-plus task 6.5: do the FANTOME hauntings still need their feature on player pages?
// Builds challenges on sample LIBRE pages, synthesizes the haunted WAV and decodes it with the
// app pipeline, feature on and off, for several seeds. Run: npx tsx prototypes/defi-hauntings.ts
import { decodeWavWithAppPipeline } from '../scripts/generate-transmissions';
import { buildChallenge, HAUNTING_IDS, keyLineText, receivingOutput } from '../src/services/defi';
import { createBlankDraft, setBlock, setTextLines, type LibreDraft } from '../src/services/libre-editor';
import { rowToText } from '../src/videotex';
import { synthesizeHauntingWav } from '../src/workers/haunt';

type Mode = Parameters<typeof decodeWavWithAppPipeline>[1];
const MODES: Record<string, { on: Mode; off: Mode }> = {
  parasites: { on: { channel: 'forward', threshold: 'adaptive', voteOn: true }, off: { channel: 'forward', threshold: 'adaptive', voteOn: true } },
  desaccord: { on: { channel: 'forward', threshold: 'adaptive', voteOn: true }, off: { channel: 'forward', threshold: 'fixed', voteOn: true } },
  murmure: { on: { channel: 'forward', threshold: 'adaptive', voteOn: true }, off: { channel: 'forward', threshold: 'adaptive', voteOn: false } },
  retour: { on: { channel: 'backward', threshold: 'adaptive', voteOn: true }, off: { channel: 'forward', threshold: 'adaptive', voteOn: true } },
};

function drafts(): { name: string; draft: LibreDraft }[] {
  let drawing = setTextLines(createBlankDraft(), [{ row: 2, text: ' MON DEFI HANTE', fg: 6 }]);
  for (let x = 0; x < 80; x += 2) for (let y = 12; y < 40; y += 3) drawing = setBlock(drawing, x, y + (x % 6), true, 1 + (x % 7));
  let full = createBlankDraft();
  for (let x = 0; x < 80; x++) for (let y = 0; y < 72; y++) if ((x * 7 + y * 3) % 5 < 2) full = setBlock(full, x, y, true, 1 + ((x + y) % 7));
  return [
    { name: 'vide', draft: setTextLines(createBlankDraft(), [{ row: 3, text: 'Une page presque vide', fg: 7 }]) },
    { name: 'dessin', draft: drawing },
    { name: 'pleine', draft: full },
  ];
}

const word = 'Ectoplasme';
const codeRow = Number(process.env.CODE_ROW ?? 22);
const seeds = (process.env.SEEDS ?? '4242,1,2').split(',').map(Number);
const only = process.env.ONLY?.split(',');
for (const { name: dn, draft } of drafts()) {
  for (const h of HAUNTING_IDS) {
    if (only && !only.includes(h)) continue;
    for (const seed of seeds) {
      const res = buildChallenge({ title: 'Défi test', word, hint: '', codeRow, haunting: HAUNTING_IDS.indexOf(h), draft, salt: '0'.repeat(32), seed });
      if (!res.ok) {
        console.log(dn, h, seed, 'build failed', res.message);
        continue;
      }
      const p = receivingOutput(res.challenge).playHaunted;
      if (!p) continue;
      const wav = synthesizeHauntingWav({ bytes: p.bytes, haunting: p.haunting, seed: p.seed, decoyBytes: p.decoyBytes });
      const key = keyLineText(word);
      const t0 = Date.now();
      const on = decodeWavWithAppPipeline(wav, MODES[h].on);
      const off = decodeWavWithAppPipeline(wav, MODES[h].off);
      const onText = rowToText(on.finalScreen, codeRow);
      const offText = rowToText(off.finalScreen, codeRow);
      console.log(
        JSON.stringify({
          page: dn,
          haunting: h,
          seed,
          bytes: p.bytes.length,
          seconds: Math.round(((wav.length - 44) / 2 / 16000) * 10) / 10,
          on: onText.includes(key),
          off: offText.includes(key),
          receptionsOn: on.receptionsInActiveVote,
          onRow: onText.trim().slice(0, 30),
          ms: Date.now() - t0,
        }),
      );
    }
  }
}
