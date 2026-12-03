import { Color } from '../../src/core/Color';
import { generateSystem } from '../../src/system/generator';
import type { SemanticRole, ThemeMode } from '../../src/system/types';

const roles: SemanticRole[] = ['primary', 'secondary', 'error', 'warning', 'success', 'info', 'neutral'];

function expectPairToPass(fg: Color, bg: Color, target: 'aaa' | 'apca75'): void {
  // Reparse the public serialized values: generation promises the exported result.
  const serializedFg = new Color(fg.hex());
  const serializedBg = new Color(bg.hex());
  if (target === 'aaa') {
    expect(serializedFg.contrastRatio(serializedBg)).toBeGreaterThanOrEqual(7);
  } else {
    expect(Math.abs(serializedFg.contrastAPCA(serializedBg))).toBeGreaterThanOrEqual(75);
  }
}

describe('C6 system generation contract', () => {
  it.each(['aaa', 'apca75'] as const)('meets %s for every promised pair across broad seeds', target => {
    for (const seed of ['#ff0000', '#00ff00', '#0000ff', '#808080', '#fbbf24', '#7c3aed', '#14b8a6']) {
      const system = generateSystem(seed, target === 'aaa' ? { level: 'aaa' } : { algorithm: 'apca', level: 'aaa' });
      for (const mode of ['light', 'dark'] as ThemeMode[]) {
        const theme = system.theme(mode);
        for (const role of roles) {
          const colors = theme[role];
          expect(colors).toBeDefined();
          expectPairToPass(colors!.onBase, colors!.base, target);
          expectPairToPass(colors!.onSurface, colors!.surface, target);
        }
      }
      expect(system.audit().passed).toBe(true);
    }
  });

  it.each(['light', 'dark'] as ThemeMode[])('generates and exports only requested %s mode', mode => {
    const system = generateSystem('#2563eb', { modes: [mode] });
    const omitted = mode === 'light' ? 'dark' : 'light';

    expect(Object.prototype.hasOwnProperty.call(system, mode)).toBe(true);
    expect(Object.prototype.hasOwnProperty.call(system, omitted)).toBe(false);
    expect(Object.keys(system.toJSON())).toEqual([mode]);
    expect(Object.keys((system.toDTCG() as any).colors)).toEqual(expect.arrayContaining(['$type', mode]));
    expect(Object.keys((system.toDTCG() as any).colors)).not.toContain(omitted);
    expect(() => system.theme(omitted)).toThrow(`Theme mode "${omitted}" was not generated`);
    expect(system.audit().passed).toBe(true);

    const css = system.toCSS();
    expect(css).toContain(mode === 'light' ? ':root {' : ':root.dark {');
    expect(css).not.toContain(mode === 'light' ? ':root.dark {' : ':root {\n');

    const tailwind = system.toTailwindCss({ format: 'hex' });
    expect(tailwind).toContain(system.theme(mode).background.hex());
    expect(tailwind.includes('@theme {')).toBe(mode === 'light');
    expect(tailwind.includes('@layer theme {')).toBe(mode === 'dark');
  });

  it('stores a deeply immutable normalized config detached from caller input', () => {
    const caller = {
      roles: ['primary', 'neutral'] as SemanticRole[],
      modes: ['light'] as ThemeMode[],
      level: 'aaa' as const,
      neutralHue: 210,
      roleSeeds: { primary: '#ff000080' },
    };
    const system = generateSystem('#2563eb', caller);

    expect(system.config).not.toBe(caller);
    expect(system.config).toEqual({
      roles: ['primary', 'neutral'],
      modes: ['light'],
      algorithm: 'wcag2',
      level: 'aaa',
      neutralHue: 210,
      roleSeeds: { primary: '#ff000080' },
      preserveSeed: true,
    });
    expect(Object.isFrozen(system.config)).toBe(true);
    expect(Object.isFrozen(system.config.roles)).toBe(true);
    expect(Object.isFrozen(system.config.modes)).toBe(true);
    expect(Object.isFrozen(system.config.roleSeeds)).toBe(true);

    caller.roles.push('error');
    caller.modes.push('dark');
    caller.roleSeeds.primary = '#000000';
    expect(system.config.roles).toEqual(['primary', 'neutral']);
    expect(system.config.modes).toEqual(['light']);
    expect(system.config.roleSeeds.primary).toBe('#ff000080');
  });

  it('fills every resolved default in config', () => {
    const config = generateSystem('#2563eb').config;
    expect(config.roles).toEqual(roles);
    expect(config.modes).toEqual(['light', 'dark']);
    expect(config.algorithm).toBe('wcag2');
    expect(config.level).toBe('aa');
    expect(config.neutralHue).toBe('auto');
    expect(config.roleSeeds).toEqual({});
    expect('steps' in config).toBe(false);
  });

  it.each([
    { modes: ['sepia'] },
    { modes: ['light', 'sepia'] },
    { roles: ['tertiary'] },
    { contrast: 'maximum' },
    { neutralHue: Number.NaN },
    { neutralHue: Number.POSITIVE_INFINITY },
    { steps: 11 },
    { steps: undefined },
    { roleSeeds: { tertiary: '#ff0000' } },
    { overrides: { primary: '#ff0000' } },
  ])('rejects invalid runtime configuration: %p', config => {
    expect(() => generateSystem('#2563eb', config as any)).toThrow();
  });

  it('represents omitted subset roles as absent in the public result', () => {
    const theme = generateSystem('#2563eb', { roles: ['primary'] }).theme('light');
    expect(theme.primary).toBeDefined();
    expect(theme.secondary).toBeUndefined();
    expect(theme.error).toBeUndefined();
  });
});
