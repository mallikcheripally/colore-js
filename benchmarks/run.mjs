#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const candidateDistEntries = [
  path.join(rootDir, 'dist/esm/index.js'),
  path.join(rootDir, 'dist/colore.esm.js'),
];

const args = new Set(process.argv.slice(2));
const quickMode = args.has('--quick');
const jsonMode = args.has('--json');

const runConfig = quickMode
  ? { warmupMs: 180, runMs: 700, rounds: 4 }
  : { warmupMs: 400, runMs: 1500, rounds: 8 };

let blackhole = 0;

function nowNs() {
  return process.hrtime.bigint();
}

function nsToSeconds(ns) {
  return Number(ns) / 1e9;
}

function consume(value) {
  if (typeof value === 'number') {
    blackhole += value;
    return;
  }
  blackhole += String(value).length;
}

function mean(values) {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function stdev(values, avg) {
  if (values.length <= 1) return 0;
  const variance =
    values.reduce((acc, val) => acc + (val - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function rme95(values, avg, sd) {
  if (values.length <= 1 || avg === 0) return 0;
  const sem = sd / Math.sqrt(values.length);
  return (1.96 * sem * 100) / avg;
}

function makeHexDataset(count) {
  // Deterministic pseudo-random palette so runs are repeatable.
  const out = [];
  let seed = 0x1234abcd;
  for (let i = 0; i < count; i += 1) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    const hex = (seed & 0xffffff).toString(16).padStart(6, '0');
    out.push(`#${hex}`);
  }
  return out;
}

const hexInputs = makeHexDataset(256);
const contrastPairs = hexInputs.map((fg, i) => [fg, hexInputs[(i * 37 + 13) % hexInputs.length]]);

function isFn(value) {
  return typeof value === 'function';
}

async function tryImport(specifier) {
  try {
    return await import(specifier);
  } catch (error) {
    return { __importError: error };
  }
}

async function loadColoreAdapter() {
  const distEntry = candidateDistEntries.find(entry => fs.existsSync(entry));
  if (!distEntry) {
    return {
      name: 'colore-js',
      unavailableReason: `Missing build artifact. Tried: ${candidateDistEntries.join(', ')}. Run "yarn build" first.`,
    };
  }

  const mod = await tryImport(distEntry);
  if (mod.__importError) {
    return {
      name: 'colore-js',
      unavailableReason: `Failed to import colore build: ${mod.__importError.message}`,
    };
  }

  const colore = mod.colore;
  if (!isFn(colore)) {
    return { name: 'colore-js', unavailableReason: 'colore() export was not found.' };
  }

  return {
    name: 'colore-js',
    hex(input) {
      return colore(input).hex();
    },
    rgb(input) {
      return colore(input).rgb();
    },
    contrast(fg, bg) {
      return colore(fg).contrastRatio(bg);
    },
  };
}

async function loadColorJsAdapter() {
  const mod = await tryImport('colorjs.io');
  if (mod.__importError) {
    return { name: 'colorjs.io', unavailableReason: mod.__importError.message };
  }

  const Color = mod.default || mod.Color;
  if (!isFn(Color)) {
    return { name: 'colorjs.io', unavailableReason: 'Color class export was not found.' };
  }

  return {
    name: 'colorjs.io',
    hex(input) {
      const c = new Color(input);
      return c.toString({ format: 'hex' });
    },
    rgb(input) {
      const c = new Color(input).to('srgb');
      return c.toString({ format: 'rgb' });
    },
    contrast(fg, bg) {
      const c1 = new Color(fg);
      const c2 = new Color(bg);
      return c1.contrast(c2, 'WCAG21');
    },
  };
}

async function loadCuloriAdapter() {
  const mod = await tryImport('culori');
  if (mod.__importError) {
    return { name: 'culori', unavailableReason: mod.__importError.message };
  }

  const parse = mod.parse;
  const formatHex = mod.formatHex;
  const formatRgb = mod.formatRgb;
  const wcagContrast = mod.wcagContrast;

  if (!isFn(parse) || !isFn(formatHex) || !isFn(formatRgb) || !isFn(wcagContrast)) {
    return { name: 'culori', unavailableReason: 'Required API symbols were not found.' };
  }

  return {
    name: 'culori',
    hex(input) {
      const c = parse(input);
      return formatHex(c);
    },
    rgb(input) {
      const c = parse(input);
      return formatRgb(c);
    },
    contrast(fg, bg) {
      return wcagContrast(parse(fg), parse(bg));
    },
  };
}

async function loadChromaAdapter() {
  const mod = await tryImport('chroma-js');
  if (mod.__importError) {
    return { name: 'chroma-js', unavailableReason: mod.__importError.message };
  }

  const chroma = mod.default || mod;
  if (!isFn(chroma)) {
    return { name: 'chroma-js', unavailableReason: 'Default chroma export was not found.' };
  }

  return {
    name: 'chroma-js',
    hex(input) {
      return chroma(input).hex();
    },
    rgb(input) {
      return chroma(input).css('rgb');
    },
    contrast(fg, bg) {
      return chroma.contrast(fg, bg);
    },
  };
}

async function loadTinycolorAdapter() {
  const mod = await tryImport('tinycolor2');
  if (mod.__importError) {
    return { name: 'tinycolor2', unavailableReason: mod.__importError.message };
  }

  const tinycolor = mod.default || mod;
  if (!isFn(tinycolor)) {
    return { name: 'tinycolor2', unavailableReason: 'tinycolor export was not found.' };
  }

  return {
    name: 'tinycolor2',
    hex(input) {
      return tinycolor(input).toHexString();
    },
    rgb(input) {
      return tinycolor(input).toRgbString();
    },
    contrast(fg, bg) {
      return tinycolor.readability(fg, bg);
    },
  };
}

const adapterLoaders = [
  loadColoreAdapter,
  loadColorJsAdapter,
  loadCuloriAdapter,
  loadChromaAdapter,
  loadTinycolorAdapter,
];

const suites = [
  {
    id: 'parse_hex',
    label: 'Parse + HEX output',
    run(adapter) {
      for (let i = 0; i < hexInputs.length; i += 1) {
        consume(adapter.hex(hexInputs[i]));
      }
    },
  },
  {
    id: 'parse_rgb',
    label: 'Parse + RGB output',
    run(adapter) {
      for (let i = 0; i < hexInputs.length; i += 1) {
        consume(adapter.rgb(hexInputs[i]));
      }
    },
  },
  {
    id: 'wcag_contrast',
    label: 'WCAG contrast',
    run(adapter) {
      for (let i = 0; i < contrastPairs.length; i += 1) {
        const [fg, bg] = contrastPairs[i];
        consume(adapter.contrast(fg, bg));
      }
    },
  },
];

function runForDuration(fn, durationMs) {
  const durationNs = BigInt(durationMs) * 1_000_000n;
  const start = nowNs();
  let loops = 0;

  while (nowNs() - start < durationNs) {
    fn();
    loops += 1;
  }

  const elapsedNs = nowNs() - start;
  const elapsedSeconds = nsToSeconds(elapsedNs);
  const hz = loops / elapsedSeconds;

  return { loops, elapsedNs, elapsedSeconds, hz };
}

function benchmarkTask(taskRunner, config) {
  runForDuration(taskRunner, config.warmupMs);

  const hzSamples = [];
  for (let round = 0; round < config.rounds; round += 1) {
    const run = runForDuration(taskRunner, config.runMs);
    hzSamples.push(run.hz);
  }

  const avgHz = mean(hzSamples);
  const sd = stdev(hzSamples, avgHz);
  const rme = rme95(hzSamples, avgHz, sd);
  const meanNsPerOp = avgHz > 0 ? 1e9 / avgHz : Infinity;

  return {
    hz: avgHz,
    meanNsPerOp,
    rme,
    samples: hzSamples,
  };
}

function formatOps(value) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function formatNs(value) {
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

async function run() {
  const adapters = await Promise.all(adapterLoaders.map(loader => loader()));
  const available = adapters.filter(a => !a.unavailableReason);
  const unavailable = adapters.filter(a => a.unavailableReason);

  if (available.length === 0) {
    console.error('No benchmark libraries are available.');
    for (const item of unavailable) {
      console.error(`- ${item.name}: ${item.unavailableReason}`);
    }
    process.exit(1);
  }

  const summary = {
    config: runConfig,
    available: available.map(a => a.name),
    unavailable: unavailable.map(a => ({ name: a.name, reason: a.unavailableReason })),
    suites: [],
  };

  for (const suite of suites) {
    const rows = [];

    for (const adapter of available) {
      const result = benchmarkTask(() => suite.run(adapter), runConfig);
      rows.push({
        library: adapter.name,
        hz: result.hz,
        meanNsPerOp: result.meanNsPerOp,
        rme: result.rme,
      });
    }

    rows.sort((a, b) => b.hz - a.hz);
    const fastestHz = rows.length > 0 ? rows[0].hz : 0;
    const rowsWithRelative = rows.map(row => ({
      ...row,
      relativeToFastestPct: fastestHz > 0 ? (row.hz / fastestHz) * 100 : 0,
    }));

    summary.suites.push({
      id: suite.id,
      label: suite.label,
      rows: rowsWithRelative,
    });

    if (!jsonMode) {
      console.log(`\n## ${suite.label}`);
      console.log('| Library | ops/s | avg ns/op | relative | RME |');
      console.log('| --- | ---: | ---: | ---: | ---: |');
      for (const row of rowsWithRelative) {
        console.log(
          `| ${row.library} | ${formatOps(row.hz)} | ${formatNs(row.meanNsPerOp)} | ${row.relativeToFastestPct.toFixed(1)}% | ±${row.rme.toFixed(2)}% |`
        );
      }
    }
  }

  if (jsonMode) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log('\n### Availability');
    console.log(`Loaded: ${available.map(a => a.name).join(', ')}`);
    if (unavailable.length > 0) {
      for (const item of unavailable) {
        console.log(`Skipped: ${item.name} (${item.unavailableReason})`);
      }
    }
    console.log(`Blackhole: ${blackhole}`);
  }
}

run().catch(error => {
  console.error(error);
  process.exit(1);
});
