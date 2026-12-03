import { Color, ColorError, parse } from '../../src/index';
import {
  mixToCss,
  parseColorMix,
} from '../../src/fn/index';
import { detectFormat } from '../../src/parse/detect';

describe('CSS color-mix public contract', () => {
  test('preserves encoded Display-P3 operands, alpha, decimal weight, and class/direct parity', () => {
    const first = { space: 'p3' as const, r: 0.8, g: 0.2, b: 0.1, alpha: 0.4 };
    const second = { space: 'p3' as const, r: 0.1, g: 0.8, b: 0.2, alpha: 0.6 };
    const options = { space: 'display-p3' as const, weight: 0.1234 };

    const classCss = new Color(first).mixToCss(second, options);
    const directCss = mixToCss(first, second, options);

    expect(directCss).toBe(classCss);
    expect(classCss).toContain('in display-p3');
    expect(classCss).toContain('color(display-p3 0.8 0.2 0.1 / 0.4)');
    expect(classCss).toContain('color(display-p3 0.1 0.8 0.2 / 0.6)');
    expect(classCss).toContain('87.66%');
    expect(classCss).not.toContain('#');

    const fromClass = Color.fromCssMix(classCss);
    const fromDirect = new Color(parseColorMix(directCss));
    expect(fromDirect.equals(fromClass, 0)).toBe(true);
    expect(fromClass.alpha()).toBeCloseTo(0.42468, 10);
  });

  test('preserves out-of-P3 OKLCH operands and meaningful percentage precision', () => {
    const first = new Color('oklch(0.7 0.3 140 / 0.75)');
    const second = 'oklch(0.6 0.4 300 / 0.25)';
    const options = { space: 'oklch' as const, weight: 0.12345678 };

    const css = first.mixToCss(second, options);

    expect(css).toContain('oklch(0.699999997068 0.300000017333 139.999995407936 / 0.75)');
    expect(css).toContain('oklch(0.599999994407 0.399999984881 300.000001294829 / 0.25)');
    expect(css).toContain('87.654322%');
    expect(css).not.toContain('#00c500');
    expect(mixToCss('oklch(0.7 0.3 140 / 0.75)', second, options)).toBe(css);
    expect(() => Color.fromCssMix(css)).not.toThrow();
  });

  test.each([
    'srgb',
    'srgb-linear',
    'hsl',
    'hwb',
    'lab',
    'lch',
    'oklab',
    'oklch',
    'xyz',
    'xyz-d65',
    'display-p3',
  ] as const)('emits and parses supported interpolation space %s', space => {
    const css = mixToCss('red', 'blue', { space, weight: 0.25 });
    expect(css).toContain(`in ${space}`);
    expect(() => Color.fromCssMix(css)).not.toThrow();
  });

  test('normalizes runtime case and surrounding whitespace for supported spaces', () => {
    expect(mixToCss('red', 'blue', { space: '  OKLCH  ' as never })).toBe(
      'color-mix(in oklch, color(srgb 1 0 0), color(srgb 0 0 1))'
    );
  });

  test.each(['banana', 'p3', 'hsv', 'cmyk', '--custom-profile', ''])(
    'rejects unsupported interpolation space %j',
    space => {
      expect(() => mixToCss('red', 'blue', { space: space as never })).toThrow(ColorError);
    }
  );

  test.each([NaN, Infinity, -Infinity, -0.0001, 1.0001])(
    'rejects invalid mix weight %s',
    weight => {
      expect(() => mixToCss('red', 'blue', { weight })).toThrow(ColorError);
    }
  );

  test('uses one complementary percentage and keeps endpoint weights valid', () => {
    expect(mixToCss('red', 'blue', { weight: 0.5 })).toBe(
      'color-mix(in oklab, color(srgb 1 0 0), color(srgb 0 0 1))'
    );
    expect(mixToCss('red', 'blue', { weight: 0 })).toContain('color(srgb 1 0 0) 100%');
    expect(mixToCss('red', 'blue', { weight: 1 })).toContain('color(srgb 1 0 0) 0%');
  });

  test('preserves operand precision and alpha at endpoint weights', () => {
    const original = new Color('rgb(12 34 56 / 0.1)');
    const expression = original.mixToCss('white', { weight: 0, space: 'srgb' });
    const resolved = Color.fromCssMix(expression);

    expect(expression).toContain('/ 0.1');
    expect(resolved.equals(original, 1e-10)).toBe(true);
    expect(resolved.alpha()).toBeCloseTo(0.1, 12);
  });

  test.each([
    'color-mix(IN SRGB, red, blue)',
    'COLOR-MIX(in srgb, red, blue)',
  ])('accepts case-insensitive color-mix keywords: %s', expression => {
    expect(() => Color.fromCssMix(expression)).not.toThrow();
  });

  test.each([
    'color-mix(in srgb garbage, red, blue)',
    'color-mix(in srgb, red 50%garbage, blue)',
    'color-mix(in srgb, red 10..5%, blue)',
  ])('rejects trailing interpolation or percentage garbage: %s', expression => {
    expect(() => Color.fromCssMix(expression)).toThrow(ColorError);
  });

  test('rejects a Symbol weight with ColorError', () => {
    expect(() => mixToCss('red', 'blue', { weight: Symbol('x') as any })).toThrow(ColorError);
  });

  test.each(['red', '#ff0000', 'oklch(0.7 0.2 30)', ' color(display-p3 1 0 0) '])(
    'color-mix-specific entry points reject ordinary color %j',
    input => {
      expect(() => Color.fromCssMix(input)).toThrow(/Expected a color-mix/i);
      expect(() => parseColorMix(input)).toThrow(/Expected a color-mix/i);
      expect(() => new Color(input)).not.toThrow();
    }
  );

  test('strict public entry points retain nested, case-insensitive, whitespace-tolerant parsing', () => {
    const expression = '  COLOR-MIX(in oklab, COLOR-MIX(in srgb, red, blue), white)  ';
    const constructor = new Color(expression);
    const fromClass = Color.fromCssMix(expression);
    const fromDirect = new Color(parseColorMix(expression));

    expect(fromClass.equals(constructor, 0)).toBe(true);
    expect(fromDirect.equals(constructor, 0)).toBe(true);
    expect(parse('red').space).toBe('srgb-linear');
  });

  test('reports color-mix source identity instead of fabricating hex', () => {
    const expression = ' color-mix(in srgb, red, blue) ';
    const constructed = new Color(expression);
    const fromFactory = Color.fromCssMix(expression);

    expect(detectFormat(expression)).toBe('color-mix');
    expect(constructed.format()).toBe('color-mix');
    expect(fromFactory.format()).toBe('color-mix');
    expect(constructed.clone().format()).toBe('color-mix');
    expect(constructed.lighten(5).format()).toBe('color-mix');
    expect(new Color(expression).toGamut().format()).toBe('color-mix');
  });
});
