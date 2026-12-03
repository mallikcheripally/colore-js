import { Color } from '../../src/core/Color';
import type { ColorInput, ColorSpace, InternalColor } from '../../src/core/types';
import { normalizeColorInput } from '../../src/core/normalize';
import { mix as mixInternal } from '../../src/manipulation/mix';
import { lighten as lightenInternal } from '../../src/manipulation/lighten';
import { darken as darkenInternal } from '../../src/manipulation/darken';
import {
  darken as darkenDirect,
  lighten as lightenDirect,
  mix as mixDirect,
} from '../../src/fn/index';

type CylindricalCase = {
  space: Extract<ColorSpace, 'hsl' | 'hwb'>;
  first: ColorInput;
  second: ColorInput;
  read: (color: Color) => { h: number; second: number; third: number; alpha: number };
  expectedSecond: number;
  expectedThird: number;
};

const cylindricalCases: CylindricalCase[] = [
  {
    space: 'hsl',
    first: { space: 'hsl', h: 350, s: 20, l: 30, alpha: 0.2 },
    second: { space: 'hsl', h: 10, s: 80, l: 70, alpha: 0.8 },
    read: color => {
      const value = color.toHsl();
      return { h: value.h, second: value.s, third: value.l, alpha: value.alpha };
    },
    expectedSecond: 50,
    expectedThird: 50,
  },
  {
    space: 'hwb',
    first: { space: 'hwb', h: 350, w: 10, b: 20, alpha: 0.2 },
    second: { space: 'hwb', h: 10, w: 30, b: 40, alpha: 0.8 },
    read: color => {
      const value = color.toHwb();
      return { h: value.h, second: value.w, third: value.b, alpha: value.alpha };
    },
    expectedSecond: 20,
    expectedThird: 30,
  },
];

describe('C3 cylindrical mix and lightness endpoint invariants', () => {
  describe.each(cylindricalCases)('$space mix', testCase => {
    test('takes the shortest circular hue path at index zero and linearly mixes other coordinates', () => {
      const first = new Color(testCase.first);
      const second = new Color(testCase.second);
      const firstBefore = first.toObject(testCase.space);
      const secondBefore = second.toObject(testCase.space);

      const midpoint = first.mix(second, 0.5, testCase.space);
      const actual = testCase.read(midpoint);

      expect(Math.min(Math.abs(actual.h), Math.abs(actual.h - 360))).toBeLessThan(1e-7);
      expect(actual.second).toBeCloseTo(testCase.expectedSecond, 8);
      expect(actual.third).toBeCloseTo(testCase.expectedThird, 8);
      expect(actual.alpha).toBeCloseTo(0.5, 12);
      expect(mixDirect(testCase.first, testCase.second, 0.5, testCase.space)).toBe(midpoint.hex());

      expect(first.toObject(testCase.space)).toEqual(firstBefore);
      expect(second.toObject(testCase.space)).toEqual(secondBefore);
    });

    test('takes the same shortest path in reverse and preserves a non-midpoint alpha ratio', () => {
      const reverse = new Color(testCase.second).mix(testCase.first, 0.25, testCase.space);
      const actual = testCase.read(reverse);

      expect(actual.h).toBeCloseTo(5, 8);
      expect(actual.alpha).toBeCloseTo(0.65, 12);
    });
  });

  test('mixes non-wrapping hue normally while keeping the inputs immutable', () => {
    const first = normalizeColorInput({ space: 'hsl', h: 30, s: 20, l: 40, alpha: 0.3 });
    const second = normalizeColorInput({ space: 'hsl', h: 150, s: 80, l: 60, alpha: 0.7 });
    const firstBefore = { ...first };
    const secondBefore = { ...second };

    const result = new Color({ space: 'srgb-linear', ...mixInternal(first, second, 0.25, 'hsl') });
    const hsl = result.toHsl();

    expect(hsl.h).toBeCloseTo(60, 8);
    expect(hsl.s).toBeCloseTo(35, 8);
    expect(hsl.l).toBeCloseTo(45, 8);
    expect(hsl.alpha).toBeCloseTo(0.4, 12);
    expect(first).toEqual(firstBefore);
    expect(second).toEqual(secondBefore);
  });

  test.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rejects a non-finite mix ratio: %s',
    ratio => {
      const red = normalizeColorInput('#ff0000');
      const blue = normalizeColorInput('#0000ff');
      expect(() => mixInternal(red, blue, ratio, 'hsl')).toThrow(/finite/i);
    }
  );

  describe('lighten/darken endpoints', () => {
    const sources = [
      { input: 'rgb(12 34 220 / 0.37)', alpha: 0.37 },
      { input: 'color(display-p3 1 0.2 0.7 / 0.61)', alpha: 0.61 },
      { input: 'lab(55 90 -80 / 0)', alpha: 0 },
    ] as const;

    test.each(sources)('returns exact white/black and preserves alpha for $input', ({ input, alpha }) => {
      const internal = normalizeColorInput(input);
      const before = { ...internal };

      expect(lightenInternal(internal, 100)).toEqual({ r: 1, g: 1, b: 1, alpha });
      expect(darkenInternal(internal, 100)).toEqual({ r: 0, g: 0, b: 0, alpha });
      expect(internal).toEqual(before);

      const lightClass = new Color(input).lighten(100);
      const darkClass = new Color(input).darken(100);
      const alphaHex = Math.round(alpha * 255).toString(16).padStart(2, '0');
      expect(lightClass.hex()).toBe(`#ffffff${alphaHex}`);
      expect(darkClass.hex()).toBe(`#000000${alphaHex}`);
      expect(lightenDirect(input, 100)).toBe(lightClass.hex());
      expect(darkenDirect(input, 100)).toBe(darkClass.hex());
    });

    test('preserves exact no-op values in a new result object', () => {
      const input: InternalColor = { r: 1.2, g: -0.1, b: 0.45, alpha: 0.25 };
      const light = lightenInternal(input, 0);
      const dark = darkenInternal(input, 0);

      expect(light).toEqual(input);
      expect(dark).toEqual(input);
      expect(light).not.toBe(input);
      expect(dark).not.toBe(input);
    });

    test('retains the existing OKLCH interpolation policy for intermediate amounts', () => {
      const source = Color.oklch(0.4, 0.1, 220, 0.45);
      const light = source.lighten(25).toOklch();
      const dark = source.darken(25).toOklch();

      expect(light.l).toBeCloseTo(0.55, 6);
      expect(light.c).toBeCloseTo(0.1, 6);
      expect(light.h).toBeCloseTo(220, 4);
      expect(light.alpha).toBeCloseTo(0.45, 12);

      expect(dark.l).toBeCloseTo(0.3, 6);
      expect(dark.c).toBeCloseTo(0.1, 6);
      expect(dark.h).toBeCloseTo(220, 4);
      expect(dark.alpha).toBeCloseTo(0.45, 12);

      expect(source.lighten(99).toOklch().c).toBeCloseTo(0.1, 5);
      expect(source.darken(99).toOklch().c).toBeCloseTo(0.1, 5);
    });

    test.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1, 101])(
      'rejects invalid lightness operation amount: %s',
      amount => {
        const input: InternalColor = { r: 0.2, g: 0.3, b: 0.4, alpha: 1 };
        expect(() => lightenInternal(input, amount)).toThrow();
        expect(() => darkenInternal(input, amount)).toThrow();
      }
    );
  });
});
