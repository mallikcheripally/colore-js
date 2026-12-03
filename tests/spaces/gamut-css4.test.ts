import { Color } from '../../src/core/Color';
import * as fn from '../../src/fn/index';
import { maxChromaInGamut } from '../../src/spaces/gamut';

// Reference implementation (devDependency). Typed loosely: its declarations
// are only reachable through package exports, which this tsconfig does not use.
interface ReferenceColor {
  toGamut(options: { space: string; method: string }): ReferenceColor;
  deltaE(other: ReferenceColor, method: string): number;
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ColorJS: new (...args: unknown[]) => ReferenceColor = require('colorjs.io').default;

function lcg(seed: number) {
  let state = seed;
  return (min: number, max: number) => {
    state = (state * 16807) % 2147483647;
    return min + (state / 2147483647) * (max - min);
  };
}

describe('toGamut matches the CSS Color 4 reference (colorjs.io method "css")', () => {
  test.each(['srgb', 'p3'] as const)('%s', space => {
    const random = lcg(42);
    let compared = 0;
    let worst = 0;
    for (let i = 0; i < 600; i++) {
      const input = `oklch(${random(0.02, 0.98)} ${random(0.05, 0.45)} ${random(0, 360)})`;
      const source = new Color(input);
      if (source.isInGamut(space)) continue;
      const ours = source.toGamut(space);
      expect(ours.isInGamut(space)).toBe(true);
      const reference = new ColorJS(input).toGamut({ space: space === 'p3' ? 'p3' : 'srgb', method: 'css' });
      const [r, g, b] = ours.toArray('srgb-linear');
      worst = Math.max(worst, new ColorJS('srgb-linear', [r, g, b]).deltaE(reference, 'OK'));
      compared++;
    }
    expect(compared).toBeGreaterThan(300);
    expect(worst).toBeLessThan(0.001);
  });

  test('keeps more chroma than chroma reduction alone', () => {
    const source = new Color('color(display-p3 0 1 0)');
    const { l, h } = source.toOklch();
    const mapped = source.toGamut('srgb').toOklch();
    expect(mapped.c).toBeGreaterThan(maxChromaInGamut(l, h, 'srgb'));
    expect(Math.abs(mapped.l - l)).toBeLessThan(0.02);
  });

  test('in-gamut colors and lightness extremes are exact', () => {
    expect(new Color('#7c3aed').toGamut('srgb').hex()).toBe('#7c3aed');
    expect(new Color('oklch(1 0.2 30)').toGamut('srgb').hex()).toBe('#ffffff');
    expect(new Color('oklch(1 0.2 30)').toGamut('p3').hex()).toBe('#ffffff');
    expect(new Color('color(srgb -0.5 -0.5 -0.5 / 0.4)').toGamut('srgb').alpha()).toBeCloseTo(0.4, 6);
  });
});

describe('ramps hold hue and scale chroma with the gamut', () => {
  const chromatic = ['#2563eb', '#fde047', '#16a34a', '#dc2626', '#7c3aed', '#64748b'];

  test.each(chromatic)('%s keeps its hue on every step, inside sRGB', seed => {
    const sourceHue = new Color(seed).toOklch().h;
    for (const value of fn.palette(seed)) {
      const color = new Color(value);
      expect(color.isInGamut('srgb')).toBe(true);
      const { c, h } = color.toOklch();
      // 8-bit hex rounding moves the hue of low-chroma steps a little.
      if (c > 0.03) expect(Math.abs(((h - sourceHue + 540) % 360) - 180)).toBeLessThan(2);
    }
  });

  test('a light brand keeps vivid neighbours', () => {
    const [, brand, next] = fn.palette('#fde047').map(value => new Color(value).toOklch().c);
    expect(next).toBeGreaterThan(brand * 0.9);
  });

  test('no step is more colorful than the input', () => {
    const inputChroma = new Color('#111827').toOklch().c;
    for (const value of fn.palette('#111827')) {
      expect(new Color(value).toOklch().c).toBeLessThan(inputChroma + 0.003);
    }
  });
});

describe('harmonies stay in the input gamut', () => {
  test('an sRGB input gets sRGB partners at exact hue spacing', () => {
    const input = new Color('#7c3aed');
    const [, second, third] = input.triadic();
    for (const [partner, offset] of [[second, 120], [third, 240]] as const) {
      expect(partner.isInGamut('srgb')).toBe(true);
      expect(partner.toOklch().l).toBeCloseTo(input.toOklch().l, 6);
      const spacing = (partner.toOklch().h - input.toOklch().h + 360) % 360;
      expect(spacing).toBeCloseTo(offset, 3);
    }
    expect(fn.triadic('#7c3aed').every(value => /^#[0-9a-f]{6}$/.test(value))).toBe(true);
    expect(fn.complement('#7c3aed')).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('a Display P3 input stays in P3, beyond sRGB', () => {
    const [, second] = new Color('color(display-p3 1 0 0)').triadic();
    expect(second.isInGamut('p3')).toBe(true);
    expect(second.isInGamut('srgb')).toBe(false);
  });

  test('adjustHue is the unmapped rotation', () => {
    expect(new Color('blue').adjustHue(180).isInGamut('srgb')).toBe(false);
  });
});
