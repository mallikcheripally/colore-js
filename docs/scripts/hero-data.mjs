import { mkdir, writeFile } from 'node:fs/promises';
import { generateSystem } from '../../dist/colore.esm.js';
import { categoricalColors, palette } from '../../dist/fn/colore-fn.esm.js';

const seeds = [
  { name: 'Burgundy', seed: '#78324e' },
  { name: 'Violet', seed: '#7c3aed' },
  { name: 'Teal', seed: '#0f766e' },
  { name: 'Copper', seed: '#b96b26' },
];

const data = seeds.map(({ name, seed }) => {
  const system = generateSystem(seed).toJSON();
  const preview = { name, seed, scale: palette(seed) };

  for (const mode of ['light', 'dark']) {
    const { semantic } = system[mode];
    preview[mode] = {
      ...semantic,
      chart: categoricalColors(5, { seed, background: semantic.background }),
    };
  }

  return preview;
});

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });
await writeFile(new URL('../src/data/hero-system.json', import.meta.url), `${JSON.stringify(data, null, 2)}\n`);
