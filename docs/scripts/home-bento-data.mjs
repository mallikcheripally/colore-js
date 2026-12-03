import { mkdir, writeFile } from 'node:fs/promises';
import { Color, ensureContrast, generateSystem } from '../../dist/colore.esm.js';
import { categoricalColors, palette } from '../../dist/fn/colore-fn.esm.js';

const seed = '#78324e';
const scale = palette(seed);
const system = generateSystem(seed, { level: 'aa', neutralHue: 'auto' });
const { light, dark } = system.toJSON();
const contrastSurface = system.dark.primary.surfaceHover;
const contrastRepair = ensureContrast(seed, contrastSurface, { level: 'aaa' });

// Push the brand's chroma into Display P3 while keeping its hue.
const brand = new Color(seed);
const highlight = brand.setOklch({
  l: system.dark.primary[300].toOklch().l,
  c: brand.toOklch().c * 1.8,
}).toGamut('p3');

const data = {
  seed,
  scale,
  light: light.semantic,
  dark: dark.semantic,
  chart: categoricalColors(5, { seed, background: dark.semantic.background }),
  contrast: {
    surface: contrastSurface.hex(),
    before: seed,
    after: contrastRepair.color.hex(),
  },
  gamut: {
    srgb: highlight.toGamut('srgb').hex(),
    p3: highlight.p3(),
  },
};

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });
await writeFile(new URL('../src/data/home-bento.json', import.meta.url), `${JSON.stringify(data, null, 2)}\n`);
