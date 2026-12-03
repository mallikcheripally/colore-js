import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';
import * as fn from '../../src/fn/index';

describe('setOklch', () => {
  test('sets each channel exactly and keeps the others', () => {
    const source = new Color('#64748b');
    const { l, c, h } = source.toOklch();

    const lighter = source.setOklch({ l: 0.7 }).toOklch();
    expect(lighter.l).toBeCloseTo(0.7, 6);
    expect(lighter.c).toBeCloseTo(c, 6);
    expect(lighter.h).toBeCloseTo(h, 3);

    const green = source.setOklch({ h: 150 }).toOklch();
    expect(green.h).toBeCloseTo(150, 3);
    expect(green.l).toBeCloseTo(l, 6);

    const all = source.setOklch({ l: 0.5, c: 0.1, h: -30 }).toOklch();
    expect(all.l).toBeCloseTo(0.5, 6);
    expect(all.c).toBeCloseTo(0.1, 6);
    expect(all.h).toBeCloseTo(330, 3);
  });

  test('keeps alpha and is immutable', () => {
    const source = new Color('#7c3aed80');
    const result = source.setOklch({ l: 0.4 });
    expect(result.alpha()).toBeCloseTo(source.alpha(), 6);
    expect(source.hex()).toBe('#7c3aed80');
  });

  test('c: 0 gives the gray of the same lightness; a gray takes chroma only with a hue', () => {
    const gray = fn.setOklch('#7c3aed', { c: 0 });
    expect(new Color(gray).toOklch().c).toBeLessThan(0.002);
    expect(fn.setOklch('#808080', { c: 0.1, h: 250 })).toBe('#4f84ba');
    expect(() => fn.setOklch('#808080', { c: 0.1 })).toThrow(/Pass h too/);
    expect(fn.setOklch('#808080', { l: 0.3 })).toMatch(/^#/);
  });

  test('is not gamut-mapped, like lighten and saturate', () => {
    expect(fn.setOklch('#2563eb', { l: 0.7 })).toBe('oklch(0.70000 0.21521 262.88)');
    expect(new Color('#2563eb').setOklch({ l: 0.7 }).isInGamut('srgb')).toBe(false);
  });

  test('class and /fn agree', () => {
    for (const channels of [{ l: 0.3 }, { c: 0.05 }, { h: 10 }, { l: 0.8, c: 0.02, h: 200 }]) {
      expect(fn.setOklch('#16a34a', channels)).toBe(new Color('#16a34a').setOklch(channels).css());
    }
  });

  test.each([
    [{ l: 60 }, /For 60%, pass 0\.6/],
    [{ l: -0.1 }, /between 0 and 1/],
    [{ c: 20 }, /For 20%, pass 0\.08/],
    [{ c: -0.1 }, /0 or more/],
    [{ h: Infinity }, /finite number of degrees/],
    [{}, /at least one of l, c or h/],
    [{ lightness: 0.5 }, /Unknown setOklch option: lightness/],
  ])('rejects %p with a fix', (channels, message) => {
    expect(() => fn.setOklch('#7c3aed', channels as never)).toThrow(ColorError);
    expect(() => fn.setOklch('#7c3aed', channels as never)).toThrow(message);
  });
});
