import { describe, expect, it } from 'vitest';
import { availableCrtHeight } from '../../src/ui/terminal/MinitelShell';

describe('availableCrtHeight', () => {
  it('leaves the terminal flush with the window once chrome and padding are removed', () => {
    expect(
      availableCrtHeight({
        windowHeight: 800,
        shellTop: 90,
        shellHeight: 740,
        crtHeight: 400,
        bottomPadding: 16,
      }),
    ).toBe(800 - 90 - (740 - 400) - 16);
  });

  it('does not change when the tube and the terminal grow by the same amount', () => {
    const base = {
      windowHeight: 700,
      shellTop: 80,
      shellHeight: 600,
      crtHeight: 280,
      bottomPadding: 16,
    };
    expect(availableCrtHeight(base)).toBe(
      availableCrtHeight({ ...base, shellHeight: base.shellHeight + 40, crtHeight: base.crtHeight + 40 }),
    );
  });

  it('never asks for a negative tube', () => {
    expect(
      availableCrtHeight({
        windowHeight: 400,
        shellTop: 200,
        shellHeight: 600,
        crtHeight: 100,
        bottomPadding: 16,
      }),
    ).toBe(0);
  });
});
