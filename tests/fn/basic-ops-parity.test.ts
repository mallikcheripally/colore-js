import {
  lighten,
  darken,
  saturate,
  desaturate,
  adjustHue,
  grayscale,
  invert,
  complement,
  setAlpha,
  mix,
  triadic,
  deltaE,
  deltaEOK,
  nearestNamed,
  scale,
  interpolate,
  palette,
  contrastRatio,
  contrastAPCA,
  luminance,
  isReadable,
  bestTextColor,
  simulate,
  toHex,
  toRgb,
  toHsl,
  toOklab,
  toOklch,
  toCss,
} from '../../src/fn/index';
import { Color } from '../../src/core/Color';
import type { ColorInput } from '../../src/core/types';

/** /fn collections return CSS strings; they must match the class API's css(). */
function expectColorValuesToMatchColors(values: readonly string[], colors: readonly Color[]): void {
  expect(values).toEqual(colors.map(color => color.css()));
}

describe('fn basic operation parity', () => {
  const inputs: Array<{ name: string; value: ColorInput }> = [
    { name: 'hex', value: '#336699' },
    { name: 'number', value: 0x336699 },
    { name: 'rgb', value: { r: 51, g: 102, b: 153 } },
    { name: 'hsl', value: { h: 210, s: 50, l: 40 } },
    { name: 'hsv', value: { h: 210, s: 70, v: 60 } },
    { name: 'hwb', value: { h: 210, w: 20, b: 30 } },
    { name: 'lab', value: { space: 'lab', l: 55, a: 20, b: -30 } },
    { name: 'lch', value: { space: 'lch', l: 60, c: 30, h: 250 } },
    { name: 'oklab', value: { space: 'oklab', l: 0.62, a: 0.05, b: -0.12 } },
    { name: 'oklch', value: { space: 'oklch', l: 0.65, c: 0.12, h: 250 } },
  ];

  for (const { name, value } of inputs) {
    test(`manipulation parity for ${name}`, () => {
      expect(lighten(value, 12)).toBe(new Color(value).lighten(12).css());
      expect(darken(value, 12)).toBe(new Color(value).darken(12).css());
      expect(saturate(value, 12)).toBe(new Color(value).saturate(12).css());
      expect(desaturate(value, 12)).toBe(new Color(value).desaturate(12).css());
      expect(adjustHue(value, 24)).toBe(new Color(value).adjustHue(24).css());
      expect(grayscale(value)).toBe(new Color(value).grayscale().css());
      expect(invert(value)).toBe(new Color(value).invert().css());
      expect(complement(value)).toBe(new Color(value).complement().css());
      expect(setAlpha(value, 0.42)).toBe(new Color(value).setAlpha(0.42).css());
    });

    test(`output parity for ${name}`, () => {
      expect(toHex(value)).toBe(new Color(value).hex());
      expect(toRgb(value)).toBe(new Color(value).rgb());
      expect(toHsl(value)).toBe(new Color(value).hsl());
      expect(toOklab(value)).toBe(new Color(value).oklab());
      expect(toOklch(value)).toBe(new Color(value).oklch());
      expect(toCss(value)).toBe(new Color(value).css());
    });

    test(`harmony parity for ${name}`, () => {
      expectColorValuesToMatchColors(triadic(value), new Color(value).triadic());
    });

  }

  test('mix parity', () => {
    expect(mix('#336699', '#ff8800', 0.3, 'oklab')).toBe(
      new Color('#336699').mix('#ff8800', 0.3, 'oklab').hex()
    );
  });

  test('distance parity', () => {
    const c1 = '#336699';
    const c2 = '#ff8800';
    expect(deltaE(c1, c2)).toBeCloseTo(new Color(c1).deltaE(c2), 10);
    expect(deltaEOK(c1, c2)).toBeCloseTo(new Color(c1).deltaEOK(c2), 10);
  });

  test('nearestNamed parity', () => {
    const input = '#3b82f6';
    const direct = nearestNamed(input);
    const classResult = new Color(input).nearestNamed();
    expect(direct.name).toBe(classResult.name);
    expect(direct.color).toBe(classResult.color.hex());
    expect(direct.distance).toBeCloseTo(classResult.distance, 10);
  });

  test('scale parity', () => {
    const direct = scale('#336699', '#ff8800', { steps: 7, space: 'oklch' });
    const classResult = new Color('#336699').scale('#ff8800', { steps: 7, space: 'oklch' }).map(c => c.hex());
    expect(direct).toEqual(classResult);
  });

  test('interpolate parity', () => {
    const colors: ColorInput[] = ['#336699', '#ff8800', '#10b981'];
    const direct = interpolate(colors, 0.42, 'oklch');
    const classResult = Color.interpolate(colors, 0.42, 'oklch').hex();
    expect(direct).toBe(classResult);
  });

  test('palette parity', () => {
    const options = { steps: 9 };
    const direct = palette('#336699', options);
    const classResult = new Color('#336699').palette(options);
    expectColorValuesToMatchColors(direct, classResult);
  });

  test('accessibility parity', () => {
    const fg = '#336699';
    const bg = '#ffffff';
    expect(contrastRatio(fg, bg)).toEqual(new Color(fg).contrastRatio(bg));
    expect(contrastAPCA(fg, bg)).toEqual(new Color(fg).contrastAPCA(bg));
    expect(luminance(fg)).toBeCloseTo(new Color(fg).luminance(), 12);
    expect(isReadable(fg, bg, 'aa')).toBe(new Color(fg).isReadable(bg, 'aa'));
    expect(isReadable(fg, bg, 'aaa')).toBe(new Color(fg).isReadable(bg, 'aaa'));
    expect(bestTextColor(bg)).toBe(new Color(bg).bestTextColor().hex());
  });



  test('blindness parity', () => {
    const input = '#336699';
    const type = 'protanopia' as const;
    expect(simulate(input, type)).toBe(new Color(input).simulate(type).hex());
  });
});
