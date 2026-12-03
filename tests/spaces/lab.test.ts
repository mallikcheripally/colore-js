import { xyzToLab, labToXyz } from '../../src/spaces/lab';
import { D65_WHITE_POINT } from '../../src/core/constants';

describe('lab', () => {
  describe('xyzToLab', () => {
    test('should convert XYZ black to Lab', () => {
      const [l, a, b] = xyzToLab(0, 0, 0);
      expect(l).toBeCloseTo(0, 1);
      expect(a).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert XYZ white (D65) to Lab', () => {
      const [l, a, b] = xyzToLab(D65_WHITE_POINT.X, D65_WHITE_POINT.Y, D65_WHITE_POINT.Z);
      expect(l).toBeCloseTo(100, 1);
      expect(a).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should convert XYZ red to Lab', () => {
      // Red in XYZ (from linear sRGB [1, 0, 0])
      const [l, a, b] = xyzToLab(0.4123907992659595, 0.21263900587151027, 0.01933081871559182);
      expect(l).toBeCloseTo(54.29, 1);
      expect(a).toBeCloseTo(80.80, 1);
      expect(b).toBeCloseTo(69.89, 1);
    });

    test('should convert XYZ green to Lab', () => {
      // Green in XYZ (from linear sRGB [0, 1, 0])
      const [l, a, b] = xyzToLab(0.357584339383878, 0.715168678767756, 0.11919477979462598);
      expect(l).toBeCloseTo(87.82, 1);
      expect(a).toBeCloseTo(-79.29, 1);
      expect(b).toBeCloseTo(80.99, 1);
    });

    test('should convert XYZ blue to Lab', () => {
      // Blue in XYZ (from linear sRGB [0, 0, 1])
      const [l, a, b] = xyzToLab(0.1804807884018343, 0.07219231536073371, 0.9505321522496607);
      expect(l).toBeCloseTo(29.57, 1);
      expect(a).toBeCloseTo(68.29, 1);
      expect(b).toBeCloseTo(-112.03, 1);
    });

    test('should convert XYZ gray to Lab', () => {
      // Mid-gray in XYZ
      const grayXYZ = D65_WHITE_POINT.Y * 0.5;
      const [l, a, b] = xyzToLab(
        D65_WHITE_POINT.X * 0.5,
        grayXYZ,
        D65_WHITE_POINT.Z * 0.5
      );
      expect(l).toBeCloseTo(76.07, 1);
      expect(a).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });

    test('should handle very small values (near-black)', () => {
      const [l, a, b] = xyzToLab(0.001, 0.001, 0.001);
      expect(l).toBeCloseTo(0.90, 1);
      // For very small equal values, a and b can be slightly non-zero due to precision
      expect(Math.abs(a)).toBeLessThan(1);
      expect(Math.abs(b)).toBeLessThan(1);
    });
  });

  describe('labToXyz', () => {
    test('should convert Lab black to XYZ', () => {
      const [x, y, z] = labToXyz(0, 0, 0);
      expect(x).toBeCloseTo(0, 5);
      expect(y).toBeCloseTo(0, 5);
      expect(z).toBeCloseTo(0, 5);
    });

    test('should convert Lab white to XYZ (D65)', () => {
      const [x, y, z] = labToXyz(100, 0, 0);
      expect(x).toBeCloseTo(D65_WHITE_POINT.X, 3);
      expect(y).toBeCloseTo(D65_WHITE_POINT.Y, 3);
      expect(z).toBeCloseTo(D65_WHITE_POINT.Z, 3);
    });

    test('should convert Lab red to XYZ', () => {
      const [x, y, z] = labToXyz(54.29054, 80.80492, 69.89099);
      expect(x).toBeCloseTo(0.4124, 3);
      expect(y).toBeCloseTo(0.2126, 3);
      expect(z).toBeCloseTo(0.0193, 3);
    });

    test('should convert Lab green to XYZ', () => {
      const [x, y, z] = labToXyz(87.81854, -79.28728, 80.99026);
      expect(x).toBeCloseTo(0.3576, 3);
      expect(y).toBeCloseTo(0.7152, 3);
      expect(z).toBeCloseTo(0.1192, 3);
    });

    test('should convert Lab blue to XYZ', () => {
      const [x, y, z] = labToXyz(29.56830, 68.28737, -112.02937);
      expect(x).toBeCloseTo(0.1805, 3);
      expect(y).toBeCloseTo(0.0722, 3);
      expect(z).toBeCloseTo(0.9505, 3);
    });

    test('should convert Lab gray to XYZ', () => {
      const [x, y, z] = labToXyz(76.07, 0, 0);
      expect(x).toBeCloseTo(D65_WHITE_POINT.X * 0.5, 2);
      expect(y).toBeCloseTo(D65_WHITE_POINT.Y * 0.5, 2);
      expect(z).toBeCloseTo(D65_WHITE_POINT.Z * 0.5, 2);
    });
  });

  describe('roundtrip conversion', () => {
    test('should maintain accuracy through XYZ -> Lab -> XYZ', () => {
      const testColors = [
        [0, 0, 0],
        [D65_WHITE_POINT.X, D65_WHITE_POINT.Y, D65_WHITE_POINT.Z],
        [0.4124, 0.2126, 0.0193], // red
        [0.3576, 0.7152, 0.1192], // green
        [0.1805, 0.0722, 0.9505], // blue
        [0.5, 0.5, 0.5],
      ];

      testColors.forEach(([x, y, z]) => {
        const [l, a, b] = xyzToLab(x, y, z);
        const [x2, y2, z2] = labToXyz(l, a, b);
        expect(x2).toBeCloseTo(x, 4);
        expect(y2).toBeCloseTo(y, 4);
        expect(z2).toBeCloseTo(z, 4);
      });
    });

    test('should maintain accuracy through Lab -> XYZ -> Lab', () => {
      const testColors = [
        [0, 0, 0],
        [100, 0, 0],
        [54.29054, 80.80492, 69.89099], // CSS D50 red
        [87.81854, -79.28728, 80.99026], // CSS D50 green
        [29.56830, 68.28737, -112.02937], // CSS D50 blue
        [50, 25, -50],
        [75, -10, 40],
      ];

      testColors.forEach(([l, a, b]) => {
        const [x, y, z] = labToXyz(l, a, b);
        const [l2, a2, b2] = xyzToLab(x, y, z);
        expect(l2).toBeCloseTo(l, 2);
        expect(a2).toBeCloseTo(a, 2);
        expect(b2).toBeCloseTo(b, 2);
      });
    });

    test('should handle achromatic colors (grays)', () => {
      // Achromatic colors have a=0, b=0
      const grayLValues = [0, 25, 50, 75, 100];

      grayLValues.forEach((l) => {
        const [x, y, z] = labToXyz(l, 0, 0);
        const [l2, a2, b2] = xyzToLab(x, y, z);
        expect(l2).toBeCloseTo(l, 2);
        expect(a2).toBeCloseTo(0, 2);
        expect(b2).toBeCloseTo(0, 2);
      });
    });

    test('should maintain accuracy for edge cases near threshold', () => {
      // Test values near the Lab threshold (epsilon)
      const [x, y, z] = labToXyz(8, 0, 0); // Just above threshold
      const [l, a, b] = xyzToLab(x, y, z);
      expect(l).toBeCloseTo(8, 1);
      expect(a).toBeCloseTo(0, 1);
      expect(b).toBeCloseTo(0, 1);
    });
  });
});
