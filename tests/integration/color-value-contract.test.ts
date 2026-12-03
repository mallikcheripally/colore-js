import { Color, parse } from '../../src/index';
import {
  lighten,
  parse as parseDirect,
  parseColorMix,
  toHex,
} from '../../src/fn/index';
import type { ColorInput, ColorValue, TaggedColorObject } from '../../src/core/types';

describe('tagged ColorValue and object input contract', () => {
  it('makes parser results safely composable with class and direct APIs', () => {
    const parsed = parse('#ff0000');

    expect(parsed).toEqual({
      space: 'srgb-linear',
      r: 1,
      g: 0,
      b: 0,
      alpha: 1,
    });
    expect(toHex(parsed)).toBe('#ff0000');
    expect(lighten(parsed, 10)).toBe(lighten('#ff0000', 10));
    expect(new Color(parsed).hex()).toBe('#ff0000');
  });

  it('returns the same stable value contract from both public parsers', () => {
    const rootValue: ColorValue = parse('rgb(51 102 153 / 0.4)');
    const directValue: ColorValue = parseDirect('rgb(51 102 153 / 0.4)');
    const mixedValue: ColorValue = parseColorMix(
      'color-mix(in srgb, rgb(255 0 0 / 0.5), blue)'
    );

    expect(rootValue).toEqual(directValue);
    expect(rootValue.space).toBe('srgb-linear');
    expect(rootValue.alpha).toBeCloseTo(0.4, 10);
    expect(mixedValue.space).toBe('srgb-linear');
    expect(toHex(mixedValue)).toMatch(/^#[0-9a-f]{8}$/);
    expect(new Color(mixedValue).alpha()).toBeCloseTo(mixedValue.alpha, 10);
  });

  it('uses explicit tags for object shapes that cannot identify their space', () => {
    const lab: ColorInput = { space: 'lab', l: 0.5, a: 0.1, b: 0.1, alpha: 0.35 };
    const oklab: ColorInput = { space: 'oklab', l: 0.5, a: 0.1, b: 0.1, alpha: 0.35 };

    expect(new Color(lab).hex()).not.toBe(new Color(oklab).hex());
    expect(new Color(lab).alpha()).toBe(0.35);
    expect(toHex(lab)).toBe(new Color(lab).hex());
    expect(toHex(oklab)).toBe(new Color(oklab).hex());

    expect(() => new Color({ l: 0.5, a: 0.1, b: 0.1 } as never)).toThrow(
      /Ambiguous.*lab.*oklab/i
    );
    expect(() => toHex({ l: 0.5, c: 0.1, h: 20 } as never)).toThrow(
      /Ambiguous.*lch.*oklch/i
    );
  });

  it('distinguishes tagged P3 channels from legacy 8-bit RGB channels', () => {
    const p3: ColorInput = { space: 'p3', r: 1, g: 0, b: 0, alpha: 0.5 };
    const legacyRgb: ColorInput = { r: 1, g: 0, b: 0, alpha: 0.5 };

    expect(toHex(p3)).toBe(new Color(p3).hex());
    expect(toHex(p3)).not.toBe(toHex(legacyRgb));
    expect(new Color(p3).alpha()).toBe(0.5);
  });

  it.each([
    'srgb',
    'hsl',
    'hsv',
    'hwb',
    'lab',
    'lch',
    'oklab',
    'oklch',
    'xyz',
    'p3',
  ] as const)('round-trips tagged toObject(%s) output', space => {
    const original = new Color('rgb(59 130 246 / 0.25)');
    const object: TaggedColorObject = original.toObject(space);
    const restored = new Color(object);

    expect(object.space).toBe(space);
    expect(restored.toRgb().r).toBeCloseTo(original.toRgb().r, 0);
    expect(restored.toRgb().g).toBeCloseTo(original.toRgb().g, 0);
    expect(restored.toRgb().b).toBeCloseTo(original.toRgb().b, 0);
    expect(restored.alpha()).toBeCloseTo(0.25, 10);
  });

  it('round-trips the typed P3 output without falling through to legacy RGB', () => {
    const original = new Color('rgb(59 130 246 / 0.25)');
    const p3 = original.toP3();
    const restored = new Color(p3);

    expect(p3.space).toBe('p3');
    expect(restored.hex()).toBe(original.hex());
    expect(restored.alpha()).toBe(0.25);
  });

  it('keeps legacy unambiguous object inputs working', () => {
    expect(toHex({ r: 255, g: 0, b: 0 })).toBe('#ff0000');
    expect(toHex({ h: 0, s: 100, l: 50 })).toBe('#ff0000');
    expect(toHex({ h: 0, s: 100, v: 100 })).toBe('#ff0000');
    expect(toHex({ h: 0, w: 0, b: 0 })).toBe('#ff0000');
    expect(toHex({ space: undefined, r: 255, g: 0, b: 0 } as never)).toBe('#ff0000');
  });
});
