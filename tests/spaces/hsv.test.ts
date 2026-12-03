import { srgbToHsv, hsvToSrgb } from '../../src/spaces/hsv';

describe('hsv', () => {
  describe('srgbToHsv', () => {
    test('should convert black to HSV', () => {
      const [h, s, v] = srgbToHsv(0, 0, 0);
      expect(h).toBe(0);
      expect(s).toBe(0);
      expect(v).toBe(0);
    });

    test('should convert white to HSV', () => {
      const [h, s, v] = srgbToHsv(1, 1, 1);
      expect(h).toBe(0);
      expect(s).toBe(0);
      expect(v).toBe(100);
    });

    test('should convert red to HSV', () => {
      const [h, s, v] = srgbToHsv(1, 0, 0);
      expect(h).toBeCloseTo(0, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(v).toBeCloseTo(100, 1);
    });

    test('should convert green to HSV', () => {
      const [h, s, v] = srgbToHsv(0, 1, 0);
      expect(h).toBeCloseTo(120, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(v).toBeCloseTo(100, 1);
    });

    test('should convert blue to HSV', () => {
      const [h, s, v] = srgbToHsv(0, 0, 1);
      expect(h).toBeCloseTo(240, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(v).toBeCloseTo(100, 1);
    });

    test('should convert cyan to HSV', () => {
      const [h, s, v] = srgbToHsv(0, 1, 1);
      expect(h).toBeCloseTo(180, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(v).toBeCloseTo(100, 1);
    });

    test('should convert magenta to HSV', () => {
      const [h, s, v] = srgbToHsv(1, 0, 1);
      expect(h).toBeCloseTo(300, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(v).toBeCloseTo(100, 1);
    });

    test('should convert yellow to HSV', () => {
      const [h, s, v] = srgbToHsv(1, 1, 0);
      expect(h).toBeCloseTo(60, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(v).toBeCloseTo(100, 1);
    });

    test('should convert gray to HSV', () => {
      const [h, s, v] = srgbToHsv(0.5, 0.5, 0.5);
      expect(h).toBe(0);
      expect(s).toBe(0);
      expect(v).toBeCloseTo(50, 1);
    });

    test('should convert mid-range color to HSV', () => {
      // Orange-ish color: rgb(255, 165, 0) = (1, 0.647, 0)
      const [h, s, v] = srgbToHsv(1, 0.647, 0);
      expect(h).toBeCloseTo(38.82, 1);
      expect(s).toBeCloseTo(100, 1);
      expect(v).toBeCloseTo(100, 1);
    });

    test('should convert desaturated color to HSV', () => {
      // Light pink-ish: rgb(255, 192, 203) = (1, 0.753, 0.796)
      const [h, s, v] = srgbToHsv(1, 0.753, 0.796);
      expect(h).toBeCloseTo(349.5, 0);
      expect(s).toBeCloseTo(24.7, 0);
      expect(v).toBeCloseTo(100, 1);
    });
  });

  describe('hsvToSrgb', () => {
    test('should convert HSV black to sRGB', () => {
      const [r, g, b] = hsvToSrgb(0, 0, 0);
      expect(r).toBe(0);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    test('should convert HSV white to sRGB', () => {
      const [r, g, b] = hsvToSrgb(0, 0, 100);
      expect(r).toBe(1);
      expect(g).toBe(1);
      expect(b).toBe(1);
    });

    test('should convert HSV red to sRGB', () => {
      const [r, g, b] = hsvToSrgb(0, 100, 100);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HSV green to sRGB', () => {
      const [r, g, b] = hsvToSrgb(120, 100, 100);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HSV blue to sRGB', () => {
      const [r, g, b] = hsvToSrgb(240, 100, 100);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HSV cyan to sRGB', () => {
      const [r, g, b] = hsvToSrgb(180, 100, 100);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HSV magenta to sRGB', () => {
      const [r, g, b] = hsvToSrgb(300, 100, 100);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HSV yellow to sRGB', () => {
      const [r, g, b] = hsvToSrgb(60, 100, 100);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HSV gray to sRGB', () => {
      const [r, g, b] = hsvToSrgb(0, 0, 50);
      expect(r).toBeCloseTo(0.5, 5);
      expect(g).toBeCloseTo(0.5, 5);
      expect(b).toBeCloseTo(0.5, 5);
    });

    test('should handle hue > 360', () => {
      const [r, g, b] = hsvToSrgb(480, 100, 100);
      // 480 degrees = 120 degrees (green)
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle negative hue', () => {
      const [r, g, b] = hsvToSrgb(-60, 100, 100);
      // -60 degrees = 300 degrees (magenta)
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through sRGB -> HSV -> sRGB', () => {
      const testColors = [
        [0, 0, 0],
        [1, 1, 1],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0.5, 0.5, 0.5],
        [0.3, 0.6, 0.9],
        [0.8, 0.2, 0.4],
        [1, 0.647, 0],
      ];

      testColors.forEach(([r, g, b]) => {
        const [h, s, v] = srgbToHsv(r, g, b);
        const [r2, g2, b2] = hsvToSrgb(h, s, v);
        expect(r2).toBeCloseTo(r, 5);
        expect(g2).toBeCloseTo(g, 5);
        expect(b2).toBeCloseTo(b, 5);
      });
    });

    test('should maintain accuracy through HSV -> sRGB -> HSV', () => {
      const testColors = [
        [0, 100, 100],
        [120, 100, 100],
        [240, 100, 100],
        [180, 100, 100],
        [60, 50, 50],
        [270, 75, 25],
        [30, 20, 80],
      ];

      testColors.forEach(([h, s, v]) => {
        const [r, g, b] = hsvToSrgb(h, s, v);
        const [h2, s2, v2] = srgbToHsv(r, g, b);
        expect(h2).toBeCloseTo(h, 1);
        expect(s2).toBeCloseTo(s, 1);
        expect(v2).toBeCloseTo(v, 1);
      });
    });

    test('should handle achromatic colors', () => {
      // For grays, hue is undefined but we set it to 0
      const [r, g, b] = hsvToSrgb(180, 0, 50); // Any hue with 0 saturation
      expect(r).toBeCloseTo(0.5, 5);
      expect(g).toBeCloseTo(0.5, 5);
      expect(b).toBeCloseTo(0.5, 5);

      const [h, s, v] = srgbToHsv(r, g, b);
      expect(h).toBe(0); // Hue should be 0 for achromatic
      expect(s).toBe(0);
      expect(v).toBeCloseTo(50, 1);
    });
  });
});
