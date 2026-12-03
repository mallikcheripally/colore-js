import { Color } from '../src/core/Color';
import { resolve } from '../src/resolve/resolver';
import { ensureContrast } from '../src/resolve/ensureContrast';
import { ensureContrast as ensureContrastDirect } from '../src/fn/index';
import { generateSystem } from '../src/system/generator';
import { generateStates } from '../src/system/states';
import { systemToTailwindCss } from '../src/system/tailwindCss';
import { compositeOver } from '../src/utils/composite';

describe('Feature Contract Verification', () => {
  describe('Contrast Intent Map', () => {
    it('should support ensureContrast with intent', () => {
      const fg = new Color('#666666');
      const bg = new Color('#ffffff');
      const result = ensureContrast(fg, bg, { intent: 'text' });
      expect(result.color).toBeInstanceOf(Color);

      const contrast = result.color.contrastRatio(bg);
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    });

    it('shares class-capable input handling between root and /fn ensureContrast', () => {
      const bg = new Color('#ffffff');
      const fg = new Color('#777777');
      const result = ensureContrast(fg, bg);
      const direct = ensureContrastDirect(fg, bg);

      expect(result.color).toBeInstanceOf(Color);
      expect(result.color.contrastRatio(bg)).toBeGreaterThanOrEqual(4.5);
      expect(direct.color).toBe(result.color.hex());
      expect(direct.satisfied).toBe(result.satisfied);
    });

    it('rejects invalid ensureContrast options with the allowed values in the message', () => {
      expect(() => ensureContrast('#777', '#fff', { intent: 'heading' as never }))
        .toThrow(/ensureContrast intent must be one of text, largeText, ui, focus, decorative, got heading/);
      expect(() => ensureContrastDirect('#777', '#fff', { algorithm: 'wcag3' as never }))
        .toThrow(/ensureContrast algorithm must be "wcag2" or "apca", got wcag3/);
    });
  });

  describe('Alpha Compositing', () => {
    it('should composite colors correctly', () => {
      const fg = { r: 1, g: 0, b: 0, alpha: 0.5 }; // Semi-transparent red
      const bg = { r: 0, g: 0, b: 1, alpha: 1 };   // Opaque blue

      const result = compositeOver(fg, bg);

      expect(result.r).toBeCloseTo(0.214041, 5);
      expect(result.g).toBe(0);
      expect(result.b).toBeCloseTo(0.214041, 5);
      expect(result.alpha).toBe(1);
    });

    it('should be integrated into contrast checking', () => {
      const fg = new Color('rgba(0, 0, 0, 0.8)');
      const bg = new Color('#ffffff');

      const contrast = fg.contrastRatio(bg);
      expect(contrast).toBeDefined();
      expect(contrast).toBeGreaterThan(1);
    });
  });

  describe('Interaction States', () => {
    it('should generate interaction states for one color', () => {
      const states = generateStates('#2563eb', { background: '#ffffff' });

      for (const key of ['base', 'hover', 'active', 'disabled', 'focusRing'] as const) {
        expect(states[key]).toBeInstanceOf(Color);
      }
    });

    it('should expose base interaction state tokens on RoleColors', () => {
      const system = generateSystem('#2563eb');

      expect(system.light!.primary!.baseHover).toBeInstanceOf(Color);
      expect(system.light!.primary!.baseActive).toBeInstanceOf(Color);
      expect(system.light!.primary!.baseDisabled).toBeInstanceOf(Color);
      expect(system.light!.primary!.baseFocusRing).toBeInstanceOf(Color);
    });
  });

  describe('Tailwind CSS Export', () => {
    it('should export to Tailwind CSS v4 format', () => {
      const system = generateSystem('#2563eb');
      const css = systemToTailwindCss(system);

      expect(css).toContain('@theme {');

      expect(css).toMatch(/--color-[a-z-]+:/);

      expect(css).toContain('@layer theme {');
      expect(css).toContain('.dark {');

      expect(css).toContain('oklch(');
    });

    it('should support hex format option', () => {
      const system = generateSystem('#2563eb');
      const css = systemToTailwindCss(system, { format: 'hex' });

      expect(css).toMatch(/#[0-9a-f]{6}/i);
    });
  });

  describe('CSS Token-First Architecture', () => {
    it('should support Tailwind CSS export for systems', () => {
      const system = generateSystem('#2563eb');
      const css = systemToTailwindCss(system);

      expect(css).toContain('@theme');
      expect(css).toContain('oklch(');
    });
  });

  describe('Alpha Compositing Specification', () => {
    it('should handle CSS alpha compositing in encoded sRGB', () => {
      const fg = { r: 0.5, g: 0, b: 0, alpha: 0.7 };
      const bg = { r: 0, g: 0.5, b: 0, alpha: 0.5 };

      const result = compositeOver(fg, bg);

      // Result is always fully opaque by spec
      expect(result.alpha).toBe(1);
    });
  });

  describe('Contrast Intent System', () => {
    function ensureContrastViaResolve(
      fg: Color,
      bg: Color,
      options: { intent: 'text' | 'largeText' | 'ui' | 'focus' | 'decorative'; algorithm?: 'wcag2' | 'apca' }
    ) {
      const oklch = fg.toOklch();
      return resolve({
        hue: oklch.h,
        minLightness: Math.max(0, oklch.l - 0.3),
        maxLightness: Math.min(1, oklch.l + 0.3),
        minChroma: Math.max(0, oklch.c - 0.1),
        maxChroma: Math.min(0.4, oklch.c + 0.1),
        contrast: {
          against: bg,
          intent: options.intent,
          algorithm: options.algorithm,
        },
        gamut: 'srgb',
      });
    }

    it('should support different intent levels', () => {
      const bg = new Color('#ffffff');

      // Text intent (4.5:1)
      const textResult = ensureContrastViaResolve(new Color('#999999'), bg, { intent: 'text' });
      const textContrast = textResult.color.contrastRatio(bg);
      expect(textContrast).toBeGreaterThanOrEqual(4.5);

      // Large text intent (3.0:1)
      const largeTextResult = ensureContrastViaResolve(new Color('#aaaaaa'), bg, { intent: 'largeText' });
      const largeTextContrast = largeTextResult.color.contrastRatio(bg);
      expect(largeTextContrast).toBeGreaterThanOrEqual(3.0);

      // Decorative intent (no requirement)
      const decorativeResult = ensureContrastViaResolve(new Color('#f0f0f0'), bg, { intent: 'decorative' });
      expect(decorativeResult.color).toBeInstanceOf(Color);
    });
  });
});
