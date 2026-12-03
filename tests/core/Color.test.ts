import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';

describe('Color class', () => {
  describe('Constructor - String input', () => {
    it('should parse hex colors', () => {
      const color = new Color('#ff0000');
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse short hex colors', () => {
      const color = new Color('#f00');
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse hex colors with alpha', () => {
      const color = new Color('#ff0000ff');
      expect(color.hex()).toBe('#ff0000');
      expect(color.alpha()).toBe(1);
    });

    it('should parse RGB colors', () => {
      const color = new Color('rgb(255 0 0)');
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse RGB colors with alpha', () => {
      const color = new Color('rgb(255 0 0 / 0.5)');
      expect(color.alpha()).toBe(0.5);
    });

    it('should parse HSL colors', () => {
      const color = new Color('hsl(0 100% 50%)');
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse named colors', () => {
      const color = new Color('red');
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse transparent', () => {
      const color = new Color('transparent');
      expect(color.alpha()).toBe(0);
    });

    it('should parse OKLab colors', () => {
      const color = new Color('oklab(0.628 0.225 0.126)');
      expect(color.oklab()).toContain('oklab(');
    });

    it('should parse OKLCH colors', () => {
      const color = new Color('oklch(0.628 0.258 29.23)');
      expect(color.oklch()).toContain('oklch(');
    });

    it('should parse Lab colors', () => {
      const color = new Color('lab(53.24 80.09 67.20)');
      expect(color.lab()).toContain('lab(');
    });

    it('should parse LCH colors', () => {
      const color = new Color('lch(53.24 104.55 40.00)');
      expect(color.lch()).toContain('lch(');
    });

    it('should parse HWB colors', () => {
      const color = new Color('hwb(0 0% 0%)');
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse P3 colors', () => {
      const color = new Color('color(display-p3 1 0 0)');
      expect(color.p3()).toContain('color(display-p3');
    });

    it('should throw on invalid string', () => {
      expect(() => new Color('invalid')).toThrow(ColorError);
    });
  });

  describe('Constructor - Number input', () => {
    it('should parse hex integer', () => {
      const color = new Color(0xff0000);
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse black as 0', () => {
      const color = new Color(0x000000);
      expect(color.hex()).toBe('#000000');
    });

    it('should parse white', () => {
      const color = new Color(0xffffff);
      expect(color.hex()).toBe('#ffffff');
    });

    it('should throw on negative number', () => {
      expect(() => new Color(-1)).toThrow(ColorError);
    });

    it('should throw on number too large', () => {
      expect(() => new Color(0x1000000)).toThrow(ColorError);
    });

    it('should throw on non-integer', () => {
      expect(() => new Color(255.5)).toThrow(ColorError);
    });
  });

  describe('Constructor - RGB object input', () => {
    it('should parse RGB object', () => {
      const color = new Color({ r: 255, g: 0, b: 0 });
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse RGBA object', () => {
      const color = new Color({ r: 255, g: 0, b: 0, a: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });

    it('should handle RGB object with values 0-255', () => {
      const color = new Color({ r: 128, g: 128, b: 128 });
      const rgb = color.toRgb();
      expect(rgb.r).toBeCloseTo(128, 0);
      expect(rgb.g).toBeCloseTo(128, 0);
      expect(rgb.b).toBeCloseTo(128, 0);
    });
  });

  describe('Constructor - HSL object input', () => {
    it('should parse HSL object', () => {
      const color = new Color({ h: 0, s: 100, l: 50 });
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse HSLA object', () => {
      const color = new Color({ h: 0, s: 100, l: 50, a: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });
  });

  describe('Constructor - HSV object input', () => {
    it('should parse HSV object', () => {
      const color = new Color({ h: 0, s: 100, v: 100 });
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse HSVA object', () => {
      const color = new Color({ h: 0, s: 100, v: 100, a: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });
  });

  describe('Constructor - HWB object input', () => {
    it('should parse HWB object', () => {
      const color = new Color({ h: 0, w: 0, b: 0 });
      expect(color.hex()).toBe('#ff0000');
    });

    it('should parse HWBA object', () => {
      const color = new Color({ h: 0, w: 0, b: 0, a: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });
  });

  describe('Constructor - Lab object input', () => {
    it('should parse Lab object', () => {
      const color = new Color({ space: 'lab', l: 53.24, a: 80.09, b: 67.20 });
      const lab = color.toLab();
      expect(lab.l).toBeCloseTo(53.24, 1);
    });

    it('should parse Laba object', () => {
      const color = new Color({ space: 'lab', l: 53.24, a: 80.09, b: 67.20, alpha: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });
  });

  describe('Constructor - LCH object input', () => {
    it('should parse LCH object', () => {
      const color = new Color({ space: 'lch', l: 53.24, c: 104.55, h: 40.00 });
      const lch = color.toLch();
      expect(lch.l).toBeCloseTo(53.24, 1);
    });

    it('should parse LCHa object', () => {
      const color = new Color({ space: 'lch', l: 53.24, c: 104.55, h: 40.00, alpha: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });
  });

  describe('Constructor - OKLab object input', () => {
    it('should parse OKLab object', () => {
      const color = new Color({ space: 'oklab', l: 0.628, a: 0.225, b: 0.126 });
      const oklab = color.toOklab();
      expect(oklab.l).toBeCloseTo(0.628, 2);
    });

    it('should parse OKLaba object', () => {
      const color = new Color({ space: 'oklab', l: 0.628, a: 0.225, b: 0.126, alpha: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });
  });

  describe('Constructor - OKLCH object input', () => {
    it('should parse OKLCH object', () => {
      const color = new Color({ space: 'oklch', l: 0.628, c: 0.258, h: 29.23 });
      const oklch = color.toOklch();
      expect(oklch.l).toBeCloseTo(0.628, 2);
    });

    it('should parse OKLCHa object', () => {
      const color = new Color({ space: 'oklch', l: 0.628, c: 0.258, h: 29.23, alpha: 0.5 });
      expect(color.alpha()).toBe(0.5);
    });
  });

  describe('Constructor - CMYK object input', () => {
    it('rejects CMYK objects, which are no longer supported', () => {
      expect(() => new Color({ c: 0, m: 100, y: 100, k: 0 } as never)).toThrow();
      expect(() => new Color({ space: 'cmyk', c: 0, m: 100, y: 100, k: 0 } as never)).toThrow();
    });
  });

  describe('Constructor - Color instance input', () => {
    it('should clone a Color instance', () => {
      const color1 = new Color('#ff0000');
      const color2 = new Color(color1);
      expect(color2.hex()).toBe('#ff0000');
      expect(color2).not.toBe(color1);
    });
  });

  describe('Static factory methods', () => {
    it('should create color with Color.rgb()', () => {
      const color = Color.rgb(255, 0, 0);
      expect(color.hex()).toBe('#ff0000');
    });

    it('should create color with Color.rgb() with alpha', () => {
      const color = Color.rgb(255, 0, 0, 0.5);
      expect(color.alpha()).toBe(0.5);
    });

    it('should create color with Color.hsl()', () => {
      const color = Color.hsl(0, 100, 50);
      expect(color.hex()).toBe('#ff0000');
    });

    it('should create color with Color.hsv()', () => {
      const color = Color.hsv(0, 100, 100);
      expect(color.hex()).toBe('#ff0000');
    });

    it('should create color with Color.hwb()', () => {
      const color = Color.hwb(0, 0, 0);
      expect(color.hex()).toBe('#ff0000');
    });

    it('should create color with Color.lab()', () => {
      const color = Color.lab(53.24, 80.09, 67.20);
      const lab = color.toLab();
      expect(lab.l).toBeCloseTo(53.24, 1);
    });

    it('should create color with Color.lch()', () => {
      const color = Color.lch(53.24, 104.55, 40.00);
      const lch = color.toLch();
      expect(lch.l).toBeCloseTo(53.24, 1);
    });

    it('should create color with Color.oklab()', () => {
      const color = Color.oklab(0.628, 0.225, 0.126);
      const oklab = color.toOklab();
      expect(oklab.l).toBeCloseTo(0.628, 2);
    });

    it('should create color with Color.oklch()', () => {
      const color = Color.oklch(0.628, 0.258, 29.23);
      const oklch = color.toOklch();
      expect(oklch.l).toBeCloseTo(0.628, 2);
    });

    it('should create color with Color.p3()', () => {
      const color = Color.p3(1, 0, 0);
      expect(color.p3()).toContain('color(display-p3');
    });

    it('should handle Color.try() with valid input', () => {
      const color = Color.try('#ff0000');
      expect(color).toBeInstanceOf(Color);
      expect(color?.hex()).toBe('#ff0000');
    });

    it('should handle Color.try() with invalid input', () => {
      const color = Color.try('invalid');
      expect(color).toBeNull();
    });
  });

  describe('String output methods', () => {
    it('should output hex string', () => {
      const color = new Color('#ff0000');
      expect(color.hex()).toBe('#ff0000');
    });

    it('should output rgb string', () => {
      const color = new Color('#ff0000');
      expect(color.rgb()).toBe('rgb(255 0 0)');
    });

    it('should output hsl string', () => {
      const color = new Color('#ff0000');
      const hsl = color.hsl();
      expect(hsl).toContain('hsl(');
      expect(hsl).toContain('0');
    });

    it('should output hwb string', () => {
      const color = new Color('#ff0000');
      const hwb = color.hwb();
      expect(hwb).toContain('hwb(');
    });

    it('should output oklab string', () => {
      const color = new Color('#ff0000');
      const oklab = color.oklab();
      expect(oklab).toContain('oklab(');
    });

    it('should output oklch string', () => {
      const color = new Color('#ff0000');
      const oklch = color.oklch();
      expect(oklch).toContain('oklch(');
    });

    it('should output lab string', () => {
      const color = new Color('#ff0000');
      const lab = color.lab();
      expect(lab).toContain('lab(');
    });

    it('should output lch string', () => {
      const color = new Color('#ff0000');
      const lch = color.lch();
      expect(lch).toContain('lch(');
    });

    it('should output p3 string', () => {
      const color = new Color('#ff0000');
      const p3 = color.p3();
      expect(p3).toContain('color(display-p3');
    });

    it('should output css string', () => {
      const color = new Color('#ff0000');
      expect(color.css()).toBe('#ff0000');
    });

    it('should output toString', () => {
      const color = new Color('#ff0000');
      expect(color.toString()).toBe('#ff0000');
    });

    it('should include alpha in hex when < 1', () => {
      const color = new Color('rgb(255 0 0 / 0.5)');
      const hex = color.hex();
      expect(hex).toMatch(/#[0-9a-f]{8}/);
    });

    it('should include alpha in rgb when < 1', () => {
      const color = new Color('rgb(255 0 0 / 0.5)');
      const rgb = color.rgb();
      expect(rgb).toContain('/');
      expect(rgb).toContain('0.5');
    });
  });

  describe('Object output methods', () => {
    it('should output RGB object', () => {
      const color = new Color('#ff0000');
      const rgb = color.toRgb();
      expect(rgb.r).toBe(255);
      expect(rgb.g).toBe(0);
      expect(rgb.b).toBe(0);
      expect(rgb.alpha).toBe(1);
    });

    it('should output HSL object', () => {
      const color = new Color('#ff0000');
      const hsl = color.toHsl();
      expect(hsl.h).toBeCloseTo(0, 1);
      expect(hsl.s).toBeCloseTo(100, 0);
      expect(hsl.l).toBeCloseTo(50, 0);
      expect(hsl.alpha).toBe(1);
    });

    it('should output HSV object', () => {
      const color = new Color('#ff0000');
      const hsv = color.toHsv();
      expect(hsv.h).toBeCloseTo(0, 1);
      expect(hsv.s).toBeCloseTo(100, 0);
      expect(hsv.v).toBeCloseTo(100, 0);
      expect(hsv.alpha).toBe(1);
    });

    it('should output HWB object', () => {
      const color = new Color('#ff0000');
      const hwb = color.toHwb();
      expect(hwb.h).toBeCloseTo(0, 1);
      expect(hwb.w).toBeCloseTo(0, 0);
      expect(hwb.b).toBeCloseTo(0, 0);
      expect(hwb.alpha).toBe(1);
    });

    it('should output Lab object', () => {
      const color = new Color('#ff0000');
      const lab = color.toLab();
      expect(lab.l).toBeGreaterThan(0);
      expect(lab.a).toBeGreaterThan(0);
      expect(lab.b).toBeGreaterThan(0);
      expect(lab.alpha).toBe(1);
    });

    it('should output LCH object', () => {
      const color = new Color('#ff0000');
      const lch = color.toLch();
      expect(lch.l).toBeGreaterThan(0);
      expect(lch.c).toBeGreaterThan(0);
      expect(lch.h).toBeGreaterThanOrEqual(0);
      expect(lch.alpha).toBe(1);
    });

    it('should output OKLab object', () => {
      const color = new Color('#ff0000');
      const oklab = color.toOklab();
      expect(oklab.l).toBeGreaterThan(0);
      expect(oklab.l).toBeLessThanOrEqual(1);
      expect(oklab.alpha).toBe(1);
    });

    it('should output OKLCH object', () => {
      const color = new Color('#ff0000');
      const oklch = color.toOklch();
      expect(oklch.l).toBeGreaterThan(0);
      expect(oklch.l).toBeLessThanOrEqual(1);
      expect(oklch.c).toBeGreaterThan(0);
      expect(oklch.alpha).toBe(1);
    });

    it('should output XYZ object', () => {
      const color = new Color('#ff0000');
      const xyz = color.toXyz();
      expect(xyz.x).toBeGreaterThan(0);
      expect(xyz.y).toBeGreaterThan(0);
      expect(xyz.z).toBeGreaterThanOrEqual(0);
      expect(xyz.alpha).toBe(1);
    });

    it('should output P3 object', () => {
      const color = new Color('#ff0000');
      const p3 = color.toP3();
      expect(p3.r).toBeGreaterThan(0);
      expect(p3.g).toBeGreaterThanOrEqual(0);
      expect(p3.b).toBeGreaterThanOrEqual(0);
      expect(p3.alpha).toBe(1);
      expect(p3.space).toBe('p3');
    });
  });

  describe('Array and generic object methods', () => {
    it('should convert to array in sRGB space', () => {
      const color = new Color('#ff0000');
      const arr = color.toArray('srgb-linear');
      expect(arr).toHaveLength(4);
      expect(arr[3]).toBe(1); // alpha
    });

    it('should convert to array in HSL space', () => {
      const color = new Color('#ff0000');
      const arr = color.toArray('hsl');
      expect(arr).toHaveLength(4);
      expect(arr[0]).toBeCloseTo(0, 1); // hue
    });

    it('should convert to array in OKLCH space', () => {
      const color = new Color('#ff0000');
      const arr = color.toArray('oklch');
      expect(arr).toHaveLength(4);
      expect(arr[0]).toBeGreaterThan(0); // lightness
      expect(arr[0]).toBeLessThanOrEqual(1);
    });

    it('should convert to object in sRGB space', () => {
      const color = new Color('#ff0000');
      const obj = color.toObject('srgb');
      expect(obj).toHaveProperty('space', 'srgb');
      expect(obj).toHaveProperty('r');
      expect(obj).toHaveProperty('g');
      expect(obj).toHaveProperty('b');
      expect(obj).toHaveProperty('alpha');
    });

    it('should convert to object in HSL space', () => {
      const color = new Color('#ff0000');
      const obj = color.toObject('hsl');
      expect(obj).toHaveProperty('space', 'hsl');
      expect(obj).toHaveProperty('h');
      expect(obj).toHaveProperty('s');
      expect(obj).toHaveProperty('l');
      expect(obj).toHaveProperty('alpha');
    });

    it('should convert to object in OKLCH space', () => {
      const color = new Color('#ff0000');
      const obj = color.toObject('oklch');
      expect(obj).toHaveProperty('space', 'oklch');
      expect(obj).toHaveProperty('l');
      expect(obj).toHaveProperty('c');
      expect(obj).toHaveProperty('h');
      expect(obj).toHaveProperty('alpha');
    });

    it('should throw on invalid space in toArray', () => {
      const color = new Color('#ff0000');
      expect(() => color.toArray('invalid' as any)).toThrow(ColorError);
    });

    it('should throw on invalid space in toObject', () => {
      const color = new Color('#ff0000');
      expect(() => color.toObject('invalid' as any)).toThrow(ColorError);
    });
  });

  describe('Property methods', () => {
    it('should return alpha value', () => {
      const color1 = new Color('#ff0000');
      expect(color1.alpha()).toBe(1);

      const color2 = new Color('rgb(255 0 0 / 0.5)');
      expect(color2.alpha()).toBe(0.5);
    });

    it('should clone color', () => {
      const color1 = new Color('#ff0000');
      const color2 = color1.clone();
      expect(color2.hex()).toBe(color1.hex());
      expect(color2).not.toBe(color1);
    });

    it('should compare colors with equals', () => {
      const color1 = new Color('#ff0000');
      const color2 = new Color('#ff0000');
      const color3 = new Color('#00ff00');

      expect(color1.equals(color2)).toBe(true);
      expect(color1.equals(color3)).toBe(false);
    });

    it('should compare colors with equals using string', () => {
      const color1 = new Color('#ff0000');
      expect(color1.equals('rgb(255 0 0)')).toBe(true);
      expect(color1.equals('#00ff00')).toBe(false);
    });

    it('should compare colors with custom tolerance', () => {
      const color1 = new Color('#ff0000');
      const color2 = new Color('#fe0000'); // Very close

      expect(color1.equals(color2, 0.001)).toBe(false);
      expect(color1.equals(color2, 0.1)).toBe(true);
    });

    it('should perform exact channel equality when tolerance is zero', () => {
      const red = new Color('#ff0000');

      expect(red.equals(new Color('#ff0000'), 0)).toBe(true);
      expect(red.equals('rgb(255 0 0)', 0)).toBe(true);
      expect(red.equals('#fe0000', 0)).toBe(false);
      expect(red.equals('rgb(255 0 0 / 0.999)', 0)).toBe(false);
    });

    it('should retain strict boundary semantics for positive tolerances', () => {
      const base = new Color({ space: 'srgb-linear', r: 0, g: 0, b: 0, alpha: 1 });
      const boundary = new Color({ space: 'srgb-linear', r: 0.01, g: 0, b: 0, alpha: 1 });

      expect(base.equals(boundary, 0.01)).toBe(false);
      expect(base.equals(boundary, 0.010001)).toBe(true);
    });

    it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
      'should reject invalid equality tolerance %s',
      (tolerance) => {
        expect(() => new Color('#ff0000').equals('#ff0000', tolerance)).toThrow(ColorError);
        expect(() => new Color('#ff0000').equals('#ff0000', tolerance)).toThrow(
          'Tolerance must be a finite non-negative number'
        );
      }
    );

    it('should reject non-numeric JavaScript tolerances with ColorError', () => {
      expect(() => new Color('#ff0000').equals('#ff0000', Symbol('x') as any)).toThrow(ColorError);
    });

    it('should check if color is in sRGB gamut', () => {
      const color = new Color('#ff0000');
      expect(color.isInGamut('srgb')).toBe(true);
    });

    it('should reject unsupported gamut names at runtime', () => {
      const color = new Color('#ff0000');
      expect(() => color.isInGamut('bogus' as any)).toThrow(ColorError);
      expect(() => color.toGamut('bogus' as any)).toThrow(ColorError);
    });

    it('should return format', () => {
      const color1 = new Color('#ff0000');
      expect(color1.format()).toBe('hex');

      const color2 = new Color('rgb(255 0 0)');
      expect(color2.format()).toBe('rgb');

      const color3 = new Color({ r: 255, g: 0, b: 0 });
      expect(color3.format()).toBe('object');

      const color4 = new Color(0xff0000);
      expect(color4.format()).toBe('number');
    });

    it('should calculate luminance', () => {
      const white = new Color('#ffffff');
      const black = new Color('#000000');
      const red = new Color('#ff0000');

      expect(white.luminance()).toBeGreaterThan(0.9);
      expect(black.luminance()).toBeLessThan(0.01);
      expect(red.luminance()).toBeGreaterThan(0);
      expect(red.luminance()).toBeLessThan(white.luminance());
    });

    it('should detect light colors', () => {
      const white = new Color('#ffffff');
      const yellow = new Color('#ffff00');

      expect(white.isLight()).toBe(true);
      expect(yellow.isLight()).toBe(true);
    });

    it('should detect dark colors', () => {
      const black = new Color('#000000');
      const blue = new Color('#0000ff');

      expect(black.isDark()).toBe(true);
      expect(blue.isDark()).toBe(true);
    });

    it('should have consistent light/dark detection', () => {
      const color = new Color('#808080');
      expect(color.isLight() === !color.isDark()).toBe(true);
    });
  });

  describe('Round-trip conversions', () => {
    it('should round-trip through RGB', () => {
      const color1 = new Color('#ff0000');
      const rgb = color1.toRgb();
      const color2 = new Color(rgb);
      expect(color2.hex()).toBe('#ff0000');
    });

    it('should round-trip through HSL', () => {
      const color1 = new Color('#ff0000');
      const hsl = color1.toHsl();
      const color2 = new Color(hsl);
      expect(color2.hex()).toBe('#ff0000');
    });

    it('should round-trip through HSV', () => {
      const color1 = new Color('#ff0000');
      const hsv = color1.toHsv();
      const color2 = new Color(hsv);
      expect(color2.hex()).toBe('#ff0000');
    });

    it('should round-trip through OKLab', () => {
      const color1 = new Color('#ff0000');
      const oklab = color1.toObject('oklab');
      const color2 = new Color(oklab);
      const rgb1 = color1.toRgb();
      const rgb2 = color2.toRgb();
      expect(rgb2.r).toBeCloseTo(rgb1.r, 0);
      expect(rgb2.g).toBeCloseTo(rgb1.g, 0);
      expect(rgb2.b).toBeCloseTo(rgb1.b, 0);
    });

    it('should round-trip through OKLCH', () => {
      const color1 = new Color('#ff0000');
      const oklch = color1.toObject('oklch');
      const color2 = new Color(oklch);
      const rgb1 = color1.toRgb();
      const rgb2 = color2.toRgb();
      expect(rgb2.r).toBeCloseTo(rgb1.r, 0);
      expect(rgb2.g).toBeCloseTo(rgb1.g, 0);
      expect(rgb2.b).toBeCloseTo(rgb1.b, 0);
    });

    it('should preserve alpha in round-trip', () => {
      const color1 = new Color('rgb(255 0 0 / 0.5)');
      const rgb = color1.toRgb();
      const color2 = new Color(rgb);
      expect(color2.alpha()).toBe(0.5);
    });
  });

  describe('Edge cases', () => {
    it('should handle pure black', () => {
      const color = new Color('#000000');
      expect(color.hex()).toBe('#000000');
      expect(color.luminance()).toBeLessThan(0.01);
    });

    it('should handle pure white', () => {
      const color = new Color('#ffffff');
      expect(color.hex()).toBe('#ffffff');
      expect(color.luminance()).toBeGreaterThan(0.9);
    });

    it('should handle gray values', () => {
      const color = new Color('#808080');
      const rgb = color.toRgb();
      expect(rgb.r).toBeCloseTo(128, 0);
      expect(rgb.g).toBeCloseTo(128, 0);
      expect(rgb.b).toBeCloseTo(128, 0);
    });

    it('should handle zero alpha', () => {
      const color = new Color('rgb(255 0 0 / 0)');
      expect(color.alpha()).toBe(0);
    });

    it('should handle very small differences', () => {
      const color1 = new Color('#ff0000');
      const color2 = new Color('#ff0001');
      expect(color1.equals(color2, 0.01)).toBe(true);
    });
  });
});
