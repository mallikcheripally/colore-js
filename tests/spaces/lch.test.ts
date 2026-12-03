import { labToLch, lchToLab } from '../../src/spaces/lch';

describe('lch', () => {
  describe('labToLch', () => {
    test('should convert Lab black to LCH', () => {
      const [l, c, h] = labToLch(0, 0, 0);
      expect(l).toBe(0);
      expect(c).toBe(0);
      expect(h).toBe(0);
    });

    test('should convert Lab white to LCH', () => {
      const [l, c, h] = labToLch(100, 0, 0);
      expect(l).toBe(100);
      expect(c).toBe(0);
      expect(h).toBe(0); // Achromatic
    });

    test('should convert Lab red to LCH', () => {
      const [l, c, h] = labToLch(53.24, 80.09, 67.20);
      expect(l).toBeCloseTo(53.24, 1);
      expect(c).toBeCloseTo(104.55, 1);
      expect(h).toBeCloseTo(40.00, 1);
    });

    test('should convert Lab green to LCH', () => {
      const [l, c, h] = labToLch(87.73, -86.18, 83.18);
      expect(l).toBeCloseTo(87.73, 1);
      expect(c).toBeCloseTo(119.78, 1);
      expect(h).toBeCloseTo(136.02, 1);
    });

    test('should convert Lab blue to LCH', () => {
      const [l, c, h] = labToLch(32.30, 79.19, -107.86);
      expect(l).toBeCloseTo(32.30, 1);
      expect(c).toBeCloseTo(133.81, 1);
      expect(h).toBeCloseTo(306.29, 1);
    });

    test('should convert Lab gray to LCH', () => {
      const [l, c, h] = labToLch(50, 0, 0);
      expect(l).toBe(50);
      expect(c).toBe(0);
      expect(h).toBe(0); // Achromatic
    });

    test('should handle positive a, positive b (quadrant 1)', () => {
      const [l, c, h] = labToLch(50, 50, 50);
      expect(l).toBe(50);
      expect(c).toBeCloseTo(70.71, 1);
      expect(h).toBeCloseTo(45, 1);
    });

    test('should handle negative a, positive b (quadrant 2)', () => {
      const [l, c, h] = labToLch(50, -50, 50);
      expect(l).toBe(50);
      expect(c).toBeCloseTo(70.71, 1);
      expect(h).toBeCloseTo(135, 1);
    });

    test('should handle negative a, negative b (quadrant 3)', () => {
      const [l, c, h] = labToLch(50, -50, -50);
      expect(l).toBe(50);
      expect(c).toBeCloseTo(70.71, 1);
      expect(h).toBeCloseTo(225, 1);
    });

    test('should handle positive a, negative b (quadrant 4)', () => {
      const [l, c, h] = labToLch(50, 50, -50);
      expect(l).toBe(50);
      expect(c).toBeCloseTo(70.71, 1);
      expect(h).toBeCloseTo(315, 1);
    });

    test('should handle achromatic colors (very small chroma)', () => {
      const [l, c, h] = labToLch(50, 0.00001, 0.00001);
      expect(l).toBe(50);
      expect(c).toBeLessThan(0.0001);
      expect(h).toBe(0); // Should be set to 0 for achromatic
    });
  });

  describe('lchToLab', () => {
    test('should convert LCH black to Lab', () => {
      const [l, a, b] = lchToLab(0, 0, 0);
      expect(l).toBe(0);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert LCH white to Lab', () => {
      const [l, a, b] = lchToLab(100, 0, 0);
      expect(l).toBe(100);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert LCH red to Lab', () => {
      const [l, a, b] = lchToLab(53.24, 104.55, 40.00);
      expect(l).toBeCloseTo(53.24, 1);
      expect(a).toBeCloseTo(80.09, 1);
      expect(b).toBeCloseTo(67.20, 1);
    });

    test('should convert LCH green to Lab', () => {
      const [l, a, b] = lchToLab(87.73, 119.78, 136.02);
      expect(l).toBeCloseTo(87.73, 1);
      expect(a).toBeCloseTo(-86.18, 1);
      expect(b).toBeCloseTo(83.18, 1);
    });

    test('should convert LCH blue to Lab', () => {
      const [l, a, b] = lchToLab(32.30, 133.81, 306.29);
      expect(l).toBeCloseTo(32.30, 1);
      expect(a).toBeCloseTo(79.19, 1);
      expect(b).toBeCloseTo(-107.86, 1);
    });

    test('should convert LCH gray to Lab', () => {
      const [l, a, b] = lchToLab(50, 0, 180);
      expect(l).toBe(50);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle hue = 0 degrees', () => {
      const [l, a, b] = lchToLab(50, 50, 0);
      expect(l).toBe(50);
      expect(a).toBeCloseTo(50, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle hue = 90 degrees', () => {
      const [l, a, b] = lchToLab(50, 50, 90);
      expect(l).toBe(50);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(50, 5);
    });

    test('should handle hue = 180 degrees', () => {
      const [l, a, b] = lchToLab(50, 50, 180);
      expect(l).toBe(50);
      expect(a).toBeCloseTo(-50, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle hue = 270 degrees', () => {
      const [l, a, b] = lchToLab(50, 50, 270);
      expect(l).toBe(50);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(-50, 5);
    });

    test('should handle hue > 360', () => {
      const [l, a, b] = lchToLab(50, 50, 450);
      // 450 degrees = 90 degrees
      expect(l).toBe(50);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(50, 5);
    });

    test('should handle negative hue', () => {
      const [l, a, b] = lchToLab(50, 50, -90);
      // -90 degrees = 270 degrees
      expect(l).toBe(50);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(-50, 5);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through Lab -> LCH -> Lab', () => {
      const testColors = [
        [0, 0, 0],
        [100, 0, 0],
        [53.24, 80.09, 67.20], // red
        [87.73, -86.18, 83.18], // green
        [32.30, 79.19, -107.86], // blue
        [50, 25, -50],
        [75, -10, 40],
      ];

      testColors.forEach(([l, a, b]) => {
        const [l2, c, h] = labToLch(l, a, b);
        const [l3, a3, b3] = lchToLab(l2, c, h);
        expect(l3).toBeCloseTo(l, 5);
        expect(a3).toBeCloseTo(a, 5);
        expect(b3).toBeCloseTo(b, 5);
      });
    });

    test('should maintain accuracy through LCH -> Lab -> LCH', () => {
      const testColors = [
        [0, 0, 0],
        [100, 0, 0],
        [50, 50, 0],
        [50, 50, 90],
        [50, 50, 180],
        [50, 50, 270],
        [75, 30, 45],
        [25, 80, 220],
      ];

      testColors.forEach(([l, c, h]) => {
        const [l2, a, b] = lchToLab(l, c, h);
        const [l3, c3, h3] = labToLch(l2, a, b);
        expect(l3).toBeCloseTo(l, 5);
        expect(c3).toBeCloseTo(c, 5);
        expect(h3).toBeCloseTo(h, 5);
      });
    });

    test('should handle achromatic colors in roundtrip', () => {
      // For achromatic colors (c=0), hue is undefined
      const [l, a, b] = lchToLab(50, 0, 123); // Hue should be ignored
      expect(l).toBe(50);
      expect(a).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);

      const [l2, c, h] = labToLch(l, a, b);
      expect(l2).toBe(50);
      expect(c).toBeCloseTo(0, 5);
      expect(h).toBe(0); // Should be normalized to 0
    });
  });
});
