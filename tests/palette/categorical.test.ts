import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';
import { categoricalColors } from '../../src/palette/categoricalColors';
import { categoricalSeparation } from '../../src/palette/categorical';
import { generateSystem } from '../../src/system/generator';
import * as fn from '../../src/fn/index';

const linear = (value: string) => {
  const [r, g, b] = new Color(value).toArray('srgb-linear');
  return { r, g, b, alpha: 1 };
};
const separation = (values: string[]) => categoricalSeparation(values.map(linear));

describe('categoricalColors', () => {
  test.each([
    ['#ffffff', 'white'],
    ['#0a0a0a', 'near-black'],
    ['#1e293b', 'slate'],
  ])('every color reaches 3:1 against %s (%s)', background => {
    for (const count of [1, 5, 12]) {
      const colors = fn.categoricalColors(count, { background });
      expect(colors).toHaveLength(count);
      for (const value of colors) expect(new Color(value).contrastRatio(background)).toBeGreaterThanOrEqual(3);
    }
  });

  test('the first k colors are always the best k', () => {
    const twelve = fn.categoricalColors(12);
    for (const count of [1, 3, 5, 8]) expect(fn.categoricalColors(count)).toEqual(twelve.slice(0, count));
  });

  test('stays far apart for normal and red-green color-blind vision', () => {
    // Smallest pairwise deltaEOK across normal, protanopic and deuteranopic views.
    expect(separation(fn.categoricalColors(5))).toBeGreaterThan(0.09);
    expect(separation(fn.categoricalColors(8))).toBeGreaterThan(0.07);
    expect(separation(fn.categoricalColors(5, { background: '#0a0a0a' }))).toBeGreaterThan(0.09);
    // Popular palettes, measured the same way, collapse a pair under deuteranopia.
    const tableau5 = ['#4e79a7', '#f28e2b', '#e15759', '#76b7b2', '#59a14f'];
    expect(separation(fn.categoricalColors(5))).toBeGreaterThan(separation(tableau5) * 2);
  });

  test('keeps the seed exactly as the first color', () => {
    const colors = fn.categoricalColors(5, { seed: '#7c3aed' });
    expect(colors[0]).toBe('#7c3aed');
    expect(new Set(colors).size).toBe(5);
  });

  test('class and /fn entry points agree, and results are deterministic', () => {
    const viaClass = categoricalColors(6, { background: '#111827' }).map(color => color.css());
    expect(viaClass).toEqual(fn.categoricalColors(6, { background: '#111827' }));
    expect(fn.categoricalColors(6)).toEqual(fn.categoricalColors(6));
  });

  test('takes the shared contrast vocabulary', () => {
    for (const value of fn.categoricalColors(5, { algorithm: 'apca', target: 45 })) {
      expect(new Color(value).contrastAPCA('#ffffff')).toBeGreaterThanOrEqual(45);
    }
    expect(fn.categoricalColors(5, { target: 0 })).toHaveLength(5);
  });

  test.each([0, 13, 2.5, NaN])('rejects count %p with the reason', count => {
    expect(() => fn.categoricalColors(count)).toThrow(ColorError);
    expect(() => fn.categoricalColors(count)).toThrow(/1 to 12/);
  });

  test('rejects unknown options and impossible backgrounds', () => {
    expect(() => fn.categoricalColors(5, { intent: 'text' } as never)).toThrow(/Unknown categoricalColors option/);
    expect(() => fn.categoricalColors(5, { background: '#777777', target: 4.5 })).toThrow(/cannot find 5/);
  });
});

describe('shadcn chart colors', () => {
  test.each(['#7c3aed', '#3b82f6', '#16a34a'])('%s: chart-1 is the brand, chart-2..5 are distinct and pass 3:1', brand => {
    const css = generateSystem(brand).toShadcnCss({ format: 'hex' });
    const [light, dark] = css.split(/\n\.dark\s*\{/);
    for (const [block, background] of [[light, /--background: (#[0-9a-f]{6})/], [dark, /--background: (#[0-9a-f]{6})/]] as const) {
      const bg = block.match(background)![1];
      const charts = [...block.matchAll(/--chart-[1-5]: (#[0-9a-f]{6})/g)].map(match => match[1]);
      expect(charts).toHaveLength(5);
      expect(charts[0]).toBe(new Color(brand).hex());
      for (const value of charts.slice(1)) expect(new Color(value).contrastRatio(bg)).toBeGreaterThanOrEqual(3);
      expect(separation(charts)).toBeGreaterThan(0.06);
    }
  });
});
