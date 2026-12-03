import { parse, parseToSpace } from '../../src/parse/parser';
import { ColorError } from '../../src/core/types';

describe('parse', () => {
  describe('hex parsing', () => {
    test('parses 3-digit hex', () => {
      const result = parse('#f00');
      expect(result.alpha).toBe(1);
      // Red in linear space
      expect(result.r).toBeGreaterThan(0.9);
      expect(result.g).toBeLessThan(0.1);
      expect(result.b).toBeLessThan(0.1);
    });

    test('parses 6-digit hex', () => {
      const result = parse('#ff0000');
      expect(result.alpha).toBe(1);
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses 8-digit hex with alpha', () => {
      const result = parse('#ff000080');
      expect(result.alpha).toBeCloseTo(0.5, 2);
    });

    test('parses 4-digit hex with alpha', () => {
      const result = parse('#f00f');
      expect(result.alpha).toBe(1);
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('is case-insensitive', () => {
      const result1 = parse('#FF0000');
      const result2 = parse('#ff0000');
      expect(result1.r).toBeCloseTo(result2.r);
    });
  });

  describe('RGB parsing', () => {
    test('parses rgb() with comma syntax', () => {
      const result = parse('rgb(255, 0, 0)');
      expect(result.alpha).toBe(1);
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses rgb() with space syntax', () => {
      const result = parse('rgb(255 0 0)');
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses rgb() with percentages', () => {
      const result = parse('rgb(100%, 0%, 0%)');
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses rgba() with alpha', () => {
      const result = parse('rgba(255, 0, 0, 0.5)');
      expect(result.alpha).toBe(0.5);
    });

    test('parses rgb() with slash alpha', () => {
      const result = parse('rgb(255 0 0 / 0.5)');
      expect(result.alpha).toBe(0.5);
    });

    test('parses rgb() with percentage alpha', () => {
      const result = parse('rgb(255 0 0 / 50%)');
      expect(result.alpha).toBe(0.5);
    });

    test('handles none keyword', () => {
      const result = parse('rgb(none 0 0)');
      expect(result.r).toBe(0);
    });

    test('handles none alpha keyword', () => {
      const result = parse('rgb(255 0 0 / none)');
      expect(result.alpha).toBe(0);
    });
  });

  describe('HSL parsing', () => {
    test('parses hsl() with comma syntax', () => {
      const result = parse('hsl(0, 100%, 50%)');
      expect(result.alpha).toBe(1);
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses hsl() with space syntax', () => {
      const result = parse('hsl(0 100% 50%)');
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses hsl() with angle units', () => {
      const result1 = parse('hsl(0deg 100% 50%)');
      const result2 = parse('hsl(0rad 100% 50%)');
      const result3 = parse('hsl(0turn 100% 50%)');
      const result4 = parse('hsl(100grad 100% 50%)');
      expect(result1.r).toBeGreaterThan(0.9);
      expect(result2.r).toBeGreaterThan(0.9);
      expect(result3.r).toBeGreaterThan(0.9);
      expect(result4.r).toBeGreaterThan(0);
    });

    test('parses hsla() with alpha', () => {
      const result = parse('hsla(0, 100%, 50%, 0.5)');
      expect(result.alpha).toBe(0.5);
    });

    test('parses hsl() with slash alpha', () => {
      const result = parse('hsl(0 100% 50% / 0.5)');
      expect(result.alpha).toBe(0.5);
    });

    test('handles none hue keyword', () => {
      const result = parse('hsl(none 100% 50%)');
      expect(result).toBeDefined();
    });

    test('handles none saturation keyword', () => {
      const result = parse('hsl(0 none 50%)');
      expect(result).toBeDefined();
    });
  });

  describe('HWB parsing', () => {
    test('parses hwb()', () => {
      const result = parse('hwb(0 0% 0%)');
      expect(result.alpha).toBe(1);
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses hwb() with alpha', () => {
      const result = parse('hwb(0 0% 0% / 0.5)');
      expect(result.alpha).toBe(0.5);
    });

    test('parses hwb() with whiteness', () => {
      const result = parse('hwb(0 50% 0%)');
      expect(result.r).toBeGreaterThan(0.5);
      expect(result.g).toBeGreaterThan(0);
      expect(result.b).toBeGreaterThan(0);
    });
  });

  describe('Lab parsing', () => {
    test('parses lab()', () => {
      const result = parse('lab(50% 40 59.5)');
      expect(result.alpha).toBe(1);
    });

    test('parses lab() with alpha', () => {
      const result = parse('lab(50% 40 59.5 / 0.5)');
      expect(result.alpha).toBe(0.5);
    });

    test('handles none keyword', () => {
      const result = parse('lab(50 none 0)');
      expect(result).toBeDefined();
    });
  });

  describe('LCH parsing', () => {
    test('parses lch()', () => {
      const result = parse('lch(50% 40 59.5)');
      expect(result.alpha).toBe(1);
    });

    test('parses lch() with alpha', () => {
      const result = parse('lch(50% 40 59.5 / 0.5)');
      expect(result.alpha).toBe(0.5);
    });
  });

  describe('OKLab parsing', () => {
    test('parses oklab()', () => {
      const result = parse('oklab(0.5 -0.1 0.1)');
      expect(result.alpha).toBe(1);
    });

    test('parses oklab() with percentage L', () => {
      const result = parse('oklab(50% -0.1 0.1)');
      expect(result).toBeDefined();
    });

    test('parses oklab() with alpha', () => {
      const result = parse('oklab(0.5 -0.1 0.1 / 0.5)');
      expect(result.alpha).toBe(0.5);
    });
  });

  describe('OKLCH parsing', () => {
    test('parses oklch()', () => {
      const result = parse('oklch(0.7 0.15 240)');
      expect(result.alpha).toBe(1);
    });

    test('parses oklch() with percentage L', () => {
      const result = parse('oklch(70% 0.15 240)');
      expect(result).toBeDefined();
    });

    test('parses oklch() with alpha', () => {
      const result = parse('oklch(0.7 0.15 240 / 0.5)');
      expect(result.alpha).toBe(0.5);
    });
  });

  describe('Display P3 parsing', () => {
    test('parses color(display-p3 ...)', () => {
      const result = parse('color(display-p3 1 0 0)');
      expect(result.alpha).toBe(1);
    });

    test('parses P3 with alpha', () => {
      const result = parse('color(display-p3 1 0 0 / 0.5)');
      expect(result.alpha).toBe(0.5);
    });

    test('is case-insensitive', () => {
      const result = parse('COLOR(DISPLAY-P3 1 0 0)');
      expect(result).toBeDefined();
    });
  });

  describe('sRGB color() parsing', () => {
    test('parses color(srgb ...)', () => {
      const result = parse('color(srgb 1 0 0)');
      expect(result.alpha).toBe(1);
      expect(result.r).toBeGreaterThan(0.9);
    });

    test('parses sRGB with alpha', () => {
      const result = parse('color(srgb 1 0 0 / 0.5)');
      expect(result.alpha).toBe(0.5);
    });
  });

  describe('Named colors parsing', () => {
    test('parses common named colors', () => {
      const red = parse('red');
      expect(red.r).toBeGreaterThan(0.9);
      expect(red.g).toBeLessThan(0.1);
      expect(red.b).toBeLessThan(0.1);

      const blue = parse('blue');
      expect(blue.b).toBeGreaterThan(0.9);

      const green = parse('green');
      expect(green.g).toBeGreaterThan(0);
    });

    test('parses special named colors', () => {
      const rebecca = parse('rebeccapurple');
      expect(rebecca).toBeDefined();

      const white = parse('white');
      expect(white.r).toBeGreaterThan(0.9);
      expect(white.g).toBeGreaterThan(0.9);
      expect(white.b).toBeGreaterThan(0.9);
    });

    test('is case-insensitive', () => {
      const result1 = parse('RED');
      const result2 = parse('red');
      expect(result1.r).toBeCloseTo(result2.r);
    });
  });

  describe('Transparent keyword', () => {
    test('parses transparent', () => {
      const result = parse('transparent');
      expect(result.r).toBe(0);
      expect(result.g).toBe(0);
      expect(result.b).toBe(0);
      expect(result.alpha).toBe(0);
    });
  });

  describe('Error handling', () => {
    test('throws on currentcolor', () => {
      expect(() => parse('currentcolor')).toThrow(ColorError);
    });

    test('throws on invalid format', () => {
      expect(() => parse('notacolor')).toThrow(ColorError);
    });

    test('throws on empty string', () => {
      expect(() => parse('')).toThrow(ColorError);
    });

    test('throws on non-string input', () => {
      expect(() => parse(123 as any)).toThrow(ColorError);
      expect(() => parse(null as any)).toThrow(ColorError);
    });

    test('throws on invalid hex', () => {
      expect(() => parse('#gg0000')).toThrow(ColorError);
    });

    test('clamps out-of-range rgb values at parsed-value time', () => {
      expect(parse('rgb(300, 0, 0)')).toEqual({
        space: 'srgb-linear',
        r: 1,
        g: 0,
        b: 0,
        alpha: 1,
      });
    });

    test('clamps out-of-range RGB percentages at parsed-value time', () => {
      expect(parse('rgb(101% 0% 0%)')).toEqual({
        space: 'srgb-linear',
        r: 1,
        g: 0,
        b: 0,
        alpha: 1,
      });
    });

    test('throws on malformed functional syntaxes', () => {
      expect(() => parse('rgb(')).toThrow(ColorError);
      expect(() => parse('hsl(')).toThrow(ColorError);
      expect(() => parse('hwb(')).toThrow(ColorError);
      expect(() => parse('lab(')).toThrow(ColorError);
      expect(() => parse('lch(')).toThrow(ColorError);
      expect(() => parse('oklab(')).toThrow(ColorError);
      expect(() => parse('oklch(')).toThrow(ColorError);
      expect(() => parse('color(display-p3)')).toThrow(ColorError);
      expect(() => parse('color(display-p3 1 0)')).toThrow(ColorError);
      expect(() => parse('color(srgb)')).toThrow(ColorError);
      expect(() => parse('color(srgb 1 0)')).toThrow(ColorError);
      expect(() => parse('hwb(0 0%)')).toThrow(ColorError);
      expect(() => parse('lab(50 20)')).toThrow(ColorError);
      expect(() => parse('lch(50 20)')).toThrow(ColorError);
      expect(() => parse('oklab(0.5 0.1)')).toThrow(ColorError);
      expect(() => parse('oklch(0.5 0.1)')).toThrow(ColorError);
    });

    test('throws on unsupported color() space', () => {
      expect(() => parse('color(rec2020 1 0 0)')).toThrow(
        'Unsupported color space in color() function: color(rec2020 1 0 0)'
      );
    });

    test('wraps non-ColorError parser failures for color-mix', () => {
      expect(() => parse('color-mix(in srgb, red)')).toThrow();
    });
  });

  describe('Whitespace handling', () => {
    test('handles leading and trailing whitespace', () => {
      const result1 = parse('  #ff0000  ');
      const result2 = parse('#ff0000');
      expect(result1.r).toBeCloseTo(result2.r);
    });

    test('handles extra whitespace in functions', () => {
      const result = parse('rgb(  255  ,  0  ,  0  )');
      expect(result.r).toBeGreaterThan(0.9);
    });
  });
});

describe('parseToSpace', () => {
  test('returns color in sRGB space for hex', () => {
    const result = parseToSpace('#ff0000');
    expect(result.space).toBe('srgb');
    if (result.space !== 'srgb') throw new Error('Expected srgb result');
    expect(result.r).toBeCloseTo(1, 6);
    expect(result.g).toBeCloseTo(0, 6);
    expect(result.b).toBeCloseTo(0, 6);
    expect(result.alpha).toBe(1);
  });

  test('returns color in HSL space for hsl()', () => {
    const result = parseToSpace('hsl(0 100% 50%)');
    expect(result.space).toBe('hsl');
    if (result.space !== 'hsl') throw new Error('Expected hsl result');
    expect(result.h).toBeCloseTo(0, 1);
    expect(result.s).toBeCloseTo(100, 1);
    expect(result.l).toBeCloseTo(50, 1);
  });

  test('returns color in HWB space for hwb()', () => {
    const result = parseToSpace('hwb(0 0% 0%)');
    expect(result.space).toBe('hwb');
    if (result.space !== 'hwb') throw new Error('Expected hwb result');
    expect(result.h).toBeCloseTo(0, 1);
  });

  test('covers HWB conversion branches for max channel selection', () => {
    const green = parseToSpace('hwb(120 0% 0%)');
    const blue = parseToSpace('hwb(240 0% 0%)');
    const redWrap = parseToSpace('hwb(330 0% 0%)');

    expect(green.space).toBe('hwb');
    expect(blue.space).toBe('hwb');
    expect(redWrap.space).toBe('hwb');
  });

  test('returns color in OKLab space for oklab()', () => {
    const result = parseToSpace('oklab(0.5 -0.1 0.1)');
    expect(result.space).toBe('oklab');
  });

  test('returns color in OKLCH space for oklch()', () => {
    const result = parseToSpace('oklch(0.7 0.15 240)');
    expect(result.space).toBe('oklch');
  });

  test('returns color in Lab space for lab()', () => {
    const result = parseToSpace('lab(50 40 60)');
    expect(result.space).toBe('lab');
  });

  test('returns color in LCH space for lch()', () => {
    const result = parseToSpace('lch(50 40 60)');
    expect(result.space).toBe('lch');
  });

  test('returns color in P3 space for P3', () => {
    const result = parseToSpace('color(display-p3 1 0 0)');
    expect(result.space).toBe('p3');
  });

  test('includes alpha in result', () => {
    const result = parseToSpace('rgb(255 0 0 / 0.5)');
    expect(result.alpha).toBe(0.5);
  });

  test('returns sRGB space for color(srgb ...)', () => {
    const result = parseToSpace('color(srgb 1 0 0 / 0.5)');
    expect(result.space).toBe('srgb');
    expect(result.alpha).toBeCloseTo(0.5, 3);
  });

  test('throws for parseToSpace invalid inputs and unsupported keywords', () => {
    expect(() => parseToSpace('')).toThrow(ColorError);
    expect(() => parseToSpace('   ')).toThrow(ColorError);
    expect(() => parseToSpace('currentcolor')).toThrow(ColorError);
    expect(() => parseToSpace('not-a-color')).toThrow(ColorError);
    expect(() => parseToSpace(null as any)).toThrow(ColorError);
  });

  test('handles named and transparent inputs in parseToSpace', () => {
    const red = parseToSpace('red');
    const transparent = parseToSpace('transparent');

    expect(red.space).toBe('srgb');
    expect(transparent.space).toBe('srgb');
    expect(transparent.alpha).toBe(0);
  });
});
