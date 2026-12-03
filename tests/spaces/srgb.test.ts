import {
  linearToSrgb,
  srgbToLinear,
  linearRgbToSrgb,
  srgbToLinearRgb,
} from '../../src/spaces/srgb';

describe('srgb', () => {
  describe('linearToSrgb', () => {
    test('should convert linear 0 to sRGB 0', () => {
      expect(linearToSrgb(0)).toBe(0);
    });

    test('should convert linear 1 to sRGB 1', () => {
      expect(linearToSrgb(1)).toBeCloseTo(1, 10);
    });

    test('should use linear scale for small values', () => {
      // For values <= 0.0031308, should use: 12.92 * value
      expect(linearToSrgb(0.001)).toBeCloseTo(0.01292, 5);
      expect(linearToSrgb(0.0031308)).toBeCloseTo(0.04045, 4);
    });

    test('should use gamma curve for larger values', () => {
      expect(linearToSrgb(0.5)).toBeCloseTo(0.7354, 3);
      expect(linearToSrgb(0.25)).toBeCloseTo(0.5370, 3);
    });

    test('should handle mid-range values', () => {
      expect(linearToSrgb(0.1)).toBeCloseTo(0.3492, 3);
      expect(linearToSrgb(0.75)).toBeCloseTo(0.8806, 3);
    });

    test('uses the sign-reflected transfer curve for extended negative values', () => {
      // CSS Color 4 extended-range reference: -f(abs(channel)).
      expect(linearToSrgb(-0.25)).toBeCloseTo(-0.5370987304831942, 12);
      expect(linearToSrgb(-0.25)).toBeCloseTo(-linearToSrgb(0.25), 14);
    });

    test('uses symmetric branches at the positive and negative linear thresholds', () => {
      expect(linearToSrgb(0.0031308)).toBeCloseTo(0.040449936, 12);
      expect(linearToSrgb(-0.0031308)).toBeCloseTo(-0.040449936, 12);
      expect(linearToSrgb(-0.00313081)).toBeCloseTo(-linearToSrgb(0.00313081), 14);
    });
  });

  describe('srgbToLinear', () => {
    test('should convert sRGB 0 to linear 0', () => {
      expect(srgbToLinear(0)).toBe(0);
    });

    test('should convert sRGB 1 to linear 1', () => {
      expect(srgbToLinear(1)).toBeCloseTo(1, 10);
    });

    test('should use linear scale for small values', () => {
      // For values <= 0.04045, should use: value / 12.92
      expect(srgbToLinear(0.04045)).toBeCloseTo(0.0031308, 5);
      expect(srgbToLinear(0.01)).toBeCloseTo(0.000774, 5);
    });

    test('should use gamma curve for larger values', () => {
      expect(srgbToLinear(0.5)).toBeCloseTo(0.2140, 4);
      expect(srgbToLinear(0.75)).toBeCloseTo(0.5225, 4);
    });

    test('uses the sign-reflected transfer curve for extended negative values', () => {
      // CSS Color 4 extended-range reference: -f(abs(channel)).
      expect(srgbToLinear(-0.5)).toBeCloseTo(-0.21404114048223255, 14);
      expect(srgbToLinear(-0.5)).toBeCloseTo(-srgbToLinear(0.5), 14);
    });

    test('uses symmetric branches at the positive and negative encoded thresholds', () => {
      expect(srgbToLinear(0.04045)).toBeCloseTo(0.0031308049535603713, 14);
      expect(srgbToLinear(-0.04045)).toBeCloseTo(-0.0031308049535603713, 14);
      expect(srgbToLinear(-0.04046)).toBeCloseTo(-srgbToLinear(0.04046), 14);
    });

    test('should be inverse of linearToSrgb', () => {
      const testValues = [-1.5, -0.5, -0.1, -0.01, 0, 0.001, 0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 1, 1.5];

      testValues.forEach(value => {
        const linear = value;
        const srgb = linearToSrgb(linear);
        const backToLinear = srgbToLinear(srgb);
        expect(backToLinear).toBeCloseTo(linear, 10);
      });
    });
  });

  describe('linearRgbToSrgb', () => {
    test('should convert black correctly', () => {
      const [r, g, b] = linearRgbToSrgb(0, 0, 0);
      expect(r).toBe(0);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    test('should convert white correctly', () => {
      const [r, g, b] = linearRgbToSrgb(1, 1, 1);
      expect(r).toBeCloseTo(1, 10);
      expect(g).toBeCloseTo(1, 10);
      expect(b).toBeCloseTo(1, 10);
    });

    test('should convert each channel independently', () => {
      const [r, g, b] = linearRgbToSrgb(0.5, 0.25, 0.75);
      expect(r).toBeCloseTo(0.7354, 3);
      expect(g).toBeCloseTo(0.5370, 3);
      expect(b).toBeCloseTo(0.8806, 3);
    });

    test('should handle pure red', () => {
      const [r, g, b] = linearRgbToSrgb(1, 0, 0);
      expect(r).toBeCloseTo(1, 10);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    test('should handle pure green', () => {
      const [r, g, b] = linearRgbToSrgb(0, 1, 0);
      expect(r).toBe(0);
      expect(g).toBeCloseTo(1, 10);
      expect(b).toBe(0);
    });

    test('should handle pure blue', () => {
      const [r, g, b] = linearRgbToSrgb(0, 0, 1);
      expect(r).toBe(0);
      expect(g).toBe(0);
      expect(b).toBeCloseTo(1, 10);
    });
  });

  describe('srgbToLinearRgb', () => {
    test('should convert black correctly', () => {
      const [r, g, b] = srgbToLinearRgb(0, 0, 0);
      expect(r).toBe(0);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    test('should convert white correctly', () => {
      const [r, g, b] = srgbToLinearRgb(1, 1, 1);
      expect(r).toBeCloseTo(1, 10);
      expect(g).toBeCloseTo(1, 10);
      expect(b).toBeCloseTo(1, 10);
    });

    test('should convert each channel independently', () => {
      const [r, g, b] = srgbToLinearRgb(0.5, 0.25, 0.75);
      expect(r).toBeCloseTo(0.2140, 4);
      expect(g).toBeCloseTo(0.0509, 4);
      expect(b).toBeCloseTo(0.5225, 4);
    });

    test('should be inverse of linearRgbToSrgb', () => {
      const testColors = [
        [0, 0, 0],
        [1, 1, 1],
        [0.5, 0.5, 0.5],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0.3, 0.6, 0.9],
        [0.1, 0.2, 0.8],
      ];

      testColors.forEach(([r, g, b]) => {
        const [sr, sg, sb] = linearRgbToSrgb(r, g, b);
        const [lr, lg, lb] = srgbToLinearRgb(sr, sg, sb);
        expect(lr).toBeCloseTo(r, 10);
        expect(lg).toBeCloseTo(g, 10);
        expect(lb).toBeCloseTo(b, 10);
      });
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through multiple conversions', () => {
      const original = [0.3, 0.6, 0.9];

      let [r, g, b] = original;

      // Convert back and forth 10 times
      for (let i = 0; i < 10; i++) {
        [r, g, b] = linearRgbToSrgb(r, g, b);
        [r, g, b] = srgbToLinearRgb(r, g, b);
      }

      expect(r).toBeCloseTo(original[0], 9);
      expect(g).toBeCloseTo(original[1], 9);
      expect(b).toBeCloseTo(original[2], 9);
    });
  });
});
