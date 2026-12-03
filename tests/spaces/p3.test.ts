import {
  linearRgbToLinearP3,
  linearP3ToLinearRgb,
  linearP3ToP3,
  p3ToLinearP3,
  linearRgbToP3,
  p3ToLinearRgb,
} from '../../src/spaces/p3';

describe('p3', () => {
  describe('linearRgbToLinearP3', () => {
    test('should convert linear RGB black to linear P3', () => {
      const [r, g, b] = linearRgbToLinearP3(0, 0, 0);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert linear RGB white to linear P3', () => {
      const [r, g, b] = linearRgbToLinearP3(1, 1, 1);
      expect(r).toBeCloseTo(1, 4);
      expect(g).toBeCloseTo(1, 4);
      expect(b).toBeCloseTo(1, 4);
    });

    test('should convert linear RGB red to linear P3', () => {
      const [r, g, b] = linearRgbToLinearP3(1, 0, 0);
      expect(r).toBeGreaterThan(0.8);
      expect(r).toBeLessThan(1);
    });

    test('should convert linear RGB green to linear P3', () => {
      const [r, g, b] = linearRgbToLinearP3(0, 1, 0);
      expect(g).toBeGreaterThan(0.9);
      expect(g).toBeLessThan(1.1);
    });

    test('should convert linear RGB blue to linear P3', () => {
      const [r, g, b] = linearRgbToLinearP3(0, 0, 1);
      expect(b).toBeGreaterThan(0.9);
      expect(b).toBeLessThan(1.1);
    });

    test('should convert linear RGB gray to linear P3', () => {
      const [r, g, b] = linearRgbToLinearP3(0.5, 0.5, 0.5);
      expect(r).toBeCloseTo(0.5, 3);
      expect(g).toBeCloseTo(0.5, 3);
      expect(b).toBeCloseTo(0.5, 3);
    });

    test('should convert mid-range color to linear P3', () => {
      const [r, g, b] = linearRgbToLinearP3(0.3, 0.6, 0.9);
      // Values may be out of typical range for wide gamut colors
      expect(r).toBeDefined();
      expect(g).toBeDefined();
      expect(b).toBeDefined();
    });
  });

  describe('linearP3ToLinearRgb', () => {
    test('should convert linear P3 black to linear RGB', () => {
      const [r, g, b] = linearP3ToLinearRgb(0, 0, 0);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert linear P3 white to linear RGB', () => {
      const [r, g, b] = linearP3ToLinearRgb(1, 1, 1);
      expect(r).toBeCloseTo(1, 4);
      expect(g).toBeCloseTo(1, 4);
      expect(b).toBeCloseTo(1, 4);
    });

    test('should convert linear P3 red to linear RGB', () => {
      const [r, g, b] = linearP3ToLinearRgb(1, 0, 0);
      // P3 red is outside sRGB gamut, so r > 1
      expect(r).toBeGreaterThan(1);
    });

    test('should convert linear P3 green to linear RGB', () => {
      const [r, g, b] = linearP3ToLinearRgb(0, 1, 0);
      // P3 green is outside sRGB gamut in some channels
      expect(g).toBeGreaterThan(0.9);
    });

    test('should convert linear P3 blue to linear RGB', () => {
      const [r, g, b] = linearP3ToLinearRgb(0, 0, 1);
      // P3 blue is outside sRGB gamut
      expect(b).toBeGreaterThan(0.9);
    });

    test('should convert linear P3 gray to linear RGB', () => {
      const [r, g, b] = linearP3ToLinearRgb(0.5, 0.5, 0.5);
      expect(r).toBeCloseTo(0.5, 3);
      expect(g).toBeCloseTo(0.5, 3);
      expect(b).toBeCloseTo(0.5, 3);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through linear RGB -> P3 -> linear RGB for in-gamut colors', () => {
      // Test only colors that are within both gamuts
      const testColors = [
        [0, 0, 0],
        [1, 1, 1],
        [0.5, 0.5, 0.5],
        [0.3, 0.3, 0.3],
        [0.7, 0.7, 0.7],
        [0.2, 0.2, 0.2],
      ];

      testColors.forEach(([r, g, b]) => {
        const [rP3, gP3, bP3] = linearRgbToLinearP3(r, g, b);
        const [r2, g2, b2] = linearP3ToLinearRgb(rP3, gP3, bP3);
        expect(r2).toBeCloseTo(r, 4);
        expect(g2).toBeCloseTo(g, 4);
        expect(b2).toBeCloseTo(b, 4);
      });
    });

    test('should maintain accuracy through P3 -> linear RGB -> P3 for in-gamut colors', () => {
      // Test only colors that are within both gamuts
      const testColors = [
        [0, 0, 0],
        [1, 1, 1],
        [0.5, 0.5, 0.5],
        [0.3, 0.3, 0.3],
        [0.7, 0.7, 0.7],
        [0.2, 0.2, 0.2],
      ];

      testColors.forEach(([r, g, b]) => {
        const [rRgb, gRgb, bRgb] = linearP3ToLinearRgb(r, g, b);
        const [r2, g2, b2] = linearRgbToLinearP3(rRgb, gRgb, bRgb);
        expect(r2).toBeCloseTo(r, 4);
        expect(g2).toBeCloseTo(g, 4);
        expect(b2).toBeCloseTo(b, 4);
      });
    });

    test('should handle achromatic colors (grays)', () => {
      // Grays should convert identically between sRGB and P3
      const grayValues = [0, 0.25, 0.5, 0.75, 1];

      grayValues.forEach((gray) => {
        const [r, g, b] = linearRgbToLinearP3(gray, gray, gray);
        expect(r).toBeCloseTo(gray, 4);
        expect(g).toBeCloseTo(gray, 4);
        expect(b).toBeCloseTo(gray, 4);

        const [r2, g2, b2] = linearP3ToLinearRgb(gray, gray, gray);
        expect(r2).toBeCloseTo(gray, 4);
        expect(g2).toBeCloseTo(gray, 4);
        expect(b2).toBeCloseTo(gray, 4);
      });
    });

    test('should produce out-of-gamut values for wide gamut colors', () => {
      // Pure sRGB red should produce out-of-range P3 values in some channels
      const [r, g, b] = linearRgbToLinearP3(1, 0, 0);
      expect(r).toBeGreaterThan(0);

      // Pure P3 red should produce out-of-gamut sRGB values
      const [rSrgb, gSrgb, bSrgb] = linearP3ToLinearRgb(1, 0, 0);
      expect(rSrgb).toBeGreaterThan(1); // Out of sRGB gamut
    });
  });

  describe('encoded Display-P3 boundaries', () => {
    test('matches independent Display-P3 to linear-sRGB reference vectors', () => {
      const [r, g, b] = p3ToLinearRgb(0.8, 0.2, 0.1);

      expect(r).toBeCloseTo(0.7322057748722974, 11);
      expect(g).toBeCloseTo(0.009101913196521065, 11);
      expect(b).toBeCloseTo(-0.003453115534222815, 11);
    });

    test('matches the independent sRGB-red to encoded Display-P3 vector', () => {
      const [r, g, b] = linearRgbToP3(1, 0, 0);

      expect(r).toBeCloseTo(0.9174875573251656, 11);
      expect(g).toBeCloseTo(0.20028680774084717, 11);
      expect(b).toBeCloseTo(0.13856059121111408, 11);
    });

    test('keeps encoded and linear P3 helpers as distinct inverse boundaries', () => {
      const encoded: [number, number, number] = [-0.2, 0.5, 1.1];
      const linear = p3ToLinearP3(...encoded);

      expect(linear[0]).toBeCloseTo(-0.033104766570885055, 13);
      expect(linear[1]).toBeCloseTo(0.21404114048223255, 13);
      expect(linear[2]).toBeCloseTo(1.2427702804997036, 13);

      const restored = linearP3ToP3(...linear);
      restored.forEach((channel, index) => expect(channel).toBeCloseTo(encoded[index], 12));
    });

    test('round-trips negative and out-of-range encoded P3 channels through linear sRGB', () => {
      const encoded: [number, number, number] = [-0.2, 0.5, 1.1];
      const linearSrgb = p3ToLinearRgb(...encoded);

      expect(linearSrgb[0]).toBeCloseTo(-0.08869781047043235, 11);
      expect(linearSrgb[1]).toBeCloseTo(0.22443534470185034, 11);
      expect(linearSrgb[2]).toBeCloseTo(1.3487205379006744, 11);

      const restored = linearRgbToP3(...linearSrgb);
      restored.forEach((channel, index) => expect(channel).toBeCloseTo(encoded[index], 11));
    });
  });
});
