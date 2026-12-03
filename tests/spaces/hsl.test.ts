import { srgbToHsl, hslToSrgb } from '../../src/spaces/hsl';

describe('hsl', () => {
  describe('srgbToHsl', () => {
    test('should convert black to HSL', () => {
      const [h, s, l] = srgbToHsl(0, 0, 0);
      expect(h).toBe(0);
      expect(s).toBe(0);
      expect(l).toBe(0);
    });

    test('should convert white to HSL', () => {
      const [h, s, l] = srgbToHsl(1, 1, 1);
      expect(h).toBe(0);
      expect(s).toBe(0);
      expect(l).toBe(100);
    });

    test('should convert red to HSL', () => {
      const [h, s, l] = srgbToHsl(1, 0, 0);
      expect(h).toBeCloseTo(0, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(l).toBeCloseTo(50, 1);
    });

    test('should convert green to HSL', () => {
      const [h, s, l] = srgbToHsl(0, 1, 0);
      expect(h).toBeCloseTo(120, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(l).toBeCloseTo(50, 1);
    });

    test('should convert blue to HSL', () => {
      const [h, s, l] = srgbToHsl(0, 0, 1);
      expect(h).toBeCloseTo(240, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(l).toBeCloseTo(50, 1);
    });

    test('should convert cyan to HSL', () => {
      const [h, s, l] = srgbToHsl(0, 1, 1);
      expect(h).toBeCloseTo(180, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(l).toBeCloseTo(50, 1);
    });

    test('should convert magenta to HSL', () => {
      const [h, s, l] = srgbToHsl(1, 0, 1);
      expect(h).toBeCloseTo(300, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(l).toBeCloseTo(50, 1);
    });

    test('should convert yellow to HSL', () => {
      const [h, s, l] = srgbToHsl(1, 1, 0);
      expect(h).toBeCloseTo(60, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(l).toBeCloseTo(50, 1);
    });

    test('should convert gray to HSL', () => {
      const [h, s, l] = srgbToHsl(0.5, 0.5, 0.5);
      expect(h).toBe(0);
      expect(s).toBe(0);
      expect(l).toBeCloseTo(50, 1);
    });

    test('should convert mid-range color to HSL', () => {
      // Orange-ish color: rgb(255, 165, 0) = (1, 0.647, 0)
      const [h, s, l] = srgbToHsl(1, 0.647, 0);
      expect(h).toBeCloseTo(38.82, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(l).toBeCloseTo(50, 1);
    });
  });

  describe('hslToSrgb', () => {
    test('should convert HSL black to sRGB', () => {
      const [r, g, b] = hslToSrgb(0, 0, 0);
      expect(r).toBe(0);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    test('should convert HSL white to sRGB', () => {
      const [r, g, b] = hslToSrgb(0, 0, 100);
      expect(r).toBe(1);
      expect(g).toBe(1);
      expect(b).toBe(1);
    });

    test('should convert HSL red to sRGB', () => {
      const [r, g, b] = hslToSrgb(0, 100, 50);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HSL green to sRGB', () => {
      const [r, g, b] = hslToSrgb(120, 100, 50);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HSL blue to sRGB', () => {
      const [r, g, b] = hslToSrgb(240, 100, 50);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HSL cyan to sRGB', () => {
      const [r, g, b] = hslToSrgb(180, 100, 50);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HSL magenta to sRGB', () => {
      const [r, g, b] = hslToSrgb(300, 100, 50);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HSL yellow to sRGB', () => {
      const [r, g, b] = hslToSrgb(60, 100, 50);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HSL gray to sRGB', () => {
      const [r, g, b] = hslToSrgb(0, 0, 50);
      expect(r).toBeCloseTo(0.5, 5);
      expect(g).toBeCloseTo(0.5, 5);
      expect(b).toBeCloseTo(0.5, 5);
    });

    test('should handle hue > 360', () => {
      const [r, g, b] = hslToSrgb(480, 100, 50);
      // 480 degrees = 120 degrees (green)
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle negative hue', () => {
      const [r, g, b] = hslToSrgb(-60, 100, 50);
      // -60 degrees = 300 degrees (magenta)
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through sRGB -> HSL -> sRGB', () => {
      const testColors = [
        [0, 0, 0],
        [1, 1, 1],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0.5, 0.5, 0.5],
        [0.3, 0.6, 0.9],
        [0.8, 0.2, 0.4],
      ];

      testColors.forEach(([r, g, b]) => {
        const [h, s, l] = srgbToHsl(r, g, b);
        const [r2, g2, b2] = hslToSrgb(h, s, l);
        expect(r2).toBeCloseTo(r, 5);
        expect(g2).toBeCloseTo(g, 5);
        expect(b2).toBeCloseTo(b, 5);
      });
    });

    test('should maintain accuracy through HSL -> sRGB -> HSL', () => {
      const testColors = [
        [0, 100, 50],
        [120, 100, 50],
        [240, 100, 50],
        [180, 100, 50],
        [60, 50, 50],
        [270, 75, 25],
      ];

      testColors.forEach(([h, s, l]) => {
        const [r, g, b] = hslToSrgb(h, s, l);
        const [h2, s2, l2] = srgbToHsl(r, g, b);
        expect(h2).toBeCloseTo(h, 1);
        expect(s2).toBeCloseTo(s, 1);
        expect(l2).toBeCloseTo(l, 1);
      });
    });

    test('should handle achromatic colors', () => {
      // For grays, hue is undefined but we set it to 0
      const [r, g, b] = hslToSrgb(180, 0, 50); // Any hue with 0 saturation
      expect(r).toBeCloseTo(0.5, 5);
      expect(g).toBeCloseTo(0.5, 5);
      expect(b).toBeCloseTo(0.5, 5);

      const [h, s, l] = srgbToHsl(r, g, b);
      expect(h).toBe(0); // Hue should be 0 for achromatic
      expect(s).toBe(0);
      expect(l).toBeCloseTo(50, 1);
    });
  });
});
