import { Color } from '../../src/core/Color';
import { generateSystem } from '../../src/system/generator';
import { applyStatesToRole, generateStates } from '../../src/system/states';
import type { RoleColors } from '../../src/system/types';

const ROLE_STATE_FIELDS = ['baseHover', 'baseActive', 'baseDisabled', 'baseFocusRing'] as const;

describe('generateStates', () => {
  it('returns base, hover, active, disabled, and focusRing with documented defaults', () => {
    const base = new Color('#7a7a7a');
    const states = generateStates(base);

    expect(Object.keys(states).sort()).toEqual(['active', 'base', 'disabled', 'focusRing', 'hover']);
    expect(states.base.hex()).toBe(base.hex());
    expect(states.focusRing.toRgb().alpha).toBeCloseTo(0.5, 3);
  });

  it('honors opacity and focus-color overrides', () => {
    const states = generateStates('#7a7a7a', {
      disabledOpacity: 0.33,
      focusOpacity: 0.22,
      focusColor: '#ff0000',
    });

    expect(states.disabled.toRgb().alpha).toBeCloseTo(0.33, 2);
    expect(states.focusRing.toRgb().alpha).toBeCloseTo(0.22, 2);
    expect(states.focusRing.toOklch().h).toBeCloseTo(new Color('#ff0000').toOklch().h, 1);
  });

  it('darkens hover and active on a light background, active more than hover', () => {
    const states = generateStates('#2563eb', { background: '#ffffff' });
    const baseL = states.base.toOklch().l;

    expect(states.hover.toOklch().l).toBeLessThan(baseL);
    expect(states.active.toOklch().l).toBeLessThan(states.hover.toOklch().l);
  });

  it('lightens hover and active on a dark background', () => {
    const states = generateStates('#60a5fa', { background: '#111111' });
    const baseL = states.base.toOklch().l;

    expect(states.hover.toOklch().l).toBeGreaterThan(baseL);
    expect(states.active.toOklch().l).toBeGreaterThan(states.hover.toOklch().l);
  });

  it('scales the hover shift with hoverFactor', () => {
    const shift = (hoverFactor?: number) => {
      const states = generateStates('#2563eb', hoverFactor === undefined ? {} : { hoverFactor });
      return Math.abs(states.hover.toOklch().l - states.base.toOklch().l);
    };

    expect(shift(0.2)).toBeGreaterThan(shift());
  });

  it('reduces chroma for the disabled state', () => {
    const states = generateStates('#2563eb');
    expect(states.disabled.toOklch().c).toBeLessThan(states.base.toOklch().c);
  });

  it('accepts a Color background', () => {
    const states = generateStates('#7a7a7a', { background: new Color('#767676'), focusOpacity: 1 });
    expect(states.base.hex()).toBe('#7a7a7a');
  });

  it('repairs a translucent focus ring with the minimal-change search, keeping hue and alpha', () => {
    const states = generateStates('#2563eb', { background: '#ffffff' });

    expect(states.focusRing.hex()).toBe('#00298f80');
    expect(states.focusRing.alpha()).toBeCloseTo(0.5, 2);
    expect(states.focusRing.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(3);
    expect(Math.abs(states.focusRing.toOklch().h - states.base.toOklch().h)).toBeLessThan(3);
  });

  it('rejects unknown option keys, including the removed system-only includeDark', () => {
    expect(() => generateStates('#2563eb', { includeDark: true } as never))
      .toThrow(/Unknown generateStates option: includeDark/);
    expect(() => generateStates('#2563eb', null as never)).toThrow(/options must be an object/);
  });
});

describe('role states from generateSystem', () => {
  const system = generateSystem('#2563eb');

  it('gives every role flat state fields and no duplicate nested states object', () => {
    for (const mode of ['light', 'dark'] as const) {
      const theme = system.theme(mode);
      for (const role of ['primary', 'secondary', 'error', 'warning', 'success', 'info', 'neutral'] as const) {
        const colors = theme[role] as RoleColors;
        for (const field of ROLE_STATE_FIELDS) expect(colors[field]).toBeInstanceOf(Color);
        expect('states' in colors).toBe(false);
      }
    }
  });

  it('darkens hover in light mode and lightens it in dark mode', () => {
    const light = system.theme('light').primary!;
    const dark = system.theme('dark').primary!;

    expect(light.baseHover.toOklch().l).toBeLessThan(light.base.toOklch().l);
    expect(light.baseActive.toOklch().l).toBeLessThan(light.baseHover.toOklch().l);
    expect(dark.baseHover.toOklch().l).toBeGreaterThan(dark.base.toOklch().l);
  });

  it('reduces chroma for the disabled state', () => {
    const primary = system.theme('light').primary!;
    expect(primary.baseDisabled.toOklch().c).toBeLessThan(primary.base.toOklch().c);
  });

  it('makes role focus rings opaque and at least 3:1 against the role surface', () => {
    for (const mode of ['light', 'dark'] as const) {
      const primary = system.theme(mode).primary!;
      expect(primary.baseFocusRing.alpha()).toBe(1);
      expect(primary.baseFocusRing.contrastRatio(primary.surface)).toBeGreaterThanOrEqual(3);
    }
  });

  it('applyStatesToRole replaces placeholder state fields', () => {
    const primary = system.theme('light').primary!;
    const placeholder = { ...primary, baseHover: primary.base, baseActive: primary.base } as RoleColors;
    const applied = applyStatesToRole(placeholder);

    expect(applied.baseHover.hex()).not.toBe(primary.base.hex());
    expect(applied.baseActive.hex()).not.toBe(primary.base.hex());
    expect('states' in applied).toBe(false);
  });
});
