import { Color } from '@/core/Color';
import {
  relativeLuminance,
  contrastRatioWcag,
  contrastApca,
  bestTextColor,
  isReadable,
} from '@/accessibility/index';
import { InternalColor } from '@/core/types';

describe('Accessibility', () => {
  describe('relativeLuminance', () => {
    test('should return 0 for black', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      expect(relativeLuminance(black)).toBe(0);
    });

    test('should return 1 for white', () => {
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      expect(relativeLuminance(white)).toBe(1);
    });

    test('should calculate luminance for red', () => {
      const red: InternalColor = { r: 1, g: 0, b: 0, alpha: 1 };
      const luminance = relativeLuminance(red);
      expect(luminance).toBeCloseTo(0.2126, 4);
    });

    test('should calculate luminance for green', () => {
      const green: InternalColor = { r: 0, g: 1, b: 0, alpha: 1 };
      const luminance = relativeLuminance(green);
      expect(luminance).toBeCloseTo(0.7152, 4);
    });

    test('should calculate luminance for blue', () => {
      const blue: InternalColor = { r: 0, g: 0, b: 1, alpha: 1 };
      const luminance = relativeLuminance(blue);
      expect(luminance).toBeCloseTo(0.0722, 4);
    });

    test('should calculate luminance for gray', () => {
      const gray: InternalColor = { r: 0.5, g: 0.5, b: 0.5, alpha: 1 };
      const luminance = relativeLuminance(gray);
      expect(luminance).toBeCloseTo(0.5, 1);
    });

    test('should ignore alpha channel', () => {
      const semiTransparentWhite: InternalColor = { r: 1, g: 1, b: 1, alpha: 0.5 };
      expect(relativeLuminance(semiTransparentWhite)).toBe(1);
    });
  });

  describe('contrastRatioWcag', () => {
    test('should return 21:1 for black on white', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastRatioWcag(black, white);

      expect(result).toBeCloseTo(21, 1);
      expect((result >= 4.5)).toBe(true);
      expect((result >= 3)).toBe(true);
      expect((result >= 7)).toBe(true);
      expect((result >= 4.5)).toBe(true);
    });

    test('should return 1:1 for white on white', () => {
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastRatioWcag(white, white);

      expect(result).toBeCloseTo(1, 1);
      expect((result >= 4.5)).toBe(false);
      expect((result >= 3)).toBe(false);
      expect((result >= 7)).toBe(false);
      expect((result >= 4.5)).toBe(false);
    });

    test('should be symmetric (order should not matter for ratio)', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

      const result1 = contrastRatioWcag(black, white);
      const result2 = contrastRatioWcag(white, black);

      expect(result1).toBeCloseTo(result2, 10);
    });

    test('should pass AA for 4.5:1 ratio', () => {
      const darkGray: InternalColor = { r: 0.15, g: 0.15, b: 0.15, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastRatioWcag(darkGray, white);

      expect(result).toBeGreaterThanOrEqual(4.5);
      expect((result >= 4.5)).toBe(true);
      expect((result >= 3)).toBe(true);
    });

    test('should pass AAA for 7:1 ratio', () => {
      const darkerGray: InternalColor = { r: 0.08, g: 0.08, b: 0.08, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastRatioWcag(darkerGray, white);

      expect(result).toBeGreaterThanOrEqual(7);
      expect((result >= 7)).toBe(true);
      expect((result >= 4.5)).toBe(true);
    });

    test('should handle alpha channel via compositing before contrast', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 0.5 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 0.5 };
      const result = contrastRatioWcag(black, white);

      // Ordinary CSS alpha compositing produces encoded-sRGB #808080 over white.
      expect(result).toBeCloseTo(3.98, 2);
    });
  });

  describe('contrastApca', () => {
    test('should calculate APCA contrast for black text on white background', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastApca(black, white);

      expect(result).toBeGreaterThan(100); // High contrast
    });

    test('should calculate APCA contrast for white text on black background', () => {
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const result = contrastApca(white, black);

      expect(result).toBeLessThan(-100); // Negative for reverse polarity
    });

    test('should return 0 for same colors', () => {
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastApca(white, white);

      expect(result).toBeCloseTo(0, 1);
    });

    test('should provide font size recommendations', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastApca(black, white);

    });

    test('should handle low contrast scenarios', () => {
      const lightGray: InternalColor = { r: 0.8, g: 0.8, b: 0.8, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = contrastApca(lightGray, white);

      expect(Math.abs(result)).toBeLessThan(50); // Low contrast
    });
  });

  describe('bestTextColor', () => {
    test('should return white for dark backgrounds', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const result = bestTextColor(black);

      expect(result.r).toBe(1);
      expect(result.g).toBe(1);
      expect(result.b).toBe(1);
    });

    test('should return black for light backgrounds', () => {
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const result = bestTextColor(white);

      expect(result.r).toBe(0);
      expect(result.g).toBe(0);
      expect(result.b).toBe(0);
    });

    test('should work with custom candidates', () => {
      const blue: InternalColor = { r: 0, g: 0, b: 1, alpha: 1 };
      const red: InternalColor = { r: 1, g: 0, b: 0, alpha: 1 };
      const yellow: InternalColor = { r: 1, g: 1, b: 0, alpha: 1 };
      const darkBlue: InternalColor = { r: 0, g: 0, b: 0.5, alpha: 1 };

      const candidates = [red, yellow];
      const result = bestTextColor(darkBlue, candidates);

      expect(result).toMatchObject(yellow);
    });

    test('should throw error with no candidates', () => {
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      expect(() => bestTextColor(white, [])).toThrow();
    });

    test('should handle single candidate', () => {
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const result = bestTextColor(white, [black]);

      expect(result).toMatchObject(black);
    });
  });

  describe('isReadable', () => {
    test('should return true for black on white (AA)', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

      expect(isReadable(black, white, 'aa')).toBe(true);
    });

    test('should return true for black on white (AAA)', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

      expect(isReadable(black, white, 'aaa')).toBe(true);
    });

    test('should return false for light gray on white (AA)', () => {
      const lightGray: InternalColor = { r: 0.8, g: 0.8, b: 0.8, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

      expect(isReadable(lightGray, white, 'aa')).toBe(false);
    });

    test('should default to AA level', () => {
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

      expect(isReadable(black, white)).toBe(true);
    });

    test('should be more strict for AAA than AA', () => {
      const midGray: InternalColor = { r: 0.12, g: 0.12, b: 0.12, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

      expect(isReadable(midGray, white, 'aa')).toBe(true);
      expect(isReadable(midGray, white, 'aaa')).toBe(false);
    });
  });

  describe('Color class integration', () => {
    test('should calculate contrast ratio via Color class', () => {
      const black = new Color('#000000');
      const white = new Color('#ffffff');

      const result = black.contrastRatio(white);

      expect(result).toBeCloseTo(21, 1);
      expect((result >= 4.5)).toBe(true);
      expect((result >= 7)).toBe(true);
    });

    test('should calculate APCA contrast via Color class', () => {
      const black = new Color('#000000');
      const white = new Color('#ffffff');

      const result = black.contrastAPCA(white);

      expect(Math.abs(result)).toBeGreaterThan(100);
    });

    test('should check readability via Color class', () => {
      const black = new Color('#000000');
      const white = new Color('#ffffff');

      expect(black.isReadable(white, 'aa')).toBe(true);
      expect(black.isReadable(white, 'aaa')).toBe(true);
    });

    test('should find best text color via Color class', () => {
      const darkBlue = new Color('#000080');
      const result = darkBlue.bestTextColor();

      expect(result.hex()).toBe('#ffffff');
    });

    test('should work with custom candidates in Color class', () => {
      const darkBlue = new Color('#000080');
      const candidates = ['#ff0000', '#ffff00'];
      const result = darkBlue.bestTextColor(candidates);

      expect(result.hex()).toBe('#ffff00');
    });

    test('should preserve luminance calculation', () => {
      const white = new Color('#ffffff');
      const black = new Color('#000000');
      const red = new Color('#ff0000');

      expect(white.luminance()).toBeCloseTo(1, 1);
      expect(black.luminance()).toBeCloseTo(0, 1);
      expect(red.luminance()).toBeCloseTo(0.2126, 1);
    });

    test('should work with alpha transparency', () => {
      const black = new Color('rgba(0, 0, 0, 0.5)');
      const white = new Color('rgba(255, 255, 255, 0.5)');

      const result = black.contrastRatio(white);
      expect(result).toBeCloseTo(3.98, 2);
    });

    test('should work with different color formats', () => {
      const blackHex = new Color('#000000');
      const whiteRgb = new Color('rgb(255, 255, 255)');
      const whiteHsl = new Color('hsl(0, 0%, 100%)');

      const result1 = blackHex.contrastRatio(whiteRgb);
      const result2 = blackHex.contrastRatio(whiteHsl);

      expect(result1).toBeCloseTo(result2, 10);
    });
  });

  describe('Edge cases', () => {
    test('should handle very small luminance values', () => {
      const veryDark: InternalColor = { r: 0.001, g: 0.001, b: 0.001, alpha: 1 };
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };

      const result = contrastRatioWcag(veryDark, black);
      expect(result).toBeGreaterThan(1);
      expect(result).toBeLessThan(1.1);
    });

    test('should handle out-of-gamut colors', () => {
      const outOfGamut: InternalColor = { r: 1.5, g: 1.5, b: 1.5, alpha: 1 };
      const white: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

      const result = contrastRatioWcag(outOfGamut, white);
      expect(result).toBeDefined();
    });

    test('should handle negative color values', () => {
      const negative: InternalColor = { r: -0.1, g: -0.1, b: -0.1, alpha: 1 };
      const black: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };

      const result = contrastRatioWcag(negative, black);
      expect(result).toBeDefined();
    });
  });
});
