import { describe, expect, it } from 'vitest';
import {
  availableCrtHeight,
  CRT_MIN_HEIGHT_PX,
  fittedCrtHeight,
} from '../../src/ui/terminal/MinitelShell';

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

  it.each([
    { label: 'desktop landscape (1440×900)', height: 900, top: 76, chrome: 220, bottom: 16 },
    { label: 'tablet portrait (768×1024)', height: 1024, top: 80, chrome: 280, bottom: 16 },
    { label: 'tablet landscape (1024×600)', height: 600, top: 78, chrome: 260, bottom: 16 },
    { label: 'phone portrait (390×844)', height: 844, top: 74, chrome: 360, bottom: 16 },
    { label: 'phone landscape (844×390)', height: 390, top: 74, chrome: 220, bottom: 16 },
    { label: 'very short landscape (844×320)', height: 320, top: 70, chrome: 260, bottom: 16 },
  ])('fits the remaining height on $label', ({ height, top, chrome, bottom }) => {
    const metrics = {
      windowHeight: height,
      frameTop: top,
      frameHeight: chrome + 400,
      crtHeight: 400,
      bottomPadding: bottom,
    };
    const available = Math.max(0, Math.floor(height - top - chrome - bottom));
    const fitted = fittedCrtHeight(metrics);

    expect(availableCrtHeight(metrics)).toBe(available);
    expect(fitted).toBe(Math.max(CRT_MIN_HEIGHT_PX, available - 2));
    expect(fitted).toBeGreaterThanOrEqual(CRT_MIN_HEIGHT_PX);
    expect(fitted).toBeLessThanOrEqual(Math.max(CRT_MIN_HEIGHT_PX, available));
  });
});
