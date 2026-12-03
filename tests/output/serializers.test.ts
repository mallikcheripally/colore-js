import {
  toHex,
  toRgbString,
  toHslString,
  toHwbString,
  toOklabString,
  toOklchString,
  toLabString,
  toLchString,
  toP3String,
  toCssString,
} from '../../src/output/serializers';
import { parse } from '../../src/parse/parser';

describe('toHex', () => {
  test('converts red to hex', () => {
    const internal = parse('#ff0000');
    expect(toHex(internal)).toBe('#ff0000');
  });

  test('converts with alpha to 8-digit hex', () => {
    const internal = parse('#ff000080');
    const result = toHex(internal);
    expect(result).toMatch(/^#[0-9a-f]{8}$/);
  });

  test('outputs lowercase', () => {
    const internal = parse('#FF0000');
    expect(toHex(internal)).toBe('#ff0000');
  });

  test('clamps out-of-gamut values', () => {
    const internal = { r: 2.0, g: -0.5, b: 0.5, alpha: 1 };
    const result = toHex(internal);
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('rounds to nearest integer', () => {
    const internal = parse('rgb(127.4 127.6 128)');
    const result = toHex(internal);
    expect(result).toBe('#7f8080');
  });
});

describe('toRgbString', () => {
  test('converts to rgb() string', () => {
    const internal = parse('rgb(255 0 0)');
    expect(toRgbString(internal)).toBe('rgb(255 0 0)');
  });

  test('includes alpha with slash', () => {
    const internal = parse('rgb(255 0 0 / 0.5)');
    const result = toRgbString(internal);
    expect(result).toBe('rgb(255 0 0 / 0.5)');
  });

  test('strips trailing zeros from alpha', () => {
    const internal = parse('rgb(255 0 0 / 0.5000)');
    const result = toRgbString(internal);
    expect(result).toContain('/ 0.5)');
  });

  test('omits alpha when 1', () => {
    const internal = parse('rgb(255 0 0)');
    const result = toRgbString(internal);
    expect(result).not.toContain('/');
  });

  test('uses modern space syntax', () => {
    const internal = parse('rgb(255, 0, 0)');
    const result = toRgbString(internal);
    expect(result).toBe('rgb(255 0 0)');
  });
});

describe('toHslString', () => {
  test('converts to hsl() string', () => {
    const internal = parse('hsl(0 100% 50%)');
    const result = toHslString(internal);
    expect(result).toMatch(/^hsl\(\d+ \d+% \d+%\)$/);
  });

  test('includes alpha', () => {
    const internal = parse('hsl(0 100% 50% / 0.5)');
    const result = toHslString(internal);
    expect(result).toContain('/ 0.5');
  });

  test('rounds H, S, L to integers', () => {
    const internal = parse('hsl(120.7 50.4% 50.6%)');
    const result = toHslString(internal);
    expect(result).toMatch(/^hsl\(\d+ \d+% \d+%/);
  });
});

describe('toHwbString', () => {
  test('converts to hwb() string', () => {
    const internal = parse('hwb(0 0% 0%)');
    const result = toHwbString(internal);
    expect(result).toMatch(/^hwb\(\d+ \d+% \d+%\)$/);
  });

  test('includes alpha', () => {
    const internal = parse('hwb(0 0% 0% / 0.5)');
    const result = toHwbString(internal);
    expect(result).toContain('/ 0.5');
  });
});

describe('toOklabString', () => {
  test('converts to oklab() string', () => {
    const internal = parse('oklab(0.5 -0.1 0.1)');
    const result = toOklabString(internal);
    expect(result).toMatch(/^oklab\(-?\d+\.\d{5} -?\d+\.\d{5} -?\d+\.\d{5}\)$/);
  });

  test('formats with 5 decimal places', () => {
    const internal = parse('oklab(0.62796 0.22486 0.12585)');
    const result = toOklabString(internal);
    expect(result).toContain('0.62796');
  });

  test('includes alpha', () => {
    const internal = parse('oklab(0.5 -0.1 0.1 / 0.5)');
    const result = toOklabString(internal);
    expect(result).toContain('/ 0.5');
  });
});

describe('toOklchString', () => {
  test('converts to oklch() string', () => {
    const internal = parse('oklch(0.7 0.15 240)');
    const result = toOklchString(internal);
    expect(result).toMatch(/^oklch\(\d+\.\d{5} \d+\.\d{5} \d+\.\d{2}\)$/);
  });

  test('formats L and C with 5 decimals, H with 2', () => {
    const internal = parse('oklch(0.62796 0.25768 29.234)');
    const result = toOklchString(internal);
    expect(result).toContain('0.62796');
    expect(result).toContain('0.25768');
    expect(result).toMatch(/29\.\d{2}/);
  });

  test('includes alpha', () => {
    const internal = parse('oklch(0.7 0.15 240 / 0.5)');
    const result = toOklchString(internal);
    expect(result).toContain('/ 0.5');
  });
});

describe('toLabString', () => {
  test('converts to lab() string', () => {
    const internal = parse('lab(50 40 60)');
    const result = toLabString(internal);
    expect(result).toMatch(/^lab\(-?\d+\.\d{2} -?\d+\.\d{2} -?\d+\.\d{2}\)$/);
  });

  test('formats with 2 decimal places', () => {
    const internal = parse('lab(50.12 40.34 59.56)');
    const result = toLabString(internal);
    expect(result).toContain('50.12');
  });

  test('includes alpha', () => {
    const internal = parse('lab(50 40 60 / 0.5)');
    const result = toLabString(internal);
    expect(result).toContain('/ 0.5');
  });
});

describe('toLchString', () => {
  test('converts to lch() string', () => {
    const internal = parse('lch(50 40 60)');
    const result = toLchString(internal);
    expect(result).toMatch(/^lch\(\d+\.\d{2} \d+\.\d{2} \d+\.\d{2}\)$/);
  });

  test('formats with 2 decimal places', () => {
    const internal = parse('lch(50.12 40.34 59.56)');
    const result = toLchString(internal);
    expect(result).toContain('50.12');
  });

  test('includes alpha', () => {
    const internal = parse('lch(50 40 60 / 0.5)');
    const result = toLchString(internal);
    expect(result).toContain('/ 0.5');
  });
});

describe('toP3String', () => {
  test('converts to color(display-p3 ...) string', () => {
    const internal = parse('color(display-p3 1 0 0)');
    const result = toP3String(internal);
    expect(result).toMatch(/^color\(display-p3 -?\d+\.\d{5} -?\d+\.\d{5} -?\d+\.\d{5}\)$/);
  });

  test('formats with 5 decimal places', () => {
    const internal = parse('color(display-p3 0.12345 0.67890 0.11111)');
    const result = toP3String(internal);
    expect(result).toContain('0.12345');
    expect(result).toContain('0.67890');
  });

  test('includes alpha', () => {
    const internal = parse('color(display-p3 1 0 0 / 0.5)');
    const result = toP3String(internal);
    expect(result).toContain('/ 0.5');
  });
});

describe('toCssString', () => {
  test('outputs hex for sRGB gamut colors', () => {
    const internal = parse('#ff0000');
    const result = toCssString(internal);
    expect(result).toBe('#ff0000');
  });

  test('outputs hex for named colors in sRGB', () => {
    const internal = parse('red');
    const result = toCssString(internal);
    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('includes alpha in hex when < 1', () => {
    const internal = parse('#ff000080');
    const result = toCssString(internal);
    expect(result).toMatch(/^#[0-9a-f]{8}$/);
  });

  test('outputs P3 for colors outside sRGB but in P3', () => {
    // Create a color that's in P3 but not sRGB
    const internal = { r: 1.1, g: 0, b: 0, alpha: 1 };
    const result = toCssString(internal);
    expect(result).toMatch(/^(color\(display-p3|oklch\()/);
  });

  test('outputs oklch for colors outside both gamuts', () => {
    const internal = { r: 2.0, g: 0, b: 0, alpha: 1 };
    const result = toCssString(internal);
    expect(result).toMatch(/^oklch\(/);
  });
});

describe('Alpha formatting', () => {
  test('strips trailing zeros', () => {
    const internal = { r: 1, g: 0, b: 0, alpha: 0.5 };
    const result = toRgbString(internal);
    expect(result).toContain('/ 0.5)');
    expect(result).not.toContain('0.5000');
  });

  test('handles alpha = 1', () => {
    const internal = { r: 1, g: 0, b: 0, alpha: 1 };
    const result = toRgbString(internal);
    expect(result).not.toContain('/');
  });

  test('limits to 4 decimal places', () => {
    const internal = { r: 1, g: 0, b: 0, alpha: 0.123456 };
    const result = toRgbString(internal);
    expect(result).toContain('/ 0.1235');
  });

  test('handles alpha close to 1', () => {
    const internal = { r: 1, g: 0, b: 0, alpha: 0.9999 };
    const result = toRgbString(internal);
    expect(result).toContain('/ 0.9999');
  });
});

describe('Roundtrip conversions', () => {
  test('hex roundtrip', () => {
    const original = '#ff8800';
    const internal = parse(original);
    const result = toHex(internal);
    expect(result).toBe(original);
  });

  test('rgb roundtrip', () => {
    const internal = parse('rgb(128 64 32)');
    const result = toRgbString(internal);
    expect(result).toMatch(/rgb\(128 64 32\)/);
  });

  test('named color to hex', () => {
    const internal = parse('red');
    const result = toHex(internal);
    expect(result).toBe('#ff0000');
  });
});
