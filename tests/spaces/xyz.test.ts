import { linearRgbToXyz, xyzToLinearRgb } from '../../src/spaces/xyz';

describe('xyz', () => {
  describe('linearRgbToXyz', () => {
    test('should convert black (0,0,0) to XYZ', () => {
      const [x, y, z] = linearRgbToXyz(0, 0, 0);
      expect(x).toBeCloseTo(0, 10);
      expect(y).toBeCloseTo(0, 10);
      expect(z).toBeCloseTo(0, 10);
    });

    test('should convert white (1,1,1) to D65 white point', () => {
      const [x, y, z] = linearRgbToXyz(1, 1, 1);
      expect(x).toBeCloseTo(0.95047, 3);
      expect(y).toBeCloseTo(1.0, 3);
      expect(z).toBeCloseTo(1.08906, 3);
    });

    test('should convert pure red', () => {
      const [x, y, z] = linearRgbToXyz(1, 0, 0);
      expect(x).toBeCloseTo(0.4124, 4);
      expect(y).toBeCloseTo(0.2126, 4);
      expect(z).toBeCloseTo(0.0193, 4);
    });

    test('should convert pure green', () => {
      const [x, y, z] = linearRgbToXyz(0, 1, 0);
      expect(x).toBeCloseTo(0.3576, 4);
      expect(y).toBeCloseTo(0.7152, 4);
      expect(z).toBeCloseTo(0.1192, 4);
    });

    test('should convert pure blue', () => {
      const [x, y, z] = linearRgbToXyz(0, 0, 1);
      expect(x).toBeCloseTo(0.1805, 4);
      expect(y).toBeCloseTo(0.0722, 4);
      expect(z).toBeCloseTo(0.9505, 4);
    });

    test('should convert mid-gray', () => {
      const [x, y, z] = linearRgbToXyz(0.5, 0.5, 0.5);
      expect(x).toBeCloseTo(0.47523, 3);
      expect(y).toBeCloseTo(0.5, 3);
      expect(z).toBeCloseTo(0.54453, 3);
    });
  });

  describe('xyzToLinearRgb', () => {
    test('should convert XYZ black to RGB black', () => {
      const [r, g, b] = xyzToLinearRgb(0, 0, 0);
      expect(r).toBeCloseTo(0, 10);
      expect(g).toBeCloseTo(0, 10);
      expect(b).toBeCloseTo(0, 10);
    });

    test('should convert D65 white point to RGB white', () => {
      const [r, g, b] = xyzToLinearRgb(0.95047, 1.0, 1.08883);
      expect(r).toBeCloseTo(1.0, 3);
      expect(g).toBeCloseTo(1.0, 3);
      expect(b).toBeCloseTo(1.0, 3);
    });

    test('should convert XYZ for red back to RGB red', () => {
      const [r, g, b] = xyzToLinearRgb(0.4124, 0.2126, 0.0193);
      expect(r).toBeCloseTo(1.0, 3);
      expect(g).toBeCloseTo(0, 3);
      expect(b).toBeCloseTo(0, 3);
    });

    test('should convert XYZ for green back to RGB green', () => {
      const [r, g, b] = xyzToLinearRgb(0.3576, 0.7152, 0.1192);
      expect(r).toBeCloseTo(0, 3);
      expect(g).toBeCloseTo(1.0, 3);
      expect(b).toBeCloseTo(0, 3);
    });

    test('should convert XYZ for blue back to RGB blue', () => {
      const [r, g, b] = xyzToLinearRgb(0.1805, 0.0722, 0.9505);
      expect(r).toBeCloseTo(0, 3);
      expect(g).toBeCloseTo(0, 3);
      expect(b).toBeCloseTo(1.0, 3);
    });
  });

  describe('roundtrip conversions', () => {
    test('should maintain RGB values through XYZ and back', () => {
      const testColors = [
        [0, 0, 0],
        [1, 1, 1],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0.5, 0.5, 0.5],
        [0.3, 0.6, 0.9],
        [0.8, 0.2, 0.4],
        [0.1, 0.8, 0.3],
      ];

      testColors.forEach(([r, g, b]) => {
        const [x, y, z] = linearRgbToXyz(r, g, b);
        const [r2, g2, b2] = xyzToLinearRgb(x, y, z);

        expect(r2).toBeCloseTo(r, 8);
        expect(g2).toBeCloseTo(g, 8);
        expect(b2).toBeCloseTo(b, 8);
      });
    });

    test('should maintain XYZ values through RGB and back (within gamut)', () => {
      // Use XYZ values that correspond to in-gamut RGB colors
      const testXyzColors = [
        [0, 0, 0],
        [0.95047, 1.0, 1.08883], // D65 white
        [0.47523, 0.5, 0.54442], // mid-gray
        [0.4124, 0.2126, 0.0193], // red
        [0.3576, 0.7152, 0.1192], // green
        [0.1805, 0.0722, 0.9505], // blue
      ];

      testXyzColors.forEach(([x, y, z]) => {
        const [r, g, b] = xyzToLinearRgb(x, y, z);
        const [x2, y2, z2] = linearRgbToXyz(r, g, b);

        expect(x2).toBeCloseTo(x, 8);
        expect(y2).toBeCloseTo(y, 8);
        expect(z2).toBeCloseTo(z, 8);
      });
    });

    test('should handle multiple conversions without drift', () => {
      let [r, g, b] = [0.3, 0.6, 0.9];

      // Convert back and forth 10 times
      for (let i = 0; i < 10; i++) {
        const [x, y, z] = linearRgbToXyz(r, g, b);
        [r, g, b] = xyzToLinearRgb(x, y, z);
      }

      expect(r).toBeCloseTo(0.3, 7);
      expect(g).toBeCloseTo(0.6, 7);
      expect(b).toBeCloseTo(0.9, 7);
    });
  });

  describe('reference values', () => {
    test('should match known conversion values', () => {
      // Test case: sRGB(128, 128, 128) = linear(0.21586, 0.21586, 0.21586)
      // -> XYZ ≈ (0.205, 0.216, 0.235)
      const gray = 128 / 255; // 0.5019...
      // First convert to linear: ((0.5019 + 0.055) / 1.055)^2.4 ≈ 0.21586
      const linear = Math.pow((gray + 0.055) / 1.055, 2.4);
      const [x, y, z] = linearRgbToXyz(linear, linear, linear);

      expect(x).toBeCloseTo(0.205, 2);
      expect(y).toBeCloseTo(0.216, 2);
      expect(z).toBeCloseTo(0.235, 2);
    });
  });
});
