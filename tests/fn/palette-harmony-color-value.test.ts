import {
  triadic,
  palette,
  lighten,
  darken,
  mix,
  toHex,
} from '../../src/fn/index';
import { Color } from '../../src/core/Color';

describe('fn collections and transforms return CSS strings', () => {
  test('collections return strings with their documented cardinality and alpha', () => {
    const input = 'rgb(32 64 128 / 40%)';
    const cases = [
      [triadic(input), 3],
      [palette(input, { steps: 7 }), 7],
    ] as const;

    for (const [values, expectedLength] of cases) {
      expect(values).toHaveLength(expectedLength);
      values.forEach(value => {
        expect(typeof value).toBe('string');
        expect(new Color(value).alpha()).toBeCloseTo(0.4, 2);
      });
    }
  });

  test('in-sRGB results are plain hex', () => {
    expect(palette('#7c3aed')).toContain('#7c3aed');
    palette('#7c3aed').forEach(value => expect(value).toMatch(/^#[0-9a-f]{6}$/));
    expect(darken('#7c3aed', 10)).toBe('#6d22da');
    expect(mix('#ff0000', '#0000ff', 0.5)).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('wide-gamut results survive instead of being silently clipped to hex', () => {
    const wideGamut = 'color(display-p3 1 0 0)';
    const harmony = triadic(wideGamut);
    expect(harmony[0]).toMatch(/^color\(display-p3 /);
    expect(new Color(harmony[0]).isInGamut('srgb')).toBe(false);
    expect(new Color(harmony[0]).deltaE(wideGamut)).toBeLessThan(0.1);

    // Beyond sRGB the result is color(display-p3 …) or, past P3, oklch(…).
    expect(darken(wideGamut, 10)).toMatch(/^(color\(display-p3|oklch\()/);
    expect(lighten(wideGamut, 5)).toMatch(/^(color\(display-p3|oklch\()/);
    expect(new Color(darken(wideGamut, 10)).isInGamut('srgb')).toBe(false);
    // Hex stays available, and explicit, when clipping is wanted.
    expect(toHex(wideGamut)).toBe('#ff0000');
  });

  test('direct and class collection APIs agree', () => {
    const direct = palette('oklch(0.65 0.3 28)', { steps: 5 });
    const classColors = new Color('oklch(0.65 0.3 28)').palette({ steps: 5 });
    expect(direct).toEqual(classColors.map(color => color.css()));
  });

  test('serialized P3 never prints a negative zero', () => {
    expect(new Color('color(display-p3 1 0 0)').css()).toBe('color(display-p3 1.00000 0.00000 0.00000)');
  });
});
