import {
  isInGamut,
  isInSrgbGamut,
  clampToGamut,
  mapToGamut,
} from '../../src/spaces/gamut';
import { Color } from '../../src/core/Color';
import { oklchToOklab } from '../../src/spaces/oklch';
import { oklabToLinearRgb } from '../../src/spaces/oklab';
import { toHex as toHexString } from '../../src/output/serializers';

// Imaginary colors (OKLCH L outside 0–1) can't be built through the public
// factories, which reject them; build them directly to exercise mapToGamut.
const rawOklch = (l: number, c: number, h: number, alpha: number) => {
  const [r, g, b] = oklabToLinearRgb(...oklchToOklab(l, c, h));
  return { r, g, b, alpha };
};

describe('gamut', () => {
  describe('isInSrgbGamut', () => {
    test('should return true for colors within sRGB gamut', () => {
      expect(isInSrgbGamut(0, 0, 0)).toBe(true);
      expect(isInSrgbGamut(1, 1, 1)).toBe(true);
      expect(isInSrgbGamut(0.5, 0.5, 0.5)).toBe(true);
      expect(isInSrgbGamut(1, 0, 0)).toBe(true);
      expect(isInSrgbGamut(0, 1, 0)).toBe(true);
      expect(isInSrgbGamut(0, 0, 1)).toBe(true);
    });

    test('should return false for colors outside sRGB gamut', () => {
      expect(isInSrgbGamut(1.1, 0, 0)).toBe(false);
      expect(isInSrgbGamut(0, 1.5, 0)).toBe(false);
      expect(isInSrgbGamut(0, 0, -0.1)).toBe(false);
      expect(isInSrgbGamut(-0.5, 0.5, 0.5)).toBe(false);
      expect(isInSrgbGamut(0.5, 1.2, 0.5)).toBe(false);
    });

    test('should respect epsilon tolerance', () => {
      const epsilon = 0.000075;
      expect(isInSrgbGamut(1 + epsilon, 0, 0)).toBe(true);
      expect(isInSrgbGamut(-epsilon, 0, 0)).toBe(true);
      expect(isInSrgbGamut(1 + epsilon * 2, 0, 0)).toBe(false);
      expect(isInSrgbGamut(-epsilon * 2, 0, 0)).toBe(false);
    });
  });

  describe('isInGamut', () => {
    test('should check sRGB gamut by default', () => {
      expect(isInGamut({ r: 0.5, g: 0.5, b: 0.5, alpha: 1 })).toBe(true);
      expect(isInGamut({ r: 1.1, g: 0, b: 0, alpha: 1 })).toBe(false);
    });

    test('should check sRGB gamut when specified', () => {
      expect(isInGamut({ r: 0.5, g: 0.5, b: 0.5, alpha: 1 }, 'srgb')).toBe(true);
      expect(isInGamut({ r: 1.1, g: 0, b: 0, alpha: 1 }, 'srgb')).toBe(false);
    });

    test('should check P3 gamut when specified', () => {
      expect(isInGamut({ r: 0.5, g: 0.5, b: 0.5, alpha: 1 }, 'p3')).toBe(true);
      // P3 has a wider gamut, so colors out of sRGB might be in P3
      // Use a more extreme value that's definitely out of P3
      expect(isInGamut({ r: 2.0, g: 0, b: 0, alpha: 1 }, 'p3')).toBe(false);
    });
  });

  describe('clampToGamut (sRGB)', () => {
    test('should not modify colors already in gamut', () => {
      const result = clampToGamut({ r: 0.5, g: 0.5, b: 0.5, alpha: 1 });
      expect(result.r).toBe(0.5);
      expect(result.g).toBe(0.5);
      expect(result.b).toBe(0.5);
    });

    test('should clamp values above 1', () => {
      const result = clampToGamut({ r: 1.5, g: 1.2, b: 1.1, alpha: 1 });
      expect(result.r).toBe(1);
      expect(result.g).toBe(1);
      expect(result.b).toBe(1);
    });

    test('should clamp values below 0', () => {
      const result = clampToGamut({ r: -0.5, g: -0.2, b: -0.1, alpha: 1 });
      expect(result.r).toBe(0);
      expect(result.g).toBe(0);
      expect(result.b).toBe(0);
    });

    test('should clamp mixed out-of-gamut values', () => {
      const result = clampToGamut({ r: 1.2, g: 0.5, b: -0.1, alpha: 1 });
      expect(result.r).toBe(1);
      expect(result.g).toBe(0.5);
      expect(result.b).toBe(0);
    });
  });


  describe('mapToGamut', () => {
    test('should not modify colors already in gamut', () => {
      const result = mapToGamut({ r: 0.5, g: 0.5, b: 0.5, alpha: 1 });
      expect(result.r).toBeCloseTo(0.5, 3);
      expect(result.g).toBeCloseTo(0.5, 3);
      expect(result.b).toBeCloseTo(0.5, 3);
    });

    test('should map out-of-gamut colors to sRGB gamut', () => {
      const result = mapToGamut({ r: 1.2, g: 0.5, b: -0.1, alpha: 1 });
      expect(result.r).toBeGreaterThanOrEqual(0);
      expect(result.r).toBeLessThanOrEqual(1);
      expect(result.g).toBeGreaterThanOrEqual(0);
      expect(result.g).toBeLessThanOrEqual(1);
      expect(result.b).toBeGreaterThanOrEqual(0);
      expect(result.b).toBeLessThanOrEqual(1);
    });

    test('should map out-of-gamut colors to P3 gamut', () => {
      const result = mapToGamut({ r: 2.0, g: 0.5, b: -0.5, alpha: 1 }, 'p3');
      expect(isInGamut(result, 'p3')).toBe(true);
      expect(result.r).toBeGreaterThanOrEqual(-0.1);
      expect(result.g).toBeGreaterThanOrEqual(-0.1);
      expect(result.b).toBeGreaterThanOrEqual(-0.1);
    });

    test.each(['srgb', 'p3'] as const)(
      'should map out-of-range lightness to deterministic %s endpoints and preserve alpha',
      (space) => {
        const above = mapToGamut(rawOklch(1.2, 0.4, 20, 0.37), space);
        const below = mapToGamut(rawOklch(-0.2, 0.4, 20, 0.63), space);

        expect(toHexString(above)).toBe('#ffffff5e');
        expect(toHexString(below)).toBe('#000000a1');
        expect(above.alpha).toBeCloseTo(0.37, 12);
        expect(below.alpha).toBeCloseTo(0.63, 12);
        expect(isInGamut(above, space)).toBe(true);
        expect(isInGamut(below, space)).toBe(true);
        expect(() => Color.oklch(1.2, 0.4, 20)).toThrow(/lightness must be between 0 and 1/);
      }
    );

    test.each(['srgb', 'p3'] as const)(
      'should guarantee the %s postcondition for extreme finite chroma',
      (space) => {
        const mapped = Color.oklch(0.5, 1000, 123, 0.42).toGamut(space);

        expect(mapped.isInGamut(space)).toBe(true);
        expect(mapped.alpha()).toBeCloseTo(0.42, 12);
        expect(mapped.toGamut(space).equals(mapped, 0)).toBe(true);
      }
    );

    test.each(['srgb', 'p3'] as const)(
      'should guarantee %s mapping across adversarial lightness/chroma boundaries',
      (space) => {
        for (const l of [-10, -0.2, 0, 0.0001, 0.5, 0.9999, 1, 1.2, 10]) {
          for (const c of [0, 0.2, 2, 1000]) {
            const mapped = mapToGamut(rawOklch(l, c, 287, 0.25), space);
            expect(isInGamut(mapped, space)).toBe(true);
            expect(mapped.alpha).toBeCloseTo(0.25, 12);
          }
        }
      }
    );

    test.each(['srgb', 'p3'] as const)(
      'should use a safe deterministic %s fallback for non-finite intermediate math',
      (space) => {
        const mapped = mapToGamut({
          r: Number.MAX_VALUE,
          g: -Number.MAX_VALUE,
          b: Number.MAX_VALUE,
          alpha: 0.2,
        }, space);

        expect(mapped).toEqual({ r: 0, g: 0, b: 0, alpha: 0.2 });
        expect(isInGamut(mapped, space)).toBe(true);
      }
    );
  });

  describe('edge cases', () => {
    test('should handle values exactly at boundaries', () => {
      expect(isInSrgbGamut(0, 0, 0)).toBe(true);
      expect(isInSrgbGamut(1, 1, 1)).toBe(true);
    });

    test('should handle very small out-of-gamut values beyond epsilon', () => {
      const epsilon = 0.000075;
      expect(isInSrgbGamut(1 + epsilon * 2, 0, 0)).toBe(false);
      expect(isInSrgbGamut(-epsilon * 2, 0, 0)).toBe(false);
      expect(isInSrgbGamut(1.001, 0, 0)).toBe(false);
      expect(isInSrgbGamut(-0.001, 0, 0)).toBe(false);
    });

    test('should clamp preserves relative relationships', () => {
      const result = clampToGamut({ r: 1.5, g: 0.75, b: 0, alpha: 1 });
      expect(result.r).toBe(1);
      expect(result.g).toBe(0.75); // Not modified
      expect(result.b).toBe(0);
    });
  });
});
