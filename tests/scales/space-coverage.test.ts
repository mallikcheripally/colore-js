import { scale } from '../../src/scales/scale';
import { interpolate } from '../../src/scales/interpolate';
import type { InternalColor, InterpolationColorSpace } from '../../src/core/types';
import { srgbToLinearRgb } from '../../src/spaces/srgb';

function rgb(r: number, g: number, b: number, alpha = 1): InternalColor {
  const [lr, lg, lb] = srgbToLinearRgb(r / 255, g / 255, b / 255);
  return { r: lr, g: lg, b: lb, alpha };
}

function isFiniteColor(color: InternalColor): boolean {
  return Number.isFinite(color.r) && Number.isFinite(color.g) && Number.isFinite(color.b) && Number.isFinite(color.alpha);
}

describe('scale/interpolate space coverage', () => {
  const from = rgb(240, 40, 70, 0.2);
  const to = rgb(30, 220, 160, 0.9);
  const spaces: InterpolationColorSpace[] = ['srgb', 'p3', 'hsl', 'lab', 'lch', 'oklab', 'oklch'];

  test('scale handles each supported interpolation space', () => {
    for (const space of spaces) {
      const values = scale(from, to, { steps: 4, space });
      expect(values).toHaveLength(4);
      for (const color of values) {
        expect(isFiniteColor(color)).toBe(true);
      }
      // midpoint alpha for 4 steps (index 2 => t=2/3)
      expect(values[2].alpha).toBeCloseTo(0.2 * (1 / 3) + 0.9 * (2 / 3), 10);
    }
  });

  test.each(['hsv', 'hwb', 'xyz', 'cmyk', 'not-a-space'])(
    'scale rejects unsupported interpolation space %s',
    space => {
      expect(() => scale(from, to, {
        steps: 3,
        space: space as unknown as InterpolationColorSpace,
      })).toThrow(`Unsupported interpolation color space: ${space}`);
    }
  );

  test('interpolate handles each supported interpolation space', () => {
    const colors = [from, rgb(120, 120, 255, 0.5), to];

    for (const space of spaces) {
      const value = interpolate(colors, 0.63, space);
      expect(isFiniteColor(value)).toBe(true);
      expect(value.alpha).toBeGreaterThanOrEqual(0.2);
      expect(value.alpha).toBeLessThanOrEqual(0.9);
    }
  });

  test.each(['hsv', 'hwb', 'xyz', 'cmyk', 'not-a-space'])(
    'interpolate rejects unsupported interpolation space %s',
    space => {
      expect(() => interpolate(
        [from, to],
        0.5,
        space as unknown as InterpolationColorSpace
      )).toThrow(`Unsupported interpolation color space: ${space}`);
    }
  );

  test.each([0, 1])('rejects unsupported interpolation space at endpoint t=%s', t => {
    expect(() => interpolate(
      [from, to],
      t,
      'hsv' as unknown as InterpolationColorSpace
    )).toThrow('Unsupported interpolation color space: hsv');
  });
});
