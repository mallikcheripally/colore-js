// Expected values come from CSS Color 4 (§§4.4, 13), CSS Color 5 (§3),
// and the WPT color-computed-color-mix-function suite.

import { Color, parse as rootParse } from '../../src/index';
import { parseColorMix as parseColorMixFn } from '../../src/fn/index';

type Channels = Readonly<{ r: number; g: number; b: number; alpha: number }>;

function expectChannelsClose(actual: Channels, expected: Channels, precision = 5): void {
  expect(actual.r).toBeCloseTo(expected.r, precision);
  expect(actual.g).toBeCloseTo(expected.g, precision);
  expect(actual.b).toBeCloseTo(expected.b, precision);
  expect(actual.alpha).toBeCloseTo(expected.alpha, precision);
}

function expectPublicSurfaces(
  expression: string,
  expectedColor: string,
  precision = 5
): void {
  const expected = rootParse(expectedColor);
  const parsedByRoot = rootParse(expression);
  const parsedByFn = parseColorMixFn(expression);

  for (const actual of [parsedByRoot, parsedByFn]) {
    expectChannelsClose(actual, expected, precision);
  }

  const expectedClass = new Color(expectedColor);
  const tolerance = 10 ** -(precision - 1);
  expect(new Color(expression).equals(expectedClass, tolerance)).toBe(true);
  expect(Color.fromCssMix(expression).equals(expectedClass, tolerance)).toBe(true);
}

function expectHueClose(actual: number, expected: number, precision = 4): void {
  const delta = Math.abs((((actual - expected) % 360) + 540) % 360 - 180);
  expect(delta).toBeCloseTo(0, precision);
}

describe('LGC-015 CSS missing/powerless component interpolation', () => {
  describe('rectangular spaces and missing components', () => {
    test.each([
      {
        space: 'srgb',
        expression:
          'color-mix(in srgb, color(srgb 0.1 0.2 none), color(srgb 0.5 0.6 0.7))',
        expected: 'color(srgb 0.3 0.4 0.7)',
      },
      {
        space: 'display-p3',
        expression:
          'color-mix(in display-p3, color(display-p3 0.1 0.2 none), color(display-p3 0.5 0.6 0.7))',
        expected: 'color(display-p3 0.3 0.4 0.7)',
      },
      {
        space: 'lab',
        expression: 'color-mix(in lab, lab(10 20 none), lab(50 60 70))',
        expected: 'lab(30 40 70)',
      },
      {
        space: 'oklab',
        expression: 'color-mix(in oklab, oklab(0.1 0.2 none), oklab(0.5 0.6 0.7))',
        expected: 'oklab(0.3 0.4 0.7)',
      },
    ])('$space carries one missing same-space component', ({ expression, expected }) => {
      expectPublicSurfaces(expression, expected, 5);
    });

    test('sRGB-linear carries the analogous encoded-sRGB component after conversion', () => {
      const expression =
        'color-mix(in srgb-linear, color(srgb none 0.2 0.3), color(srgb 0.5 0.6 0.7))';
      const actual = rootParse(expression);
      const firstWithConversionZero = rootParse('color(srgb 0 0.2 0.3)');
      const second = rootParse('color(srgb 0.5 0.6 0.7)');

      expect(actual.r).toBeCloseTo(second.r, 8);
      expect(actual.g).toBeCloseTo((firstWithConversionZero.g + second.g) / 2, 8);
      expect(actual.b).toBeCloseTo((firstWithConversionZero.b + second.b) / 2, 8);
      expect(actual.alpha).toBe(1);
    });

    test.each(['xyz', 'xyz-d65'] as const)(
      '%s carries encoded-sRGB red to the analogous X component',
      space => {
        const expression =
          `color-mix(in ${space}, color(srgb none 0.2 0.3), color(srgb 0.5 0.6 0.7))`;
        const actual = new Color(expression).toXyz();
        const firstWithConversionZero = new Color('color(srgb 0 0.2 0.3)').toXyz();
        const second = new Color('color(srgb 0.5 0.6 0.7)').toXyz();

        expect(actual.x).toBeCloseTo(second.x, 7);
        expect(actual.y).toBeCloseTo((firstWithConversionZero.y + second.y) / 2, 7);
        expect(actual.z).toBeCloseTo((firstWithConversionZero.z + second.z) / 2, 7);
      }
    );

    test('one missing alpha is copied before premultiplication', () => {
      expectPublicSurfaces(
        'color-mix(in srgb, color(srgb 0.1 0.2 0.3 / none), color(srgb 0.5 0.6 0.7 / 0.5))',
        'color(srgb 0.3 0.4 0.5 / 0.5)',
        6
      );
    });

    test('both missing components and alpha remain missing until terminal resolution', () => {
      expectPublicSurfaces(
        'color-mix(in srgb, color(srgb none 0.2 0.3 / none), color(srgb none 0.6 0.7 / none))',
        'color(srgb 0 0.4 0.5 / 0)',
        6
      );
    });
  });

  describe('analogous individual components and remaining sets', () => {
    test('all missing RGB components carry as the remaining set into OKLab', () => {
      expectPublicSurfaces(
        'color-mix(in oklab, color(srgb none none none), oklab(0.5 0.1 -0.1))',
        'oklab(0.5 0.1 -0.1)',
        6
      );
    });

    test('both missing Lab opponent axes carry as a set into LCH', () => {
      expectPublicSurfaces(
        'color-mix(in lch, lab(50 none none), lch(70 40 120))',
        'lch(60 40 120)',
        5
      );
    });

    test('both missing HWB non-hue axes carry as a set into HSL', () => {
      expectPublicSurfaces(
        'color-mix(in hsl, hwb(30 none none), hsl(120 40% 60%))',
        'hsl(75 40% 60%)',
        5
      );
    });

    test('HSL lightness is individually analogous to Lab-family L', () => {
      // CSS Color 4's analogous-component table has one unrestricted
      // Lightness `L` category. The missing HSL L therefore carries into LCH
      // and borrows 70; the conversion-produced powerless hue borrows 120.
      expectPublicSurfaces(
        'color-mix(in lch, hsl(30 40% none), lch(70 20 120))',
        'lch(70 10 120)',
        5
      );
    });

    test('HSL saturation is individually analogous to OKLCH chroma', () => {
      // The table's Colorfulness row explicitly groups `S` with `C`. The
      // first color converts as 40% sRGB gray (OKLCH L=0.510278355), then its
      // carried missing C borrows 0.1 and its powerless hue borrows 120.
      expectPublicSurfaces(
        'color-mix(in oklch, hsl(30 none 40%), oklch(0.7 0.1 120))',
        'oklch(0.6051391775 0.1 120)',
        5
      );
    });

    test('only analogous LCH hue carries across conversion to OKLCH', () => {
      // CSS Color 4 section 13.2 worked example. The missing P3 blue is not
      // analogous to an OKLCH component and therefore converts as zero.
      const expression =
        'color-mix(in oklch, lch(50% 0.02 none), color(display-p3 0.7 0.5 none))';
      const result = new Color(expression).toOklch();

      expect(result.l).toBeCloseTo(0.602545, 4);
      expect(result.c).toBeCloseTo(0.07615, 4);
      expectHueClose(result.h, 78.748, 2);
    });
  });

  describe('conversion-produced powerless hue thresholds', () => {
    test('HSL conversion drops hue below epsilon but retains it above epsilon', () => {
      const below = new Color(
        'color-mix(in hsl, color(srgb 0.5 0.5 0.500004), hsl(120 100% 50%))'
      ).toHsl();
      const above = new Color(
        'color-mix(in hsl, color(srgb 0.5 0.5 0.50002), hsl(120 100% 50%))'
      ).toHsl();

      expectHueClose(below.h, 120, 2);
      expectHueClose(above.h, 180, 2);
    });

    test('HWB conversion drops hue below epsilon but retains it above epsilon', () => {
      const below = new Color(
        'color-mix(in hwb, color(srgb 0.5 0.5 0.500004), hwb(120 0% 0%))'
      ).toHwb();
      const above = new Color(
        'color-mix(in hwb, color(srgb 0.5 0.5 0.50002), hwb(120 0% 0%))'
      ).toHwb();

      expectHueClose(below.h, 120, 2);
      expectHueClose(above.h, 180, 2);
    });

    test('LCH conversion uses the specified C <= 0.0015 epsilon', () => {
      const below = new Color('color-mix(in lch, lab(50 0.001 0), lch(50 10 120))').toLch();
      const above = new Color('color-mix(in lch, lab(50 0.002 0), lch(50 10 120))').toLch();

      expectHueClose(below.h, 120, 2);
      expectHueClose(above.h, 60, 2);
    });

    test('OKLCH conversion uses the specified C <= 0.000004 epsilon', () => {
      const below = new Color(
        'color-mix(in oklch, oklab(0.5 0.000003 0), oklch(0.5 0.1 120))'
      ).toOklch();
      const above = new Color(
        'color-mix(in oklch, oklab(0.5 0.000005 0), oklch(0.5 0.1 120))'
      ).toOklch();

      expectHueClose(below.h, 120, 2);
      expectHueClose(above.h, 60, 2);
    });
  });

  describe('explicitly authored powerless hues remain numeric', () => {
    test.each([
      {
        space: 'hsl',
        expression: 'color-mix(in hsl, hsl(0 0% 50%), hsl(120 100% 50%))',
        readHue: (color: Color) => color.toHsl().h,
      },
      {
        space: 'hwb',
        expression: 'color-mix(in hwb, hwb(0 50% 50%), hwb(120 0% 0%))',
        readHue: (color: Color) => color.toHwb().h,
      },
      {
        space: 'lch',
        expression: 'color-mix(in lch, lch(50 0 0), lch(50 10 120))',
        readHue: (color: Color) => color.toLch().h,
      },
      {
        space: 'oklch',
        expression: 'color-mix(in oklch, oklch(0.5 0 0), oklch(0.5 0.1 120))',
        readHue: (color: Color) => color.toOklch().h,
      },
    ])('$space retains an authored numeric powerless hue', ({ expression, readHue }) => {
      expectHueClose(readHue(new Color(expression)), 60, 3);
    });
  });

  describe('transparent, zero alpha, and premultiplied alpha', () => {
    test('rectangular components use premultiplied alpha', () => {
      expectPublicSurfaces(
        'color-mix(in srgb, color(srgb 0.1 0.2 0.3 / 0.5), color(srgb 0.5 0.6 0.7 / 0.8))',
        'color(srgb 0.3461539 0.4461539 0.5461539 / 0.65)',
        6
      );
    });

    test('polar non-hue axes are premultiplied but hue is not', () => {
      expectPublicSurfaces(
        'color-mix(in lch, lch(10 20 30 / 0.4), lch(50 60 70 / 0.8))',
        'lch(36.666664 46.666664 50 / 0.6)',
        5
      );
    });

    test.each([
      {
        space: 'hsl',
        transparent: 'transparent',
        zeroAlpha: 'hsl(120 10% 20% / 0)',
        opaque: 'hsl(30 30% 40%)',
        readHue: (color: Color) => color.toHsl().h,
      },
      {
        space: 'hwb',
        transparent: 'transparent',
        zeroAlpha: 'hwb(120 10% 20% / 0)',
        opaque: 'hwb(30 30% 40%)',
        readHue: (color: Color) => color.toHwb().h,
      },
      {
        space: 'lch',
        transparent: 'transparent',
        zeroAlpha: 'lch(0.1 0.2 120 / 0)',
        opaque: 'lch(0.3 0.4 30)',
        readHue: (color: Color) => color.toLch().h,
      },
      {
        space: 'oklch',
        transparent: 'transparent',
        zeroAlpha: 'oklch(0.1 0.2 120 / 0)',
        opaque: 'oklch(0.3 0.4 30)',
        readHue: (color: Color) => color.toOklch().h,
      },
    ])(
      '$space distinguishes converted transparent hue from authored alpha-zero hue',
      ({ space, transparent, zeroAlpha, opaque, readHue }) => {
        const fromTransparent = new Color(
          `color-mix(in ${space}, ${transparent}, ${opaque})`
        );
        const fromExplicitZero = new Color(
          `color-mix(in ${space}, ${zeroAlpha}, ${opaque})`
        );

        expectHueClose(readHue(fromTransparent), 30, 2);
        expectHueClose(readHue(fromExplicitZero), 75, 2);
        expect(fromTransparent.alpha()).toBeCloseTo(0.5, 8);
        expect(fromExplicitZero.alpha()).toBeCloseTo(0.5, 8);
      }
    );
  });

  describe('zero weights and hue interpolation methods', () => {
    test('missing fix-up occurs before a zero-weight endpoint is interpolated', () => {
      expectPublicSurfaces(
        'color-mix(in oklch, oklch(0.1 0.2 30 / 25%) 0%, oklch(0.5 none none / none))',
        'oklch(0.5 0.2 30 / 0.25)',
        6
      );
    });

    const polarCases = [
      {
        space: 'hsl',
        first: 'hsl(none 40% 50%)',
        second: 'hsl(30 40% 50%)',
        expected: 'hsl(30 40% 50%)',
      },
      {
        space: 'hwb',
        first: 'hwb(none 20% 30%)',
        second: 'hwb(30 20% 30%)',
        expected: 'hwb(30 20% 30%)',
      },
      {
        space: 'lch',
        first: 'lch(50 20 none)',
        second: 'lch(50 20 30)',
        expected: 'lch(50 20 30)',
      },
      {
        space: 'oklch',
        first: 'oklch(0.5 0.2 none)',
        second: 'oklch(0.5 0.2 30)',
        expected: 'oklch(0.5 0.2 30)',
      },
    ] as const;

    test.each(polarCases)('$space default shorter hue fixes missing hue first', item => {
      expectPublicSurfaces(
        `color-mix(in ${item.space}, ${item.first}, ${item.second})`,
        item.expected,
        5
      );
    });

    test.each(polarCases.flatMap(item =>
      ['shorter', 'longer', 'increasing', 'decreasing'].map(method => ({
        ...item,
        method,
        expectedForMethod: method === 'longer'
          ? item.space === 'hsl'
            ? 'hsl(210 40% 50%)'
            : item.space === 'hwb'
              ? 'hwb(210 20% 30%)'
              : item.space === 'lch'
                ? 'lch(50 20 210)'
                : 'oklch(0.5 0.2 210)'
          : item.expected,
      }))
    ))('$space $method hue fixes missing hue before arc selection', item => {
      expectPublicSurfaces(
        `color-mix(in ${item.space} ${item.method} hue, ${item.first}, ${item.second})`,
        item.expectedForMethod,
        5
      );
    });

    const bothMissingHueCases = [
      {
        space: 'hsl',
        color: 'hsl(none 40% 50%)',
        terminal: 'hsl(0 40% 50%)',
      },
      {
        space: 'hwb',
        color: 'hwb(none 20% 30%)',
        terminal: 'hwb(0 20% 30%)',
      },
      {
        space: 'lch',
        color: 'lch(50 20 none)',
        terminal: 'lch(50 20 0)',
      },
      {
        space: 'oklch',
        color: 'oklch(0.5 0.2 none)',
        terminal: 'oklch(0.5 0.2 0)',
      },
    ] as const;

    test.each(bothMissingHueCases.flatMap(item =>
      ['shorter', 'longer', 'increasing', 'decreasing'].map(method => ({ ...item, method }))
    ))('$space $method hue cannot synthesize an arc from two missing hues', item => {
      // CSS Color 4 says two missing components produce a missing result.
      // The public terminal color resolves that missing hue as zero; notably,
      // `longer hue` must not treat two placeholder zeros as numeric equal
      // hues and manufacture a 180-degree midpoint.
      expectPublicSurfaces(
        `color-mix(in ${item.space} ${item.method} hue, ${item.color}, ${item.color})`,
        item.terminal,
        5
      );
    });
  });

  describe('nested missing metadata and public boundaries', () => {
    const nested =
      'color-mix(in hsl, color-mix(in hsl, hsl(none 20% 40%), hsl(none 40% 60%)), hsl(120 100% 50%))';

    test('a nested result retains both-missing hue for the outer interpolation', () => {
      expectPublicSurfaces(nested, 'color(srgb 0.175 0.825 0.175)', 5);
    });

    test('constructor, Color.fromCssMix, root parse, and /fn agree', () => {
      const constructor = new Color(nested);
      const factory = Color.fromCssMix(nested);
      const root = rootParse(nested);
      const direct = parseColorMixFn(nested);

      expect(factory.equals(constructor, 0)).toBe(true);
      expectChannelsClose(direct, root, 12);
      expect(constructor.equals(new Color(root), 0)).toBe(true);
    });

    test('terminal public values are finite and do not expose interpolation metadata', () => {
      const values = [rootParse(nested), parseColorMixFn(nested)];

      for (const value of values) {
        expect(Object.keys(value).sort()).toEqual(['alpha', 'b', 'g', 'r', 'space']);
        expect(Object.getOwnPropertySymbols(value)).toHaveLength(0);
        expect(value.space).toBe('srgb-linear');
        expect([value.r, value.g, value.b, value.alpha].every(Number.isFinite)).toBe(true);
        expect(JSON.parse(JSON.stringify(value))).toEqual(value);
      }
    });
  });

  describe('modern none grammar boundaries', () => {
    test.each([
      'rgb(none, 0, 0)',
      'rgba(none, 0, 0, 0.5)',
      'hsl(none, 0%, 50%)',
      'hsla(none, 0%, 50%, 0.5)',
    ])('rejects none in legacy comma syntax: %s', operand => {
      const expression = `color-mix(in srgb, ${operand}, blue)`;

      expect(() => new Color(expression)).toThrow();
      expect(() => Color.fromCssMix(expression)).toThrow();
      expect(() => rootParse(expression)).toThrow();
      expect(() => parseColorMixFn(expression)).toThrow();
    });

    test.each([
      'rgb(none 0 0)',
      'rgb(0 none 0 / none)',
      'hsl(none 0% 50%)',
      'hsl(120 none 50% / none)',
    ])('accepts none in modern space-separated syntax: %s', operand => {
      const expression = `color-mix(in srgb, ${operand}, blue)`;

      expect(() => new Color(expression)).not.toThrow();
      expect(() => Color.fromCssMix(expression)).not.toThrow();
      expect(() => rootParse(expression)).not.toThrow();
      expect(() => parseColorMixFn(expression)).not.toThrow();
    });
  });
});
