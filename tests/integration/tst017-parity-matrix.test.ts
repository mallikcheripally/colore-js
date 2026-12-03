import { Color } from '../../src/core/Color';
import { generateSystem } from '../../src/system/generator';
import type { ColorInput } from '../../src/core/types';
import type { SystemConfig } from '../../src/system/types';
import * as fn from '../../src/fn/index';
import { ensureContrast as rootEnsureContrast } from '../../src/index';

type AcceptedInput = ColorInput | Color;

function expectColorCollectionsEqual(classColors: Color[], directColors: string[]): void {
  expect(directColors).toEqual(classColors.map(color => color.css()));
}

describe('TST-017 class, root, and direct-function parity matrix', () => {
  test.each([
    ['Display P3 object', { space: 'p3', r: 1.05, g: -0.1, b: 0.3, alpha: 0.4 }],
    ['XYZ object with alpha zero', { space: 'xyz', x: 0.3, y: 0.4, z: 0.2, alpha: 0 }],
    ['tagged extended linear sRGB', { space: 'srgb-linear', r: 1.2, g: -0.1, b: 0.5, alpha: 0.37 }],
    ['CSS alpha zero', 'rgb(20 40 60 / 0)'],
    ['CSS fractional alpha', 'oklch(62% 0.2 250 / 37%)'],
    ['extended color() coordinates', 'color(srgb 1.2 -0.2 0.5 / 0.6)'],
    ['Color instance', new Color('color(display-p3 0.8 0.2 0.6 / 0.45)')],
  ] as ReadonlyArray<readonly [string, AcceptedInput]>)('%s normalizes identically', (_name, input) => {
    const classColor = new Color(input);

    expect(fn.toHex(input)).toBe(classColor.hex());
    expect(fn.toOklch(input)).toBe(classColor.oklch());
    expect(fn.toCss(input)).toBe(classColor.css());
    expect(fn.deltaE(input, classColor)).toBeCloseTo(0, 12);
  });

  test('direct harmony collections preserve class coordinates', () => {
    const input = 'color(display-p3 0.9 0.3 0.7 / 0.42)';
    const color = new Color(input);

    expectColorCollectionsEqual([...color.triadic()], [...fn.triadic(input)]);
  });

  test('palette coordinates and alpha match across class and direct APIs', () => {
    const input = 'oklch(58% 0.24 310 / 63%)';
    const options = { steps: 9 };
    expectColorCollectionsEqual(new Color(input).palette(options), fn.palette(input, options));
  });

  test.each([
    {
      roles: ['primary', 'neutral'],
      modes: ['light'],
      level: 'aaa',
      neutralHue: 230,
      roleSeeds: { primary: '#2563eb' },
    },
    {
      roles: ['primary', 'secondary', 'error'],
      modes: ['dark'],
      algorithm: 'apca', level: 'aaa',
      neutralHue: 'auto',
      roleSeeds: { secondary: 'color(display-p3 0.8 0.2 0.5)', error: '#c0262d' },
    },
  ] as SystemConfig[])('system JSON and resolved config match for %#', config => {
    const brand = new Color('color(display-p3 0.25 0.45 0.95)');
    const rootSystem = generateSystem(brand, config);
    const directSystem = fn.generateSystem(brand, config);

    expect(directSystem.config).toEqual(rootSystem.config);
    expect(directSystem.toJSON()).toEqual(rootSystem.toJSON());
    expect(Boolean(directSystem.light)).toBe(Boolean(rootSystem.light));
    expect(Boolean(directSystem.dark)).toBe(Boolean(rootSystem.dark));
  });

  test.each([
    ['#777777', '#ffffff', { algorithm: 'wcag2', preserve: 'hue', direction: 'darken' }],
    ['#475569', '#0f172a', { target: 7, algorithm: 'wcag2', preserve: 'chroma', direction: 'lighten' }],
    ['#94a3b8', '#f8fafc', { algorithm: 'apca', preserve: 'both', direction: 'darken' }],
    ['#64748b', '#ffffff', { algorithm: 'apca', preserve: 'hue', direction: 'auto' }],
  ] as const)('ensureContrast root and /fn parity for %#', (source, background, options) => {
    const rootResult = rootEnsureContrast(source, background, options);
    const directResult = fn.ensureContrast(source, background, options);

    expect(directResult.satisfied).toBe(true);
    expect(directResult.color).toBe(rootResult.color.hex());
  });
});
