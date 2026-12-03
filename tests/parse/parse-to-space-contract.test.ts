import { Color, parseToSpace as parseRoot } from '../../src/index';
import { parseToSpace as parseDirect } from '../../src/fn/index';
import { parseToSpace } from '../../src/parse/parser';
import type { ParsedColorSpace, ParsedColorSpaceValue } from '../../src/index';

type ExpectedCase = {
  input: string;
  space: ParsedColorSpace;
  values: Record<string, number | string>;
};

const cases: ExpectedCase[] = [
  { input: '#33669980', space: 'srgb', values: { r: 0.2, g: 0.4, b: 0.6, alpha: 128 / 255 } },
  { input: 'rgb(20% 40% 60% / 0%)', space: 'srgb', values: { r: 0.2, g: 0.4, b: 0.6, alpha: 0 } },
  { input: 'red', space: 'srgb', values: { r: 1, g: 0, b: 0, alpha: 1 } },
  { input: 'transparent', space: 'srgb', values: { r: 0, g: 0, b: 0, alpha: 0 } },
  { input: 'hsl(0.5turn 25% 75% / 25%)', space: 'hsl', values: { h: 180, s: 25, l: 75, alpha: 0.25 } },
  { input: 'hwb(3.141592653589793rad 10% 20% / 75%)', space: 'hwb', values: { h: 180, w: 10, b: 20, alpha: 0.75 } },
  // CSS Lab/LCH are D50. These are independent sRGB-red reference values.
  { input: 'lab(54.2917% 80.8125 69.8851 / 0.5)', space: 'lab', values: { l: 54.2917, a: 80.8125, b: 69.8851, alpha: 0.5 } },
  { input: 'lch(54.2917% 106.839 40.8526 / 0.5)', space: 'lch', values: { l: 54.2917, c: 106.839, h: 40.8526, alpha: 0.5 } },
  { input: 'oklab(0.62795536 0.22486306 0.1258463 / 0)', space: 'oklab', values: { l: 0.62795536, a: 0.22486306, b: 0.1258463, alpha: 0 } },
  { input: 'oklch(0.62795536 0.25768331 29.233885 / 1)', space: 'oklch', values: { l: 0.62795536, c: 0.25768331, h: 29.233885, alpha: 1 } },
  { input: 'color(display-p3 -20% 50% 110% / 40%)', space: 'p3', values: { r: -0.2, g: 0.5, b: 1.1, alpha: 0.4 } },
  { input: 'color(srgb -25% 50% 125% / 60%)', space: 'srgb', values: { r: -0.25, g: 0.5, b: 1.25, alpha: 0.6 } },
];

function namedComponents(value: ParsedColorSpaceValue): Record<string, number | string> {
  switch (value.space) {
    case 'srgb': return { r: value.r, g: value.g, b: value.b, alpha: value.alpha };
    case 'hsl': return { h: value.h, s: value.s, l: value.l, alpha: value.alpha };
    case 'hwb': return { h: value.h, w: value.w, b: value.b, alpha: value.alpha };
    case 'lab': return { l: value.l, a: value.a, b: value.b, alpha: value.alpha };
    case 'lch': return { l: value.l, c: value.c, h: value.h, alpha: value.alpha };
    case 'oklab': return { l: value.l, a: value.a, b: value.b, alpha: value.alpha };
    case 'oklch': return { l: value.l, c: value.c, h: value.h, alpha: value.alpha };
    case 'p3': return { r: value.r, g: value.g, b: value.b, alpha: value.alpha };
  }
}

function expectComponents(
  actual: Record<string, number | string>,
  expected: Record<string, number | string>,
  precision = 6,
): void {
  expect(Object.keys(actual)).toEqual(Object.keys(expected));
  for (const [key, expectedValue] of Object.entries(expected)) {
    const actualValue = actual[key];
    if (typeof expectedValue === 'number' && typeof actualValue === 'number') {
      expect(actualValue).toBeCloseTo(expectedValue, precision);
    } else {
      expect(actualValue).toBe(expectedValue);
    }
  }
}

describe('parseToSpace discriminated public contract', () => {
  it.each(cases)('returns named $space coordinates with exact public units: $input', testCase => {
    const result = parseToSpace(testCase.input);

    expect(result.space).toBe(testCase.space);
    expect(Object.isFrozen(result)).toBe(true);
    expect('color' in result).toBe(false);
    expectComponents(namedComponents(result), testCase.values, 4);
  });

  it.each(cases)('matches Color.toObject(result.space) within representation tolerance: $input', testCase => {
    const result = parseToSpace(testCase.input);
    const classObject = new Color(testCase.input).toObject(result.space) as ParsedColorSpaceValue;
    const actual = namedComponents(result);
    const expected = namedComponents(classObject);
    const tolerance = result.space === 'srgb' ? 0 : 7;

    for (const key of Object.keys(actual)) {
      if (key === 'space') continue;
      const left = actual[key];
      const right = expected[key];
      if (typeof left === 'number' && typeof right === 'number') {
        if (result.space === 'srgb') expect(Math.abs(left - right)).toBeLessThanOrEqual(0.5 / 255);
        else expect(left).toBeCloseTo(right, tolerance);
      }
    }
  });

  it.each(cases)('keeps source, root, and /fn functions in parity: $input', testCase => {
    expect(parseRoot(testCase.input)).toEqual(parseToSpace(testCase.input));
    expect(parseDirect(testCase.input)).toEqual(parseToSpace(testCase.input));
  });

  it('uses CSS D50 Lab/LCH reference values rather than the old D65 values', () => {
    const lab = parseToSpace('lab(54.2917% 80.8125 69.8851)');
    const lch = parseToSpace('lch(54.2917% 106.839 40.8526)');
    expect(lab.space).toBe('lab');
    expect(lch.space).toBe('lch');
    if (lab.space === 'lab' && lch.space === 'lch') {
      expect(lab.l).toBeCloseTo(54.2917, 4);
      expect(lab.a).toBeCloseTo(80.8125, 4);
      expect(lab.b).toBeCloseTo(69.8851, 4);
      expect(lch.l).toBeCloseTo(54.2917, 4);
      expect(lch.c).toBeCloseTo(106.839, 3);
      expect(lch.h).toBeCloseTo(40.8526, 3);
    }
    expect(new Color(lab).hex()).toBe('#ff0000');
    expect(new Color(lch).hex()).toBe('#ff0000');
  });

  it.each([
    '',
    '   ',
    'currentcolor',
    'color-mix(in srgb, red, blue)',
    'color(rec2020 1 0 0)',
    'color(xyz 0.2 0.3 0.4)',
    'hsv(120 100% 50%)',
    'cmyk(0% 100% 100% 0%)',
    'not-a-color',
    '#12',
    'rgb(255 0)',
    'rgb(255 0 0 / nope)',
    'hsl(0 100% 50%) trailing',
    'lab(50% 0)',
    'color(display-p3 1 0)',
  ])('rejects invalid, context-dependent, or unsupported input: %s', input => {
    expect(() => parseToSpace(input)).toThrow();
    expect(() => parseRoot(input)).toThrow();
    expect(() => parseDirect(input)).toThrow();
  });

  it('rejects non-string runtime inputs', () => {
    for (const input of [null, undefined, 0, {}, []]) {
      expect(() => parseToSpace(input as any)).toThrow();
    }
  });
});

const narrowed: ParsedColorSpaceValue = parseToSpace('#000000');
if (narrowed.space === 'srgb') {
  const red: number = narrowed.r;
  // @ts-expect-error srgb results do not expose LCH chroma.
  const chroma = narrowed.c;
  void [red, chroma];
}
const validSpace: ParsedColorSpace = 'p3';
if (false) {
  // @ts-expect-error Parsed results are readonly.
  narrowed.space = 'hsl';
  // @ts-expect-error HSV is not a supported parseToSpace result discriminant.
  const invalidSpace: ParsedColorSpace = 'hsv';
  const readonlyVariants = null as unknown as {
    srgb: Extract<ParsedColorSpaceValue, { space: 'srgb' }>;
    hsl: Extract<ParsedColorSpaceValue, { space: 'hsl' }>;
    hwb: Extract<ParsedColorSpaceValue, { space: 'hwb' }>;
    lab: Extract<ParsedColorSpaceValue, { space: 'lab' }>;
    lch: Extract<ParsedColorSpaceValue, { space: 'lch' }>;
    oklab: Extract<ParsedColorSpaceValue, { space: 'oklab' }>;
    oklch: Extract<ParsedColorSpaceValue, { space: 'oklch' }>;
    p3: Extract<ParsedColorSpaceValue, { space: 'p3' }>;
  };
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.srgb.r = 1;
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.hsl.h = 1;
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.hwb.w = 1;
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.lab.a = 1;
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.lch.c = 1;
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.oklab.a = 1;
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.oklch.c = 1;
  // @ts-expect-error every variant's components are readonly.
  readonlyVariants.p3.r = 1;
  void invalidSpace;
}
void validSpace;
