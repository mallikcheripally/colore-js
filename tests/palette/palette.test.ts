import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';
import { generatePalette } from '../../src/palette/palette';
import { RAMP_LIGHTNESS, RAMP_SHADES, rampLightness } from '../../src/palette/ramp';
import { generateSystem } from '../../src/system/generator';

const internal = (input: string) => {
  const [r, g, b, alpha] = new Color(input).toArray('srgb-linear');
  return { r, g, b, alpha };
};
const toColor = (value: { r: number; g: number; b: number; alpha: number }) =>
  new Color({ space: 'srgb-linear', ...value });
const hexes = (input: string, steps?: number) =>
  generatePalette(internal(input), steps === undefined ? {} : { steps }).map(c => toColor(c).hex());

describe('palette', () => {
  test('defaults to the 11-step 50–950 scale', () => {
    expect(generatePalette(internal('#2563eb'))).toHaveLength(11);
    expect(rampLightness(11)).toEqual(RAMP_SHADES.map(shade => RAMP_LIGHTNESS[shade]));
  });

  test.each([2, 5, 7, 11, 16])('returns %i steps, lightest first', steps => {
    const lightness = generatePalette(internal('#2563eb'), { steps }).map(c => toColor(c).toOklch().l);
    expect(lightness).toHaveLength(steps);
    for (let i = 1; i < lightness.length; i++) expect(lightness[i]).toBeLessThan(lightness[i - 1]);
  });

  test.each(['#2563eb', '#ef4444', '#0ea5e9', '#7c3aed', '#111827', '#fde047', '#808080'])(
    'contains %s exactly, at the step nearest its lightness',
    input => {
      const ramp = hexes(input);
      expect(ramp).toContain(input);
      const index = ramp.indexOf(input);
      const inputL = new Color(input).toOklch().l;
      const curve = rampLightness(11);
      const nearest = curve.reduce((best, l, i) => (Math.abs(l - inputL) < Math.abs(curve[best] - inputL) ? i : best), 0);
      expect(index).toBe(nearest);
    },
  );

  test('anchors the input for custom step counts too', () => {
    expect(hexes('#2563eb', 5)).toEqual(['#f1f5fe', '#acc6f7', '#2563eb', '#072a77', '#00051f']);
  });

  test('is the same ramp as the generateSystem primary scale', () => {
    const primary = generateSystem('#2563eb').theme('light').primary!;
    const scale = RAMP_SHADES.map(shade => (primary as unknown as Record<number, Color>)[shade].hex());
    expect(hexes('#2563eb')).toEqual(scale);
  });

  test('keeps hue on every in-gamut chromatic step', () => {
    const sourceHue = new Color('#2563eb').toOklch().h;
    for (const color of generatePalette(internal('#2563eb')).map(toColor)) {
      const { c, h } = color.toOklch();
      if (c > 0.03) expect(Math.abs(h - sourceHue)).toBeLessThan(6);
    }
  });

  test('maps generated steps into sRGB and keeps an out-of-gamut input exactly', () => {
    const input = 'oklch(70% 0.3 145)';
    const ramp = generatePalette(internal(input)).map(toColor);
    const anchorIndex = ramp.findIndex(color => !color.isInGamut('srgb'));

    expect(ramp.filter(color => !color.isInGamut('srgb'))).toHaveLength(1);
    expect(ramp[anchorIndex].toOklch().c).toBeCloseTo(0.3, 6);
  });

  test('preserves alpha on every step', () => {
    for (const color of generatePalette(internal('rgb(37 99 235 / 50%)'))) {
      expect(color.alpha).toBeCloseTo(0.5, 6);
    }
  });

  test.each([1, 0, 2.5, Number.NaN, 102])('rejects steps %p', steps => {
    expect(() => generatePalette(internal('#2563eb'), { steps })).toThrow(ColorError);
  });

  test('rejects unknown options, including the removed lightness bounds', () => {
    expect(() => generatePalette(internal('#2563eb'), { lightestLightness: 0.99 } as never))
      .toThrow(/Unknown palette option: lightestLightness/);
    expect(() => generatePalette(internal('#2563eb'), null as never)).toThrow(ColorError);
  });
});
