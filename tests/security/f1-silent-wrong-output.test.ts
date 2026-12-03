// Inputs that resemble another API must fail with a hint about the expected format.
import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';
import { generateSystem } from '../../src/system/generator';
import { auditCssVariables } from '../../src/audit/cssVariables';
import { generateStates } from '../../src/system/states';
import * as fn from '../../src/fn/index';

describe('F1 silent wrong output', () => {
  describe('0–1 floats where 0–255 or 0–100 is expected', () => {
    test('Figma-style { r, g, b, a } floats throw with the fix', () => {
      const figma = { r: 0.486, g: 0.227, b: 0.929, a: 1 };
      expect(() => new Color(figma)).toThrow(ColorError);
      expect(() => new Color(figma)).toThrow(/0–255.*Tag it as 0–1 sRGB: \{ space: 'srgb'/);
      // The suggested tagged form reads 0–1 floats directly.
      expect(new Color({ space: 'srgb', r: 0.486, g: 0.227, b: 0.929, alpha: 1 }).hex()).toBe('#7c3aed');
      // 0–255 values under the 0–1 tag are rejected rather than read as wildly out of gamut.
      expect(() => new Color({ space: 'srgb', r: 124, g: 58, b: 237 })).toThrow(/drop the space tag/);
      expect(() => Color.rgb(0.486, 0.227, 0.929)).toThrow(ColorError);
      expect(() => fn.toHex(figma as never)).toThrow(ColorError);
      // The suggested CSS form gives the intended color.
      expect(new Color('color(srgb 0.486 0.227 0.929)').hex()).toBe('#7c3aed');
    });

    test('integer 0–255 objects are unchanged, including 0/1 channels', () => {
      expect(new Color({ r: 124, g: 58, b: 237 }).hex()).toBe('#7c3aed');
      expect(new Color({ r: 0, g: 0, b: 0 }).hex()).toBe('#000000');
      expect(new Color({ r: 1, g: 1, b: 1 }).hex()).toBe('#010101');
      expect(new Color({ r: 0.4, g: 200, b: 3 }).hex()).toBe('#00c803');
    });

    test('HSL, HSV and HWB fractions throw', () => {
      expect(() => Color.hsl(270, 0.8, 0.5)).toThrow(/0–100.*s: 80, l: 50/);
      expect(() => new Color({ h: 270, s: 0.8, l: 0.5 })).toThrow(ColorError);
      expect(() => Color.hsv(270, 0.5, 0.9)).toThrow(ColorError);
      expect(() => Color.hwb(270, 0.2, 0.1)).toThrow(ColorError);
      expect(Color.hsl(270, 80, 50).hex()).toBe('#7f19e6');
      expect(Color.hsl(0, 0, 0).hex()).toBe('#000000');
    });

    test('OKLCH and OKLab lightness above 1 throws', () => {
      expect(() => Color.oklch(54, 0.25, 293)).toThrow(/between 0 and 1, got 54. For 54%, pass 0.54/);
      expect(() => Color.oklab(54, 0.1, -0.2)).toThrow(ColorError);
      expect(() => new Color({ space: 'oklch', l: 54, c: 0.25, h: 293 })).toThrow(ColorError);
      expect(Color.oklch(0.54, 0.25, 293).hex()).toBe('#7c38ee');
      // Round trips of real colors stay accepted.
      const white = new Color('#ffffff');
      expect(new Color(white.toObject('oklch')).hex()).toBe('#ffffff');
    });
  });

  describe('percentages where a 0–1 ratio is expected', () => {
    test('mix(…, 30) throws instead of returning the second color', () => {
      expect(() => new Color('#ff0000').mix('#0000ff', 30)).toThrow(/For 30%, pass 0.3/);
      expect(() => fn.mix('#ff0000', '#0000ff', 30)).toThrow(ColorError);
      expect(() => fn.mix('#ff0000', '#0000ff', 1.5)).toThrow(ColorError);
      expect(fn.mix('#ff0000', '#0000ff', 1)).toBe('#0000ff');
    });

    test('mixToCss weight and interpolate position follow the same rule', () => {
      expect(() => fn.mixToCss('red', 'blue', { weight: 30 })).toThrow(/For 30%, pass 0.3/);
      expect(() => fn.mixToCss('red', 'blue', 0.3 as never)).toThrow(/use \{ weight: 0.3 \}/);
      expect(() => fn.interpolate(['red', 'blue'], 50)).toThrow(/For 50%, pass 0.5/);
    });
  });

  describe('fractions where a 0–100 amount is expected', () => {
    test.each(['lighten', 'darken', 'saturate', 'desaturate'] as const)('%s(0.1) throws', method => {
      expect(() => new Color('#7c3aed')[method](0.1)).toThrow(/percentage from 0 to 100, got 0.1. For 10%, pass 10/);
      expect(() => fn[method]('#7c3aed', 0.1)).toThrow(ColorError);
    });

    test('whole-number and boundary amounts still work', () => {
      expect(new Color('#7c3aed').darken(10).hex()).toBe('#6d22da');
      expect(new Color('#7c3aed').darken(0).hex()).toBe('#7c3aed');
      expect(new Color('#7c3aed').lighten(1).hex()).not.toBe('#7c3aed');
      expect(new Color('#7c3aed').darken(100).hex()).toBe('#000000');
    });
  });

  describe('wrong argument shapes', () => {
    test('scale(a, b, 7) throws instead of returning 5 colors', () => {
      expect(() => fn.scale('#000', '#fff', 7 as never)).toThrow(/use \{ steps: 7 \}/);
      expect(() => new Color('#000').scale('#fff', 7 as never)).toThrow(ColorError);
      expect(fn.scale('#000', '#fff', { steps: 7 })).toHaveLength(7);
    });

    test('interpolate(a, b, t) throws a ColorError, not a TypeError', () => {
      expect(() => fn.interpolate('#000' as never, '#fff' as never)).toThrow(/takes an array of colors/);
      expect(() => Color.interpolate('#000' as never, 0.5)).toThrow(ColorError);
    });

    test('alpha(value) throws instead of silently reading', () => {
      expect(() => (new Color('#7c3aed').alpha as (v: number) => number)(0.5)).toThrow(/use setAlpha/);
      expect(new Color('#7c3aed').alpha()).toBe(1);
    });

    test('bestTextColor and nearest need arrays', () => {
      expect(() => fn.bestTextColor('#7c3aed', { level: 'aaa' } as never)).toThrow(/takes an array of colors/);
      expect(() => new Color('#7c3aed').bestTextColor('#fff' as never)).toThrow(ColorError);
      expect(() => new Color('#7c3aed').nearest('#fff' as never)).toThrow(/takes an array of colors/);
    });

    test('ensureContrast rejects targets past the scale maximum', () => {
      expect(() => fn.ensureContrast('#777', '#fff', { target: 45 })).toThrow(/ranges from 1 to 21/);
      expect(() => fn.ensureContrast('#777', '#fff', { algorithm: 'apca', target: 120 })).toThrow(/Lc 108/);
    });

    test('auditCssVariables rejects non-string CSS', () => {
      expect(() => auditCssVariables({} as never)).toThrow(/expects a CSS string/);
    });

    test('system.theme() names the missing mode', () => {
      const system = generateSystem('#7c3aed', { modes: ['light'] });
      expect(system.dark).toBeUndefined();
      expect(() => system.theme('dark')).toThrow(/add it to SystemConfig.modes/);
      expect(() => system.theme('dim' as never)).toThrow(ColorError);
    });
  });

  describe('unknown option keys throw everywhere', () => {
    const system = generateSystem('#7c3aed');
    test.each<[string, () => unknown]>([
      ['scale', () => fn.scale('#000', '#fff', { count: 7 } as never)],
      ['mixToCss', () => fn.mixToCss('red', 'blue', { ratio: 0.3 } as never)],
      ['generateSystem', () => generateSystem('#7c3aed', { dark: true } as never)],
      ['toCSS', () => system.toCSS({ mode: 'dark' } as never)],
      ['toTailwindCss', () => system.toTailwindCss({ version: 4 } as never)],
      ['toShadcnCss', () => system.toShadcnCss({ dark: '.dark' } as never)],
      ['auditCssVariables', () => auditCssVariables(':root{}', { target: 4.5 } as never)],
      ['palette', () => fn.palette('#7c3aed', { count: 5 } as never)],
      ['ensureContrast', () => fn.ensureContrast('#777', '#fff', { size: 'large' } as never)],
      ['generateStates', () => generateStates('#7c3aed', { dark: true } as never)],
      ['audit', () => fn.audit({ a: '#000', b: '#fff' }, { target: 4.5 } as never)],
    ])('%s', (name, call) => {
      expect(call).toThrow(new RegExp(`Unknown ${name} option: \\w+\\. Expected one of: `));
    });

    test.each<[string, () => unknown]>([
      ['toCSS format', () => system.toCSS({ format: 'hsl' } as never)],
      ['toTailwindCss darkMode', () => system.toTailwindCss({ darkMode: 'selector' } as never)],
      ['toShadcnCss format', () => system.toShadcnCss({ format: 'rgb' } as never)],
    ])('rejects unsupported %s values', (_label, call) => {
      expect(call).toThrow(ColorError);
    });
  });
});
