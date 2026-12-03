import { oklabToOklch, oklchToOklab } from '../../src/spaces/oklch';

describe('oklch', () => {
  describe('oklabToOklch', () => {
    test('should convert OKLab black to OKLCH', () => {
      const [l, c, h] = oklabToOklch(0, 0, 0);
      expect(l).toBe(0);
      expect(c).toBe(0);
      expect(h).toBe(0);
    });

    test('should convert OKLab white to OKLCH', () => {
      const [l, c, h] = oklabToOklch(1, 0, 0);
      expect(l).toBe(1);
      expect(c).toBe(0);
      expect(h).toBe(0); // Achromatic
    });

    test('should convert OKLab red to OKLCH', () => {
      const [l, c, h] = oklabToOklch(0.6279, 0.2249, 0.1258);
      expect(l).toBeCloseTo(0.6279, 3);
      expect(c).toBeCloseTo(0.2578, 2);
      expect(h).toBeCloseTo(29.23, 1);
    });

    test('should convert OKLab green to OKLCH', () => {
      const [l, c, h] = oklabToOklch(0.8664, -0.2339, 0.1795);
      expect(l).toBeCloseTo(0.8664, 3);
      expect(c).toBeCloseTo(0.2945, 2);
      expect(h).toBeCloseTo(142.49, 1);
    });

    test('should convert OKLab blue to OKLCH', () => {
      const [l, c, h] = oklabToOklch(0.4520, -0.0324, -0.3116);
      expect(l).toBeCloseTo(0.4520, 3);
      expect(c).toBeCloseTo(0.3133, 2);
      expect(h).toBeCloseTo(264.05, 1);
    });

    test('should convert OKLab gray to OKLCH', () => {
      const [l, c, h] = oklabToOklch(0.5, 0, 0);
      expect(l).toBe(0.5);
      expect(c).toBe(0);
      expect(h).toBe(0); // Achromatic
    });

    test('should handle positive a, positive b (quadrant 1)', () => {
      const [l, c, h] = oklabToOklch(0.5, 0.1, 0.1);
      expect(l).toBe(0.5);
      expect(c).toBeCloseTo(0.1414, 3);
      expect(h).toBeCloseTo(45, 1);
    });

    test('should handle negative a, positive b (quadrant 2)', () => {
      const [l, c, h] = oklabToOklch(0.5, -0.1, 0.1);
      expect(l).toBe(0.5);
      expect(c).toBeCloseTo(0.1414, 3);
      expect(h).toBeCloseTo(135, 1);
    });

    test('should handle negative a, negative b (quadrant 3)', () => {
      const [l, c, h] = oklabToOklch(0.5, -0.1, -0.1);
      expect(l).toBe(0.5);
      expect(c).toBeCloseTo(0.1414, 3);
      expect(h).toBeCloseTo(225, 1);
    });

    test('should handle positive a, negative b (quadrant 4)', () => {
      const [l, c, h] = oklabToOklch(0.5, 0.1, -0.1);
      expect(l).toBe(0.5);
      expect(c).toBeCloseTo(0.1414, 3);
      expect(h).toBeCloseTo(315, 1);
    });

    test('should handle achromatic colors (very small chroma)', () => {
      const [l, c, h] = oklabToOklch(0.5, 0.00001, 0.00001);
      expect(l).toBe(0.5);
      expect(c).toBeLessThan(0.0001);
      expect(h).toBe(0); // Should be set to 0 for achromatic
    });
  });

  describe('oklchToOklab', () => {
    test('should convert OKLCH black to OKLab', () => {
      const [l, a, b] = oklchToOklab(0, 0, 0);
      expect(l).toBe(0);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert OKLCH white to OKLab', () => {
      const [l, a, b] = oklchToOklab(1, 0, 0);
      expect(l).toBe(1);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert OKLCH red to OKLab', () => {
      const [l, a, b] = oklchToOklab(0.6279, 0.2578, 29.23);
      expect(l).toBeCloseTo(0.6279, 3);
      expect(a).toBeCloseTo(0.2249, 2);
      expect(b).toBeCloseTo(0.1258, 2);
    });

    test('should convert OKLCH green to OKLab', () => {
      const [l, a, b] = oklchToOklab(0.8664, 0.2945, 142.49);
      expect(l).toBeCloseTo(0.8664, 3);
      expect(a).toBeCloseTo(-0.2339, 2);
      expect(b).toBeCloseTo(0.1795, 2);
    });

    test('should convert OKLCH blue to OKLab', () => {
      const [l, a, b] = oklchToOklab(0.4520, 0.3133, 264.05);
      expect(l).toBeCloseTo(0.4520, 3);
      expect(a).toBeCloseTo(-0.0324, 2);
      expect(b).toBeCloseTo(-0.3116, 2);
    });

    test('should convert OKLCH gray to OKLab', () => {
      const [l, a, b] = oklchToOklab(0.5, 0, 180);
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle hue = 0 degrees', () => {
      const [l, a, b] = oklchToOklab(0.5, 0.1, 0);
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(0.1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle hue = 90 degrees', () => {
      const [l, a, b] = oklchToOklab(0.5, 0.1, 90);
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0.1, 5);
    });

    test('should handle hue = 180 degrees', () => {
      const [l, a, b] = oklchToOklab(0.5, 0.1, 180);
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(-0.1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle hue = 270 degrees', () => {
      const [l, a, b] = oklchToOklab(0.5, 0.1, 270);
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(-0.1, 5);
    });

    test('should handle hue > 360', () => {
      const [l, a, b] = oklchToOklab(0.5, 0.1, 450);
      // 450 degrees = 90 degrees
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0.1, 5);
    });

    test('should handle negative hue', () => {
      const [l, a, b] = oklchToOklab(0.5, 0.1, -90);
      // -90 degrees = 270 degrees
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(-0.1, 5);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through OKLab -> OKLCH -> OKLab', () => {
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
        const [l2, c, h] = oklabToOklch(l, a, b);
        const [l3, a3, b3] = oklchToOklab(l2, c, h);
        expect(l3).toBeCloseTo(l, 5);
        expect(a3).toBeCloseTo(a, 5);
        expect(b3).toBeCloseTo(b, 5);
      });
    });

    test('should maintain accuracy through OKLCH -> OKLab -> OKLCH', () => {
      const testColors = [
        [0, 0, 0],
        [1, 0, 0],
        [0.5, 0.1, 0],
        [0.5, 0.1, 90],
        [0.5, 0.1, 180],
        [0.5, 0.1, 270],
        [0.7, 0.15, 45],
        [0.3, 0.2, 220],
      ];

      testColors.forEach(([l, c, h]) => {
        const [l2, a, b] = oklchToOklab(l, c, h);
        const [l3, c3, h3] = oklabToOklch(l2, a, b);
        expect(l3).toBeCloseTo(l, 5);
        expect(c3).toBeCloseTo(c, 5);
        expect(h3).toBeCloseTo(h, 5);
      });
    });

    test('should handle achromatic colors in roundtrip', () => {
      // For achromatic colors (c=0), hue is undefined
      const [l, a, b] = oklchToOklab(0.5, 0, 123); // Hue should be ignored
      expect(l).toBe(0.5);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);

      const [l2, c, h] = oklabToOklch(l, a, b);
      expect(l2).toBe(0.5);
      expect(c).toBeCloseTo(0, 5);
      expect(h).toBe(0); // Should be normalized to 0
    });
  });
});
