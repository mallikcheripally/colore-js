import { detectFormat } from '../../src/parse/detect';

describe('detectFormat', () => {
  describe('hex format detection', () => {
    test('detects 3-digit hex', () => {
      expect(detectFormat('#f00')).toBe('hex');
      expect(detectFormat('#abc')).toBe('hex');
      expect(detectFormat('#FFF')).toBe('hex');
    });

    test('detects 6-digit hex', () => {
      expect(detectFormat('#ff0000')).toBe('hex');
      expect(detectFormat('#abcdef')).toBe('hex');
      expect(detectFormat('#FFFFFF')).toBe('hex');
    });

    test('detects 4-digit hex with alpha', () => {
      expect(detectFormat('#f00f')).toBe('hex-alpha');
      expect(detectFormat('#abcd')).toBe('hex-alpha');
    });

    test('detects 8-digit hex with alpha', () => {
      expect(detectFormat('#ff0000ff')).toBe('hex-alpha');
      expect(detectFormat('#abcdef80')).toBe('hex-alpha');
    });

    test('rejects invalid hex lengths', () => {
      expect(detectFormat('#f')).toBe(null);
      expect(detectFormat('#ff')).toBe(null);
      expect(detectFormat('#fffff')).toBe(null);
      expect(detectFormat('#fffffff')).toBe(null);
    });

    test('rejects invalid hex characters', () => {
      expect(detectFormat('#gggggg')).toBe(null);
      expect(detectFormat('#xyz')).toBe(null);
    });
  });

  describe('RGB format detection', () => {
    test('detects rgb() with commas', () => {
      expect(detectFormat('rgb(255, 0, 0)')).toBe('rgb');
      expect(detectFormat('rgb(100%, 0%, 0%)')).toBe('rgb');
    });

    test('detects rgb() with spaces', () => {
      expect(detectFormat('rgb(255 0 0)')).toBe('rgb');
    });

    test('detects rgba() with slash', () => {
      expect(detectFormat('rgb(255 0 0 / 0.5)')).toBe('rgba');
      expect(detectFormat('rgb(100% 0% 0% / 50%)')).toBe('rgba');
    });

    test('detects rgba() function', () => {
      expect(detectFormat('rgba(255, 0, 0, 0.5)')).toBe('rgba');
      expect(detectFormat('rgba(255 0 0 / 0.5)')).toBe('rgba');
    });
  });

  describe('HSL format detection', () => {
    test('detects hsl() with commas', () => {
      expect(detectFormat('hsl(0, 100%, 50%)')).toBe('hsl');
    });

    test('detects hsl() with spaces', () => {
      expect(detectFormat('hsl(0 100% 50%)')).toBe('hsl');
    });

    test('detects hsla() with slash', () => {
      expect(detectFormat('hsl(0 100% 50% / 0.5)')).toBe('hsla');
    });

    test('detects hsla() function', () => {
      expect(detectFormat('hsla(0, 100%, 50%, 0.5)')).toBe('hsla');
    });

    test('detects hsl with angle units', () => {
      expect(detectFormat('hsl(180deg 100% 50%)')).toBe('hsl');
      expect(detectFormat('hsl(3.14rad 100% 50%)')).toBe('hsl');
    });
  });

  describe('HWB format detection', () => {
    test('detects hwb()', () => {
      expect(detectFormat('hwb(0 0% 0%)')).toBe('hwb');
      expect(detectFormat('hwb(180 50% 25%)')).toBe('hwb');
    });

    test('detects hwb() with alpha', () => {
      expect(detectFormat('hwb(0 0% 0% / 0.5)')).toBe('hwb');
    });
  });

  describe('Lab format detection', () => {
    test('detects lab()', () => {
      expect(detectFormat('lab(50% 40 59.5)')).toBe('lab');
      expect(detectFormat('lab(50 40 60)')).toBe('lab');
    });

    test('detects lab() with alpha', () => {
      expect(detectFormat('lab(50% 40 59.5 / 0.5)')).toBe('lab');
    });
  });

  describe('LCH format detection', () => {
    test('detects lch()', () => {
      expect(detectFormat('lch(50% 40 59.5)')).toBe('lch');
      expect(detectFormat('lch(50 40 60)')).toBe('lch');
    });

    test('detects lch() with alpha', () => {
      expect(detectFormat('lch(50% 40 59.5 / 0.5)')).toBe('lch');
    });
  });

  describe('OKLab format detection', () => {
    test('detects oklab()', () => {
      expect(detectFormat('oklab(0.5 -0.1 0.1)')).toBe('oklab');
      expect(detectFormat('oklab(50% -0.1 0.1)')).toBe('oklab');
    });

    test('detects oklab() with alpha', () => {
      expect(detectFormat('oklab(0.5 -0.1 0.1 / 0.5)')).toBe('oklab');
    });
  });

  describe('OKLCH format detection', () => {
    test('detects oklch()', () => {
      expect(detectFormat('oklch(0.7 0.15 240)')).toBe('oklch');
      expect(detectFormat('oklch(70% 0.15 240)')).toBe('oklch');
    });

    test('detects oklch() with alpha', () => {
      expect(detectFormat('oklch(0.7 0.15 240 / 0.5)')).toBe('oklch');
    });
  });

  describe('Display P3 format detection', () => {
    test('detects color(display-p3 ...)', () => {
      expect(detectFormat('color(display-p3 1 0 0)')).toBe('p3');
      expect(detectFormat('color(display-p3 0.5 0.5 0.5)')).toBe('p3');
    });

    test('detects P3 with alpha', () => {
      expect(detectFormat('color(display-p3 1 0 0 / 0.5)')).toBe('p3');
    });
  });

  describe('sRGB color() format detection', () => {
    test('detects color(srgb ...)', () => {
      expect(detectFormat('color(srgb 1 0 0)')).toBe('srgb-color');
      expect(detectFormat('color(srgb 0.5 0.5 0.5)')).toBe('srgb-color');
    });
  });

  describe('color-mix() format detection', () => {
    test('detects color-mix() with case and surrounding whitespace', () => {
      expect(detectFormat('color-mix(in srgb, red, blue)')).toBe('color-mix');
      expect(detectFormat('  COLOR-MIX(in oklab, red, blue)  ')).toBe('color-mix');
    });
  });

  describe('Named colors detection', () => {
    test('detects common named colors', () => {
      expect(detectFormat('red')).toBe('named');
      expect(detectFormat('blue')).toBe('named');
      expect(detectFormat('green')).toBe('named');
      expect(detectFormat('white')).toBe('named');
      expect(detectFormat('black')).toBe('named');
    });

    test('detects special named colors', () => {
      expect(detectFormat('rebeccapurple')).toBe('named');
      expect(detectFormat('cornflowerblue')).toBe('named');
    });

    test('is case-insensitive', () => {
      expect(detectFormat('RED')).toBe('named');
      expect(detectFormat('Red')).toBe('named');
      expect(detectFormat('ReD')).toBe('named');
    });
  });

  describe('Transparent keyword', () => {
    test('detects transparent', () => {
      expect(detectFormat('transparent')).toBe('transparent');
      expect(detectFormat('Transparent')).toBe('transparent');
      expect(detectFormat('TRANSPARENT')).toBe('transparent');
    });
  });

  describe('Invalid inputs', () => {
    test('returns null for invalid inputs', () => {
      expect(detectFormat('')).toBe(null);
      expect(detectFormat('   ')).toBe(null);
      expect(detectFormat('notacolor')).toBe(null);
      expect(detectFormat('rgb()')).toBe(null);
      expect(detectFormat('hsl()')).toBe(null);
    });

    test('returns null for non-string inputs', () => {
      expect(detectFormat(null as any)).toBe(null);
      expect(detectFormat(undefined as any)).toBe(null);
      expect(detectFormat(123 as any)).toBe(null);
    });
  });

  describe('Case insensitivity', () => {
    test('handles mixed case function names', () => {
      expect(detectFormat('RGB(255, 0, 0)')).toBe('rgb');
      expect(detectFormat('Hsl(0, 100%, 50%)')).toBe('hsl');
      expect(detectFormat('OKLCH(0.7 0.15 240)')).toBe('oklch');
    });
  });

  describe('Whitespace handling', () => {
    test('handles leading and trailing whitespace', () => {
      expect(detectFormat('  #ff0000  ')).toBe('hex');
      expect(detectFormat('  rgb(255, 0, 0)  ')).toBe('rgb');
      expect(detectFormat('  red  ')).toBe('named');
    });
  });
});
