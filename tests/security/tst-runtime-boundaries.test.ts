import { Color } from '../../src/core/Color';
import { ColorError, type MixColorSpace } from '../../src/core/types';
import { resolve as resolveInternal } from '../../src/resolve/resolver';
import { parse } from '../../src/parse/parser';
import { audit } from '../../src/audit/auditor';
import { deltaE2000 } from '../../src/distance/deltaE2000';
import {
  isReadable as isReadableDirect,
  mix as mixDirect,
  palette as paletteDirect,
  simulate as simulateDirect,
  toHex,
} from '../../src/fn/index';

describe('TST release-boundary regressions', () => {
  describe('TST-001 finite internal colors', () => {
    test.each([
      'lab(50 1e308 0)',
      'lch(1e308 1e308 30)',
      'oklab(50% 1e308 0)',
      'oklch(1e308 1e308 30)',
      'color(display-p3 1e308 0 0)',
      'color(srgb 1e308 0 0)',
    ])('rejects CSS input whose conversion overflows: %s', input => {
      expect(() => parse(input)).toThrow(ColorError);
      expect(() => new Color(input)).toThrow(ColorError);
      expect(Color.try(input)).toBeNull();
    });

    test.each([
      { space: 'lab', l: 1e308, a: 0, b: 0, alpha: 1 },
      { space: 'lch', l: 1e308, c: 1e308, h: 30, alpha: 1 },
      { space: 'oklab', l: 1e308, a: 0, b: 0, alpha: 1 },
      { space: 'oklch', l: 1e308, c: 1e308, h: 30, alpha: 1 },
      { space: 'xyz', x: 1e308, y: 1e308, z: 1e308, alpha: 1 },
      { space: 'srgb', r: 1e308, g: 0, b: 0, alpha: 1 },
      { space: 'p3', r: 1e308, g: 0, b: 0, alpha: 1 },
      { r: 1e308, g: 0, b: 0 },
    ])('rejects object input whose conversion overflows', input => {
      expect(() => new Color(input as never)).toThrow(ColorError);
      expect(Color.try(input as never)).toBeNull();
      expect(() => toHex(input as never)).toThrow(ColorError);
    });
  });

  describe('TST-003 achromatic palette singularity', () => {
    test.each(['#000000', '#ffffff', 'transparent'])('returns finite values through the direct API for %s', input => {
      const result = paletteDirect(input, { steps: 2 });

      expect(result).toHaveLength(2);
      result.forEach(color => {
        expect(color).not.toMatch(/NaN|Infinity/);
        expect(new Color(color).hex()).toMatch(/^#[0-9a-f]{6,8}$/);
      });

      const classResult = new Color(input).palette({ steps: 2 });
      expect(classResult.map(color => color.hex()).every(value => !/NaN|Infinity/.test(value))).toBe(true);
    });
  });

  describe('TST-004 zero-iteration resolver truthfulness', () => {
    test('keeps resolver metadata truthful for the exact returned color', () => {
      const result = resolveInternal({}, { maxIterations: 0 });
      expect(result.satisfied).toBe(true);
      expect(result.unsatisfied).toBeUndefined();
      expect(result.iterations).toBe(0);
    });

    test('reports the exact failed field when the returned fallback is unsatisfied', () => {
      const result = resolveInternal(
        { minChroma: 0.2, maxChroma: 0.2 },
        { maxIterations: 0 },
      );

      expect(result.satisfied).toBe(false);
      expect(result.unsatisfied).toEqual(['minChroma']);
    });
  });

  describe('TST-005 audit option validation', () => {
    const colors = { first: '#777777', second: '#777777' };

    test.each([
      ['NaN minDeltaE', { minDeltaE: Number.NaN }],
      ['negative minDeltaE', { minDeltaE: -1 }],
      ['infinite minCvdDeltaE', { minCvdDeltaE: Number.POSITIVE_INFINITY }],
      ['unknown contrast level', { level: 'bogus' }],
      ['unknown gamut', { gamut: 'rec2020' }],
      ['non-boolean switch', { autoPairs: 'yes' }],
      ['empty cvdTypes', { cvdTypes: [] }],
      ['unknown cvd type', { cvdTypes: ['bogus'] }],
      ['sparse cvd type list', { cvdTypes: new Array(1) }],
      ['malformed pair', { pairs: [['first']] }],
      ['sparse pair list', { pairs: new Array(1) }],
      ['unknown option', { surprise: true }],
    ])('rejects %s', (_name, options) => {
      expect(() => audit(colors, options as never)).toThrow(ColorError);
    });

    test.each([null, [], 'options', new Date()])('rejects non-plain-object options: %p', options => {
      expect(() => audit(colors, options as never)).toThrow(ColorError);
    });
  });

  describe('TST-011 runtime controls', () => {
    test('rejects invalid mix spaces in class and direct APIs', () => {
      expect(() => new Color('red').mix('blue', 0.5, 'bogus' as MixColorSpace)).toThrow(ColorError);
      expect(() => mixDirect('red', 'blue', 0.5, 'bogus' as MixColorSpace)).toThrow(ColorError);
    });

    test('rejects invalid Delta E selectors and weights', () => {
      expect(() => new Color('red').deltaE('blue', 'bogus' as never)).toThrow(/use deltaEOK/);

      const red = parse('red');
      const blue = parse('blue');
      for (const weight of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(() => deltaE2000(red, blue, weight, 1, 1)).toThrow(ColorError);
        expect(() => new Color('red').deltaE('blue', 1, weight, 1)).toThrow(ColorError);
      }
    });

    test('rejects invalid simulation types', () => {
      expect(() => new Color('red').simulate('bogus' as never)).toThrow(ColorError);
      expect(() => simulateDirect('red', 'bogus' as never)).toThrow(ColorError);
    });

    test('rejects invalid readability levels', () => {
      expect(() => new Color('black').isReadable('white', 'bogus' as never)).toThrow(ColorError);
      expect(() => isReadableDirect('black', 'white', 'bogus' as never)).toThrow(ColorError);
    });
  });
});
