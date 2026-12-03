import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { colore, inspectCssTheme, auditCssVariables } from '../dist/colore.esm.js';

const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.next', '.nuxt', '.svelte-kit', '.astro', '.turbo', '.vercel', '.output', '.cache',
  'dist', 'build', 'out', 'coverage', 'storybook-static', 'public', 'vendor', '.idea', '.vscode',
]);
const SOURCE_EXT = /\.(tsx|jsx|ts|js|mjs|vue|svelte|astro|html|mdx)$/;
const COMMON_THEME_FILES = [
  'app/globals.css', 'src/app/globals.css', 'styles/globals.css', 'src/styles/globals.css',
  'src/index.css', 'src/styles.css', 'src/app.css', 'app/app.css', 'src/styles/index.css',
  'src/assets/main.css', 'src/assets/base.css', 'resources/css/app.css', 'assets/css/main.css', 'styles/main.css',
];
const MAX_FILES = 4000;
const MAX_BYTES = 512 * 1024;

function walk(root, accept, limit = MAX_FILES) {
  const out = [];
  const stack = [root];
  while (stack.length && out.length < limit) {
    const dir = stack.pop();
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      if (entry.name.startsWith('.') && entry.isDirectory()) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) stack.push(path);
      } else if (accept(entry.name)) {
        out.push(path);
        if (out.length >= limit) break;
      }
    }
  }
  return out;
}

function readSmall(path) {
  try {
    if (statSync(path).size > MAX_BYTES) return undefined;
    return readFileSync(path, 'utf8');
  } catch {
    return undefined;
  }
}

function readJson(path) {
  const text = readSmall(path);
  if (!text) return undefined;
  try { return JSON.parse(text); } catch { return undefined; }
}

/** Prefer the CSS file named in components.json, then rank by token count. */
export function findThemeFiles(root) {
  const candidates = new Set();
  const components = readJson(join(root, 'components.json'));
  const shadcnCss = components?.tailwind?.css;
  if (typeof shadcnCss === 'string' && existsSync(join(root, shadcnCss))) candidates.add(join(root, shadcnCss));
  for (const file of COMMON_THEME_FILES) if (existsSync(join(root, file))) candidates.add(join(root, file));
  for (const file of walk(root, name => name.endsWith('.css'), 400)) candidates.add(file);

  const found = [];
  for (const path of candidates) {
    const css = readSmall(path);
    if (!css || !css.includes('--')) continue;
    let report;
    try { report = inspectCssTheme(css); } catch { continue; }
    if (report.tokens.length < 3) continue;
    found.push({ path, css, report, fromComponentsJson: shadcnCss && path === join(root, shadcnCss) });
  }
  found.sort((a, b) => Number(b.fromComponentsJson) - Number(a.fromComponentsJson) || b.report.tokens.length - a.report.tokens.length);
  return found;
}

const FAMILY_HUE = {
  red: 25, orange: 47, amber: 70, yellow: 86, lime: 130, green: 150, emerald: 163, teal: 182, cyan: 215,
  sky: 237, blue: 260, indigo: 277, violet: 293, purple: 304, fuchsia: 322, pink: 354, rose: 16,
};
const NEUTRALS = new Set(['slate', 'gray', 'zinc', 'neutral', 'stone']);
const PALETTE_CLASS = new RegExp(
  String.raw`(?<![\w-])((?:[a-z0-9-]+:)*)(bg|text|border|ring|fill|stroke|from|via|to|outline|divide|decoration|shadow|accent|caret|placeholder)-` +
  String.raw`(slate|gray|zinc|neutral|stone|${Object.keys(FAMILY_HUE).join('|')}|white|black)(?:-(50|[1-9]00|950))?(?:\/\d+)?(?![\w-])`,
  'g'
);
const ARBITRARY_CLASS = /(?<![\w-])((?:[a-z0-9-]+:)*)(bg|text|border|ring|fill|stroke|from|via|to|outline|shadow|decoration)-\[(#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch)\([^\]\s]*\))\]/g;
const LITERAL = /(['"`])(#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|(?:rgba?|hsla?|oklch)\([^'"`)]*\))\1/g;

function hueDistance(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function suggestClass(variants, prop, family, step, brandHue, tokens) {
  if (/(^|:)dark:/.test(variants)) return 'remove it: the theme already switches colors in dark mode';
  return variants + baseSuggestion(prop, family, step, brandHue, tokens);
}

function baseSuggestion(prop, family, step, brandHue, tokens) {
  const has = (name) => tokens.has(name) || tokens.has(`color-${name}`);
  const s = step ? Number(step) : family === 'white' ? 0 : family === 'black' ? 1000 : 500;
  const util = prop === 'divide' ? 'divide' : prop;
  if (NEUTRALS.has(family) || family === 'white' || family === 'black') {
    if (['border', 'divide', 'outline'].includes(prop)) return `${util}-border`;
    if (prop === 'ring') return 'ring-ring';
    if (prop === 'text' || prop === 'fill' || prop === 'stroke' || prop === 'placeholder') {
      if (s === 0) return `${util}-primary-foreground`;
      return s <= 500 ? `${util}-muted-foreground` : `${util}-foreground`;
    }
    if (s <= 50) return `${util}-card or ${util}-background`;
    if (s <= 300) return `${util}-muted`;
    return `${util}-foreground`;
  }
  const hue = FAMILY_HUE[family];
  if (brandHue !== undefined && hueDistance(hue, brandHue) <= 25) return `${util}-primary`;
  if (family === 'red' || family === 'rose') return `${util}-destructive`;
  if (family === 'green' || family === 'emerald') {
    return has('success') ? `${util}-success` : `${util}-success (add it: theme --apply <file> --only status --add)`;
  }
  if (family === 'amber' || family === 'yellow' || family === 'orange') {
    return has('warning') ? `${util}-warning` : `${util}-warning (add it: theme --apply <file> --only status --add)`;
  }
  return `${util}-accent or a chart-N token`;
}

function nearestToken(value, tokenColors, chartContext) {
  if (chartContext) return 'var(--chart-N), one series per chart token';
  let color;
  try { color = colore(value); } catch { return undefined; }
  let best;
  for (const [name, token] of tokenColors) {
    const distance = color.deltaEOK(token);
    if (!best || distance < best.distance) best = { name, distance };
  }
  if (!best) return undefined;
  return best.distance < 0.02 ? `var(--${best.name})` : `var(--${best.name}) is closest (ΔE ${best.distance.toFixed(2)}); pick the token for its role`;
}

export function scanHardcodedColors(root, themePaths, brandHue, tokenNames, tokenColors = new Map()) {
  const skip = new Set(themePaths);
  const files = walk(root, name => SOURCE_EXT.test(name)).filter(p => !skip.has(p));
  const tokens = new Set(tokenNames);
  const hits = [];
  let palette = 0;
  let arbitrary = 0;
  let literals = 0;
  const perFile = new Map();
  for (const path of files) {
    const text = readSmall(path);
    if (!text) continue;
    const lines = text.split('\n');
    lines.forEach((line, index) => {
      if (line.length > 2000) return;
      const record = (match, kind, suggestion) => {
        const file = relative(root, path).split(sep).join('/');
        perFile.set(file, (perFile.get(file) ?? 0) + 1);
        if (hits.length < 60) hits.push({ file, line: index + 1, match, kind, ...(suggestion ? { suggestion } : {}) });
      };
      for (const m of line.matchAll(PALETTE_CLASS)) {
        palette++;
        record(m[0], 'tailwind-palette', suggestClass(m[1], m[2], m[3], m[4], brandHue, tokens));
      }
      for (const m of line.matchAll(ARBITRARY_CLASS)) {
        arbitrary++;
        record(m[0], 'arbitrary-value');
      }
      if (/\.(tsx|jsx|ts|js|mjs|vue|svelte|astro)$/.test(path)) {
        for (const m of line.matchAll(LITERAL)) {
          if (/\b(href|to|id|hash)\s*[:=]\s*\{?\s*$/.test(line.slice(Math.max(0, m.index - 12), m.index))) continue;
          try { colore(m[2]); } catch { continue; }
          literals++;
          const chartContext = /chart|series|dataset|recharts|nivo|apex|echarts|graph/i.test(path) || /\b(fill|stroke|series|dataKey|backgroundColor|borderColor)\b/.test(line);
          record(m[2], 'literal', nearestToken(m[2], tokenColors, chartContext));
        }
      }
    });
  }
  const files_ = [...perFile.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([file, count]) => ({ file, count }));
  return {
    total: palette + arbitrary + literals,
    tailwindPalette: palette,
    arbitraryValues: arbitrary,
    literals,
    filesScanned: files.length,
    files: files_,
    samples: hits,
  };
}

function detectStack(root) {
  const pkg = readJson(join(root, 'package.json')) ?? {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const has = (name) => typeof deps[name] === 'string';
  const tailwind = has('tailwindcss') ? (/^[\^~]?3/.test(deps.tailwindcss) ? 'v3' : 'v4') : undefined;
  return {
    framework: has('next') ? 'next' : has('nuxt') ? 'nuxt' : has('@sveltejs/kit') ? 'sveltekit' : has('astro') ? 'astro'
      : has('vite') ? 'vite' : has('react') ? 'react' : has('vue') ? 'vue' : undefined,
    tailwind,
    shadcn: existsSync(join(root, 'components.json')),
  };
}

export function inspectProject(root = process.cwd(), options = {}) {
  const themes = findThemeFiles(root);
  const stack = detectStack(root);
  const primary = options.file
    ? { path: options.file, css: readFileSync(options.file, 'utf8') }
    : themes[0];
  const report = primary ? (primary.report ?? inspectCssTheme(primary.css)) : undefined;
  const audit = primary ? auditCssVariables(primary.css, { level: options.level, algorithm: options.algorithm }) : undefined;
  const hardcoded = scanHardcodedColors(
    root,
    themes.map(t => t.path),
    report?.brand?.oklch.c > 0.03 ? report.brand.oklch.h : undefined,
    report?.tokens.map(t => t.name) ?? [],
    new Map((report?.tokens ?? []).flatMap(t => {
      if (!t.values.light) return [];
      try { return [[t.name, colore(/^\s*-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%/.test(t.values.light) ? `hsl(${t.values.light})` : t.values.light)]]; } catch { return []; }
    }))
  );

  const hints = [];
  if (!primary) hints.push('No CSS theme file found. Create one with `colore-js theme <brand> -o <file>`.');
  if (report?.brand?.look === 'neutral') {
    hints.push(`The primary color ${report.brand.hex} is near-black/white: the untouched shadcn default. The app has no brand color yet.`);
  }
  if (report?.brand?.look === 'common-default') {
    hints.push(`The primary color ${report.brand.hex} is indigo/violet/purple, the most common AI-generated default.`);
  }
  for (const piece of report?.missing ?? []) hints.push(`Missing: ${piece}.`);
  if (audit && !audit.passed) hints.push(`${audit.issues.length} color pair(s) fail contrast; \`colore-js fix ${relative(root, primary.path)} --write\` repairs them.`);
  if (hardcoded.total > 0) {
    hints.push(`${hardcoded.total} hard-coded color(s) in components bypass the theme, so theme changes won't reach them.`);
  }

  const file = primary ? relative(root, primary.path).split(sep).join('/') : undefined;
  return {
    root,
    stack,
    themeFile: file,
    otherThemeFiles: themes.slice(1).map(t => relative(root, t.path).split(sep).join('/')),
    ...(report ? {
      theme: {
        kind: report.kind,
        format: report.format,
        modes: report.modes,
        scopes: report.scopes,
        brand: report.brand,
        missing: report.missing,
        tokens: Object.fromEntries(report.tokens.map(t => [`--${t.name}`, { group: t.group, ...t.values }])),
      },
    } : {}),
    ...(audit ? {
      contrast: {
        passed: audit.passed,
        checked: audit.checked,
        failing: audit.issues.map(i => ({
          scope: i.scope, pair: i.colors.join(' on '), actual: i.actual, required: i.required,
          ...(i.suggestion ? { suggestion: i.suggestion.value } : {}),
        })),
      },
    } : {}),
    hardcoded,
    hints,
  };
}
