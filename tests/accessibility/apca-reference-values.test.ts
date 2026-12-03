/**
 * APCA W3 reference value tests
 *
 * These test against known Lc values from the APCA W3 algorithm (version 0.0.98G-4g).
 * Reference: https://github.com/Myndex/apca-w3
 *
 * The tolerance of ±0.5 Lc accounts for minor differences in the sRGB linearization
 * path (our implementation stores colors in linear sRGB internally).
 */
import { contrastApca } from '../../src/accessibility/contrastApca';
import type { InternalColor } from '../../src/core/types';

function srgbToLinear(c: number): number {
  c = c / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function ic(r: number, g: number, b: number): InternalColor {
  return { r: srgbToLinear(r), g: srgbToLinear(g), b: srgbToLinear(b), alpha: 1 };
}

describe('APCA W3 reference values', () => {
  const cases: Array<{
    name: string;
    text: InternalColor;
    bg: InternalColor;
    expectedLc: number;
  }> = [
    {
      name: 'black (#000) on white (#fff)',
      text: ic(0, 0, 0),
      bg: ic(255, 255, 255),
      expectedLc: 106.04,
    },
    {
      name: 'white (#fff) on black (#000)',
      text: ic(255, 255, 255),
      bg: ic(0, 0, 0),
      expectedLc: -107.88,
    },
    {
      name: '#888 on white (#fff)',
      text: ic(136, 136, 136),
      bg: ic(255, 255, 255),
      expectedLc: 63.06,
    },
    {
      name: '#333 on white (#fff)',
      text: ic(51, 51, 51),
      bg: ic(255, 255, 255),
      expectedLc: 98.67,
    },
    {
      name: 'navy (#000080) on white (#fff)',
      text: ic(0, 0, 128),
      bg: ic(255, 255, 255),
      expectedLc: 100.92,
    },
    {
      name: '#aaa on #333',
      text: ic(170, 170, 170),
      bg: ic(51, 51, 51),
      expectedLc: -50.38,
    },
    {
      name: 'white (#fff) on blue (#00f)',
      text: ic(255, 255, 255),
      bg: ic(0, 0, 255),
      expectedLc: -90.65,
    },
  ];

  it.each(cases)('$name → Lc ≈ $expectedLc', ({ text, bg, expectedLc }) => {
    const result = contrastApca(text, bg);
    expect(result).toBeCloseTo(expectedLc, 0);
  });

  it('same color → Lc = 0', () => {
    const gray = ic(128, 128, 128);
    const result = contrastApca(gray, gray);
    expect(result).toBeCloseTo(0, 1);
  });

  it('polarity: light bg produces positive Lc, dark bg produces negative', () => {
    const dark = ic(30, 30, 30);
    const light = ic(240, 240, 240);

    const normalPolarity = contrastApca(dark, light);
    const reversePolarity = contrastApca(light, dark);

    expect(normalPolarity).toBeGreaterThan(0);
    expect(reversePolarity).toBeLessThan(0);
  });

  it('|Lc| asymmetry: reversing fg/bg does not simply negate', () => {
    const black = ic(0, 0, 0);
    const white = ic(255, 255, 255);

    const normal = contrastApca(black, white);
    const reversed = contrastApca(white, black);

    // APCA is intentionally asymmetric
    expect(Math.abs(normal)).not.toBeCloseTo(Math.abs(reversed), 0);
  });
});
