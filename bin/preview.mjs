import { readFileSync } from 'node:fs';
import { auditCssVariables, colore } from '../dist/colore.esm.js';

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

const DARK_SCOPE = /\.dark\b|\[data-theme=["']?dark|\[data-mode=["']?dark|prefers-color-scheme:\s*dark/;
const HSL_CHANNELS = /^\s*-?[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%/;

// Keep var() references intact and layer dark overrides on top of the base tokens.
function readModes(css) {
  const light = new Map();
  const darkOnly = new Map();
  const stack = [];
  let selector = '';
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const take = () => {
    const decl = /^\s*(--[\w-]+)\s*:\s*([\s\S]+)$/.exec(selector);
    if (decl) (stack.some(s => DARK_SCOPE.test(s)) ? darkOnly : light).set(decl[1].slice(2), decl[2].trim());
    selector = '';
  };
  for (const ch of text) {
    if (ch === '{') { stack.push(selector.trim()); selector = ''; }
    else if (ch === '}') { take(); stack.pop(); }
    else if (ch === ';') take();
    else selector += ch;
  }
  return { light, dark: new Map([...light, ...darkOnly]), hasDark: darkOnly.size > 0 };
}

// Map custom and Tailwind token names to the preview's shadcn/ui roles.
const ROLE_NAMES = {
  background: ['bg', 'page', 'canvas', 'paper', 'surface', 'color-background', 'color-bg', 'color-surface', 'color-canvas'],
  foreground: ['text', 'fg', 'ink', 'color-foreground', 'color-text', 'color-ink'],
  card: ['surface', 'panel', 'color-card', 'color-surface', 'color-panel'],
  'muted-foreground': ['text-muted', 'muted-text', 'ink-muted', 'text-secondary', 'color-muted-foreground', 'color-text-muted', 'color-ink-muted'],
  primary: ['brand', 'color-primary', 'color-brand', 'color-brand-600', 'color-brand-500'],
  'primary-foreground': ['on-brand', 'on-primary', 'brand-foreground', 'color-primary-foreground', 'color-on-brand'],
  border: ['line', 'color-border', 'color-line'],
};

/** `--name: value` declarations for one scene, with sample-UI roles mapped onto the file's own names. */
function declarations(values) {
  const out = new Map(values);
  for (const [role, names] of Object.entries(ROLE_NAMES)) {
    if (out.has(role)) continue;
    const found = names.find(name => out.has(name));
    if (found) out.set(role, `var(--${found})`);
  }
  // Hand-written themes often name their gray text --muted; shadcn/ui uses --muted for a surface.
  if (!values.has('background') && out.has('muted') && !out.has('muted-foreground')) {
    out.set('muted-foreground', out.get('muted'));
    out.delete('muted');
  }
  return [...out].map(([name, value]) => `--${name}: ${HSL_CHANNELS.test(value) ? `hsl(${value})` : value};`).join(' ');
}

function resolve(values, name, seen = new Set()) {
  const value = values.get(name);
  if (value === undefined || seen.has(name)) return undefined;
  seen.add(name);
  const ref = /^var\(\s*--([\w-]+)\s*(?:,\s*([^)]+))?\)$/.exec(value);
  if (ref) return resolve(values, ref[1], seen) ?? ref[2]?.trim();
  return HSL_CHANNELS.test(value) ? `hsl(${value})` : value;
}

/** Black or white, whichever reads better on a status color that has no foreground token. */
function textOn(values, name) {
  try {
    const value = resolve(values, name);
    if (!value) return '#000';
    const bg = colore(value);
    return bg.contrastRatio('#fff') > bg.contrastRatio('#000') ? '#fff' : '#000';
  } catch {
    return '#000';
  }
}

const v = (name, fallback) => `var(--${name}, ${fallback})`;
// Fall back to the theme's page colors so missing roles don't mix light and dark tokens.
const surface = (...names) => names.reduceRight((fallback, name) => v(name, fallback), v('background', '#fff'));
const text = (...names) => names.reduceRight((fallback, name) => v(name, fallback), v('foreground', '#111'));

function scene(id, values) {
  const has = (name) => values.has(name);
  const charts = [1, 2, 3, 4, 5].filter(i => has(`chart-${i}`));
  const bars = charts.map((i, n) => `<span style="height:${[62, 88, 48, 74, 56][n]}%;background:var(--chart-${i})"></span>`).join('');
  const status = ['success', 'warning', 'destructive'].filter(has)
    .map(name => `<span class="pill" style="background:var(--${name});color:${v(`${name}-foreground`, textOn(values, name))}">${name === 'destructive' ? 'Failed' : name === 'success' ? 'Paid' : 'Pending'}</span>`)
    .join('');
  return `
  <div class="app" id="${id}">
    <aside class="side">
      <strong>Acme</strong>
      <a class="nav on">Overview</a><a class="nav">Customers</a><a class="nav">Billing</a>
    </aside>
    <main>
      <div class="card">
        <div class="row"><h3>Revenue</h3>${status}</div>
        <p class="muted">Last 30 days, compared with the previous period.</p>
        <div class="big">$48,210</div>
        ${bars ? `<div class="bars">${bars}</div>` : ''}
        <div class="row">
          <button class="primary">Upgrade plan</button>
          <button class="secondary">Export</button>
          <button class="ghost">Cancel</button>
        </div>
        <input placeholder="Search customers" />
        <div class="note"><span class="badge">New</span> Invoices now support custom fields.</div>
      </div>
    </main>
  </div>`;
}

function styles() {
  return `
  * { box-sizing: border-box; }
  body { margin: 0; font: 14px/1.5 ui-sans-serif, system-ui, -apple-system, sans-serif; background: #f4f4f5; color: #18181b; }
  header { padding: 20px 24px 8px; }
  header h1 { margin: 0; font-size: 18px; }
  header p { margin: 4px 0 0; color: #52525b; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; padding: 16px 24px 32px; }
  .label { font: 600 11px/1 ui-monospace, monospace; letter-spacing: .06em; text-transform: uppercase; color: #52525b; margin: 0 0 8px; }
  .app { display: grid; grid-template-columns: 150px 1fr; min-height: 380px; border-radius: 14px; overflow: hidden;
    border: 1px solid ${v('border', '#e4e4e7')}; background: ${v('background', '#fff')}; color: ${v('foreground', '#111')}; }
  .side { display: flex; flex-direction: column; gap: 4px; padding: 16px 12px; background: ${surface('sidebar', 'muted')};
    color: ${text('sidebar-foreground')}; border-right: 1px solid ${v('sidebar-border', v('border', '#e4e4e7'))}; }
  .side strong { margin-bottom: 8px; }
  .nav { padding: 6px 8px; border-radius: 6px; font-size: 13px; }
  .nav.on { background: ${surface('sidebar-accent', 'accent', 'muted')}; color: ${text('sidebar-accent-foreground', 'accent-foreground')}; }
  main { padding: 18px; }
  .card { display: grid; gap: 10px; padding: 16px; border-radius: 12px; background: ${surface('card')}; color: ${text('card-foreground')};
    border: 1px solid ${v('border', '#e4e4e7')}; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  h3 { margin: 0; font-size: 15px; flex: 1; }
  .muted { margin: 0; color: ${text('muted-foreground')}; }
  .big { font-size: 26px; font-weight: 650; letter-spacing: -.02em; }
  .bars { display: flex; align-items: flex-end; gap: 6px; height: 64px; }
  .bars span { flex: 1; border-radius: 4px 4px 1px 1px; }
  button { font: inherit; font-weight: 600; padding: 7px 12px; border-radius: 8px; border: 1px solid transparent; }
  .primary { background: ${v('primary', '#111')}; color: ${v('primary-foreground', '#fff')}; }
  .secondary { background: ${surface('secondary', 'muted')}; color: ${text('secondary-foreground')}; }
  .ghost { background: transparent; color: ${v('foreground', '#111')}; border-color: ${v('border', '#ddd')}; }
  input { font: inherit; padding: 7px 10px; border-radius: 8px; border: 1px solid ${v('input', v('border', '#ddd'))};
    background: ${v('background', '#fff')}; color: ${v('foreground', '#111')}; outline: 2px solid ${v('ring', 'transparent')}; outline-offset: 1px; }
  input::placeholder { color: ${text('muted-foreground')}; }
  .note { padding: 8px 10px; border-radius: 8px; background: ${surface('muted')}; color: ${text('muted-foreground')}; font-size: 13px; }
  .badge { padding: 1px 7px; margin-right: 6px; border-radius: 999px; background: ${surface('accent', 'muted')}; color: ${text('accent-foreground')}; font-weight: 600; }
  .pill { padding: 1px 8px; border-radius: 999px; font-size: 12px; font-weight: 600; }
  .verdict { margin: 0 24px; padding: 10px 14px; border-radius: 10px; background: #fff; border: 1px solid #e4e4e7; }
  @media (max-width: 900px) { .grid { grid-template-columns: minmax(0, 1fr); } }`;
}

function section(title, css, idPrefix) {
  const modes = readModes(css);
  const audit = auditCssVariables(css);
  const light = declarations(modes.light);
  const dark = declarations(modes.dark);
  const verdict = audit.checked === 0
    ? 'No color pairs recognized; run colore audit with --pair text:bg to check them'
    : audit.passed
    ? `✓ ${audit.checked} color pairs pass contrast`
    : `✗ ${audit.issues.length} of ${audit.checked} color pairs fail contrast: ${audit.issues.slice(0, 4).map(i => escapeHtml(i.colors.join(' on '))).join(', ')}`;
  return {
    css: `#${idPrefix}-light { ${light} } #${idPrefix}-dark { ${dark} }`,
    html: `
  <p class="verdict"><strong>${escapeHtml(title)}</strong> · ${verdict}</p>
  <div class="grid">
    <div><p class="label">Light</p>${scene(`${idPrefix}-light`, modes.light)}</div>
    <div><p class="label">Dark</p>${modes.hasDark ? scene(`${idPrefix}-dark`, modes.dark) : '<p class="muted">No dark mode in this file.</p>'}</div>
  </div>`,
  };
}

export function buildPreview({ path, css, compare }) {
  const source = css ?? readFileSync(path, 'utf8');
  const parts = [];
  if (compare !== undefined) parts.push(section('Before', compare, 'before'));
  parts.push(section(compare !== undefined ? 'After' : (path ?? 'Theme'), source, 'after'));
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Colore theme preview</title>
<style>${styles()}\n${parts.map(p => p.css).join('\n')}</style></head>
<body>
<header><h1>Theme preview</h1><p>${escapeHtml(path ?? '')} · generated by colore-js</p></header>
${parts.map(p => p.html).join('\n')}
</body></html>
`;
}
