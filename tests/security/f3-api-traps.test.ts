import { inspect } from 'node:util';
import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';
import { generateSystem } from '../../src/system/generator';
import { generateStates } from '../../src/system/states';
import { audit } from '../../src/audit/auditor';
import { auditCssVariables } from '../../src/audit/cssVariables';
import { ensureContrast } from '../../src/resolve/ensureContrast';
import * as fn from '../../src/fn/index';

describe('F3 API traps', () => {
  describe('contrast functions return numbers', () => {
    test('contrastRatio compares directly against a threshold', () => {
      expect(fn.contrastRatio('#000', '#fff')).toBeCloseTo(21, 10);
      expect(fn.contrastRatio('#777777', '#ffffff') > 4.5).toBe(false);
      expect(fn.contrastRatio('#767676', '#ffffff') > 4.5).toBe(true);
      expect(new Color('#767676').contrastRatio('#ffffff')).toBe(fn.contrastRatio('#767676', '#ffffff'));
    });

    test('contrastAPCA is the Lc magnitude for either polarity', () => {
      const dark = fn.contrastAPCA('#111111', '#ffffff');
      const light = fn.contrastAPCA('#ffffff', '#111111');
      expect(dark).toBeGreaterThan(60);
      expect(light).toBeGreaterThan(60);
      expect(new Color('#ffffff').contrastAPCA('#111111')).toBe(light);
    });
  });

  describe('one contrast vocabulary: algorithm + level (+ intent, target)', () => {
    test('isReadable takes a level string or the same options as ensureContrast', () => {
      expect(fn.isReadable('#767676', '#ffffff')).toBe(true);
      expect(fn.isReadable('#767676', '#ffffff', 'aaa')).toBe(false);
      expect(fn.isReadable('#767676', '#ffffff', 'AAA')).toBe(false);
      expect(fn.isReadable('#949494', '#ffffff', { intent: 'largeText' })).toBe(true);
      expect(fn.isReadable('#767676', '#ffffff', { algorithm: 'apca', level: 'aa' })).toBe(true);
      expect(fn.isReadable('#767676', '#ffffff', { target: 4.6 })).toBe(false);
      expect(() => fn.isReadable('#777', '#fff', 'large' as never)).toThrow(/intent: 'largeText'/);
    });

    test('ensureContrast accepts level', () => {
      const aaa = ensureContrast('#777777', '#ffffff', { level: 'aaa' });
      expect(aaa.color.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(7);
      expect(() => ensureContrast('#777', '#fff', { level: 'aaa', target: 7 })).toThrow(/either target or level/);
    });

    test('generateSystem, audit, auditCssVariables and generateStates use the same keys', () => {
      const system = generateSystem('#2563eb', { algorithm: 'apca', level: 'aaa' });
      expect(system.config.algorithm).toBe('apca');
      expect(system.config.level).toBe('aaa');
      expect(system.audit().passed).toBe(true);

      const result = audit({ text: '#767676', background: '#ffffff' }, { level: 'aaa' });
      expect(result.issues[0]).toMatchObject({ required: 7 });
      expect(result.issues[0].message).toMatch(/WCAG 2 AAA/);

      const css = ':root { --background: #ffffff; --foreground: #767676; }';
      expect(auditCssVariables(css, { level: 'aaa' }).passed).toBe(false);

      const states = generateStates('#2563eb', { background: '#ffffff', intent: 'text', focusOpacity: 1 });
      expect(states.focusRing.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(4.5);
    });

    test('old option names fail with the replacement', () => {
      expect(() => generateSystem('#2563eb', { contrast: 'aaa' } as never)).toThrow(/replaced by algorithm and level/);
      expect(() => audit({ a: '#000', b: '#fff' }, { contrastLevel: 'aaa' } as never)).toThrow(/replaced by algorithm and level/);
      expect(() => generateStates('#2563eb', { contrast: 'aa' } as never)).toThrow(/replaced by intent, level/);
    });
  });

  describe('objects use one alpha key and CSS units', () => {
    test('every object output uses alpha', () => {
      const color = new Color('#7c3aed80');
      for (const value of [color.toRgb(), color.toHsl(), color.toHsv(), color.toHwb(), color.toLab(), color.toOklch()]) {
        expect(value).toHaveProperty('alpha');
        expect(value).not.toHaveProperty('a_');
      }
      expect(color.toRgb()).not.toHaveProperty('a');
    });

    test("'srgb' means CSS color(srgb …): 0–1, gamma-encoded", () => {
      const color = new Color('#7c3aed');
      expect(color.toArray('srgb')[0]).toBeCloseTo(124 / 255, 10);
      expect(color.toArray('srgb-linear')[0]).toBeCloseTo(0.2016, 3);
      const object = color.toObject('srgb') as { space: string; r: number; g: number; b: number; alpha: number };
      expect(object.space).toBe('srgb');
      expect(object.r).toBeCloseTo(124 / 255, 12);
      expect(object.g).toBeCloseTo(58 / 255, 12);
      expect(object.alpha).toBe(1);
      expect(new Color(color.toObject('srgb')).hex()).toBe('#7c3aed');
      const parsed = fn.parseToSpace('#7c3aed');
      expect(parsed.space).toBe('srgb');
      if (parsed.space === 'srgb') expect(parsed.r).toBeCloseTo(124 / 255, 12);
      // Untagged objects stay 0–255, and still accept `a` on input.
      expect(new Color({ r: 124, g: 58, b: 237, a: 0.5 }).hex()).toBe('#7c3aed80');
    });
  });

  describe('/fn returns CSS strings', () => {
    test('palette and triadic return strings like every other /fn transform', () => {
      expect(fn.palette('#7c3aed')).toContain('#7c3aed');
      expect(fn.triadic('#336699').every(value => typeof value === 'string')).toBe(true);
      expect(fn.ensureContrast('#777', '#fff').color).toBe('#767676');
    });
  });

  test('generateSystem keeps the brand by default', () => {
    expect(generateSystem('#7c3aed').light!.primaryBase.hex()).toBe('#7c3aed');
    expect(generateSystem('#7c3aed').config.preserveSeed).toBe(true);
  });

  describe('colors log and serialize readably', () => {
    test('JSON and inspect show the CSS value', () => {
      const color = new Color('#7c3aed');
      expect(JSON.stringify({ color })).toBe('{"color":"#7c3aed"}');
      expect(new Color(JSON.parse(JSON.stringify(color))).equals(color, 0)).toBe(true);
      expect(inspect(color)).toBe('Color(#7c3aed)');
      expect(Object.prototype.toString.call(color)).toBe('[object Color]');
      expect(inspect(ensureContrast('#777', '#fff'))).toContain('Color(#767676)');
    });

    test('errors are ColorError', () => {
      expect(() => new Color('nope')).toThrow(ColorError);
    });
  });
});
