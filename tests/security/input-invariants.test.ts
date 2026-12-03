import { isValidColor } from '../../src/parse/validate';
import { detectFormat, type DetectedFormat } from '../../src/parse/detect';

// The format-specific validators were removed from the public API; their
// behavior is `isValidColor` plus `detectFormat`, which these helpers check.
const validAs = (formats: DetectedFormat[]) => (input: unknown): boolean =>
  typeof input === 'string' && isValidColor(input) && formats.includes(detectFormat(input) as DetectedFormat);
const validRgb = validAs(['rgb', 'rgba']);
import { Color } from '../../src/core/Color';
import { parse } from '../../src/parse/parser';
import { interpolate } from '../../src/scales/interpolate';
import { scale } from '../../src/scales/scale';
import { generatePalette } from '../../src/palette/palette';
import { setAlpha as setAlphaDirect, toHex as toHexDirect } from '../../src/fn/index';

describe('C1 input and security invariants', () => {
  describe('strict CSS tokens and finite colors', () => {
    it('keeps valid compact legacy and modern RGB syntax', () => {
      expect(new Color('rgb(255,222,222)').hex()).toBe('#ffdede');
      expect(new Color('rgb(255 222 222)').hex()).toBe('#ffdede');
      expect(validRgb('rgb(255,222,222)')).toBe(true);
    });

    it.each([
      'rgb(1foo 2bar 3baz)',
      'rgb(1 2 3 / .5 / junk)',
      'rgb(1, 2, 3 / .5)',
      'lab(50% 1foo 2)',
      'color(display-p3 0.2x 0.3 0.4)',
    ])('rejects malformed complete tokens: %s', input => {
      expect(() => new Color(input)).toThrow();
      expect(isValidColor(input)).toBe(false);
    });

    it('clamps CSS alpha but rejects invalid programmatic alpha and components', () => {
      expect(new Color('rgb(255 0 0 / 1.5)').alpha()).toBe(1);
      expect(new Color('rgb(255 0 0 / -0.5)').alpha()).toBe(0);
      expect(() => new Color({ r: 255, g: 0, b: 0, a: Number.NaN })).toThrow();
      expect(() => new Color({ r: Number.POSITIVE_INFINITY, g: 0, b: 0 })).toThrow();
      expect(Color.try({ r: Number.NaN, g: 0, b: 0 })).toBeNull();
      expect(() => toHexDirect({ r: Number.NaN, g: 0, b: 0 })).toThrow();
      expect(() => setAlphaDirect('#ff0000', Number.NaN)).toThrow();
    });

    it('rejects invalid color-mix percentages', () => {
      expect(() => new Color('color-mix(in srgb, red 200%, blue 100%)')).toThrow();
      expect(isValidColor('color-mix(in srgb, red 200%, blue 100%)')).toBe(false);
    });
  });

  describe('finite manipulation and collection parameters', () => {
    const internal = parse('#336699');

    it('rejects non-finite manipulation values', () => {
      expect(() => new Color('#336699').lighten(Number.NaN)).toThrow();
      expect(() => new Color('#336699').adjustHue(Number.POSITIVE_INFINITY)).toThrow();
      expect(() => new Color('#336699').setAlpha(Number.NaN)).toThrow();
      expect(() => new Color('#336699').mix('#fff', Number.NaN)).toThrow();
    });

    it('requires finite integer collection sizes and positions', () => {
      expect(() => scale(internal, internal, { steps: 2.5 })).toThrow();
      expect(() => scale(internal, internal, { steps: Number.POSITIVE_INFINITY })).toThrow();
      expect(() => generatePalette(internal, { steps: Number.NaN })).toThrow();
      expect(() => interpolate([internal, internal], Number.NaN)).toThrow();
    });
  });
});
