/**
 * Inspect and edit color tokens in shadcn/ui, Tailwind v4 `@theme`,
 * or CSS `:root` and `.dark` themes. Edits preserve existing variable
 * names, color formats, and unrelated CSS.
 */

import { Color } from '../core/Color';
import { ColorError } from '../core/types';
import type { ColorSystem, RoleColors, SemanticRole, ThemeMode } from '../system/types';
import { SHADCN_VARIABLES, chartOnBackground } from '../system/shadcn';
import { assertOptions } from '../utils/options';
import {
  ROOT_SELECTOR,
  detectValueFormat,
  formatLike,
  parseColorValue,
  scanCss,
  type CssBlock,
  type CssDeclaration,
  type ValueFormat,
} from './cssVariables';

/** Token roles that can be selected for a theme edit. */
export type ThemeGroup = 'surfaces' | 'text' | 'brand' | 'accent' | 'borders' | 'status' | 'charts' | 'other';

export const THEME_GROUPS: readonly ThemeGroup[] = [
  'surfaces', 'text', 'brand', 'accent', 'borders', 'status', 'charts', 'other',
];

const SCALE_STEP = /^(.*?)-(50|100|200|300|400|500|600|700|800|900|950)$/;

function bareName(name: string): string {
  return name.replace(/^--/, '').replace(/^color-/, '');
}

/** Classify a custom property name (with or without `--` / Tailwind's `color-` prefix). */
export function tokenGroup(name: string): ThemeGroup {
  let n = bareName(name);
  if (/^chart-\d+$/.test(n)) return 'charts';
  if (n === 'sidebar') return 'surfaces';
  n = n.replace(/^sidebar-/, '');
  if (n === 'foreground' || /-(foreground|fg)$/.test(n) || /^on-/.test(n) || /^text(-|$)/.test(n)) return 'text';
  if (/^(destructive|error|danger|warning|success|info)(-|$)/.test(n)) return 'status';
  if (/^(primary|brand|ring)(-|$)/.test(n)) return 'brand';
  if (/^accent(-|$)/.test(n)) return 'accent';
  if (/^(border|input|outline|divider)(-|$)/.test(n)) return 'borders';
  if (/^(background|bg|card|popover|muted|secondary|surface|panel|canvas)(-|$)/.test(n)) return 'surfaces';
  return 'other';
}

/** The color mode a scope belongs to, or `undefined` for scopes that are neither. */
export function scopeMode(scope: string): ThemeMode | undefined {
  if (/\.dark\b|\[data-(theme|mode)=["']?dark|prefers-color-scheme:\s*dark|\.theme-dark\b/.test(scope)) return 'dark';
  const inner = scope.split(' » ').pop() ?? '';
  if (ROOT_SELECTOR.test(` ${inner}`) || /^@theme\b/.test(inner) || /\.light\b|\[data-(theme|mode)=["']?light/.test(scope)) {
    return 'light';
  }
  return undefined;
}

export interface ThemeToken {
  /** Name without `--`, as written (`primary`, `color-brand-500`). */
  name: string;
  group: ThemeGroup;
  /** Literal value per mode, as written in the file. */
  values: Partial<Record<ThemeMode, string>>;
}

export interface ThemeReport {
  /** `shadcn` (shadcn/ui names), `tailwind` (`@theme` color tokens), `css-variables`, or `none`. */
  kind: 'shadcn' | 'tailwind' | 'css-variables' | 'none';
  /** The value format most tokens use, or `mixed`. */
  format: ValueFormat | 'mixed' | 'none';
  modes: ThemeMode[];
  /** Selectors holding the light and dark tokens. */
  scopes: Partial<Record<ThemeMode, string>>;
  /** Literal color tokens. Aliases (`var(--x)`) are left out. */
  tokens: ThemeToken[];
  brand?: {
    token: string;
    light?: string;
    dark?: string;
    /** Light-mode brand color in OKLCH. */
    oklch: { l: number; c: number; h: number };
    hex: string;
    /**
     * `neutral`: a near-black or near-white primary, or a shadcn/ui base color default (Slate and Gray included).
     * `common-default`: an indigo, violet, or purple primary.
     */
    look: 'neutral' | 'common-default' | 'custom';
  };
  /** Pieces a complete theme usually has and this file lacks. */
  missing: string[];
}

function isDeclColor(decl: CssDeclaration): boolean {
  return parseColorValue(decl.value) !== undefined;
}

function dominantFormat(decls: CssDeclaration[]): ValueFormat | 'mixed' | 'none' {
  const counts = new Map<ValueFormat, number>();
  for (const decl of decls) {
    const format = detectValueFormat(decl.value);
    counts.set(format, (counts.get(format) ?? 0) + 1);
  }
  if (counts.size === 0) return 'none';
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (sorted.length > 1 && sorted[1][1] > sorted[0][1] * 0.25) return 'mixed';
  return sorted[0][0];
}

const BRAND_CANDIDATES = ['primary', 'brand', 'color-primary', 'color-brand', 'color-primary-600', 'color-brand-600',
  'color-primary-500', 'color-brand-500', 'accent', 'color-accent'];

function colorTokens(css: string) {
  const { decls, blocks } = scanCss(css);
  const colors = decls.filter(decl => scopeMode(decl.scope) !== undefined && isDeclColor(decl));
  return { decls, blocks, colors };
}

/**
 * Light-mode primaries of the shadcn/ui base colors (Neutral, Zinc, Stone, Gray, Slate,
 * Mauve, Olive, Mist, Taupe), as ui.shadcn.com/r/colors lists them. Gray and Slate are
 * tinted enough to pass the chroma check, so they are matched by value instead; a
 * hand-picked near-black navy still reads as a brand.
 */
const SHADCN_DEFAULT_PRIMARIES = [
  'oklch(0.205 0 0)', 'oklch(0.21 0.006 285.885)', 'oklch(0.216 0.006 56.043)',
  'oklch(0.21 0.034 264.665)', 'oklch(0.208 0.042 265.755)', 'hsl(220.9 39.3% 11%)', 'hsl(222.2 47.4% 11.2%)',
  'oklch(0.212 0.019 322.12)', 'oklch(0.228 0.013 107.4)', 'oklch(0.218 0.008 223.9)', 'oklch(0.214 0.009 43.1)',
].map(value => new Color(value));

function isShadcnDefaultPrimary(color: Color): boolean {
  return SHADCN_DEFAULT_PRIMARIES.some(known => color.deltaEOK(known) < 0.003);
}

/**
 * Describe the color theme in a CSS string: what kind it is, its tokens per
 * mode, the brand color and what a complete theme would add.
 */
export function inspectCssTheme(css: string): ThemeReport {
  if (typeof css !== 'string') throw new ColorError('inspectCssTheme expects a CSS string');
  const { decls, colors } = colorTokens(css);
  const byName = new Map<string, ThemeToken>();
  const scopes: Partial<Record<ThemeMode, string>> = {};
  for (const decl of colors) {
    const mode = scopeMode(decl.scope)!;
    scopes[mode] ??= decl.scope;
    const token = byName.get(decl.name) ?? { name: decl.name, group: tokenGroup(decl.name), values: {} };
    token.values[mode] = decl.value;
    byName.set(decl.name, token);
  }
  const tokens = [...byName.values()];
  const names = new Set(tokens.map(t => t.name));
  const modes = (['light', 'dark'] as const).filter(mode => tokens.some(t => t.values[mode] !== undefined));

  const shadcnLike = ['primary', 'primary-foreground', 'muted-foreground'].every(n => names.has(n));
  const tailwindLike = colors.some(d => /^@theme\b/.test(d.scope.split(' » ').pop() ?? '') && d.name.startsWith('color-'));
  const kind: ThemeReport['kind'] = tokens.length === 0 ? 'none'
    : shadcnLike ? 'shadcn' : tailwindLike ? 'tailwind' : 'css-variables';

  // The light value, following `--primary: var(--brand-plum)` style references.
  const lightValue = (name: string, seen = new Set<string>()): string | undefined => {
    const literal = byName.get(name)?.values.light;
    if (literal || seen.has(name)) return literal;
    seen.add(name);
    const decl = decls.filter(d => d.name === name && scopeMode(d.scope) === 'light').pop();
    const ref = decl && /^var\(\s*--([\w-]+)/i.exec(decl.value.trim());
    return ref ? lightValue(ref[1], seen) : undefined;
  };

  let brand: ThemeReport['brand'];
  const brandName = BRAND_CANDIDATES.find(n => names.has(n) || lightValue(n) !== undefined)
    ?? tokens.find(t => t.group === 'brand' && !/foreground|fg$|ring/.test(t.name))?.name;
  if (brandName) {
    const token = { values: { ...byName.get(brandName)?.values, light: lightValue(brandName) } };
    const color = parseColorValue(token.values.light ?? token.values.dark!)!;
    const o = color.toOklch();
    const h = Number.isFinite(o.h) ? o.h : 0;
    const look = o.c < 0.03 || isShadcnDefaultPrimary(color) ? 'neutral'
      : (h >= 255 && h <= 310 && o.c > 0.1 ? 'common-default' : 'custom');
    brand = {
      token: `--${brandName}`,
      ...(token.values.light ? { light: token.values.light } : {}),
      ...(token.values.dark ? { dark: token.values.dark } : {}),
      oklch: { l: round(o.l, 3), c: round(o.c, 3), h: round(h, 1) },
      hex: color.hex(),
      look,
    };
  }

  const missing: string[] = [];
  if (tokens.length > 0 && !modes.includes('dark')) missing.push('dark mode');
  if (kind === 'shadcn') {
    if (![1, 2, 3, 4, 5].every(i => names.has(`chart-${i}`))) missing.push('chart colors');
    if (!names.has('destructive')) missing.push('destructive color');
  }
  if (tokens.length > 0 && !tokens.some(t => /^(color-)?(success|warning)$/.test(t.name))) {
    missing.push('success and warning colors (optional)');
  }

  return {
    kind,
    format: dominantFormat(colors),
    modes: [...modes],
    scopes,
    tokens,
    ...(brand ? { brand } : {}),
    missing,
  };
}

export interface ThemeEditChange {
  scope: string;
  variable: string;
  /** Previous value, or `null` when the variable was added. */
  from: string | null;
  to: string;
}

export interface ThemeEditResult {
  css: string;
  changes: ThemeEditChange[];
}

interface Edit {
  at: number;
  end: number;
  text: string;
}

function applyEdits(css: string, edits: Edit[]): string {
  let out = css;
  for (const edit of [...edits].sort((a, b) => b.at - a.at || b.end - a.end)) {
    out = out.slice(0, edit.at) + edit.text + out.slice(edit.end);
  }
  return out;
}

const FORMAT_SAMPLE: Record<ValueFormat, string> = {
  hex: '#000000',
  oklch: 'oklch(0 0 0)',
  'hsl-channels': '0 0% 0%',
  hsl: 'hsl(0 0% 0%)',
  rgb: 'rgb(0 0 0)',
  other: 'oklch(0 0 0)',
};

/** Serialize `color` in the format of `original` (or of the file), inside sRGB unless that format is OKLCH. */
function serialize(color: Color, original: string | undefined, fileFormat: ValueFormat): string {
  const sample = original ?? FORMAT_SAMPLE[fileFormat];
  const format = detectValueFormat(sample);
  const value = format === 'oklch' || format === 'other' ? color : color.toGamut('srgb');
  return formatLike(sample, value);
}

function indentOf(css: string, block: CssBlock, decls: CssDeclaration[]): string {
  const inside = decls.find(d => d.start > block.open && d.end < block.close);
  if (!inside) return '  ';
  const lineStart = css.lastIndexOf('\n', inside.start) + 1;
  return /^\s*/.exec(css.slice(lineStart, inside.start))![0];
}

function blockFor(mode: ThemeMode, blocks: CssBlock[], colors: CssDeclaration[]): CssBlock | undefined {
  const holding = (block: CssBlock) => colors.some(d => d.scope === block.scope && d.start > block.open && d.end < block.close);
  const candidates = blocks.filter(b => scopeMode(b.scope) === mode && holding(b));
  return candidates.find(b => !/^@theme/.test(b.scope)) ?? candidates[0];
}

export interface ApplyThemeOptions {
  /** Only touch tokens in these groups. Default: every group. */
  only?: ThemeGroup[];
  /** Only touch these modes. Default: both. */
  modes?: ThemeMode[];
  /**
   * Add tokens the file lacks: missing shadcn/ui variables in the selected
   * groups (charts, destructive, ...) and a whole dark block when the file has
   * none. Default `false`.
   */
  add?: boolean;
  /**
   * Rewrite tokens the file already has. Default `true`. With `false` and
   * `add`, only missing tokens are added and existing colors stay untouched.
   */
  replace?: boolean;
}

/** Common hand-written token names and the shadcn/ui role each one plays. */
const NAME_ALIASES: Record<string, string> = {
  bg: 'background', canvas: 'background', page: 'background', 'background-color': 'background',
  surface: 'card', panel: 'card', 'surface-raised': 'popover',
  text: 'foreground', fg: 'foreground', 'text-primary': 'foreground', ink: 'foreground',
  'text-muted': 'muted-foreground', 'muted-text': 'muted-foreground', 'text-secondary': 'muted-foreground',
  'text-subtle': 'muted-foreground', subtle: 'muted-foreground', 'ink-muted': 'muted-foreground',
  brand: 'primary', 'brand-foreground': 'primary-foreground', 'on-primary': 'primary-foreground',
  'on-brand': 'primary-foreground', 'primary-fg': 'primary-foreground', 'primary-text': 'primary-foreground',
  'on-accent': 'accent-foreground', 'accent-fg': 'accent-foreground',
  'border-color': 'border', divider: 'border', outline: 'ring', focus: 'ring', 'focus-ring': 'ring',
  'surface-muted': 'muted', 'bg-muted': 'muted', 'bg-subtle': 'muted',
};

/** Add these success and warning pairs when `only` includes `status`. */
const STATUS_EXTRAS = ['success', 'success-foreground', 'warning', 'warning-foreground'] as const;

const ROLE_FAMILIES: Record<string, SemanticRole> = {
  primary: 'primary', brand: 'primary', secondary: 'secondary', neutral: 'neutral', gray: 'neutral', grey: 'neutral',
  success: 'success', warning: 'warning', error: 'error', danger: 'error', destructive: 'error', info: 'info',
};

/**
 * The generated theme as name → value maps per mode, serialized in the file's
 * own format so the brand stays exact and shadcn's post-serialization
 * contrast check holds for the values actually written.
 */
function shadcnMaps(system: ColorSystem, fileFormat: ValueFormat): Partial<Record<ThemeMode, Map<string, string>>> {
  const format = fileFormat === 'oklch' ? 'oklch' : fileFormat === 'hsl-channels' ? 'hsl-channels' : 'hex';
  const { decls } = scanCss(system.toShadcnCss({ format, radius: false }));
  const maps: Partial<Record<ThemeMode, Map<string, string>>> = {};
  for (const decl of decls) {
    const mode = scopeMode(decl.scope);
    if (!mode) continue;
    (maps[mode] ??= new Map()).set(decl.name, decl.value);
  }
  return maps;
}

function systemValue(
  name: string,
  mode: ThemeMode,
  system: ColorSystem,
  maps: Partial<Record<ThemeMode, Map<string, string>>>
): Color | undefined {
  const n = bareName(name);
  const scale = SCALE_STEP.exec(n);
  if (scale && ROLE_FAMILIES[scale[1]]) {
    const role = (system.light ?? system.dark)?.[ROLE_FAMILIES[scale[1]]] as RoleColors | undefined;
    return role?.[Number(scale[2]) as 500];
  }
  const shadcn = maps[mode]?.get(NAME_ALIASES[n] ?? n);
  if (shadcn) return parseColorValue(shadcn);
  const status = /^(success|warning|info|error|danger)(-foreground)?$/.exec(n);
  const theme = system[mode];
  if (status && theme) {
    const role = theme[ROLE_FAMILIES[status[1]]] as RoleColors | undefined;
    if (role) return status[2] ? role.onBase : role.base;
  }
  return undefined;
}

/**
 * Write a generated color system into an existing theme: every token the file
 * already has gets the system's value for its name and mode, in the file's own
 * format. With `add`, missing shadcn/ui tokens and a missing dark block are
 * added too.
 */
export function applyThemeToCss(css: string, system: ColorSystem, options: ApplyThemeOptions = {}): ThemeEditResult {
  if (typeof css !== 'string') throw new ColorError('applyThemeToCss expects a CSS string');
  assertOptions('applyThemeToCss', options, ['only', 'modes', 'add', 'replace']);
  const only = options.only ? new Set(options.only) : undefined;
  const modes = new Set<ThemeMode>(options.modes ?? ['light', 'dark']);
  const { decls, blocks, colors } = colorTokens(css);
  const fileFormat = (() => {
    const f = dominantFormat(colors);
    return f === 'mixed' || f === 'none' ? 'oklch' : f;
  })();
  const maps = shadcnMaps(system, fileFormat);
  const report = inspectCssTheme(css);
  const prefix = report.kind === 'tailwind' ? 'color-' : '';
  const edits: Edit[] = [];
  const changes: ThemeEditChange[] = [];
  // `--only status` includes both `--success` and `--success-foreground`.
  const selected = (name: string) => {
    if (!only) return true;
    if (only.has(tokenGroup(name))) return true;
    const base = /^(.*)-(foreground|fg)$/.exec(name.replace(/^--/, ''));
    return Boolean(base && only.has(tokenGroup(base[1])));
  };

  const replacedLight = new Set<string>();
  for (const decl of options.replace === false ? [] : colors) {
    const mode = scopeMode(decl.scope)!;
    if (!modes.has(mode) || !selected(decl.name)) continue;
    const color = systemValue(decl.name, mode, system, maps);
    if (!color) continue;
    const to = serialize(color, decl.value, fileFormat);
    if (to === decl.value) continue;
    edits.push({ at: decl.start, end: decl.end, text: to });
    changes.push({ scope: decl.scope, variable: `--${decl.name}`, from: decl.value, to });
    if (mode === 'light') replacedLight.add(bareName(decl.name));
  }

  // A dark chart color starts from the file's own light one when this edit keeps it,
  // so each series keeps its hue when the mode changes.
  const darkChart = (name: string, background: Color | undefined): Color | undefined => {
    const n = bareName(name);
    if (!/^chart-\d+$/.test(n) || replacedLight.has(n) || !background) return undefined;
    const light = colors.find(d => scopeMode(d.scope) === 'light' && bareName(d.name) === n);
    const color = light && parseColorValue(light.value);
    return color ? chartOnBackground(color, background) : undefined;
  };

  if (options.add && report.kind !== 'none') {
    const added = new Set<string>();
    const addable = [...SHADCN_VARIABLES, ...STATUS_EXTRAS];
    for (const mode of modes) {
      const values = maps[mode];
      if (!values) continue;
      const block = blockFor(mode, blocks, colors);
      if (block && (report.kind === 'shadcn' || report.kind === 'tailwind')) {
        const present = new Set(decls.filter(d => d.scope === block.scope).map(d => bareName(d.name)));
        const indent = indentOf(css, block, decls);
        const lines: string[] = [];
        for (const name of addable) {
          if (present.has(name) || !selected(name)) continue;
          if (!only && !/^(chart-\d|destructive)$/.test(name)) continue;
          // An existing color without a foreground (shadcn/ui v4's destructive) stays as the file has it.
          const base = /^(.+)-foreground$/.exec(name);
          if (base && present.has(base[1])) continue;
          const fileBackground = decls.find(d => d.scope === block.scope && bareName(d.name) === 'background');
          const darkBackground = (fileBackground && parseColorValue(fileBackground.value))
            || systemValue('background', 'dark', system, maps);
          const color = (mode === 'dark' && darkChart(name, darkBackground)) || systemValue(name, mode, system, maps);
          if (!color) continue;
          const to = serialize(color, undefined, fileFormat);
          lines.push(`${indent}--${prefix}${name}: ${to};`);
          changes.push({ scope: block.scope, variable: `--${prefix}${name}`, from: null, to });
          added.add(name);
        }
        if (lines.length) {
          const lineStart = css.lastIndexOf('\n', block.close) + 1;
          const closeOnOwnLine = /^\s*$/.test(css.slice(lineStart, block.close));
          edits.push(closeOnOwnLine
            ? { at: lineStart, end: lineStart, text: `${lines.join('\n')}\n` }
            : { at: block.close, end: block.close, text: `\n${lines.join('\n')}\n` });
        }
      } else if (!block && mode === 'dark') {
        const light = blockFor('light', blocks, colors);
        if (!light) continue;
        const indent = indentOf(css, light, decls);
        const selectorLine = css.lastIndexOf('\n', light.open) + 1;
        const outer = /^\s*/.exec(css.slice(selectorLine, light.open))![0];
        const lines: string[] = [];
        // Include any tokens this edit just added to the light block.
        const names = [
          ...colors.filter(d => d.scope === light.scope).map(d => ({ name: d.name, sample: d.value as string | undefined })),
          ...[...added].map(name => ({ name: `${prefix}${name}`, sample: undefined })),
        ];
        for (const { name, sample } of names) {
          if (!selected(name)) continue;
          const color = darkChart(name, systemValue('background', 'dark', system, maps)) || systemValue(name, 'dark', system, maps);
          if (!color) continue;
          const to = serialize(color, sample, fileFormat);
          // Light and dark share scale steps. Emit each role so dark mode has all its own values.
          const lightValue = systemValue(name, 'light', system, maps);
          if (/-\d{2,3}$/.test(name) && lightValue && serialize(lightValue, sample, fileFormat) === to) continue;
          lines.push(`${indent}--${name}: ${to};`);
          changes.push({
            scope: report.kind === 'css-variables' ? `@media (prefers-color-scheme: dark) » ${light.scope}` : '.dark',
            variable: `--${name}`,
            from: null,
            to,
          });
        }
        if (lines.length) {
          // shadcn/ui and Tailwind apps toggle a .dark class; hand-written themes follow the OS setting.
          const text = report.kind === 'css-variables'
            ? `\n\n${outer}@media (prefers-color-scheme: dark) {\n${outer}  ${light.scope.split(' » ').pop()} {\n` +
              `${lines.map(line => `  ${line}`).join('\n')}\n${outer}  }\n${outer}}`
            : `\n\n${outer}.dark {\n${lines.join('\n')}\n${outer}}`;
          edits.push({ at: light.close + 1, end: light.close + 1, text });
        }
      }
    }
    // shadcn/ui v4 exposes tokens to Tailwind through `@theme inline { --color-x: var(--x) }`;
    // a token added without its alias would have no utility class.
    const aliasBlock = report.kind === 'shadcn'
      ? blocks.find(b => /^@theme\b/.test(b.scope) && decls.some(d => d.scope === b.scope && d.start > b.open && d.end < b.close
        && /^var\(\s*--/.test(d.value)))
      : undefined;
    if (aliasBlock && added.size) {
      const declared = new Set(decls.filter(d => d.scope === aliasBlock.scope).map(d => d.name));
      const indent = indentOf(css, aliasBlock, decls);
      const lines = [...added].filter(name => !declared.has(`color-${name}`))
        .map(name => `${indent}--color-${name}: var(--${name});`);
      if (lines.length) {
        const lineStart = css.lastIndexOf('\n', aliasBlock.close) + 1;
        edits.push({ at: lineStart, end: lineStart, text: `${lines.join('\n')}\n` });
        for (const name of [...added].filter(n => !declared.has(`color-${n}`))) {
          changes.push({ scope: aliasBlock.scope, variable: `--color-${name}`, from: null, to: `var(--${name})` });
        }
      }
    }
  }

  return { css: applyEdits(css, edits), changes };
}

/**
 * A channel change: a number sets the value, a string adds (`'+0.04'`,
 * `'-10'`) or scales (`'x0.8'`, `'*1.2'`), or sets (`'0.02'`).
 */
export type ChannelChange = number | string;

export interface AdjustThemeOptions {
  /** Token groups to change. */
  groups?: ThemeGroup[];
  /** Exact token names (with or without `--`). Combined with `groups`. */
  tokens?: string[];
  /** Modes to change. Default: both. */
  modes?: ThemeMode[];
  /** OKLCH lightness, 0–1. */
  lightness?: ChannelChange;
  /** OKLCH chroma, 0 and up. */
  chroma?: ChannelChange;
  /** OKLCH hue in degrees. */
  hue?: ChannelChange;
}

function applyChange(current: number, change: ChannelChange | undefined, label: string): number {
  if (change === undefined) return current;
  if (typeof change === 'number') {
    if (!Number.isFinite(change)) throw new ColorError(`${label} must be a finite number`);
    return change;
  }
  const text = change.trim();
  const scale = /^[x*×]\s*(-?\d*\.?\d+)$/i.exec(text);
  if (scale) return current * Number(scale[1]);
  const delta = /^([+-])\s*(\d*\.?\d+)$/.exec(text);
  if (delta) return current + (delta[1] === '-' ? -1 : 1) * Number(delta[2]);
  if (/^\d*\.?\d+$/.test(text)) return Number(text);
  throw new ColorError(
    `${label} must be a number, "+0.05" / "-10" to add, or "x0.8" to scale; got ${JSON.stringify(change)}`
  );
}

/**
 * Move tokens in OKLCH: set, shift or scale lightness, chroma and hue for the
 * chosen groups and modes. Grays have no hue of their own, so give them
 * chroma too when tinting them (`{ hue: 60, chroma: 0.01 }` warms neutrals).
 */
export function adjustCssVariables(css: string, options: AdjustThemeOptions): ThemeEditResult {
  if (typeof css !== 'string') throw new ColorError('adjustCssVariables expects a CSS string');
  assertOptions('adjustCssVariables', options, ['groups', 'tokens', 'modes', 'lightness', 'chroma', 'hue']);
  const { groups, tokens, lightness, chroma, hue } = options;
  if (!groups?.length && !tokens?.length) {
    throw new ColorError('adjustCssVariables needs groups or tokens, for example { groups: ["surfaces"], hue: 60, chroma: 0.01 }');
  }
  if (lightness === undefined && chroma === undefined && hue === undefined) {
    throw new ColorError('adjustCssVariables needs at least one of lightness, chroma or hue');
  }
  for (const group of groups ?? []) {
    if (!THEME_GROUPS.includes(group)) throw new ColorError(`Unknown group "${group}"; use one of ${THEME_GROUPS.join(', ')}`);
  }
  const names = new Set((tokens ?? []).map(t => t.replace(/^--/, '')));
  const groupSet = new Set(groups ?? []);
  const modes = new Set<ThemeMode>(options.modes ?? ['light', 'dark']);
  const { colors } = colorTokens(css);
  const edits: Edit[] = [];
  const changes: ThemeEditChange[] = [];

  for (const decl of colors) {
    const mode = scopeMode(decl.scope)!;
    if (!modes.has(mode)) continue;
    if (!names.has(decl.name) && !names.has(bareName(decl.name)) && !groupSet.has(tokenGroup(decl.name))) continue;
    const color = parseColorValue(decl.value)!;
    const o = color.toOklch();
    const l = Math.min(1, Math.max(0, applyChange(o.l, lightness, 'lightness')));
    const c = Math.max(0, applyChange(o.c, chroma, 'chroma'));
    const baseHue = Number.isFinite(o.h) ? o.h : 0;
    const h = ((applyChange(baseHue, hue, 'hue') % 360) + 360) % 360;
    let next = new Color({ space: 'oklch', l, c, h, alpha: o.alpha });
    // Map back to the token’s original gamut after adjusting it.
    if (color.isInGamut('srgb')) next = next.toGamut('srgb');
    else if (color.isInGamut('p3')) next = next.toGamut('p3');
    const to = serialize(next, decl.value, 'oklch');
    if (to === decl.value) continue;
    edits.push({ at: decl.start, end: decl.end, text: to });
    changes.push({ scope: decl.scope, variable: `--${decl.name}`, from: decl.value, to });
  }
  return { css: applyEdits(css, edits), changes };
}

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}
