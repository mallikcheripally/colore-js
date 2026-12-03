import { isValidColor } from '../../src/parse/validate';
import { detectFormat, type DetectedFormat } from '../../src/parse/detect';

// The format-specific validators were removed from the public API; their
// behavior is `isValidColor` plus `detectFormat`, which these helpers check.
const validAs = (formats: DetectedFormat[]) => (input: unknown): boolean =>
  typeof input === 'string' && isValidColor(input) && formats.includes(detectFormat(input) as DetectedFormat);
const validRgb = validAs(['rgb', 'rgba']);
const validHsl = validAs(['hsl', 'hsla']);
const validLab = validAs(['lab']);
const validLch = validAs(['lch']);
const validOklab = validAs(['oklab']);
const validOklch = validAs(['oklch']);
import { Color, parse as rootParse, parseToSpace as rootParseToSpace } from '../../src/index';
import * as fn from '../../src/fn/index';

function expectEquivalent(actual: string, expected: string): void {
  const actualColor = new Color(actual);
  const expectedColor = new Color(expected);

  expect(actualColor.equals(expectedColor, 1e-10)).toBe(true);
  expect(rootParse(actual)).toEqual(fn.parse(actual));
  expect(rootParse(actual)).toEqual(rootParse(expected));
  expect(isValidColor(actual)).toBe(true);
}

describe('TST-002 CSS Color 4 parsed-value clamping', () => {
  test.each([
    ['rgb(300 -1 127.5 / 150%)', 'rgb(255 0 127.5 / 100%)'],
    ['rgb(120% -20% 50%)', 'rgb(100% 0% 50%)'],
    ['rgba(300, -1, 127.5, -0.5)', 'rgba(255, 0, 127.5, 0)'],
  ])('clamps RGB components and alpha: %s', (actual, expected) => {
    expectEquivalent(actual, expected);
    expect(validRgb(actual)).toBe(true);
  });

  test.each([
    ['hsl(120 -20% 50%)', 'hsl(120 0% 50%)'],
    ['hsl(120 120% 50%)', 'hsl(120 100% 50%)'],
    ['hsl(120 50% -20%)', 'hsl(120 50% 0%)'],
    ['hsl(120 50% 120%)', 'hsl(120 50% 100%)'],
  ])('clamps HSL saturation/lightness: %s', (actual, expected) => {
    expectEquivalent(actual, expected);
    expect(validHsl(actual)).toBe(true);
  });

  test.each([
    ['lab(200% 0 0)', 'lab(100% 0 0)', validLab],
    ['lab(-20% 0 0)', 'lab(0% 0 0)', validLab],
    ['lch(50% -40 120)', 'lch(50% 0 120)', validLch],
    ['oklab(150% 0 0)', 'oklab(100% 0 0)', validOklab],
    ['oklab(-50% 0 0)', 'oklab(0% 0 0)', validOklab],
    ['oklch(60% -0.2 240)', 'oklch(60% 0 240)', validOklch],
  ] as const)('clamps bounded Lab-family coordinates: %s', (actual, expected, validate) => {
    expectEquivalent(actual, expected);
    expect(validate(actual)).toBe(true);
  });

  test('preserves extended opponent axes and positive chroma', () => {
    const lab = rootParseToSpace('lab(50 200 -200)');
    const lch = rootParseToSpace('lch(50 300 30)');
    const oklab = rootParseToSpace('oklab(50% 0.7 -0.7)');
    const oklch = rootParseToSpace('oklch(50% 0.8 30)');

    expect(lab.space).toBe('lab');
    if (lab.space === 'lab') {
      expect(lab.a).toBeCloseTo(200, 8);
      expect(lab.b).toBeCloseTo(-200, 8);
    }
    expect(lch.space).toBe('lch');
    if (lch.space === 'lch') expect(lch.c).toBeCloseTo(300, 5);
    expect(oklab.space).toBe('oklab');
    if (oklab.space === 'oklab') {
      expect(oklab.a).toBeCloseTo(0.7, 5);
      expect(oklab.b).toBeCloseTo(-0.7, 5);
    }
    expect(oklch.space).toBe('oklch');
    if (oklch.space === 'oklch') expect(oklch.c).toBeCloseTo(0.8, 5);
  });

  test('does not incorrectly clamp extended color() coordinates', () => {
    const srgb = rootParseToSpace('color(srgb 1.2 -0.1 0.5)');
    const p3 = rootParseToSpace('color(display-p3 1.2 -0.1 0.5)');

    expect(srgb.space).toBe('srgb');
    if (srgb.space === 'srgb') {
      expect(srgb.r).toBeCloseTo(1.2, 8);
      expect(srgb.g).toBeCloseTo(-0.1, 8);
    }
    expect(p3.space).toBe('p3');
    if (p3.space === 'p3') {
      expect(p3.r).toBeCloseTo(1.2, 8);
      expect(p3.g).toBeCloseTo(-0.1, 8);
    }
  });

  test('applies clamping to color-mix operands before interpolation', () => {
    const clamped = new Color('color-mix(in srgb, rgb(300 -20 0), blue 25%)');
    const explicit = new Color('color-mix(in srgb, rgb(255 0 0), blue 25%)');

    expect(clamped.equals(explicit, 1e-10)).toBe(true);
    expect(fn.parseColorMix('color-mix(in srgb, rgb(300 -20 0), blue 25%)')).toEqual(
      fn.parseColorMix('color-mix(in srgb, rgb(255 0 0), blue 25%)'),
    );
  });
});
