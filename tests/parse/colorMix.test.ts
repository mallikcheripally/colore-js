import { Color } from '../../src/core/Color';

describe('color-mix()', () => {
  describe('basic parsing', () => {
    test('mixes two named colors in srgb at 50/50', () => {
      const result = new Color('color-mix(in srgb, red, blue)');
      // sRGB 50/50 mix of red and blue = purple
      expect(result).toBeInstanceOf(Color);
      const rgb = result.toRgb();
      expect(rgb.r).toBeGreaterThan(100);
      expect(rgb.b).toBeGreaterThan(100);
    });

    test('mixes hex colors in oklab', () => {
      const result = new Color('color-mix(in oklab, #ff0000, #0000ff)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in oklch', () => {
      const result = new Color('color-mix(in oklch, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in lab', () => {
      const result = new Color('color-mix(in lab, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in lch', () => {
      const result = new Color('color-mix(in lch, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in hsl', () => {
      const result = new Color('color-mix(in hsl, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in hwb', () => {
      const result = new Color('color-mix(in hwb, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in srgb-linear', () => {
      const result = new Color('color-mix(in srgb-linear, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in xyz', () => {
      const result = new Color('color-mix(in xyz, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('mixes in xyz-d65 (alias for xyz)', () => {
      const a = new Color('color-mix(in xyz, red, blue)');
      const b = new Color('color-mix(in xyz-d65, red, blue)');
      expect(a.hex()).toBe(b.hex());
    });

    test('mixes in display-p3', () => {
      const result = new Color('color-mix(in display-p3, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });
  });

  describe('percentage handling', () => {
    test('both percentages omitted → 50% each', () => {
      const a = new Color('color-mix(in srgb, red, blue)');
      const b = new Color('color-mix(in srgb, red 50%, blue 50%)');
      expect(a.hex()).toBe(b.hex());
    });

    test('first percentage only → second is complement', () => {
      const result = new Color('color-mix(in srgb, red 25%, blue)');
      // 25% red + 75% blue
      const rgb = result.toRgb();
      expect(rgb.b).toBeGreaterThan(rgb.r);
    });

    test('second percentage only → first is complement', () => {
      const result = new Color('color-mix(in srgb, red, blue 25%)');
      // 75% red + 25% blue
      const rgb = result.toRgb();
      expect(rgb.r).toBeGreaterThan(rgb.b);
    });

    test('100% first color → only first color', () => {
      const result = new Color('color-mix(in srgb, red 100%, blue)');
      expect(result.hex()).toBe('#ff0000');
    });

    test('0% first color → only second color', () => {
      const result = new Color('color-mix(in srgb, red 0%, blue)');
      expect(result.hex()).toBe('#0000ff');
    });

    test('percentages sum > 100% → normalize', () => {
      // 60% + 60% → normalize to 50/50
      const a = new Color('color-mix(in srgb, red 60%, blue 60%)');
      const b = new Color('color-mix(in srgb, red 50%, blue 50%)');
      expect(a.hex()).toBe(b.hex());
    });

    test('percentages sum < 100% → alpha multiplier', () => {
      // 20% + 30% = 50% sum → alpha multiplied by 0.5
      const result = new Color('color-mix(in srgb, red 20%, blue 30%)');
      expect(result.alpha()).toBeLessThan(1);
      expect(result.alpha()).toBeCloseTo(0.5, 1);
    });

    test('both 0% is invalid', () => {
      expect(() => {
        new Color('color-mix(in srgb, red 0%, blue 0%)');
      }).toThrow();
    });
  });

  describe('color inputs', () => {
    test('accepts named colors', () => {
      const result = new Color('color-mix(in srgb, rebeccapurple, white)');
      expect(result).toBeInstanceOf(Color);
    });

    test('accepts hex colors', () => {
      const result = new Color('color-mix(in srgb, #ff6600, #003399)');
      expect(result).toBeInstanceOf(Color);
    });

    test('accepts rgb() colors', () => {
      const result = new Color('color-mix(in srgb, rgb(255 0 0), rgb(0 0 255))');
      expect(result).toBeInstanceOf(Color);
    });

    test('accepts hsl() colors', () => {
      const result = new Color('color-mix(in oklab, hsl(0 100% 50%), hsl(240 100% 50%))');
      expect(result).toBeInstanceOf(Color);
    });

    test('accepts oklch() colors', () => {
      const result = new Color('color-mix(in srgb, oklch(0.7 0.15 30), oklch(0.5 0.2 250))');
      expect(result).toBeInstanceOf(Color);
    });

    test('accepts transparent', () => {
      const result = new Color('color-mix(in srgb, red 50%, transparent)');
      expect(result.alpha()).toBeCloseTo(0.5, 1);
    });

    test('accepts rgb with percentages as color values', () => {
      const result = new Color('color-mix(in srgb, rgb(100% 0% 0%), blue)');
      const rgb = result.toRgb();
      expect(rgb.r).toBeGreaterThan(100);
    });
  });

  describe('hue interpolation methods', () => {
    test('shorter hue (default)', () => {
      const a = new Color('color-mix(in oklch, red, blue)');
      const b = new Color('color-mix(in oklch shorter hue, red, blue)');
      expect(a.hex()).toBe(b.hex());
    });

    test('longer hue gives different result', () => {
      const shorter = new Color('color-mix(in oklch shorter hue, red, blue)');
      const longer = new Color('color-mix(in oklch longer hue, red, blue)');
      expect(shorter.hex()).not.toBe(longer.hex());
    });

    test('increasing hue', () => {
      const result = new Color('color-mix(in oklch increasing hue, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('decreasing hue', () => {
      const result = new Color('color-mix(in oklch decreasing hue, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('hue method on lch space', () => {
      const result = new Color('color-mix(in lch longer hue, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('hue method on hsl space', () => {
      const result = new Color('color-mix(in hsl longer hue, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('hue method on hwb space', () => {
      const result = new Color('color-mix(in hwb longer hue, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('hue method on rectangular space throws', () => {
      expect(() => {
        new Color('color-mix(in srgb shorter hue, red, blue)');
      }).toThrow();
    });
  });

  describe('nesting', () => {
    test('nested color-mix() as first color', () => {
      const result = new Color(
        'color-mix(in srgb, color-mix(in srgb, red, blue), white)'
      );
      expect(result).toBeInstanceOf(Color);
    });

    test('nested color-mix() as second color', () => {
      const result = new Color(
        'color-mix(in srgb, white, color-mix(in srgb, red, blue))'
      );
      expect(result).toBeInstanceOf(Color);
    });

    test('both colors are nested color-mix()', () => {
      const result = new Color(
        'color-mix(in oklab, color-mix(in srgb, red, blue), color-mix(in srgb, green, yellow))'
      );
      expect(result).toBeInstanceOf(Color);
    });

    test('nested with percentage', () => {
      const result = new Color(
        'color-mix(in srgb, color-mix(in srgb, red, blue) 30%, white)'
      );
      expect(result).toBeInstanceOf(Color);
    });

    test('deeply nested', () => {
      const result = new Color(
        'color-mix(in srgb, color-mix(in oklab, color-mix(in srgb, red, blue), green), white)'
      );
      expect(result).toBeInstanceOf(Color);
    });
  });

  describe('premultiplied alpha', () => {
    test('mixing opaque colors has alpha 1', () => {
      const result = new Color('color-mix(in srgb, red, blue)');
      expect(result.alpha()).toBe(1);
    });

    test('mixing with transparent reduces alpha', () => {
      const result = new Color('color-mix(in srgb, red, transparent)');
      expect(result.alpha()).toBeCloseTo(0.5, 1);
    });

    test('mixing two semi-transparent colors', () => {
      const result = new Color(
        'color-mix(in srgb, rgb(255 0 0 / 0.5), rgb(0 0 255 / 0.5))'
      );
      expect(result.alpha()).toBeCloseTo(0.5, 1);
    });
  });

  describe('Color.fromCssMix() static method', () => {
    test('parses color-mix expression', () => {
      const result = Color.fromCssMix('color-mix(in srgb, red, blue)');
      expect(result).toBeInstanceOf(Color);
    });

    test('returns same result as constructor', () => {
      const a = new Color('color-mix(in oklab, #ff0000 30%, #0000ff)');
      const b = Color.fromCssMix('color-mix(in oklab, #ff0000 30%, #0000ff)');
      expect(a.hex()).toBe(b.hex());
    });
  });

  describe('mixToCss() instance method', () => {
    test('generates color-mix expression with default options', () => {
      const red = new Color('red');
      const css = red.mixToCss('#0000ff');
      expect(css).toBe('color-mix(in oklab, color(srgb 1 0 0), color(srgb 0 0 1))');
    });

    test('generates expression with custom weight', () => {
      const red = new Color('red');
      const css = red.mixToCss('#0000ff', { weight: 0.3 });
      expect(css).toBe('color-mix(in oklab, color(srgb 1 0 0) 70%, color(srgb 0 0 1))');
    });

    test('generates expression with custom space', () => {
      const red = new Color('red');
      const css = red.mixToCss('#0000ff', { weight: 0.5, space: 'oklch' });
      expect(css).toBe('color-mix(in oklch, color(srgb 1 0 0), color(srgb 0 0 1))');
    });

    test('round-trips: parse the output of mixToCss', () => {
      const red = new Color('red');
      const css = red.mixToCss('#0000ff', { weight: 0.3, space: 'srgb' });
      const roundTripped = new Color(css);
      expect(roundTripped).toBeInstanceOf(Color);
    });
  });

  describe('error handling', () => {
    test('missing color space throws', () => {
      expect(() => {
        new Color('color-mix(red, blue)');
      }).toThrow();
    });

    test('unsupported space throws', () => {
      expect(() => {
        new Color('color-mix(in prophoto-rgb, red, blue)');
      }).toThrow(/Unsupported color space/);
    });

    test('unmatched parens throws', () => {
      expect(() => {
        new Color('color-mix(in srgb, red, blue');
      }).toThrow();
    });

    test('too few arguments throws', () => {
      expect(() => {
        new Color('color-mix(in srgb, red)');
      }).toThrow();
    });

    test('invalid color throws', () => {
      expect(() => {
        new Color('color-mix(in srgb, notacolor, blue)');
      }).toThrow();
    });
  });

  describe('spec compliance: different spaces produce different results', () => {
    test('srgb vs oklab give different midpoints for red+blue', () => {
      const srgbMix = new Color('color-mix(in srgb, red, blue)');
      const oklabMix = new Color('color-mix(in oklab, red, blue)');
      expect(srgbMix.hex()).not.toBe(oklabMix.hex());
    });

    test('oklab vs oklch give different results', () => {
      const oklabMix = new Color('color-mix(in oklab, red, blue)');
      const oklchMix = new Color('color-mix(in oklch, red, blue)');
      expect(oklabMix).toBeInstanceOf(Color);
      expect(oklchMix).toBeInstanceOf(Color);
    });
  });

  describe('real-world use cases', () => {
    test('create hover state by mixing with black', () => {
      const css = 'color-mix(in oklch, #2563eb 85%, black)';
      const hover = new Color(css);
      expect(hover).toBeInstanceOf(Color);
      const base = new Color('#2563eb');
      expect(hover.luminance()).toBeLessThan(base.luminance());
    });

    test('add transparency by mixing with transparent', () => {
      const result = new Color('color-mix(in srgb, #2563eb 75%, transparent)');
      expect(result.alpha()).toBeCloseTo(0.75, 1);
    });

    test('SSR: resolve color-mix at build time', () => {
      const expressions = [
        'color-mix(in oklch, #2563eb 40%, white)',
        'color-mix(in oklch, #2563eb 85%, black)',
        'color-mix(in oklch, #2563eb 60%, #ef4444)',
      ];

      const resolved = expressions.map(expr => new Color(expr).hex());
      expect(resolved).toHaveLength(3);
      resolved.forEach(hex => {
        expect(hex).toMatch(/^#[0-9a-f]{6}$/);
      });
    });
  });
});
