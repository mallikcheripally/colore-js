import { Color } from '../../src/core/Color';
import { generateSystem } from '../../src/system/generator';
import { SHADCN_TEXT_PAIRS } from '../../src/system/shadcn';
import type { SystemConfig } from '../../src/system/types';

const CONFIGS: Array<[SystemConfig, number]> = [
  [{}, 4.5],
  [{ level: 'aaa' }, 7],
  [{ algorithm: 'apca' }, 60],
  [{ algorithm: 'apca', level: 'aaa' }, 75],
];
const BRANDS = ['#7c3aed', '#2563eb', '#fde047', '#16a34a', '#111827'];

const contrast = (fg: string | Color, bg: string | Color, apca: boolean) =>
  apca ? Math.abs(new Color(fg).contrastAPCA(bg)) : new Color(fg).contrastRatio(bg);

describe('system text contrast', () => {
  describe.each(CONFIGS)('config %j (target %s)', (config, target) => {
    const apca = config.algorithm === 'apca';

    test.each(BRANDS)('%s: text and textSubtle pass on background and surface', brand => {
      const system = generateSystem(brand, config);
      for (const mode of ['light', 'dark'] as const) {
        const theme = system.theme(mode);
        for (const fg of [theme.text, theme.textSubtle]) {
          for (const bg of [theme.background, theme.surface]) {
            expect(contrast(fg.hex(), bg.hex(), apca)).toBeGreaterThanOrEqual(target);
          }
        }
        // Secondary text stays secondary: lighter than the main text on light pages, darker on dark.
        expect(theme.textSubtle.hex()).not.toBe(theme.text.hex());
      }
      expect(system.audit().passed).toBe(true);
    });

    test.each(BRANDS)('%s: every shadcn text pair passes after serialization', brand => {
      for (const format of ['hex', 'oklch', 'hsl-channels'] as const) {
        const css = generateSystem(brand, config).toShadcnCss({ format });
        for (const block of css.split(/\n\.dark\s*\{/)) {
          const value = (name: string) => {
            const raw = block.match(new RegExp(`--${name}: ([^;]+);`))![1];
            return format === 'hsl-channels' ? `hsl(${raw})` : raw;
          };
          for (const [fg, bg] of SHADCN_TEXT_PAIRS) {
            expect(contrast(value(fg), value(bg), apca)).toBeGreaterThanOrEqual(target);
          }
        }
      }
    });
  });
});
