// Regression (1 Dec 2026, user report): switching page while a page is still being drawn left
// pieces of the old page under the new one ("3615 SOMMAIRE" drawn over the MATHS menu).
import { describe, expect, it } from 'vitest';
import { connectRouter, stepRouterChar, stepRouterKey } from '../../src/services';
import { decodeBytes, rowToText, screensEqual, type Screen } from '../../src/videotex';
import { createLineEngine } from '../../src/workers/line-engine';
import type { TimedEvent } from '../../src/workers/protocol';

function lastPageEnd(events: readonly TimedEvent[]): Screen | null {
  let s: Screen | null = null;
  for (const e of events) if (e.e === 'pageEnd') s = e.screen;
  return s;
}

describe('line engine: a page interrupted by the next one', () => {
  it('the next page is received exactly, whatever the instant the previous page was cut', () => {
    const sommaire = connectRouter().state;
    const typed = stepRouterChar(sommaire, 'MATHS').state;
    const maths = stepRouterKey(typed, 'Envoi').state;
    if (!maths) throw new Error('no MATHS state');
    const back = stepRouterKey(maths, 'Retour').state;
    if (!back) throw new Error('no SOMMAIRE state');
    expect(back.activeServiceId).toBe('SOMMAIRE');
    const expected = decodeBytes(back.lastOutput.bytes);

    const failures: string[] = [];
    // Cut points from 0.3 s to 4 s, in 100 ms blocks and with an odd offset, so that cuts land
    // inside characters as well as between them.
    for (const fs of [48000, 44100]) {
      for (let cutBlocks = 3; cutBlocks <= 40; cutBlocks += 3) {
        const engine = createLineEngine();
        expect(engine.init(fs)).toBeNull();
        engine.setThreshold('adaptive');
        expect(engine.startTransmit({ id: 1, bytes: maths.lastOutput.bytes, pageId: maths.lastOutput.pageId, simulate: false })).toBeNull();
        for (let i = 0; i < cutBlocks && engine.hasActiveTransmit(); i++) engine.nextTransmitBlock();
        // The app sends stopTransmit, then the new page.
        engine.stopTransmit();
        expect(engine.startTransmit({ id: 2, bytes: back.lastOutput.bytes, pageId: back.lastOutput.pageId, simulate: false })).toBeNull();
        const events: TimedEvent[] = [];
        for (let guard = 0; engine.hasActiveTransmit() && guard < 2000; guard++) {
          const b = engine.nextTransmitBlock();
          if (b) events.push(...b.events);
        }
        const got = lastPageEnd(events);
        if (!got || !screensEqual(got, expected)) {
          failures.push(`fs ${fs}, cut after ${cutBlocks * 100} ms: ${got ? rowToText(got, 4).trim() : 'no pageEnd'}`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
