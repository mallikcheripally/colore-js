import { Color } from '../../src/core/Color';
import { generateSystem } from '../../src/system/generator';
import {
  deriveRoleHues,
  generateShadeScale,
  determineRoleChroma
} from '../../src/system/roleDerivation';
import type { RoleColors, SystemConfig } from '../../src/system/types';

const SHADE_KEYS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
const shadesOf = (role: RoleColors): Record<number, Color> =>
  Object.fromEntries(SHADE_KEYS.map(key => [key, (role as unknown as Record<number, Color>)[key]]));

describe('System Module', () => {
  describe('Role Hue Derivation', () => {
    it('should derive role hues from chromatic brand', () => {
      const brand = new Color('#3b82f6'); // Blue
      const hues = deriveRoleHues(brand, {});

      const brandHue = brand.toOklch().h;
      expect(hues.primary).toBeCloseTo(brandHue, 1);

      expect(hues.secondary).toBeCloseTo((brandHue + 30) % 360, 1);

      expect(hues.error).toBe(25);
      expect(hues.warning).toBe(85);
      expect(hues.success).toBe(145);
      expect(hues.info).toBe(195);
    });

    it('should handle achromatic brand colors', () => {
      const brand = new Color('#808080'); // Gray
      const hues = deriveRoleHues(brand, {});

      // Secondary should default to a blue hue for achromatic
      expect(hues.secondary).toBeCloseTo(275, 1);

      expect(hues.error).toBeCloseTo(25, 1);
      expect(hues.warning).toBeCloseTo(85, 1);
      expect(hues.success).toBeCloseTo(145, 1);
    });

    it('should handle red brand with special error handling', () => {
      const brand = new Color('#ff0000'); // Red
      const hues = deriveRoleHues(brand, {});

      // Error shifts toward crimson, never toward orange
      expect(hues.error).toBeGreaterThanOrEqual(340);
      expect(Math.min(Math.abs(hues.error - hues.primary), 360 - Math.abs(hues.error - hues.primary))).toBeGreaterThanOrEqual(25);
    });

    it('should handle blue brand with info adjustment', () => {
      const brand = new Color('#0000ff'); // Blue (hue ~264)
      const hues = deriveRoleHues(brand, {});

      // Info should shift to cyan when brand is blue
      expect(hues.info).toBe(195);
    });
  });

  describe('Shade Scale Generation', () => {
    it('places the brand and explicit role seeds exactly in their scales', () => {
      const system = generateSystem('#ef4444', { roleSeeds: { success: '#16a34a' } });
      const light = system.theme('light');
      expect(Object.values(shadesOf(light.primary!)).map(c => c.hex())).toContain('#ef4444');
      expect(Object.values(shadesOf(light.success!)).map(c => c.hex())).toContain('#16a34a');
      // Derived roles have no user seed to anchor.
      expect(Object.values(shadesOf(light.error!)).map(c => c.hex())).not.toContain('#ef4444');
    });

    it('should generate 11 standard shades', () => {
      const roleColors = generateShadeScale(120, 0.15, 'primary');
      const shades = shadesOf(roleColors);

      expect(Object.keys(shades).map(Number)).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
      expect(Object.values(shades).every(shade => shade instanceof Color)).toBe(true);
      expect(Object.values(shades).every(shade => Number.isFinite(shade.luminance()))).toBe(true);
    });

    it('should adjust chroma for extreme lightness', () => {
      const roleColors = generateShadeScale(200, 0.2, 'primary');
      const shades = shadesOf(roleColors);

      const light50 = shades[50].toOklch();
      expect(light50.c).toBeLessThan(0.1);

      const dark950 = shades[950].toOklch();
      expect(dark950.c).toBeLessThan(0.15);
    });
  });

  describe('System Generation', () => {
    it('should generate complete color system from brand', () => {
      const system = generateSystem('#3b82f6', {});

      expect(system.config).toEqual({
        roles: ['primary', 'secondary', 'error', 'warning', 'success', 'info', 'neutral'],
        modes: ['light', 'dark'],
        algorithm: 'wcag2',
        level: 'aa',
        neutralHue: 'auto',
        roleSeeds: {},
        preserveSeed: true,
      });
      expect(system.toJSON().light?.semantic).toEqual(expect.objectContaining({
        background: '#f5f5f6',
        text: '#000000',
        // preserveSeed (default) keeps the brand; black text passes AA on it.
        primaryBase: '#3b82f6',
        onPrimary: '#000000',
      }));
      expect(system.toJSON().dark?.semantic).toEqual(expect.objectContaining({
        background: '#070709',
        text: '#ffffff',
        primaryBase: '#3b82f6',
      }));
      expect(system.seed).toBe('#3b82f6');
    });

    it('should include all requested roles', () => {
      const system = generateSystem('#3b82f6', {
        roles: ['primary', 'secondary', 'neutral']
      });

      expect(system.light!.primary).toBeDefined();
      expect(system.light!.secondary).toBeDefined();
      expect(system.light!.neutral).toBeDefined();
      expect(system.light!.error).toBeUndefined();
    });

    it('should include role interaction state tokens in themes', () => {
      const system = generateSystem('#3b82f6', {});

      expect(system.light!.primary!.baseHover).toBeInstanceOf(Color);
      expect(system.light!.primary!.baseActive).toBeInstanceOf(Color);
      expect(system.light!.primary!.baseDisabled).toBeInstanceOf(Color);
      expect(system.light!.primary!.baseFocusRing).toBeInstanceOf(Color);
    });

    it('should use role seeds', () => {
      const system = generateSystem('#3b82f6', {
        roleSeeds: {
          error: '#dc2626' // Custom red
        }
      });

      const errorBase = system.light!.errorBase;
      expect(errorBase).toBeDefined();
      const errorHue = errorBase!.toOklch().h;
      expect(errorHue).toBeCloseTo(27, 0); // Red range
    });

    it('should create semantic slots', () => {
      const system = generateSystem('#3b82f6', {});

      expect(system.light!.background).toBeDefined();
      expect(system.light!.surface).toBeDefined();
      expect(system.light!.text).toBeDefined();
      expect(system.light!.textSubtle).toBeDefined();
      expect(system.light!.border).toBeDefined();

      expect(system.dark!.background).toBeDefined();
      expect(system.dark!.surface).toBeDefined();
      expect(system.dark!.text).toBeDefined();
    });

    it('should ensure contrast for on* colors', () => {
      const system = generateSystem('#3b82f6', {
        level: 'aa'
      });

      const contrast = system.light!.onPrimary.contrastRatio(system.light!.primaryBase);
      expect((contrast >= 4.5)).toBe(true);
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe('System Export', () => {
    const system = generateSystem('#3b82f6', {
      roles: ['primary', 'neutral']
    });

    it('should export to CSS', () => {
      const css = system.toCSS();

      expect(css).toContain(':root {');
      expect(css).toContain('--color-background:');
      expect(css).toContain('--color-primary-500:');
      expect(css).toContain('--color-primary-base-hover:');
      expect(css).toContain(':root.dark');
    });

    it('should export to Tailwind CSS v4', () => {
      const css = system.toTailwindCss();

      expect(css).toContain('@theme {');
      expect(css).toContain('--color-primary-500:');
      expect(css).toContain('--color-background:');
      expect(css).toContain('@layer theme {');
    });

    it('should export to JSON', () => {
      const json = system.toJSON();

      expect(Object.keys(json)).toEqual(['light', 'dark']);
      expect(Object.keys(json.light!)).toEqual(['primary', 'neutral', 'semantic']);
      expect(json.light!.semantic).toEqual(expect.objectContaining({
        background: expect.stringMatching(/^#[0-9a-f]{6}$/),
        text: expect.stringMatching(/^#[0-9a-f]{6}$/),
      }));
      expect(json.light!.primary).toEqual(expect.objectContaining({
        50: expect.stringMatching(/^#[0-9a-f]{6}$/),
        500: expect.stringMatching(/^#[0-9a-f]{6}$/),
        950: expect.stringMatching(/^#[0-9a-f]{6}$/),
        base: expect.stringMatching(/^#[0-9a-f]{6}$/),
      }));
    });
  });

  describe('System Audit', () => {
    it('should audit the generated system', () => {
      const system = generateSystem('#3b82f6', {});
      const audit = system.audit();

      expect(audit.passed).toBe(true);
      expect(audit.issues.filter(i => i.severity === 'error')).toEqual([]);
      // 14 role pairs per mode plus text and textSubtle on background and surface, and onPrimary on primaryBase.
      expect(audit.checked).toBe(38);
      expect(audit.issues.filter(i => i.type === 'contrast').length).toBe(0);
    });
  });
});
