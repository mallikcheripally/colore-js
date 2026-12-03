import { isValidColor } from '../../src/parse/validate';
import { detectFormat, type DetectedFormat } from '../../src/parse/detect';

// The format-specific validators were removed from the public API; their
// behavior is `isValidColor` plus `detectFormat`, which these helpers check.
const validAs = (formats: DetectedFormat[]) => (input: unknown): boolean =>
  typeof input === 'string' && isValidColor(input) && formats.includes(detectFormat(input) as DetectedFormat);
const validHex = validAs(['hex', 'hex-alpha']);
const validRgb = validAs(['rgb', 'rgba']);
const validHsla = validAs(['hsla']);
const validHsl = validAs(['hsl', 'hsla']);
const validHwb = validAs(['hwb']);
const validLab = validAs(['lab']);
const validLch = validAs(['lch']);
const validOklab = validAs(['oklab']);
const validOklch = validAs(['oklch']);
const validP3 = validAs(['p3']);
const validNamed = validAs(['named', 'transparent']);

describe('isValidColor + detectFormat: hex', () => {
  test('validates 3-digit hex', () => {
    expect(validHex('#f00')).toBe(true);
    expect(validHex('#abc')).toBe(true);
  });

  test('validates 6-digit hex', () => {
    expect(validHex('#ff0000')).toBe(true);
    expect(validHex('#abcdef')).toBe(true);
  });

  test('validates 4-digit hex with alpha', () => {
    expect(validHex('#f00f')).toBe(true);
  });

  test('validates 8-digit hex with alpha', () => {
    expect(validHex('#ff0000ff')).toBe(true);
  });

  test('rejects invalid hex', () => {
    expect(validHex('#gg0000')).toBe(false);
    expect(validHex('#ff')).toBe(false); // 2 chars is invalid
    expect(validHex('#fffff')).toBe(false); // 5 chars is invalid
    expect(validHex('ff0000')).toBe(false); // missing #
    expect(validHex('')).toBe(false);
  });
});

describe('isValidColor + detectFormat: rgb', () => {
  test('validates rgb() with integers', () => {
    expect(validRgb('rgb(255, 0, 0)')).toBe(true);
    expect(validRgb('rgb(255 0 0)')).toBe(true);
  });

  test('validates rgb() with percentages', () => {
    expect(validRgb('rgb(100%, 0%, 0%)')).toBe(true);
  });

  test('validates rgba() with alpha', () => {
    expect(validRgb('rgba(255, 0, 0, 0.5)')).toBe(true);
    expect(validRgb('rgb(255 0 0 / 0.5)')).toBe(true);
    expect(validRgb('rgb(255 0 0 / 50%)')).toBe(true);
  });

  test('accepts syntactically valid out-of-range rgb values that parsing clamps', () => {
    expect(validRgb('rgb(256, 0, 0)')).toBe(true);
    expect(validRgb('rgb(-1, 0, 0)')).toBe(true);
    expect(validRgb('rgb(255, 0)')).toBe(false);
  });

  test('accepts syntactically valid CSS alpha values that parsing clamps', () => {
    expect(validRgb('rgb(255 0 0 / 1.5)')).toBe(true);
    expect(validRgb('rgb(255 0 0 / -0.5)')).toBe(true);
  });
});

describe('isValidColor + detectFormat: hsl', () => {
  test('validates hsl() with standard syntax', () => {
    expect(validHsl('hsl(0, 100%, 50%)')).toBe(true);
    expect(validHsl('hsl(0 100% 50%)')).toBe(true);
  });

  test('validates hsl() with angle units', () => {
    expect(validHsl('hsl(0deg 100% 50%)')).toBe(true);
    expect(validHsl('hsl(3.14rad 100% 50%)')).toBe(true);
    expect(validHsl('hsl(0.5turn 100% 50%)')).toBe(true);
    expect(validHsl('hsl(100grad 100% 50%)')).toBe(true);
  });

  test('validates hsla() with alpha', () => {
    expect(validHsl('hsla(0, 100%, 50%, 0.5)')).toBe(true);
    expect(validHsl('hsl(0 100% 50% / 0.5)')).toBe(true);
  });

  test('rejects hsl without percentage units', () => {
    expect(validHsl('hsl(0 100 50)')).toBe(false);
  });

  test('accepts syntactically valid CSS values that conversion clamps', () => {
    expect(validHsl('hsl(0 101% 50%)')).toBe(true);
    expect(validHsl('hsl(0 100% -1%)')).toBe(true);
  });
});

describe('isValidColor + detectFormat: hsla', () => {
  test('validates hsla() with 4 values', () => {
    expect(validHsla('hsla(0, 100%, 50%, 0.5)')).toBe(true);
    expect(validHsla('hsla(0 100% 50% / 0.5)')).toBe(true);
  });

  test('requires percentage units for S and L', () => {
    expect(validHsla('hsla(0 100 50 / 0.5)')).toBe(false);
  });
});

describe('isValidColor + detectFormat: hwb', () => {
  test('validates hwb()', () => {
    expect(validHwb('hwb(0 0% 0%)')).toBe(true);
    expect(validHwb('hwb(180 50% 25%)')).toBe(true);
  });

  test('validates hwb() with alpha', () => {
    expect(validHwb('hwb(0 0% 0% / 0.5)')).toBe(true);
  });

  test('requires percentage units for W and B', () => {
    expect(validHwb('hwb(0 0 0)')).toBe(false);
  });
});

describe('isValidColor + detectFormat: lab', () => {
  test('validates lab()', () => {
    expect(validLab('lab(50% 40 59.5)')).toBe(true);
    expect(validLab('lab(50 40 60)')).toBe(true);
  });

  test('validates lab() with alpha', () => {
    expect(validLab('lab(50% 40 59.5 / 0.5)')).toBe(true);
  });

  test('accepts negative a/b values', () => {
    expect(validLab('lab(50 -40 -60)')).toBe(true);
  });
});

describe('isValidColor + detectFormat: lch', () => {
  test('validates lch()', () => {
    expect(validLch('lch(50% 40 59.5)')).toBe(true);
    expect(validLch('lch(50 40 60)')).toBe(true);
  });

  test('validates lch() with alpha', () => {
    expect(validLch('lch(50% 40 59.5 / 0.5)')).toBe(true);
  });
});

describe('isValidColor + detectFormat: oklab', () => {
  test('validates oklab()', () => {
    expect(validOklab('oklab(0.5 -0.1 0.1)')).toBe(true);
    expect(validOklab('oklab(50% -0.1 0.1)')).toBe(true);
  });

  test('validates oklab() with alpha', () => {
    expect(validOklab('oklab(0.5 -0.1 0.1 / 0.5)')).toBe(true);
  });
});

describe('isValidColor + detectFormat: oklch', () => {
  test('validates oklch()', () => {
    expect(validOklch('oklch(0.7 0.15 240)')).toBe(true);
    expect(validOklch('oklch(70% 0.15 240)')).toBe(true);
  });

  test('validates oklch() with alpha', () => {
    expect(validOklch('oklch(0.7 0.15 240 / 0.5)')).toBe(true);
  });
});

describe('isValidColor + detectFormat: p3', () => {
  test('validates color(display-p3 ...)', () => {
    expect(validP3('color(display-p3 1 0 0)')).toBe(true);
    expect(validP3('color(display-p3 0.5 0.5 0.5)')).toBe(true);
  });

  test('validates P3 with alpha', () => {
    expect(validP3('color(display-p3 1 0 0 / 0.5)')).toBe(true);
  });

  test('rejects non-P3 color() functions', () => {
    expect(validP3('color(srgb 1 0 0)')).toBe(false);
  });
});

describe('isValidColor + detectFormat: named', () => {
  test('validates common named colors', () => {
    expect(validNamed('red')).toBe(true);
    expect(validNamed('blue')).toBe(true);
    expect(validNamed('green')).toBe(true);
  });

  test('validates special named colors', () => {
    expect(validNamed('rebeccapurple')).toBe(true);
    expect(validNamed('transparent')).toBe(true);
  });

  test('is case-insensitive', () => {
    expect(validNamed('RED')).toBe(true);
    expect(validNamed('Red')).toBe(true);
  });

  test('rejects invalid names', () => {
    expect(validNamed('notacolor')).toBe(false);
  });
});

describe('isValidColor', () => {
  test('validates any valid color format', () => {
    expect(isValidColor('#ff0000')).toBe(true);
    expect(isValidColor('rgb(255, 0, 0)')).toBe(true);
    expect(isValidColor('hsl(0, 100%, 50%)')).toBe(true);
    expect(isValidColor('hwb(0 0% 0%)')).toBe(true);
    expect(isValidColor('lab(50% 40 59.5)')).toBe(true);
    expect(isValidColor('lch(50% 40 59.5)')).toBe(true);
    expect(isValidColor('oklab(0.5 -0.1 0.1)')).toBe(true);
    expect(isValidColor('oklch(0.7 0.15 240)')).toBe(true);
    expect(isValidColor('color(display-p3 1 0 0)')).toBe(true);
    expect(isValidColor('red')).toBe(true);
  });

  test('rejects invalid colors', () => {
    expect(isValidColor('notacolor')).toBe(false);
    expect(isValidColor('')).toBe(false);
    expect(isValidColor('rgb()')).toBe(false);
  });
});

describe('branch and malformed cases', () => {
  test('rejects non-string values across validators', () => {
    const validators = [
      validRgb,
      validHsl,
      validHsla,
      validHwb,
      validLab,
      validLch,
      validOklab,
      validOklch,
      validP3,
      validNamed,
      isValidColor,
    ];

    for (const validate of validators) {
      expect(validate(null as any)).toBe(false);
      expect(validate(123 as any)).toBe(false);
    }
  });

  test('rejects malformed slash syntax and invalid alpha/hue in RGB/HSL/HSLA', () => {
    expect(validRgb('rgb(1 2 / 0.5)')).toBe(false);
    expect(validRgb('rgb(1 2 3 / )')).toBe(false);
    expect(validRgb('rgb(1 2 3 / 101%)')).toBe(true);
    expect(validRgb('rgba(1, 2, 3, nope)')).toBe(false);

    expect(validHsl('hsl(120 50% / 0.5)')).toBe(false);
    expect(validHsl('hsl(foo 50% 50%)')).toBe(false);
    expect(validHsl('hsl(120 50% 50% / 120%)')).toBe(true);

    expect(validHsla('hsla(120 50% 50% 0.5)')).toBe(false);
    expect(validHsla('hsla(foo, 50%, 50%, 0.5)')).toBe(false);
    expect(validHsla('hsla(120, 50%, 50%, 150%)')).toBe(true);
  });

  test('rejects malformed HWB/Lab/Lch/OKLab/OKLCH/P3 function shapes', () => {
    expect(validHwb('hwb(120 20% / 0.5)')).toBe(false);
    expect(validHwb('hwb(foo 20% 30%)')).toBe(false);
    expect(validHwb('hwb(120 20% 30% / 150%)')).toBe(true);

    expect(validLab('lab(50 20 / 0.5)')).toBe(false);
    expect(validLab('lab(foo 20 30)')).toBe(false);
    expect(validLab('lab(50 20 30 / 150%)')).toBe(true);

    expect(validLch('lch(50 20 / 0.5)')).toBe(false);
    expect(validLch('lch(50 foo 30)')).toBe(false);
    expect(validLch('lch(50 20 30 / 150%)')).toBe(true);

    expect(validOklab('oklab(0.5 0.2 / 0.5)')).toBe(false);
    expect(validOklab('oklab(foo 0.1 0.1)')).toBe(false);
    expect(validOklab('oklab(0.5 0.1 0.1 / 150%)')).toBe(true);

    expect(validOklch('oklch(0.7 0.15 / 0.5)')).toBe(false);
    expect(validOklch('oklch(foo 0.15 120)')).toBe(false);
    expect(validOklch('oklch(0.7 0.15 120 / 150%)')).toBe(true);

    expect(validP3('color(display-p3 0.1 0.2 / 0.5)')).toBe(false);
    expect(validP3('color(display-p3 foo 0.2 0.3)')).toBe(false);
    expect(validP3('color(display-p3 0.1 0.2 0.3 / 150%)')).toBe(true);
  });
});
