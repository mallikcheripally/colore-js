import { linearRgbToOklab, oklabToLinearRgb } from '../../src/spaces/oklab';

describe('oklab', () => {
  describe('linearRgbToOklab', () => {
    test('should convert linear RGB black to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(0, 0, 0);
      expect(l).toBeCloseTo(0, 5);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert linear RGB white to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(1, 1, 1);
      expect(l).toBeCloseTo(1.0, 4);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert linear RGB red to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(1, 0, 0);
      expect(l).toBeCloseTo(0.6279, 2);
      expect(a).toBeCloseTo(0.2249, 2);
      expect(b).toBeCloseTo(0.1258, 2);
    });

    test('should convert linear RGB green to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(0, 1, 0);
      expect(l).toBeCloseTo(0.8664, 3);
      expect(a).toBeCloseTo(-0.2339, 3);
      expect(b).toBeCloseTo(0.1795, 3);
    });

    test('should convert linear RGB blue to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(0, 0, 1);
      expect(l).toBeCloseTo(0.4520, 3);
      expect(a).toBeCloseTo(-0.0324, 3);
      expect(b).toBeCloseTo(-0.3116, 3);
    });

    test('should convert linear RGB cyan to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(0, 1, 1);
      expect(l).toBeCloseTo(0.9054, 3);
      expect(a).toBeCloseTo(-0.1493, 3);
      expect(b).toBeCloseTo(-0.0394, 3);
    });

    test('should convert linear RGB magenta to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(1, 0, 1);
      expect(l).toBeCloseTo(0.7017, 3);
      expect(a).toBeCloseTo(0.2746, 3);
      expect(b).toBeCloseTo(-0.1693, 3);
    });

    test('should convert linear RGB yellow to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(1, 1, 0);
      expect(l).toBeCloseTo(0.9679, 3);
      expect(a).toBeCloseTo(-0.0713, 3);
      expect(b).toBeCloseTo(0.1985, 3);
    });

    test('should convert linear RGB gray to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(0.5, 0.5, 0.5);
      expect(l).toBeCloseTo(0.7937, 2);
      expect(a).toBeCloseTo(0, 4);
      expect(b).toBeCloseTo(0, 4);
    });

    test('should convert mid-range color to OKLab', () => {
      const [l, a, b] = linearRgbToOklab(0.3, 0.6, 0.9);
      expect(l).toBeCloseTo(0.8199, 2);
      expect(a).toBeCloseTo(-0.0391, 2);
      expect(b).toBeCloseTo(-0.0698, 2);
    });
  });

  describe('oklabToLinearRgb', () => {
    test('should convert OKLab black to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0, 0, 0);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert OKLab white to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(1, 0, 0);
      expect(r).toBeCloseTo(1, 4);
      expect(g).toBeCloseTo(1, 4);
      expect(b).toBeCloseTo(1, 4);
    });

    test('should convert OKLab red to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0.6279, 0.2249, 0.1258);
      expect(r).toBeCloseTo(1, 2);
      expect(g).toBeCloseTo(0, 3);
      expect(b).toBeCloseTo(0, 3);
    });

    test('should convert OKLab green to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0.8664, -0.2339, 0.1795);
      expect(r).toBeCloseTo(0, 3);
      expect(g).toBeCloseTo(1, 3);
      expect(b).toBeCloseTo(0, 3);
    });

    test('should convert OKLab blue to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0.4520, -0.0324, -0.3116);
      expect(r).toBeCloseTo(0, 3);
      expect(g).toBeCloseTo(0, 3);
      expect(b).toBeCloseTo(1, 3);
    });

    test('should convert OKLab cyan to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0.9054, -0.1493, -0.0394);
      expect(r).toBeCloseTo(0, 2);
      expect(g).toBeCloseTo(1, 3);
      expect(b).toBeCloseTo(1, 3);
    });

    test('should convert OKLab magenta to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0.7017, 0.2746, -0.1693);
      expect(r).toBeCloseTo(1, 2);
      expect(g).toBeCloseTo(0, 3);
      expect(b).toBeCloseTo(1, 2);
    });

    test('should convert OKLab yellow to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0.9679, -0.0713, 0.1985);
      expect(r).toBeCloseTo(1, 3);
      expect(g).toBeCloseTo(1, 3);
      expect(b).toBeCloseTo(0, 3);
    });

    test('should convert OKLab gray to linear RGB', () => {
      const [r, g, b] = oklabToLinearRgb(0.7937, 0, 0);
      expect(r).toBeCloseTo(0.5, 2);
      expect(g).toBeCloseTo(0.5, 2);
      expect(b).toBeCloseTo(0.5, 2);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through linear RGB -> OKLab -> linear RGB', () => {
      const testColors = [
        [0, 0, 0],
        [1, 1, 1],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0, 1, 1],
        [1, 0, 1],
        [1, 1, 0],
        [0.5, 0.5, 0.5],
        [0.3, 0.6, 0.9],
        [0.8, 0.2, 0.4],
      ];

      testColors.forEach(([r, g, b]) => {
        const [l, a, bOk] = linearRgbToOklab(r, g, b);
        const [r2, g2, b2] = oklabToLinearRgb(l, a, bOk);
        expect(r2).toBeCloseTo(r, 4);
        expect(g2).toBeCloseTo(g, 4);
        expect(b2).toBeCloseTo(b, 4);
      });
    });

    test('should maintain accuracy through OKLab -> linear RGB -> OKLab', () => {
      const testColors = [
        [0, 0, 0],
        [1, 0, 0],
        [0.6279, 0.2249, 0.1258], // red
        [0.8664, -0.2339, 0.1795], // green
        [0.4520, -0.0324, -0.3116], // blue
        [0.5, 0.1, -0.2],
        [0.7, -0.15, 0.05],
      ];

      testColors.forEach(([l, a, b]) => {
        const [r, g, bRgb] = oklabToLinearRgb(l, a, b);
        const [l2, a2, b2] = linearRgbToOklab(r, g, bRgb);
        expect(l2).toBeCloseTo(l, 4);
        expect(a2).toBeCloseTo(a, 4);
        expect(b2).toBeCloseTo(b, 4);
      });
    });

    test('should handle achromatic colors (grays)', () => {
      // For grays, a and b should be near 0
      const grayValues = [0, 0.25, 0.5, 0.75, 1];

      grayValues.forEach((gray) => {
        const [l, a, b] = linearRgbToOklab(gray, gray, gray);
        expect(a).toBeCloseTo(0, 4);
        expect(b).toBeCloseTo(0, 4);

        const [r, g, bRgb] = oklabToLinearRgb(l, 0, 0);
        expect(r).toBeCloseTo(gray, 3);
        expect(g).toBeCloseTo(gray, 3);
        expect(bRgb).toBeCloseTo(gray, 3);
      });
    });

    test('should maintain accuracy through multiple conversions', () => {
      const original = [0.3, 0.6, 0.9];
      let [r, g, b] = original;

      // Convert back and forth 10 times
      for (let i = 0; i < 10; i++) {
        const [l, a, bOk] = linearRgbToOklab(r, g, b);
        [r, g, b] = oklabToLinearRgb(l, a, bOk);
      }

      expect(r).toBeCloseTo(original[0], 3);
      expect(g).toBeCloseTo(original[1], 3);
      expect(b).toBeCloseTo(original[2], 3);
    });
  });
});
