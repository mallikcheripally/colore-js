/**
 * shadcn/ui theme export.
 *
 * Maps a generated ColorSystem onto the CSS variable contract used by
 * shadcn/ui (`--background`, `--primary-foreground`, `--sidebar-ring`, ...),
 * then re-checks every foreground/background pair so the emitted theme is
 * accessible by construction.
 */

import { Color } from '../core/Color';
import { ColorError } from '../core/types';
import { ensureContrast } from '../resolve/ensureContrast';
import { searchContrast } from '../accessibility/contrastSearch';
import { assertSafeCssSelector } from '../utils/cssSafety';
import type { ColorSystem, RoleColors, ThemeColors, ThemeMode } from './types';
import { assertOneOf, assertOptions } from '../utils/options';
import { generateCategorical } from '../palette/categorical';
import type { InternalColor } from '../core/types';
import { contrastTarget, type ContrastAlgorithm } from '../resolve/intentMap';

/** The system's text target: WCAG ratio or APCA Lc, from its `algorithm` and `level`. */
interface TextTarget {
  algorithm: ContrastAlgorithm;
  target: number;
}

function textTargetOf(system: ColorSystem): TextTarget {
  const { algorithm, level } = system.config;
  return { algorithm, target: contrastTarget('text', algorithm, level) };
}

function meets(fg: Color, bg: Color, { algorithm, target }: TextTarget): boolean {
  return algorithm === 'apca' ? Math.abs(fg.contrastAPCA(bg)) >= target : fg.contrastRatio(bg) >= target;
}

/** Margin above the target that survives 8-bit and 1-decimal rounding. */
function roundingMargin(algorithm: ContrastAlgorithm): number {
  return algorithm === 'apca' ? 0.5 : 0.05;
}

function linear(color: Color): InternalColor {
  const [r, g, b] = color.toArray('srgb-linear');
  return { r, g, b, alpha: 1 };
}

/**
 * chart-1 is the brand; chart-2..5 are the most distinct colors from it that
 * reach 3:1 against this mode's background and stay apart under red-green
 * color blindness. (Reusing role colors gave look-alikes and status meaning.)
 */
function chartColors(primary: Color, background: Color): Color[] {
  return generateCategorical(5, { seed: linear(primary), background: linear(background) })
    .map((color, index) => (index === 0 ? primary : new Color({ space: 'srgb-linear', ...color })));
}

/**
 * The same chart color for another background: hue kept, lightness moved only
 * as far as the chart target (3:1) needs. Series keep their color across modes.
 */
export function chartOnBackground(color: Color, background: Color): Color {
  if (color.contrastRatio(background) >= 3) return color;
  return ensureContrast(color, background, { target: 3 + roundingMargin('wcag2') }).color;
}

/** Dark charts follow the light ones, so a series keeps its hue when the mode changes. */
function darkChartColors(system: ColorSystem, primary: Color, background: Color): Color[] {
  const light = system.theme('light');
  const lightCharts = chartColors(light.primary?.base ?? light.primaryBase, new Color(light.background.hex()));
  return [primary, ...lightCharts.slice(1).map(color => chartOnBackground(color, background))];
}

export interface ShadcnCssOptions {
  /** Value format for every variable. Default: `'oklch'` (shadcn/ui v4). */
  format?: 'oklch' | 'hex' | 'hsl-channels';
  /** Selector for the light theme. Default: `':root'`. */
  selector?: string;
  /** Selector for the dark theme. Default: `'.dark'`. */
  darkSelector?: string;
  /** Emit `--radius`. Default: `'0.625rem'`; pass `false` to omit. */
  radius?: string | false;
}

/** Ordered shadcn/ui variable names. */
export const SHADCN_VARIABLES = [
  'background', 'foreground',
  'card', 'card-foreground',
  'popover', 'popover-foreground',
  'primary', 'primary-foreground',
  'secondary', 'secondary-foreground',
  'muted', 'muted-foreground',
  'accent', 'accent-foreground',
  'destructive', 'destructive-foreground',
  'border', 'input', 'ring',
  'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5',
  'sidebar', 'sidebar-foreground',
  'sidebar-primary', 'sidebar-primary-foreground',
  'sidebar-accent', 'sidebar-accent-foreground',
  'sidebar-border', 'sidebar-ring',
] as const;

export type ShadcnVariable = typeof SHADCN_VARIABLES[number];
export type ShadcnTheme = Record<ShadcnVariable, Color>;

/** Foreground/background pairs that must meet text contrast in a shadcn theme. */
export const SHADCN_TEXT_PAIRS: ReadonlyArray<readonly [ShadcnVariable, ShadcnVariable]> = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['muted-foreground', 'muted'],
  ['muted-foreground', 'background'],
  ['accent-foreground', 'accent'],
  ['destructive-foreground', 'destructive'],
  ['sidebar-foreground', 'sidebar'],
  ['sidebar-primary-foreground', 'sidebar-primary'],
  ['sidebar-accent-foreground', 'sidebar-accent'],
];

function shade(role: RoleColors | undefined, step: number, fallback: Color): Color {
  const value = role ? (role as unknown as Record<string, Color | undefined>)[String(step)] : undefined;
  return value ?? fallback;
}

/** Return `fg` unchanged if it passes on every background, otherwise the nearest passing color. */
function readableOn(fg: Color, backgrounds: Color[], text: TextTarget): Color {
  let current = fg;
  // Two passes are enough to settle against two related backgrounds.
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const bg of backgrounds) {
      if (meets(current, bg, text)) continue;
      const target = text.target + roundingMargin(text.algorithm);
      current = new Color(ensureContrast(current, bg, { algorithm: text.algorithm, target }).color.hex());
      changed = true;
    }
    if (!changed) break;
  }
  return current;
}

/** Build the shadcn/ui variable set for one mode of a generated system. */
export function systemToShadcnTheme(system: ColorSystem, mode: ThemeMode): ShadcnTheme {
  const text = textTargetOf(system);
  const readable = (fg: Color, backgrounds: Color[]) => readableOn(fg, backgrounds, text);
  const theme: ThemeColors = system.theme(mode);
  const dark = mode === 'dark';
  const primary = theme.primary;
  const neutral = theme.neutral;
  const background = new Color(theme.background.hex());
  // Brand-tinted near-black / near-white reads softer than pure #000 / #fff.
  const foreground = readable(shade(neutral, dark ? 50 : 950, theme.text), [background]);

  // shadcn convention: cards sit flush with the page in light mode and are
  // raised (lighter) in dark mode.
  const card = dark ? new Color(theme.surface.hex()) : background;
  const muted = shade(neutral, dark ? 800 : 100, theme.surface);
  const accent = shade(primary, dark ? 900 : 100, muted);

  const primaryBase = primary?.base ?? theme.primaryBase;
  const primaryForeground = readable(primary?.onBase ?? theme.onPrimary, [primaryBase]);
  const destructive = theme.error?.base ?? theme.errorBase;
  const destructiveForeground = readable(theme.error?.onBase ?? new Color('#ffffff'), [destructive]);
  const ring = primary?.baseFocusRing ?? primaryBase;
  const charts = dark && system.light ? darkChartColors(system, primaryBase, background) : chartColors(primaryBase, background);

  const vars: ShadcnTheme = {
    background,
    foreground,
    card,
    'card-foreground': readable(foreground, [card]),
    popover: card,
    'popover-foreground': readable(foreground, [card]),
    primary: primaryBase,
    'primary-foreground': primaryForeground,
    secondary: muted,
    'secondary-foreground': readable(foreground, [muted]),
    muted,
    'muted-foreground': readable(theme.textSubtle, [muted, background]),
    accent,
    'accent-foreground': readable(foreground, [accent]),
    destructive,
    'destructive-foreground': destructiveForeground,
    border: theme.border,
    input: theme.border,
    ring,
    'chart-1': charts[0],
    'chart-2': charts[1],
    'chart-3': charts[2],
    'chart-4': charts[3],
    'chart-5': charts[4],
    sidebar: card,
    'sidebar-foreground': readable(foreground, [card]),
    'sidebar-primary': primaryBase,
    'sidebar-primary-foreground': primaryForeground,
    'sidebar-accent': accent,
    'sidebar-accent-foreground': readable(foreground, [accent]),
    'sidebar-border': theme.border,
    'sidebar-ring': ring,
  };
  return vars;
}

export function formatShadcnValue(color: Color, format: NonNullable<ShadcnCssOptions['format']>): string {
  if (format === 'hex') return color.hex();
  if (format === 'oklch') {
    const { l, c, h, alpha } = color.toOklch();
    const round = (value: number, digits: number) => Number(value.toFixed(digits));
    const hue = c < 0.0005 ? 0 : round(h, 3);
    const body = `${round(l, 3)} ${c < 0.0005 ? 0 : round(c, 3)} ${hue}`;
    return alpha < 1 ? `oklch(${body} / ${Math.round(alpha * 100)}%)` : `oklch(${body})`;
  }
  // shadcn/ui v3 bare HSL channels: `222.2 84% 4.9%`
  const { h, s, l } = color.toHsl();
  const round1 = (value: number) => Number(value.toFixed(1));
  return `${round1(Number.isFinite(h) ? h : 0)} ${round1(s)}% ${round1(l)}%`;
}

function parseShadcnValue(value: string, format: NonNullable<ShadcnCssOptions['format']>): Color {
  return new Color(format === 'hsl-channels' ? `hsl(${value})` : value);
}

function internalOf(color: Color) {
  const [r, g, b, alpha] = color.toArray('srgb-linear');
  return { r, g, b, alpha };
}

/**
 * Serialize a theme, then re-check every text pair on the *serialized* values.
 * Rounding (especially to 1-decimal HSL channels) can push a pair that sat
 * just above the system's text target below it; such foregrounds are nudged
 * with a growing margin.
 */
function serializeTheme(
  theme: ShadcnTheme,
  format: NonNullable<ShadcnCssOptions['format']>,
  text: TextTarget
): Record<ShadcnVariable, string> {
  const out = {} as Record<ShadcnVariable, string>;
  for (const name of SHADCN_VARIABLES) out[name] = formatShadcnValue(theme[name], format);

  for (const [fgName, bgName] of SHADCN_TEXT_PAIRS) {
    const bg = parseShadcnValue(out[bgName], format);
    for (let attempt = 0; attempt < 8; attempt++) {
      const fg = parseShadcnValue(out[fgName], format);
      if (meets(fg, bg, text)) break;
      const nudged = searchContrast(internalOf(fg), internalOf(bg), {
        algorithm: text.algorithm,
        target: text.target + roundingMargin(text.algorithm) * (attempt + 1),
        preserve: 'chroma',
      });
      out[fgName] = formatShadcnValue(new Color({ space: 'srgb-linear', ...nudged }), format);
    }
  }
  return out;
}

/**
 * Emit `:root { ... }` and `.dark { ... }` blocks for shadcn/ui's `globals.css`.
 */
export function systemToShadcnCss(system: ColorSystem, options: ShadcnCssOptions = {}): string {
  assertOptions('toShadcnCss', options, ['format', 'selector', 'darkSelector', 'radius']);
  assertOneOf('toShadcnCss format', options.format, ['oklch', 'hex', 'hsl-channels']);
  const format = options.format ?? 'oklch';
  const radius = options.radius === undefined ? '0.625rem' : options.radius;
  if (radius !== false && (typeof radius !== 'string' || !/^\d*\.?\d+(rem|px|em)?$/.test(radius))) {
    throw new ColorError(`toShadcnCss radius must be a CSS length such as "0.625rem", got ${String(radius)}`);
  }
  const blocks: string[] = [];
  const modes: Array<[ThemeMode, string]> = [
    ['light', options.selector ?? ':root'],
    ['dark', options.darkSelector ?? '.dark'],
  ];
  for (const [mode, selector] of modes) {
    if (!system[mode]) continue;
    assertSafeCssSelector(selector, `shadcn ${mode === 'light' ? 'selector' : 'darkSelector'}`);
    const values = serializeTheme(systemToShadcnTheme(system, mode), format, textTargetOf(system));
    const lines: string[] = [];
    if (mode === 'light' && radius !== false) lines.push(`  --radius: ${radius};`);
    for (const name of SHADCN_VARIABLES) {
      lines.push(`  --${name}: ${values[name]};`);
    }
    blocks.push(`${selector} {\n${lines.join('\n')}\n}`);
  }
  return `${blocks.join('\n\n')}\n`;
}
