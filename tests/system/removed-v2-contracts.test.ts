import { generateSystem } from '../../src/system/generator';
import { generateShadeScale } from '../../src/system/roleDerivation';
import type { RoleColors, SystemConfig } from '../../src/system/types';

const shadeKeys = (role: RoleColors) => Object.keys(role).filter(key => /^\d+$/.test(key)).map(Number);

describe('removed v2 system contracts', () => {
  it('always generates the fixed standard 11-shade scale with no duplicate shades alias', () => {
    expect('shades' in generateShadeScale(240, 0.15, 'primary')).toBe(false);
    const role = generateShadeScale(240, 0.15, 'primary');
    expect(shadeKeys(role)).toEqual([
      50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
    ]);

    const systemRole = generateSystem('#2563eb', { roles: ['primary'] }).theme('light').primary!;
    expect(shadeKeys(systemRole)).toEqual([
      50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950,
    ]);
  });

  it('rejects the removed steps option even when its value is 11 or undefined', () => {
    for (const steps of [5, 11, undefined]) {
      expect(() => generateSystem('#2563eb', { steps } as any)).toThrow(
        /SystemConfig\.steps is not supported/,
      );
    }
  });

  it('removes the ambiguous on alias from roles and every system export', () => {
    const system = generateSystem('#2563eb', { roles: ['primary'], modes: ['light'] });
    const role = system.theme('light').primary!;

    expect(Object.prototype.hasOwnProperty.call(role, 'on')).toBe(false);
    expect(role.onBase).toBeDefined();
    expect(system.toCSS()).not.toContain('--color-primary-on:');
    expect(system.toCSS()).toContain('--color-primary-on-base:');
    expect(system.toTailwindCss()).not.toContain('--color-primary-on:');
    expect(system.toTailwindCss()).toContain('--color-primary-on-base:');
    expect((system.toJSON().light!.primary as any).on).toBeUndefined();
    expect((system.toJSON().light!.primary as any)['on-base']).toBeDefined();
    expect((system.toDTCG() as any).colors.light.primary.on).toBeUndefined();
    expect((system.toDTCG() as any).colors.light.primary.onBase).toBeDefined();
  });

  it('removes steps and on from the source type contracts', () => {
    // @ts-expect-error SystemConfig.steps was removed from stable v2.
    const oldConfig: SystemConfig = { steps: 5 };
    const role = generateShadeScale(240, 0.15, 'primary');
    // @ts-expect-error RoleColors.on was removed; use onBase.
    const oldOn = role.on;
    if (false) {
      // @ts-expect-error generateShadeScale no longer accepts custom configuration.
      const oldScale: RoleColors = generateShadeScale(240, 0.15, 'primary', { steps: 5 });
      void oldScale;
    }

    void oldConfig;
    expect(oldOn).toBeUndefined();
  });
});
