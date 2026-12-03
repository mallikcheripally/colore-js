import { srgbToHwb, hwbToSrgb } from '../../src/spaces/hwb';

describe('hwb', () => {
  describe('srgbToHwb', () => {
    test('should convert black to HWB', () => {
      const [h, w, b] = srgbToHwb(0, 0, 0);
      expect(h).toBe(0);
      expect(w).toBe(0);
      expect(b).toBe(100);
    });

    test('should convert white to HWB', () => {
      const [h, w, b] = srgbToHwb(1, 1, 1);
      expect(h).toBe(0);
      expect(w).toBe(100);
      expect(b).toBe(0);
    });

    test('should convert red to HWB', () => {
      const [h, w, b] = srgbToHwb(1, 0, 0);
      expect(h).toBeCloseTo(0, 1);
      expect(w).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert green to HWB', () => {
      const [h, w, b] = srgbToHwb(0, 1, 0);
      expect(h).toBeCloseTo(120, 1);
      expect(w).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert blue to HWB', () => {
      const [h, w, b] = srgbToHwb(0, 0, 1);
      expect(h).toBeCloseTo(240, 1);
      expect(w).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert cyan to HWB', () => {
      const [h, w, b] = srgbToHwb(0, 1, 1);
      expect(h).toBeCloseTo(180, 1);
      expect(w).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert magenta to HWB', () => {
      const [h, w, b] = srgbToHwb(1, 0, 1);
      expect(h).toBeCloseTo(300, 1);
      expect(w).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert yellow to HWB', () => {
      const [h, w, b] = srgbToHwb(1, 1, 0);
      expect(h).toBeCloseTo(60, 1);
      expect(w).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert gray to HWB', () => {
      const [h, w, b] = srgbToHwb(0.5, 0.5, 0.5);
      expect(h).toBe(0);
      expect(w).toBeCloseTo(50, 1);
      expect(b).toBeCloseTo(50, 1);
    });

    test('should convert mid-range color to HWB', () => {
      // Light blue: rgb(173, 216, 230) = (0.678, 0.847, 0.902)
      const [h, w, b] = srgbToHwb(0.678, 0.847, 0.902);
      expect(h).toBeCloseTo(195, 0);
      expect(w).toBeCloseTo(67.8, 1);
      expect(b).toBeCloseTo(9.8, 1);
    });

    test('should convert pink to HWB', () => {
      // Pink: rgb(255, 192, 203) = (1, 0.753, 0.796)
      const [h, w, b] = srgbToHwb(1, 0.753, 0.796);
      expect(h).toBeCloseTo(349.5, 0);
      expect(w).toBeCloseTo(75.3, 1);
      expect(b).toBeCloseTo(0, 1);
    });
  });

  describe('hwbToSrgb', () => {
    test('should convert HWB black to sRGB', () => {
      const [r, g, b] = hwbToSrgb(0, 0, 100);
      expect(r).toBe(0);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    test('should convert HWB white to sRGB', () => {
      const [r, g, b] = hwbToSrgb(0, 100, 0);
      expect(r).toBe(1);
      expect(g).toBe(1);
      expect(b).toBe(1);
    });

    test('should convert HWB red to sRGB', () => {
      const [r, g, b] = hwbToSrgb(0, 0, 0);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HWB green to sRGB', () => {
      const [r, g, b] = hwbToSrgb(120, 0, 0);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HWB blue to sRGB', () => {
      const [r, g, b] = hwbToSrgb(240, 0, 0);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HWB cyan to sRGB', () => {
      const [r, g, b] = hwbToSrgb(180, 0, 0);
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HWB magenta to sRGB', () => {
      const [r, g, b] = hwbToSrgb(300, 0, 0);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert HWB yellow to sRGB', () => {
      const [r, g, b] = hwbToSrgb(60, 0, 0);
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should convert HWB gray to sRGB', () => {
      const [r, g, b] = hwbToSrgb(0, 50, 50);
      expect(r).toBeCloseTo(0.5, 5);
      expect(g).toBeCloseTo(0.5, 5);
      expect(b).toBeCloseTo(0.5, 5);
    });

    test('should handle W + B >= 100', () => {
      // When W + B >= 100, result is a gray
      const [r, g, b] = hwbToSrgb(120, 60, 60);
      const gray = 0.6 / 1.2; // W / (W + B)
      expect(r).toBeCloseTo(gray, 5);
      expect(g).toBeCloseTo(gray, 5);
      expect(b).toBeCloseTo(gray, 5);
    });

    test('should handle hue > 360', () => {
      const [r, g, b] = hwbToSrgb(480, 0, 0);
      // 480 degrees = 120 degrees (green)
      expect(r).toBeCloseTo(0, 5);
      expect(g).toBeCloseTo(1, 5);
      expect(b).toBeCloseTo(0, 5);
    });

    test('should handle negative hue', () => {
      const [r, g, b] = hwbToSrgb(-60, 0, 0);
      // -60 degrees = 300 degrees (magenta)
      expect(r).toBeCloseTo(1, 5);
      expect(g).toBeCloseTo(0, 5);
      expect(b).toBeCloseTo(1, 5);
    });

    test('should convert desaturated color', () => {
      const [r, g, b] = hwbToSrgb(120, 20, 30);
      // Green with 20% white and 30% black
      expect(r).toBeCloseTo(0.2, 5);
      expect(g).toBeCloseTo(0.7, 5);
      expect(b).toBeCloseTo(0.2, 5);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through sRGB -> HWB -> sRGB', () => {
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
        const [h, w, bk] = srgbToHwb(r, g, b);
        const [r2, g2, b2] = hwbToSrgb(h, w, bk);
        expect(r2).toBeCloseTo(r, 5);
        expect(g2).toBeCloseTo(g, 5);
        expect(b2).toBeCloseTo(b, 5);
      });
    });

    test('should maintain accuracy through HWB -> sRGB -> HWB', () => {
      const testColors = [
        [0, 0, 0],
        [120, 0, 0],
        [240, 0, 0],
        [180, 0, 0],
        [60, 20, 30],
        [270, 10, 10],
      ];

      testColors.forEach(([h, w, bk]) => {
        const [r, g, b] = hwbToSrgb(h, w, bk);
        const [h2, w2, bk2] = srgbToHwb(r, g, b);
        expect(h2).toBeCloseTo(h, 1);
        expect(w2).toBeCloseTo(w, 1);
        expect(bk2).toBeCloseTo(bk, 1);
      });
    });

    test('should handle achromatic colors', () => {
      // For grays, hue is undefined but we set it to 0
      const [r, g, b] = hwbToSrgb(180, 50, 50); // Any hue with W+B=100
      expect(r).toBeCloseTo(0.5, 5);
      expect(g).toBeCloseTo(0.5, 5);
      expect(b).toBeCloseTo(0.5, 5);

      const [h, w, bk] = srgbToHwb(r, g, b);
      expect(h).toBe(0); // Hue should be 0 for achromatic
      expect(w).toBeCloseTo(50, 1);
      expect(bk).toBeCloseTo(50, 1);
    });
  });
});
