import { describe, expect, it } from 'vitest';
import { availableCrtHeight } from '../../src/ui/terminal/MinitelShell';

describe('availableCrtHeight', () => {
  it('leaves the terminal flush with the window once chrome and padding are removed', () => {
    expect(
      availableCrtHeight({
        windowHeight: 800,
        frameTop: 90,
        frameHeight: 640,
        crtHeight: 400,
        bottomPadding: 16,
      }),
    ).toBe(800 - 90 - (640 - 400) - 16);
  });

  it('does not change when the tube and the frame grow by the same amount', () => {
    const base = {
      windowHeight: 700,
      frameTop: 80,
      frameHeight: 500,
      crtHeight: 280,
      bottomPadding: 16,
    };
    expect(availableCrtHeight(base)).toBe(
      availableCrtHeight({ ...base, frameHeight: base.frameHeight + 40, crtHeight: base.crtHeight + 40 }),
    );
  });

  it('never asks for a negative tube', () => {
    expect(
      availableCrtHeight({
        windowHeight: 400,
        frameTop: 200,
        frameHeight: 500,
        crtHeight: 100,
        bottomPadding: 16,
      }),
    ).toBe(0);
  });
});
