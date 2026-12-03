import { Color, parse } from '../../src/index';
import { parse as parseDirect, toHex } from '../../src/fn/index';

function expectSameParsedColor(left: string, right: string): void {
  const a = parse(left);
  const b = parse(right);
  expect(a.r).toBeCloseTo(b.r, 12);
  expect(a.g).toBeCloseTo(b.g, 12);
  expect(a.b).toBeCloseTo(b.b, 12);
  expect(a.alpha).toBeCloseTo(b.alpha, 12);
}

describe('CSS D50 Lab/LCH and component percentages', () => {
  test('matches independent CSS Color 4 D50 vectors for sRGB red', () => {
    const red = new Color('#ff0000');
    const lab = red.toLab();
    const lch = red.toLch();

    expect(lab.l).toBeCloseTo(54.29054, 4);
    expect(lab.a).toBeCloseTo(80.80492, 4);
    expect(lab.b).toBeCloseTo(69.89099, 4);
    expect(lch.l).toBeCloseTo(54.29054, 4);
    expect(lch.c).toBeCloseTo(106.84, 2);
    expect(lch.h).toBeCloseTo(40.86, 2);
  });

  test('matches the CSS Color 4 #7654cd Lab/XYZ reference equivalence', () => {
    expect(new Color('lab(44.36% 36.05 -58.99)').hex()).toBe('#7654cd');
    expect(new Color('#7654cd').toXyz().x).toBeCloseTo(0.21661, 4);
    expect(new Color('#7654cd').toXyz().y).toBeCloseTo(0.14602, 4);
    expect(new Color('#7654cd').toXyz().z).toBeCloseTo(0.59452, 3);
  });

  test.each([
    ['lab(50% 100% -100%)', 'lab(50 125 -125)'],
    ['lch(50% 100% 30)', 'lch(50 150 30)'],
    ['oklab(50% 100% -100%)', 'oklab(0.5 0.4 -0.4)'],
    ['oklch(50% 100% 30)', 'oklch(0.5 0.4 30)'],
    ['color(srgb 50% 25% 75%)', 'color(srgb 0.5 0.25 0.75)'],
    ['color(display-p3 50% 25% 75%)', 'color(display-p3 0.5 0.25 0.75)'],
  ])('maps each percentage component using its own reference range: %s', (percent, numeric) => {
    expectSameParsedColor(percent, numeric);
  });

  test('supports signed opponent percentages and extended color() percentages', () => {
    expectSameParsedColor('lab(50% -100% 100%)', 'lab(50 -125 125)');
    expectSameParsedColor('oklab(50% -100% 100%)', 'oklab(0.5 -0.4 0.4)');
    expectSameParsedColor('color(srgb -25% 0% 125%)', 'color(srgb -0.25 0 1.25)');
    expectSameParsedColor('color(display-p3 -25% 0% 125%)', 'color(display-p3 -0.25 0 1.25)');
  });

  test('retains independent modern rgb number/percentage component parsing', () => {
    expect(new Color('rgb(100% 128 25%)').hex()).toBe('#ff8040');
    expect(new Color('rgb(255 50% 0)').hex()).toBe('#ff8000');
  });

  test.each([
    'lab(50% 20% -10% / 37%)',
    'lch(50% 20% 30 / 37%)',
    'oklab(50% 20% -10% / 37%)',
    'oklch(50% 20% 30 / 37%)',
    'color(srgb 50% 25% 75% / 37%)',
    'color(display-p3 50% 25% 75% / 37%)',
  ])('preserves alpha and class/direct parser parity: %s', input => {
    const root = parse(input);
    const direct = parseDirect(input);
    expect(root).toEqual(direct);
    expect(root.alpha).toBeCloseTo(0.37, 12);
    expect(toHex(root)).toBe(new Color(input).hex());
  });

  test('keeps string, tagged object, factory, and direct function Lab paths aligned', () => {
    const input = 'lab(44.36% 28.84% -47.192% / 37%)';
    const fromFactory = Color.lab(44.36, 36.05, -58.99, 0.37);
    const fromObject = new Color({ space: 'lab', l: 44.36, a: 36.05, b: -58.99, alpha: 0.37 });

    expect(new Color(input).hex()).toBe(fromFactory.hex());
    expect(fromObject.hex()).toBe(fromFactory.hex());
    expect(toHex(input)).toBe(fromFactory.hex());
  });

  test('round-trips D50 Lab/LCH strings with alpha', () => {
    const original = new Color('rgb(118 84 205 / 0.37)');
    expect(new Color(original.lab()).hex()).toBe(original.hex());
    expect(new Color(original.lch()).hex()).toBe(original.hex());
  });

  test.each([
    'lab(50% 10foo% 0)',
    'oklab(50% --10% 0)',
    'color(srgb 50%foo 0 0)',
    'color(display-p3 50%foo 0 0)',
  ])('retains strict complete-token rejection: %s', input => {
    expect(() => parse(input)).toThrow();
  });
});
