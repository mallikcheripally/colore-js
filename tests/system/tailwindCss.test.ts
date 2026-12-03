import { generateSystem } from '../../src/system/generator';
import { Color } from '../../src/core/Color';

describe('Tailwind CSS v4 Export', () => {
  const system = generateSystem('#3b82f6', {
    roles: ['primary', 'secondary', 'error'],
  });

  describe('toTailwindCss()', () => {
    it('should generate @theme directive with OKLCH colors by default', () => {
      const css = system.toTailwindCss();

      expect(css).toContain('@theme {');
      expect(css).toContain('--color-primary-');
      expect(css).toContain('oklch(');
      expect(css).toContain('}');
    });

    it('should generate hex format when specified', () => {
      const css = system.toTailwindCss({ format: 'hex' });

      expect(css).toContain('@theme {');
      expect(css).toContain('--color-primary-');
      expect(css).toContain('#');
      expect(css).not.toContain('oklch(');
    });

    it('should include dark mode with class selector by default', () => {
      const css = system.toTailwindCss();

      expect(css).toContain('@layer theme {');
      expect(css).toContain('.dark {');
      expect(css).toContain('--color-background:');
      expect(css).toContain('--color-text:');
    });

    it('should support media query dark mode', () => {
      const css = system.toTailwindCss({ darkMode: 'media' });

      expect(css).toContain('@media (prefers-color-scheme: dark) {');
      expect(css).not.toContain('.dark {');
    });

    it('should support custom dark selector', () => {
      const css = system.toTailwindCss({
        darkSelector: '[data-theme="dark"]',
      });

      expect(css).toContain('[data-theme="dark"] {');
      expect(css).not.toContain('.dark {');
    });

    it('should support custom prefix', () => {
      const css = system.toTailwindCss({
        prefix: 'tw',
      });

      expect(css).toContain('--tw-primary-');
      expect(css).not.toContain('--color-primary-');
    });

    it('should exclude @theme directive when requested', () => {
      const css = system.toTailwindCss({
        includeThemeDirective: false,
      });

      expect(css).not.toContain('@theme {');
      expect(css).toContain('--color-primary-');
    });

    it('should only include dark mode overrides for changed values', () => {
      const css = system.toTailwindCss();
      const lines = css.split('\n');

      const darkStart = lines.findIndex(l => l.includes('.dark {'));
      const darkEnd = lines.findIndex((l, i) => i > darkStart && l.includes('}'));
      const darkLines = lines.slice(darkStart + 1, darkEnd);
      const lightStart = lines.findIndex(l => l.includes('@theme {'));
      const lightEnd = lines.findIndex((l, i) => i > lightStart && l.trim() === '}');
      const lightLines = lines.slice(lightStart + 1, lightEnd);

      expect(darkLines.some(l => l.includes('--color-background'))).toBe(true);
      expect(darkLines.some(l => l.includes('--color-text'))).toBe(true);

      // Contrast repair can change how many dark tokens need overrides.
      expect(darkLines.length).toBeLessThan(lightLines.length);
    });

    it('should include semantic colors', () => {
      const css = system.toTailwindCss();

      expect(css).toContain('--color-background:');
      expect(css).toContain('--color-surface:');
      expect(css).toContain('--color-border:');
      expect(css).toContain('--color-text:');
      expect(css).toContain('--color-text-subtle:');
    });

    it('should include role base colors', () => {
      // Systems always use the fixed standard 11-shade scale.
      const fullSystem = generateSystem('#3b82f6', {
        roles: ['primary', 'secondary', 'error'],
      });
      const css = fullSystem.toTailwindCss();

      expect(css).toContain('--color-primary:');
      expect(css).toContain('--color-primary-base:');
      expect(css).toContain('--color-secondary:');
      expect(css).toContain('--color-error:');
    });

    it('should include role base interaction state tokens', () => {
      const css = system.toTailwindCss();

      expect(css).toContain('--color-primary-base-hover:');
      expect(css).toContain('--color-primary-base-active:');
      expect(css).toContain('--color-primary-base-disabled:');
      expect(css).toContain('--color-primary-base-focus-ring:');
    });

    it('should handle camelCase to kebab-case conversion', () => {
      const css = system.toTailwindCss();

      // textSubtle should become text-subtle
      expect(css).toContain('--color-text-subtle:');
      expect(css).not.toContain('--color-textSubtle:');
    });
  });

});
