import { contrastApca } from '../../src/accessibility/contrastApca';
import { Color } from '../../src/core/Color';
import type { InternalColor } from '../../src/core/types';
import { contrastAPCA } from '../../src/fn/index';

function srgbToLinear(channel: number): number {
  const encoded = channel / 255;
  return encoded <= 0.04045
    ? encoded / 12.92
    : Math.pow((encoded + 0.055) / 1.055, 2.4);
}

function rgb(r: number, g: number, b: number): InternalColor {
  return {
    r: srgbToLinear(r),
    g: srgbToLinear(g),
    b: srgbToLinear(b),
    alpha: 1,
  };
}

describe('canonical APCA 0.0.98G-4g numerical behavior', () => {
  const vectors = [
    { text: [5, 5, 5], background: [59, 59, 59], Lc: 7.945243127675205 },
    { text: [1, 12, 3], background: [80, 61, 90], Lc: 11.188274317142662 },
    { text: [200, 230, 255], background: [20, 15, 10], Lc: -88.75661523209982 },
    { text: [20, 15, 10], background: [200, 230, 255], Lc: 88.42922394972105 },
  ] as const;

  it.each(vectors)(
    'matches the canonical result for rgb($text) on rgb($background)',
    ({ text, background, Lc }) => {
      const result = contrastApca(
        rgb(text[0], text[1], text[2]),
        rgb(background[0], background[1], background[2])
      );
      expect(result).toBeCloseTo(Lc, 10);
    }
  );

  it('uses the canonical low-channel power transfer', () => {
    expect(contrastApca(rgb(5, 5, 5), rgb(59, 59, 59))).toBeCloseTo(
      7.945243127675205,
      10
    );
  });

  it('applies the canonical near-equal luminance noise gate', () => {
    expect(contrastApca(rgb(5, 2, 9), rgb(59, 55, 63))).toBe(0);
  });

  it.each([
    { threshold: 45, text: 14, belowBg: 145, passBg: 146 },
    { threshold: 60, text: 11, belowBg: 173, passBg: 174 },
    { threshold: 75, text: 44, belowBg: 210, passBg: 211 },
  ])(
    'crosses the $threshold Lc threshold at the canonical grayscale boundary',
    ({ threshold, text, belowBg, passBg }) => {
      const below = contrastApca(rgb(text, text, text), rgb(belowBg, belowBg, belowBg));
      const pass = contrastApca(rgb(text, text, text), rgb(passBg, passBg, passBg));

      expect(Math.abs(below)).toBeLessThan(threshold);
      expect(Math.abs(pass)).toBeGreaterThanOrEqual(threshold);
    }
  );

  it('preserves signed polarity and its intentional asymmetry', () => {
    const normal = contrastApca(rgb(20, 15, 10), rgb(200, 230, 255));
    const reverse = contrastApca(rgb(200, 230, 255), rgb(20, 15, 10));

    expect(normal).toBeGreaterThan(0);
    expect(reverse).toBeLessThan(0);
    expect(normal).not.toBeCloseTo(-reverse, 5);
  });

  it('keeps class and direct-function APIs numerically identical', () => {
    const text = 'rgb(5 5 5)';
    const background = 'rgb(59 59 59)';
    const classResult = new Color(text).contrastAPCA(background);
    const directResult = contrastAPCA(text, background);

    expect(classResult).toEqual(directResult);
    expect(classResult).toBeCloseTo(7.945243127675205, 10);
  });
});
