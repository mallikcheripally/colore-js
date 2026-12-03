import { Color } from '../../src/core/Color';
import { generateSystem } from '../../src/system/generator';
import { resolve } from '../../src/resolve/resolver';
import { contrastTarget } from '../../src/resolve/intentMap';
import { compositeOver, prepareForContrast } from '../../src/utils/composite';

describe('System Enhancement Features', () => {
  describe('Tailwind CSS v4 Export', () => {
    it('should generate @theme directive with Tailwind v4 format', () => {
      const system = generateSystem('#3b82f6');
      const css = system.toTailwindCss();

      expect(css).toContain('@theme {');
      expect(css).toContain('--color-primary-50:');
      expect(css).toContain('oklch(');
      expect(css).toContain('@layer theme');
    });

    it('should support Tailwind v4 options', () => {
      const system = generateSystem('#3b82f6');
      const css = system.toTailwindCss({
        format: 'hex',
        darkMode: 'media',
        prefix: 'tw'
      });

      expect(css).toContain('--tw-primary-');
      expect(css).toContain('#');
      expect(css).toContain('@media (prefers-color-scheme: dark)');
    });
  });

  describe('Alpha Compositing', () => {
    it('should composite transparent colors correctly', () => {
      const fg = { r: 1, g: 0, b: 0, alpha: 0.5 }; // 50% red
      const bg = { r: 0, g: 0, b: 1, alpha: 1 };   // Opaque blue

      const result = compositeOver(fg, bg);

      expect(result.r).toBeCloseTo(0.214041, 5);
      expect(result.g).toBe(0);
      expect(result.b).toBeCloseTo(0.214041, 5);
      expect(result.alpha).toBe(1);
    });

    it('should prepare colors for contrast calculation', () => {
      const fgTransparent = { r: 0, g: 0, b: 0, alpha: 0.8 }; // 80% black
      const bgTransparent = { r: 1, g: 1, b: 1, alpha: 0.9 }; // 90% white

      const { fg, bg } = prepareForContrast(fgTransparent, bgTransparent);

      // Both should be fully opaque after compositing
      expect(fg.alpha).toBe(1);
      expect(bg.alpha).toBe(1);

      // Background should be mostly white (90% white over white base)
      expect(bg.r).toBeCloseTo(1, 2);
      expect(bg.g).toBeCloseTo(1, 2);
      expect(bg.b).toBeCloseTo(1, 2);

      // Foreground should be dark gray (80% black over mostly white)
      expect(fg.r).toBeLessThan(0.3);
    });

    it('should use alpha compositing in contrast calculation', () => {
      const textColor = new Color('rgba(0, 0, 0, 0.8)');
      const bgColor = new Color('rgba(255, 255, 255, 0.9)');

      const contrast = textColor.contrastRatio(bgColor);

      expect(contrast).toBeGreaterThan(4);
      expect(contrast).toBeGreaterThan(1);
    });
  });

  describe('Contrast Intent System', () => {
    it('should define standard contrast intents', () => {
      expect(contrastTarget('text', 'wcag2')).toBe(4.5);
      expect(contrastTarget('text', 'apca')).toBe(60);

      expect(contrastTarget('largeText', 'wcag2')).toBe(3.0);
      expect(contrastTarget('largeText', 'apca')).toBe(45);

      expect(contrastTarget('ui', 'wcag2')).toBe(3.0);
      expect(contrastTarget('focus', 'wcag2')).toBe(3.0);

      expect(contrastTarget('decorative', 'wcag2')).toBe(0);
      expect(contrastTarget('decorative', 'apca')).toBe(0);
    });

    it('should resolve colors with contrast intent', () => {
      const result = resolve({
        hueRange: [200, 250],
        contrast: {
          against: '#ffffff',
          intent: 'text', // Should use 4.5:1 ratio
        }
      });

      expect(result.satisfied).toBe(true);

      const contrast = result.color.contrastRatio('#ffffff');
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    });

    it('should use intent over explicit thresholds', () => {
      const result = resolve({
        hueRange: [0, 60],
        contrast: {
          against: '#ffffff',
          intent: 'largeText',  // 3.0 ratio
          minRatio: 7.0,        // Should be overridden by intent
        }
      });

      expect(result.satisfied).toBe(true);

      // Should use largeText threshold (3.0) not the explicit 7.0
      const contrast = result.color.contrastRatio('#ffffff');
      expect(contrast).toBeGreaterThanOrEqual(3.0);
    });

    it('should work with APCA algorithm', () => {
      const result = resolve({
        hueRange: [100, 150],
        contrast: {
          against: '#ffffff',
          intent: 'text',
          algorithm: 'apca', // Should use APCA Lc 60
        }
      });

      expect(result.satisfied).toBe(true);

      const apca = result.color.contrastAPCA('#ffffff');
      expect(Math.abs(apca)).toBeGreaterThanOrEqual(60);
    });

    it('should handle decorative intent (no contrast requirement)', () => {
      const result = resolve({
        hueRange: [0, 360],
        minLightness: 0.9,
        maxLightness: 0.95, // Very light color
        contrast: {
          against: '#ffffff',
          intent: 'decorative', // No contrast requirement
        }
      });

      const lightness = result.color.toOklch().l;
      expect(lightness).toBeGreaterThanOrEqual(0.9 - 1e-6);
      expect(lightness).toBeLessThanOrEqual(0.95 + 1e-6);
      expect(result.satisfied).toBe(true);
      expect(result.unsatisfied).toBeUndefined();
    });
  });

  describe('Integration Across Enhancement Features', () => {
    it('should generate accessible system with Tailwind v4 export', () => {
      const system = generateSystem('#3b82f6');

      const css = system.toTailwindCss({ format: 'oklch' });

      expect(css).toContain('@theme');
      expect(css).toContain('oklch(');

      const textColor = resolve({
        contrast: {
          against: system.light!.background,
          intent: 'text',
        }
      });

      expect(textColor.satisfied).toBe(true);
      expect(textColor.color.contrastRatio(system.light!.background)).toBeGreaterThanOrEqual(4.5);
    });
  });
});
