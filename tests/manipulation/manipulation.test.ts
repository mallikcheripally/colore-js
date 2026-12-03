import { Color } from '../../src/core/Color';

describe('Color manipulation', () => {
  describe('lighten', () => {
    test('should lighten a color', () => {
      const color = new Color('#808080'); // mid gray
      const lightened = color.lighten(20);
      expect(lightened).not.toBe(color);
      expect(lightened.isLight()).toBe(true);
    });

    test('should handle 0% lighten (no change)', () => {
      const color = new Color('red');
      const result = color.lighten(0);
      expect(result.hex()).toBe(color.hex());
    });

    test('should handle 100% lighten (approach white)', () => {
      const color = new Color('blue');
      const result = color.lighten(100);
      expect(result.luminance()).toBeGreaterThan(color.luminance());
    });

    test('should throw error for invalid amount', () => {
      const color = new Color('red');
      expect(() => color.lighten(-10)).toThrow();
      expect(() => color.lighten(150)).toThrow();
    });
  });

  describe('darken', () => {
    test('should darken a color', () => {
      const color = new Color('#808080'); // mid gray
      const darkened = color.darken(20);
      expect(darkened).not.toBe(color);
      expect(darkened.isDark()).toBe(true);
    });

    test('should handle 0% darken (no change)', () => {
      const color = new Color('red');
      const result = color.darken(0);
      expect(result.hex()).toBe(color.hex());
    });

    test('should handle 100% darken (approach black)', () => {
      const color = new Color('yellow');
      const result = color.darken(100);
      expect(result.luminance()).toBeLessThan(color.luminance());
    });

    test('should throw error for invalid amount', () => {
      const color = new Color('red');
      expect(() => color.darken(-10)).toThrow();
      expect(() => color.darken(150)).toThrow();
    });
  });

  describe('saturate', () => {
    test('should saturate a color', () => {
      const color = new Color('hsl(0, 50%, 50%)');
      const saturated = color.saturate(20);
      expect(saturated).not.toBe(color);
      const hsl = saturated.toHsl();
      expect(hsl.s).toBeGreaterThan(50);
    });

    test('should handle 0% saturate', () => {
      const color = new Color('red');
      const result = color.saturate(0);
      expect(result.hex()).toBe(color.hex());
    });

    test('should throw error for invalid amount', () => {
      const color = new Color('red');
      expect(() => color.saturate(-10)).toThrow();
      expect(() => color.saturate(150)).toThrow();
    });
  });

  describe('desaturate', () => {
    test('should desaturate a color', () => {
      const color = new Color('hsl(0, 100%, 50%)');
      const desaturated = color.desaturate(50);
      expect(desaturated).not.toBe(color);
      const hsl = desaturated.toHsl();
      expect(hsl.s).toBeLessThan(100);
    });

    test('should handle 0% desaturate', () => {
      const color = new Color('red');
      const result = color.desaturate(0);
      expect(result.hex()).toBe(color.hex());
    });

    test('should handle 100% desaturate (grayscale)', () => {
      const color = new Color('red');
      const result = color.desaturate(100);
      const hsl = result.toHsl();
      expect(hsl.s).toBeLessThan(10); // Nearly grayscale
    });

    test('should throw error for invalid amount', () => {
      const color = new Color('red');
      expect(() => color.desaturate(-10)).toThrow();
      expect(() => color.desaturate(150)).toThrow();
    });
  });

  describe('adjustHue', () => {
    test('should adjust hue by degrees', () => {
      const color = new Color('red');
      const adjusted = color.adjustHue(120);
      expect(adjusted).not.toBe(color);
      // Hue should be different (working in OKLCH space, not HSL)
      expect(adjusted.hex()).not.toBe(color.hex());
    });

    test('should handle negative degrees', () => {
      const color = new Color('blue');
      const adjusted = color.adjustHue(-60);
      expect(adjusted.hex()).not.toBe(color.hex());
    });

    test('should wrap around 360 degrees', () => {
      const color = new Color('red');
      const adjusted = color.adjustHue(360);
      // Should be similar to original (full rotation)
      const oklch1 = color.toOklch();
      const oklch2 = adjusted.toOklch();
      expect(oklch2.h).toBeCloseTo((oklch1.h + 360) % 360, 0);
    });
  });

  describe('grayscale', () => {
    test('should convert color to grayscale', () => {
      const color = new Color('red');
      const gray = color.grayscale();
      expect(gray).not.toBe(color);
      const hsl = gray.toHsl();
      expect(hsl.s).toBeLessThan(1); // Nearly zero saturation
    });

    test('should preserve luminance when converting to grayscale', () => {
      const color = new Color('#3498db');
      const gray = color.grayscale();
      // Grayscale should have similar luminance
      expect(Math.abs(gray.luminance() - color.luminance())).toBeLessThan(0.1);
    });
  });

  describe('invert', () => {
    test('should invert a color', () => {
      const color = new Color('#ffffff'); // white
      const inverted = color.invert();
      expect(inverted).not.toBe(color);
      expect(inverted.hex()).toBe('#000000'); // black
    });

    test('should invert black to white', () => {
      const color = new Color('#000000');
      const inverted = color.invert();
      expect(inverted.hex()).toBe('#ffffff');
    });

    test('should invert red', () => {
      const color = new Color('#ff0000');
      const inverted = color.invert();
      expect(inverted.hex()).toBe('#00ffff'); // cyan
    });

    test('should preserve alpha', () => {
      const color = new Color('rgba(255, 0, 0, 0.5)');
      const inverted = color.invert();
      expect(inverted.alpha()).toBeCloseTo(0.5, 2);
    });
  });

  describe('complement', () => {
    test('should return complementary color', () => {
      const color = new Color('red');
      const comp = color.complement();
      expect(comp).not.toBe(color);
      expect(comp.hex()).not.toBe(color.hex());
    });

    test('equals adjustHue(180) when the rotation stays in sRGB', () => {
      const color = new Color('#336699');
      expect(color.adjustHue(180).isInGamut('srgb')).toBe(true);
      expect(color.complement().hex()).toBe(color.adjustHue(180).hex());
    });

    test('keeps an sRGB input in sRGB at exactly the opposite hue', () => {
      const color = new Color('blue');
      expect(color.adjustHue(180).isInGamut('srgb')).toBe(false);
      const comp = color.complement();
      expect(comp.isInGamut('srgb')).toBe(true);
      expect(comp.toOklch().l).toBeCloseTo(color.toOklch().l, 6);
      expect(Math.abs(((comp.toOklch().h - color.toOklch().h + 360) % 360) - 180)).toBeLessThan(1e-4);
    });
  });

  describe('setAlpha', () => {
    test('should set alpha to specific value', () => {
      const color = new Color('red');
      const withAlpha = color.setAlpha(0.5);
      expect(withAlpha).not.toBe(color);
      expect(withAlpha.alpha()).toBeCloseTo(0.5, 2);
    });

    test('should handle alpha 0', () => {
      const color = new Color('blue');
      const transparent = color.setAlpha(0);
      expect(transparent.alpha()).toBe(0);
    });

    test('should handle alpha 1', () => {
      const color = new Color('rgba(255, 0, 0, 0.5)');
      const opaque = color.setAlpha(1);
      expect(opaque.alpha()).toBe(1);
    });

    test('should throw error for invalid alpha', () => {
      const color = new Color('red');
      expect(() => color.setAlpha(-0.1)).toThrow();
      expect(() => color.setAlpha(1.5)).toThrow();
    });
  });

  describe('mix', () => {
    test('should mix two colors at 50%', () => {
      const color1 = new Color('red');
      const color2 = new Color('blue');
      const mixed = color1.mix(color2, 0.5);
      expect(mixed).not.toBe(color1);
      expect(mixed).not.toBe(color2);
    });

    test('should return first color at ratio 0', () => {
      const color1 = new Color('red');
      const color2 = new Color('blue');
      const mixed = color1.mix(color2, 0);
      expect(mixed.hex()).toBe(color1.hex());
    });

    test('should return second color at ratio 1', () => {
      const color1 = new Color('red');
      const color2 = new Color('blue');
      const mixed = color1.mix(color2, 1);
      expect(mixed.hex()).toBe(color2.hex());
    });

    test('should support different color spaces', () => {
      const color1 = new Color('red');
      const color2 = new Color('blue');
      const mixedRgb = color1.mix(color2, 0.5, 'srgb');
      const mixedOklab = color1.mix(color2, 0.5, 'oklab');
      // Results should differ slightly due to different interpolation spaces
      expect(mixedRgb.hex()).not.toBe(mixedOklab.hex());
    });

    test('should accept string input', () => {
      const color1 = new Color('red');
      const mixed = color1.mix('#0000ff', 0.5);
      expect(mixed).toBeInstanceOf(Color);
    });
  });

  describe('chaining', () => {
    test('should support method chaining', () => {
      const color = new Color('red');
      const result = color
        .lighten(10)
        .saturate(20)
        .adjustHue(30)
        .setAlpha(0.8);

      expect(result).toBeInstanceOf(Color);
      expect(result.alpha()).toBeCloseTo(0.8, 2);
    });

    test('should maintain immutability in chains', () => {
      const original = new Color('blue');
      const modified = original.lighten(20).darken(10).saturate(15);

      expect(original).not.toBe(modified);
      expect(original.hex()).not.toBe(modified.hex());
    });

    test('should chain to output', () => {
      const result = new Color('red')
        .lighten(20)
        .saturate(10)
        .hex();

      expect(typeof result).toBe('string');
      expect(result).toMatch(/^#[0-9a-f]{6}$/);
    });
  });
});
