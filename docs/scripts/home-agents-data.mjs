// Generate homepage snapshots by applying the Colore CLI commands to one shadcn/ui theme.
// Run `yarn build` in the repository root first.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Color, auditCssVariables } from '../../dist/colore.esm.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = mkdtempSync(path.join(tmpdir(), 'colore-home-agents-'));
const file = path.join(dir, 'globals.css');
const logo = path.join(dir, 'logo.svg');

// Start with a light-only theme and muted text that fails contrast.
writeFileSync(file, `@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --primary: oklch(0.541 0.281 293.009);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.82 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.541 0.281 293.009);
  --chart-1: oklch(0.646 0.222 41.116);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-primary: var(--primary);
  --color-muted-foreground: var(--muted-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
}
`);
writeFileSync(logo, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#ffffff"/><path d="M14 44 32 14l18 30z" fill="#0f766e"/></svg>');

const colore = (...args) => execFileSync('node', [path.join(root, 'bin/colore.mjs'), ...args], { cwd: dir, encoding: 'utf8' });

const roles = ['background', 'foreground', 'card', 'card-foreground', 'primary', 'primary-foreground', 'secondary',
  'secondary-foreground', 'muted', 'muted-foreground', 'border', 'destructive', 'success', 'success-foreground',
  'warning', 'warning-foreground', 'chart-1', 'chart-2', 'chart-3'];

// The fixture uses flat CSS blocks, so the first closing brace ends the block.
function block(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return {};
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
}

// Use light tokens for any values the dark block does not override.
function snapshot() {
  const css = readFileSync(file, 'utf8');
  const light = block(css, ':root');
  const dark = { ...light, ...block(css, '.dark') };
  const hex = values => Object.fromEntries(roles.filter(r => values[r]).map(r => [r, new Color(values[r]).hex()]));
  return { light: hex(light), dark: hex(dark), hasDark: css.includes('.dark {'), passed: auditCssVariables(css).passed };
}

const steps = [];
const before = snapshot();
let commands = [];

// Display project-relative paths in place of the temporary fixture paths.
function run(...args) {
  commands.push(['colore', ...args].map(arg => arg === file ? 'app/globals.css' : arg === logo ? 'logo.svg'
    : /[\s#"]/.test(arg) ? `"${arg}"` : arg).join(' '));
  try {
    return colore(...args);
  } catch (error) {
    return error.stdout;
  }
}

const edit = (...args) => JSON.parse(run(...args, '--write', '--json')).changes
  .map(c => `${c.scope.includes('dark') ? 'dark ' : ''}${c.variable}`);

function step(id, changed, extra = {}) {
  steps.push({ id, ...extra, commands, changed, ...snapshot() });
  commands = [];
}

const brand = JSON.parse(run('extract', logo, '--json')).suggestion;
step('logo', edit('theme', brand, '--apply', file, '--only', 'brand'), { brand });
run('audit', file);
step('readable', edit('fix', file));
step('dark', edit('theme', '--apply', file, '--add'));
step('premium', [
  ...edit('adjust', file, '--groups', 'surfaces,borders', '--hue', '70', '--chroma', '0.014'),
  ...edit('adjust', file, '--groups', 'surfaces', '--modes', 'dark', '--lightness', '+0.02'),
  ...edit('adjust', file, '--groups', 'charts', '--chroma', 'x0.75'),
]);
step('status', edit('theme', '--apply', file, '--add', '--only', 'status'));

if (!steps.at(-1).passed) throw new Error('The final theme should pass every contrast check');

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });
await writeFile(new URL('../src/data/home-agents.json', import.meta.url), `${JSON.stringify({ before, steps }, null, 2)}\n`);
console.log(steps.map(s => `${s.id}: ${s.commands.join(' | ')}\n  ${s.changed.join(', ')}`).join('\n'));
