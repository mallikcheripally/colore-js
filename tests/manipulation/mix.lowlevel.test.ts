import { mix } from '../../src/manipulation/mix';
import type { InternalColor, MixColorSpace } from '../../src/core/types';
import { srgbToLinearRgb, linearRgbToSrgb } from '../../src/spaces/srgb';
import { srgbToHsl, hslToSrgb } from '../../src/spaces/hsl';
import * as math from '../../src/utils/math';

function rgb(r: number, g: number, b: number, alpha = 1): InternalColor {
  const [lr, lg, lb] = srgbToLinearRgb(r / 255, g / 255, b / 255);
  return { r: lr, g: lg, b: lb, alpha };
}

function isFiniteColor(color: InternalColor): boolean {
  return Number.isFinite(color.r) && Number.isFinite(color.g) && Number.isFinite(color.b) && Number.isFinite(color.alpha);
}

describe('mix (low-level coverage)', () => {
  test('rejects ratios outside [0, 1] instead of clamping', () => {
    const c1 = rgb(255, 0, 0, 0.2);
    const c2 = rgb(0, 0, 255, 0.8);

    expect(() => mix(c1, c2, -1, 'srgb')).toThrow(/between 0 and 1, got -1/);
    expect(() => mix(c1, c2, 1.5, 'srgb')).toThrow(/between 0 and 1, got 1.5$/);
    expect(() => mix(c1, c2, 30, 'srgb')).toThrow(/For 30%, pass 0.3/);
  });

  test('supports all interpolation spaces', () => {
    const c1 = rgb(12, 90, 200, 0.25);
    const c2 = rgb(240, 120, 20, 0.75);
    const spaces: MixColorSpace[] = ['srgb', 'hsl', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'xyz', 'p3'];

    for (const space of spaces) {
      const mixed = mix(c1, c2, 0.42, space);
      expect(isFiniteColor(mixed)).toBe(true);
      expect(mixed.alpha).toBeCloseTo(0.46, 10); // 0.25 * 0.58 + 0.75 * 0.42
    }
  });

  test('rejects HSV, which is not a CSS interpolation space', () => {
    expect(() => mix(rgb(12, 90, 200, 1), rgb(240, 120, 20, 1), 0.5, 'hsv' as never)).toThrow(/Unsupported mix color space: hsv/);
  });

  test('uses hue interpolation helper for cylindrical spaces', () => {
    const hueSpy = jest.spyOn(math, 'interpolateHue');
    const [r1s, g1s, b1s] = hslToSrgb(350, 100, 50);
    const [r2s, g2s, b2s] = hslToSrgb(10, 100, 50);
    const [r1, g1, b1] = srgbToLinearRgb(r1s, g1s, b1s);
    const [r2, g2, b2] = srgbToLinearRgb(r2s, g2s, b2s);

    const c1: InternalColor = { r: r1, g: g1, b: b1, alpha: 1 };
    const c2: InternalColor = { r: r2, g: g2, b: b2, alpha: 1 };
    const mixed = mix(c1, c2, 0.5, 'hsl');

    const [sr, sg, sb] = linearRgbToSrgb(mixed.r, mixed.g, mixed.b);
    const [h] = srgbToHsl(sr, sg, sb);

    expect(Number.isFinite(h)).toBe(true);
    expect(hueSpy).toHaveBeenCalled();
    hueSpy.mockRestore();
  });

  test('rejects unsupported spaces instead of silently using oklab', () => {
    const c1 = rgb(0, 255, 0, 0.3);
    const c2 = rgb(255, 0, 255, 0.9);

    expect(() => mix(c1, c2, 0.5, 'unsupported-space' as unknown as MixColorSpace)).toThrow(
      'Unsupported mix color space',
    );
  });
});
