import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';
import * as fn from '../../src/fn/index';
import { ensureContrast, type EnsureContrastOptions } from '../../src/resolve/ensureContrast';

/** Strict repair for these contracts: the passing color, or a ColorError when the target is unreachable. */
function repair(color: string | Color, background: string | Color, options: EnsureContrastOptions = {}): Color {
  const result = ensureContrast(color, background, { ...options });
  if (!result.satisfied) throw new ColorError('Could not reach the contrast target');
  return result.color;
}
const repairHex = (color: string | Color, background: string | Color, options?: EnsureContrastOptions): string =>
  repair(color, background, options).hex();

describe('ensureContrast', () => {
  describe('basic functionality', () => {
    test('finds accessible version of brand blue on white background', () => {
      const brandBlue = new Color('#2563eb');
      const white = new Color('#ffffff');

      const result = repair(brandBlue, white);

      expect(result.isReadable(white, 'aa')).toBe(true);

      // Should be darker than or equal to original (may already pass)
      expect(result.luminance()).toBeLessThanOrEqual(brandBlue.luminance());
    });

    test('finds accessible light color on dark background', () => {
      const lightBlue = new Color('#60a5fa');
      const darkBg = new Color('#1e293b');

      const result = repair(lightBlue, darkBg);

      expect(result.isReadable(darkBg, 'aa')).toBe(true);

      // Should be lighter than or equal to original (may already pass)
      expect(result.luminance()).toBeGreaterThanOrEqual(lightBlue.luminance());
    });

    test('returns same color if already accessible', () => {
      const darkBlue = new Color('#1e40af');
      const white = new Color('#ffffff');

      const result = repair(darkBlue, white);

      expect(darkBlue.isReadable(white, 'aa')).toBe(true);

      expect(Math.abs(result.luminance() - darkBlue.luminance())).toBeLessThan(0.01);
    });
  });

  describe('WCAG levels', () => {
    test('finds color meeting AA normal text requirements', () => {
      const color = new Color('#3b82f6');
      const bg = new Color('#ffffff');

      const result = repair(color, bg, { intent: 'text' });

      expect(result.isReadable(bg, 'aa')).toBe(true);
      expect(result.contrastRatio(bg)).toBeGreaterThanOrEqual(4.5);
    });

    test('finds color meeting AAA normal text requirements', () => {
      const color = new Color('#3b82f6');
      const bg = new Color('#ffffff');

      const result = repair(color, bg, { target: 7 });

      expect(result.isReadable(bg, 'aaa')).toBe(true);
      expect(result.contrastRatio(bg)).toBeGreaterThanOrEqual(7.0);
    });

    test('finds color meeting AA large text requirements', () => {
      const color = new Color('#60a5fa');
      const bg = new Color('#ffffff');

      const result = repair(color, bg, { intent: 'largeText' });
      const contrast = result.contrastRatio(bg);

      expect((contrast >= 3)).toBe(true);
      expect(contrast).toBeGreaterThanOrEqual(3.0);
    });

    test('finds color meeting AAA large text requirements', () => {
      const color = new Color('#60a5fa');
      const bg = new Color('#ffffff');

      const result = repair(color, bg, { target: 4.5 });
      const contrast = result.contrastRatio(bg);

      expect((contrast >= 4.5)).toBe(true);
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe('public serialization guarantee', () => {
    test.each([
      [{ intent: 'text' }, 4.5],
      [{ intent: 'largeText' }, 3],
      [{ target: 7 }, 7],
      [{ target: 4.5 }, 4.5],
    ] as const)(
      'hex result meets %j after reparsing',
      (options, threshold) => {
        const result = repairHex('#000000', '#000000', {
          ...options,
          direction: 'lighten',
        });

        expect(fn.contrastRatio(result, '#000000')).toBeGreaterThanOrEqual(threshold);
      }
    );

    test('does not return the known just-below-AA rounded boundaries', () => {
      const normal = repairHex('#000000', '#000000', { intent: 'text' });
      const large = repairHex('#000000', '#000000', { intent: 'largeText' });

      expect(normal).not.toBe('#747474');
      expect(large).not.toBe('#595959');
      expect(fn.contrastRatio(normal, '#000000')).toBeGreaterThanOrEqual(4.5);
      expect(fn.contrastRatio(large, '#000000')).toBeGreaterThanOrEqual(3);
    });

    test.each([
      ['darken', '#ffffff', '#ffffff'],
      ['lighten', '#000000', '#000000'],
      ['auto', '#000000', '#000000'],
    ] as const)('class and direct results pass after %s search serialization', (direction, color, bg) => {
      const direct = repairHex(color, bg, { direction });
      const classResult = repair(new Color(color), bg, { direction });

      expect(fn.contrastRatio(direct, bg)).toBeGreaterThanOrEqual(4.5);
      expect(fn.contrastRatio(classResult.hex(), bg)).toBeGreaterThanOrEqual(4.5);
    });

    test.each([
      ['text', 60],
      ['largeText', 45],
    ] as const)('hex result meets the APCA %s threshold after reparsing', (intent, threshold) => {
      const result = repairHex('#000000', '#000000', {
        algorithm: 'apca',
        intent,
        direction: 'lighten',
      });

      expect(Math.abs(fn.contrastAPCA(result, '#000000'))).toBeGreaterThanOrEqual(threshold);
    });

    test('reports satisfied: false instead of returning a color below an unreachable target', () => {
      const result = ensureContrast('#ff0000', '#ff0000', { target: 7 });
      expect(result.satisfied).toBe(false);
      expect(result.unsatisfied).toEqual(expect.arrayContaining([expect.stringContaining('contrast')]));
    });

    test('a strict preserve rule that cannot reach the target returns the original color unsatisfied', () => {
      const result = ensureContrast('#bbb', '#fff', {
        algorithm: 'apca',
        intent: 'largeText',
        direction: 'lighten',
        preserve: 'hue',
      });
      expect(result).toMatchObject({ satisfied: false, unsatisfied: ['contrast'] });
      expect(result.color.hex()).toBe('#bbbbbb');
    });
  });

  describe('APCA algorithm', () => {
    test('finds color meeting APCA requirements for normal text', () => {
      const color = new Color('#3b82f6');
      const bg = new Color('#ffffff');

      const result = repair(color, bg, {
        algorithm: 'apca',
        intent: 'text',
      });
      const contrast = result.contrastAPCA(bg);

      expect(Math.abs(contrast)).toBeGreaterThanOrEqual(60);
    });

    test('finds color meeting APCA requirements for large text', () => {
      const color = new Color('#60a5fa');
      const bg = new Color('#ffffff');

      const result = repair(color, bg, {
        algorithm: 'apca',
        intent: 'largeText',
      });
      const contrast = result.contrastAPCA(bg);

      expect(Math.abs(contrast)).toBeGreaterThanOrEqual(45);
    });
  });

  describe('direction control', () => {
    test('respects explicit darken direction', () => {
      const color = new Color('#60a5fa');
      const bg = new Color('#ffffff');
      const originalLuminance = color.luminance();

      const result = repair(color, bg, { direction: 'darken' });

      expect(result.luminance()).toBeLessThan(originalLuminance);
      expect(result.isReadable(bg, 'aa')).toBe(true);
    });

    test('respects explicit lighten direction', () => {
      const color = new Color('#1e40af');
      const bg = new Color('#000000');
      const originalLuminance = color.luminance();

      const result = repair(color, bg, { direction: 'lighten' });

      expect(result.luminance()).toBeGreaterThan(originalLuminance);
      expect(result.isReadable(bg, 'aa')).toBe(true);
    });

    test('auto direction darkens light colors on light backgrounds', () => {
      const color = new Color('#93c5fd');
      const bg = new Color('#ffffff');
      const originalLuminance = color.luminance();

      const result = repair(color, bg, { direction: 'auto' });

      // Should darken because color is lighter
      expect(result.luminance()).toBeLessThan(originalLuminance);
    });

    test('auto direction lightens dark colors on dark backgrounds', () => {
      const color = new Color('#1e40af');
      const bg = new Color('#0f172a');
      const originalLuminance = color.luminance();

      const result = repair(color, bg, { direction: 'auto' });

      // Should lighten because both are dark
      expect(result.luminance()).toBeGreaterThan(originalLuminance);
    });
  });

  describe('preserve options', () => {
    test('preserves hue by default', () => {
      const color = new Color('#2563eb'); // Blue
      const bg = new Color('#ffffff');

      const result = repair(color, bg);

      // Should still be blue (hue preserved)
      const originalOklch = color.toOklch();
      const resultOklch = result.toOklch();

      const hueDiff = Math.abs(originalOklch.h - resultOklch.h);
      expect(hueDiff).toBeLessThan(5); // Allow 5 degree tolerance
    });

    test('preserves both hue and chroma when specified', () => {
      const color = new Color('#ef4444'); // Red
      const bg = new Color('#ffffff');

      const result = repair(color, bg, { preserve: 'both' });

      const originalOklch = color.toOklch();
      const resultOklch = result.toOklch();

      const hueDiff = Math.abs(originalOklch.h - resultOklch.h);
      expect(hueDiff).toBeLessThan(5);

      // Chroma might change slightly due to gamut mapping, but should be similar
      const chromaRatio = resultOklch.c / originalOklch.c;
      expect(chromaRatio).toBeGreaterThan(0.8);
      expect(chromaRatio).toBeLessThan(1.2);
    });
  });

  describe('real-world use cases', () => {
    test('creates accessible button text color', () => {
      const buttonBg = new Color('#3b82f6');
      const white = new Color('#ffffff');

      const textColor = repair(white, buttonBg);

      expect(textColor.isReadable(buttonBg, 'aa')).toBe(true);
    });

    test('creates accessible link color on dark background', () => {
      const link = new Color('#60a5fa');
      const darkBg = new Color('#1e293b');

      const accessibleLink = repair(link, darkBg);

      expect(accessibleLink.isReadable(darkBg, 'aa')).toBe(true);
    });

    test('creates accessible alert text', () => {
      const alertRed = new Color('#ef4444');
      const lightBg = new Color('#fef2f2');

      const accessibleRed = repair(alertRed, lightBg);

      expect(accessibleRed.isReadable(lightBg, 'aa')).toBe(true);

      const oklch = accessibleRed.toOklch();
      expect(oklch.h).toBeGreaterThan(0);
      expect(oklch.h).toBeLessThan(60); // Red hue range
    });

    test('creates AAA compliant text for high contrast mode', () => {
      const text = new Color('#4b5563');
      const bg = new Color('#ffffff');

      const highContrastText = repair(text, bg, { target: 7 });

      expect(highContrastText.isReadable(bg, 'aaa')).toBe(true);
      expect(highContrastText.contrastRatio(bg)).toBeGreaterThanOrEqual(7.0);
    });
  });

  describe('edge cases', () => {
    test('handles pure black on white', () => {
      const black = new Color('#000000');
      const white = new Color('#ffffff');

      const result = repair(black, white);

      expect(result.isReadable(white, 'aa')).toBe(true);
    });

    test('handles pure white on black', () => {
      const white = new Color('#ffffff');
      const black = new Color('#000000');

      const result = repair(white, black);

      expect(result.isReadable(black, 'aa')).toBe(true);
    });

    test('handles gray colors', () => {
      const gray = new Color('#6b7280');
      const lightBg = new Color('#f9fafb');

      const result = repair(gray, lightBg);

      expect(result.isReadable(lightBg, 'aa')).toBe(true);
    });

    test('handles colors with alpha', () => {
      const semiTransparent = new Color('rgba(59, 130, 246, 0.95)');
      const white = new Color('#ffffff');

      const result = repair(semiTransparent, white);

      expect(result.alpha()).toBeCloseTo(0.95, 2);
      expect(result.isReadable(white, 'aa')).toBe(true);
    });
  });

  describe('auto fallback when neither hue nor chroma can be kept', () => {
    // Orange on mid blue: only a near-black passes 4.5:1, and no 8-bit
    // near-black keeps the orange hue.
    test.each([
      ['#e49d26', '#097cd3', 4.5],
      ['#6e9f64', '#a29762', 7],
      ['#bc9cb6', '#d4c745', 12],
    ])('%s on %s reaches %s:1 with a gray', (fg, bg, target) => {
      expect(ensureContrast(fg, bg, { target, preserve: 'hue' }).satisfied).toBe(false);
      expect(ensureContrast(fg, bg, { target, preserve: 'chroma' }).satisfied).toBe(false);

      const result = ensureContrast(fg, bg, { target });
      expect(result.satisfied).toBe(true);
      expect(result.color.contrastRatio(bg)).toBeGreaterThanOrEqual(target);
      expect(result.color.toOklch().c).toBeLessThan(0.01);
      expect(fn.ensureContrast(fg, bg, { target }).color).toBe(result.color.hex());
    });

    test('an impossible target stays unsatisfied', () => {
      const result = ensureContrast('#777777', '#808080', { target: 21 });
      expect(result.satisfied).toBe(false);
      expect(result.color.hex()).toBe('#777777');
    });
  });
});
