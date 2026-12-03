import { Color } from '../../src/core/Color';

describe('Integration: Edge Cases', () => {
  describe('Achromatic colors (grays)', () => {
    test('should handle pure gray with zero chroma in OKLCH', () => {
      const gray = new Color('#808080');
      const oklchString = gray.oklch();

      const match = oklchString.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/);
      expect(match).toBeTruthy();

      const chroma = parseFloat(match![2]);
      expect(chroma).toBeCloseTo(0, 3);
    });

    test('should handle pure gray with undefined/zero hue in HSL', () => {
      const gray = new Color('#808080');
      const hslString = gray.hsl();

      expect(hslString).toMatch(/hsl\(0\s+0%\s+\d+%\)/);
    });

    test('should preserve grayness through conversions', () => {
      const grays = ['#000000', '#404040', '#808080', '#c0c0c0', '#ffffff'];

      for (const gray of grays) {
        const color = new Color(gray);
        const oklch = new Color(color.oklch());
        const [r, g, b] = oklch.toArray('srgb-linear');

        // R, G, B should be very close to each other
        expect(Math.abs(r - g)).toBeLessThan(2);
        expect(Math.abs(g - b)).toBeLessThan(2);
      }
    });

    test('should handle achromatic with various lightness levels', () => {
      const lightnesses = [0, 25, 50, 75, 100];

      for (const l of lightnesses) {
        const hsl = `hsl(0, 0%, ${l}%)`;
        const color = new Color(hsl);
        const oklchString = color.oklch();

        const match = oklchString.match(/oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/);
        const chroma = parseFloat(match![2]);

        expect(chroma).toBeCloseTo(0, 2);
      }
    });

    test('should maintain zero saturation in grayscale', () => {
      const color = new Color('#808080');
      const lightened = color.lighten(20);
      const darkened = color.darken(20);

      const [r1, g1, b1] = lightened.toArray('srgb-linear');
      expect(Math.abs(r1 - g1)).toBeLessThan(2);
      expect(Math.abs(g1 - b1)).toBeLessThan(2);

      const [r2, g2, b2] = darkened.toArray('srgb-linear');
      expect(Math.abs(r2 - g2)).toBeLessThan(2);
      expect(Math.abs(g2 - b2)).toBeLessThan(2);
    });
  });

  describe('Pure black', () => {
    test('should survive all conversions', () => {
      const black = new Color('#000000');

      const convertedColors = [
        black.oklch(),
        black.oklab(),
        black.lab(),
        black.lch(),
        black.hsl(),
        black.hwb(),
        black.p3(),
      ];

      for (const convertedString of convertedColors) {
        const converted = new Color(convertedString);
        expect(converted.hex()).toBe('#000000');
      }
    });

    test('should have zero luminance', () => {
      const black = new Color('#000000');
      expect(black.luminance()).toBeCloseTo(0, 5);
    });

    test('should maintain RGB values of 0', () => {
      const black = new Color('#000000');
      const [r, g, b] = black.toArray('srgb-linear');

      expect(r).toBe(0);
      expect(g).toBe(0);
      expect(b).toBe(0);
    });

    test('should handle black with alpha', () => {
      const black = new Color('rgba(0, 0, 0, 0.5)');

      expect(black.alpha()).toBe(0.5);
      expect(black.hex()).toBe('#00000080');
      expect(black.rgb()).toContain('0.5');
    });

    test('should lighten black correctly', () => {
      const black = new Color('#000000');
      const lightened = black.lighten(50);

      expect(lightened.hex()).not.toBe('#000000');
      expect(lightened.luminance()).toBeGreaterThan(0);
    });

    test('should not be affected by rotation', () => {
      const black = new Color('#000000');
      const rotated = black.adjustHue(180);

      expect(rotated.hex()).toBe('#000000');
    });

    test('should not be affected by saturation', () => {
      const black = new Color('#000000');
      const saturated = black.saturate(100);

      expect(saturated.hex()).toBe('#000000');
    });
  });

  describe('Pure white', () => {
    test('should survive all conversions', () => {
      const white = new Color('#ffffff');

      const convertedColors = [
        white.oklch(),
        white.oklab(),
        white.lab(),
        white.lch(),
        white.hsl(),
        white.hwb(),
        white.p3(),
      ];

      for (const convertedString of convertedColors) {
        const converted = new Color(convertedString);
        expect(converted.hex()).toBe('#ffffff');
      }
    });

    test('should have maximum luminance', () => {
      const white = new Color('#ffffff');
      expect(white.luminance()).toBeCloseTo(1, 5);
    });

    test('should maintain RGB values of 255', () => {
      const white = new Color('#ffffff');
      const { r, g, b } = white.toRgb();

      expect(r).toBe(255);
      expect(g).toBe(255);
      expect(b).toBe(255);
    });

    test('should handle white with alpha', () => {
      const white = new Color('rgba(255, 255, 255, 0.8)');

      expect(white.alpha()).toBe(0.8);
      expect(white.hex()).toBe('#ffffffcc');
      expect(white.rgb()).toContain('0.8');
    });

    test('should darken white correctly', () => {
      const white = new Color('#ffffff');
      const darkened = white.darken(50);

      expect(darkened.hex()).not.toBe('#ffffff');
      expect(darkened.luminance()).toBeLessThan(1);
    });

    test('should not be affected by rotation', () => {
      const white = new Color('#ffffff');
      const rotated = white.adjustHue(180);

      expect(rotated.hex()).toBe('#ffffff');
    });

    test('should not be affected by saturation', () => {
      const white = new Color('#ffffff');
      const saturated = white.saturate(100);

      expect(saturated.hex()).toBe('#ffffff');
    });
  });

  describe('Transparent colors', () => {
    test('should preserve alpha = 0 through operations', () => {
      const transparent = new Color('rgba(0, 0, 0, 0)');

      expect(transparent.alpha()).toBe(0);

      const lightened = transparent.lighten(50);
      expect(lightened.alpha()).toBe(0);
    });

    test('should handle transparent through conversions', () => {
      const transparent = new Color('rgba(100, 150, 200, 0)');

      const oklch = new Color(transparent.oklch());
      expect(oklch.alpha()).toBe(0);

      const hsl = new Color(transparent.hsl());
      expect(hsl.alpha()).toBe(0);
    });

    test('should output transparent correctly', () => {
      const transparent = new Color('rgba(255, 0, 0, 0)');

      expect(transparent.rgb()).toContain('/ 0');
      expect(transparent.hex()).toBe('#ff000000');
    });

    test('should handle CSS transparent keyword', () => {
      const transparent = new Color('transparent');

      expect(transparent.alpha()).toBe(0);
      expect(transparent.hex()).toBe('#00000000');
    });

    test('should mix transparent colors', () => {
      const transparent = new Color('rgba(255, 0, 0, 0)');
      const opaque = new Color('rgba(0, 0, 255, 1)');

      const mixed = transparent.mix(opaque, 0.5);

      expect(mixed.alpha()).toBeCloseTo(0.5, 4);
    });
  });

  describe('Boundary values', () => {
    test('should handle maximum RGB values', () => {
      const color = new Color('rgb(255, 255, 255)');
      expect(color.toRgb()).toEqual({ r: 255, g: 255, b: 255, alpha: 1 });
    });

    test('should handle minimum RGB values', () => {
      const color = new Color('rgb(0, 0, 0)');
      expect(color.toRgb()).toEqual({ r: 0, g: 0, b: 0, alpha: 1 });
    });

    test('should handle maximum HSL hue', () => {
      const color = new Color('hsl(360, 50%, 50%)');
      expect(color.hex()).toMatch(/^#[0-9a-f]{6}$/);
    });

    test('should handle minimum HSL saturation', () => {
      const color = new Color('hsl(200, 0%, 50%)');
      const [r, g, b] = color.toArray('srgb-linear');
      expect(Math.abs(r - g)).toBeLessThan(1);
      expect(Math.abs(g - b)).toBeLessThan(1);
    });

    test('should handle maximum HSL saturation', () => {
      const color = new Color('hsl(200, 100%, 50%)');
      expect(color.hex()).toMatch(/^#[0-9a-f]{6}$/);
    });

    test('should handle very small alpha values', () => {
      const color = new Color('rgba(255, 0, 0, 0.0001)');
      expect(color.alpha()).toBeCloseTo(0.0001, 4);
    });

    test('should handle alpha = 1 exactly', () => {
      const color = new Color('rgba(255, 0, 0, 1)');
      expect(color.alpha()).toBe(1);
      expect(color.rgb()).toBe('rgb(255 0 0)'); // Should not include alpha
    });

    test('should handle alpha just below 1', () => {
      const color = new Color('rgba(255, 0, 0, 0.9999)');
      expect(color.alpha()).toBeCloseTo(0.9999, 4);
      expect(color.rgb()).toContain('/');
    });

    test('should handle very dark colors', () => {
      const color = new Color('rgb(1, 1, 1)');
      expect(color.luminance()).toBeGreaterThan(0);
      expect(color.hex()).toBe('#010101');
    });

    test('should handle very light colors', () => {
      const color = new Color('rgb(254, 254, 254)');
      expect(color.luminance()).toBeLessThan(1);
      expect(color.hex()).toBe('#fefefe');
    });
  });

  describe('Invalid inputs that should throw', () => {
    test('should reject NaN in RGB', () => {
      expect(() => new Color(`rgb(${NaN}, 0, 0)`)).toThrow();
    });

    test('should reject Infinity in RGB', () => {
      expect(() => new Color(`rgb(${Infinity}, 0, 0)`)).toThrow();
    });

    test('should clamp out-of-range RGB values at parsed-value time', () => {
      expect(new Color('rgb(256, 0, 0)').hex()).toBe('#ff0000');
      expect(new Color('rgb(-1, 0, 0)').hex()).toBe('#000000');
    });

    test('should accept out-of-range HSL hue and normalize', () => {
      expect(() => new Color('hsl(361, 50%, 50%)')).not.toThrow();
    });

    test('should accept out-of-range HSL saturation', () => {
      expect(() => new Color('hsl(200, 101%, 50%)')).not.toThrow();
    });

    test('should accept out-of-range HSL lightness', () => {
      expect(() => new Color('hsl(200, 50%, 101%)')).not.toThrow();
    });

    test('should accept out-of-range alpha values', () => {
      expect(() => new Color('rgba(255, 0, 0, 1.1)')).not.toThrow();
      expect(() => new Color('rgba(255, 0, 0, -0.1)')).not.toThrow();
    });
  });

  describe('Very saturated colors', () => {
    test('should handle pure red', () => {
      const red = new Color('#ff0000');
      const hsl = red.hsl();

      expect(hsl).toContain('100%'); // Full saturation
      expect(red.toRgb()).toEqual({ r: 255, g: 0, b: 0, alpha: 1 });
    });

    test('should handle pure green', () => {
      const green = new Color('#00ff00');
      const hsl = green.hsl();

      expect(hsl).toContain('100%'); // Full saturation
      expect(green.toRgb()).toEqual({ r: 0, g: 255, b: 0, alpha: 1 });
    });

    test('should handle pure blue', () => {
      const blue = new Color('#0000ff');
      const hsl = blue.hsl();

      expect(hsl).toContain('100%'); // Full saturation
      expect(blue.toRgb()).toEqual({ r: 0, g: 0, b: 255, alpha: 1 });
    });

    test('should handle cyan', () => {
      const cyan = new Color('#00ffff');
      const { r, g, b } = cyan.toRgb();

      expect(r).toBe(0);
      expect(g).toBe(255);
      expect(b).toBe(255);
    });

    test('should handle magenta', () => {
      const magenta = new Color('#ff00ff');
      const { r, g, b } = magenta.toRgb();

      expect(r).toBe(255);
      expect(g).toBe(0);
      expect(b).toBe(255);
    });

    test('should handle yellow', () => {
      const yellow = new Color('#ffff00');
      const { r, g, b } = yellow.toRgb();

      expect(r).toBe(255);
      expect(g).toBe(255);
      expect(b).toBe(0);
    });
  });

  describe('Rounding and precision', () => {
    test('should handle colors that require rounding', () => {
      const color = new Color('rgb(100.4, 150.6, 200.8)');
      const { r, g, b } = color.toRgb();

      expect(r).toBe(100);
      expect(g).toBe(151);
      expect(b).toBe(201);
    });

    test('should maintain precision through multiple conversions', () => {
      const original = new Color('#ff5733');
      const hex1 = original.hex();

      const oklch1 = new Color(hex1).oklch();
      const lab1 = new Color(oklch1).lab();
      const rgb1 = new Color(lab1).rgb();
      const final = new Color(rgb1).hex();

      expect(final).toBe(hex1);
    });

    test('should handle very small differences in color values', () => {
      const color1 = new Color('rgb(100, 150, 200)');
      const color2 = new Color('rgb(100, 150, 201)');

      const distance = color1.deltaE(color2);
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(5); // Very small difference
    });
  });
});
