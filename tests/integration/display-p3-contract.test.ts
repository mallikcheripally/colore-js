import { Color } from '../../src/core/Color';
import { colore } from '../../src/index';
import { normalizeColorInput } from '../../src/core/normalize';
import { parse, parseToSpace } from '../../src/parse/parser';
import { mix as mixInternal } from '../../src/manipulation/mix';
import { mixSpec } from '../../src/manipulation/mixSpec';
import {
  interpolate as interpolateDirect,
  mix as mixDirect,
  parse as parseDirect,
  parseColorMix,
  scale as scaleDirect,
  toCss,
  toHex,
} from '../../src/fn/index';

const expectP3 = (
  actual: { r: number; g: number; b: number; alpha: number },
  expected: [number, number, number, number],
  precision = 10
) => {
  expect(actual.r).toBeCloseTo(expected[0], precision);
  expect(actual.g).toBeCloseTo(expected[1], precision);
  expect(actual.b).toBeCloseTo(expected[2], precision);
  expect(actual.alpha).toBeCloseTo(expected[3], precision);
};

describe('Display-P3 public boundary contract', () => {
  test('decodes CSS/public P3 channels before storing linear sRGB', () => {
    const expectedLinear = {
      space: 'srgb-linear',
      r: 0.7322057748722974,
      g: 0.009101913196521065,
      b: -0.003453115534222815,
      alpha: 0.4,
    } as const;
    const input = 'color(display-p3 0.8 0.2 0.1 / 0.4)';

    for (const result of [parse(input), parseDirect(input)]) {
      expect(result.space).toBe('srgb-linear');
      expect(result.r).toBeCloseTo(expectedLinear.r, 11);
      expect(result.g).toBeCloseTo(expectedLinear.g, 11);
      expect(result.b).toBeCloseTo(expectedLinear.b, 11);
      expect(result.alpha).toBeCloseTo(expectedLinear.alpha, 12);
    }
  });

  test('keeps CSS, tagged object, static factory, root factory, and direct APIs in parity', () => {
    const object = { space: 'p3' as const, r: 0.8, g: 0.2, b: 0.1, alpha: 0.4 };
    const colors = [
      new Color('color(display-p3 0.8 0.2 0.1 / 0.4)'),
      new Color(object),
      Color.p3(0.8, 0.2, 0.1, 0.4),
      colore(object),
      new Color(parseDirect('color(display-p3 0.8 0.2 0.1 / 0.4)')),
    ];

    colors.forEach(color => {
      expectP3(color.toP3(), [0.8, 0.2, 0.1, 0.4]);
      expect(color.hex()).toBe(colors[0].hex());
    });

    expect(toHex(object)).toBe(colors[0].hex());
    expect(toCss(object)).toBe('color(display-p3 0.80000 0.20000 0.10000 / 0.4)');
  });

  test('returns encoded P3 from parseToSpace and serializers, including percentages and alpha', () => {
    const parsed = parseToSpace('color(display-p3 -20% 50% 110% / 40%)');

    expect(parsed.space).toBe('p3');
    if (parsed.space !== 'p3') throw new Error('Expected p3 result');
    expect(parsed.r).toBeCloseTo(-0.2, 10);
    expect(parsed.g).toBeCloseTo(0.5, 10);
    expect(parsed.b).toBeCloseTo(1.1, 10);
    expect(parsed.alpha).toBeCloseTo(0.4, 12);

    const extended = new Color('color(display-p3 -0.2 0.5 1.1 / 0.4)');
    expectP3(extended.toP3(), [-0.2, 0.5, 1.1, 0.4], 9);
    expect(extended.p3()).toBe('color(display-p3 -0.20000 0.50000 1.10000 / 0.4)');

    // Independent reference for gamma-encoded Display-P3 representation of sRGB red.
    expect(new Color('red').p3()).toBe('color(display-p3 0.91749 0.20029 0.13856)');
  });

  test('interpolates the p3 space in encoded Display-P3 across every mixing path', () => {
    const red = { space: 'p3' as const, r: 1, g: 0, b: 0, alpha: 1 };
    const green = { space: 'p3' as const, r: 0, g: 1, b: 0, alpha: 1 };
    const expected: [number, number, number, number] = [0.5, 0.5, 0, 1];

    const classMix = new Color(red).mix(green, 0.5, 'p3');
    expectP3(classMix.toP3(), expected, 9);
    expect(mixDirect(red, green, 0.5, "p3")).toBe(classMix.css());

    const internalRed = normalizeColorInput(red);
    const internalGreen = normalizeColorInput(green);
    const ordinary = mixInternal(internalRed, internalGreen, 0.5, 'p3');
    const spec = mixSpec(internalRed, internalGreen, 0.5, 0.5, 'p3');
    expectP3(new Color({ space: 'srgb-linear', ...ordinary }).toP3(), expected, 9);
    expectP3(new Color({ space: 'srgb-linear', ...spec }).toP3(), expected, 9);

    const cssMix = new Color(
      'color-mix(in display-p3, color(display-p3 1 0 0), color(display-p3 0 1 0))'
    );
    const directCssMix = new Color(parseColorMix(
      'color-mix(in display-p3, color(display-p3 1 0 0), color(display-p3 0 1 0))'
    ));
    expectP3(cssMix.toP3(), expected, 9);
    expectP3(directCssMix.toP3(), expected, 9);
  });

  test('uses encoded P3 for class and direct scale/interpolation APIs', () => {
    const red = { space: 'p3' as const, r: 1, g: 0, b: 0, alpha: 1 };
    const green = { space: 'p3' as const, r: 0, g: 1, b: 0, alpha: 1 };
    const expected: [number, number, number, number] = [0.5, 0.5, 0, 1];

    const classScale = new Color(red).scale(green, { steps: 3, space: 'p3' });
    expectP3(classScale[1].toP3(), expected, 9);
    expect(scaleDirect(red, green, { steps: 3, space: 'p3' })).toEqual(
      classScale.map(color => color.css())
    );

    const classInterpolation = Color.interpolate([red, green], 0.5, 'p3');
    expectP3(classInterpolation.toP3(), expected, 9);
    expect(interpolateDirect([red, green], 0.5, "p3")).toBe(classInterpolation.css());
  });
});
