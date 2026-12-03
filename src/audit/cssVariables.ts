/**
 * Audit and repair contrast in shadcn/ui themes, Tailwind v4 `@theme`
 * blocks, and CSS custom properties in `:root` or `.dark`.
 * Pairs can be supplied explicitly or inferred from names such as
 * `--x` and `--x-foreground`, `--on-x`, or `--x-fg`.
 */

import { Color } from '../core/Color';
import { ColorError } from '../core/types';
import { searchContrast } from '../accessibility/contrastSearch';
import { contrastTarget, readContrastSpec, type ContrastIntent } from '../resolve/intentMap';
import type { AuditIssue, AuditResult } from './types';
import { assertOneOf, assertOptions } from '../utils/options';

export interface CssAuditOptions {
  /** Contrast algorithm. Default `'wcag2'`. */
  algorithm?: 'wcag2' | 'apca';
  /** Level: WCAG 4.5 / 7 for text, APCA Lc 60 / 75. Default `'aa'`. */
  level?: 'aa' | 'aaa';
  /**
   * Extra `[foreground, background]` variable pairs (names with or without `--`).
   * An object pair with `scope` is checked only in that selector, e.g. `'.dark'`.
   */
  pairs?: ReadonlyArray<readonly [string, string] | { fg: string; bg: string; intent?: ContrastIntent; scope?: string }>;
  /** Infer pairs from naming conventions. Default `true`. */
  autoPairs?: boolean;
}

export interface CssDeclaration {
  scope: string;
  name: string;
  value: string;
  /** Character offsets of `value` in the source. */
  start: number;
  end: number;
}

/**
 * A failing variable pair. Same shape as an `audit()` issue, with `colors`
 * set to `['--foreground', '--background']`, plus where it lives in the file.
 */
export interface CssContrastIssue extends AuditIssue {
  type: 'contrast';
  severity: 'error';
  /** WCAG ratio or absolute APCA Lc, rounded to 2 decimals. */
  actual: number;
  required: number;
  /** Selector the pair was evaluated in. */
  scope: string;
  /** Scope where the foreground variable is declared (may be an inherited root scope). */
  declaredIn: string;
  /** Resolved CSS values of the pair. */
  values: { foreground: string; background: string };
  algorithm: 'wcag2' | 'apca';
  intent: ContrastIntent;
  /** False when the foreground is a `var()` reference or only inherited. */
  fixable: boolean;
  note?: string;
}

export interface CssAuditResult extends AuditResult {
  issues: CssContrastIssue[];
  /** Selectors that declare color variables. */
  scopes: string[];
}

export interface CssFixChange {
  scope: string;
  variable: string;
  from: string;
  to: string;
}

/** The audit of the fixed CSS, plus the rewritten file and what changed. */
export interface CssFixResult extends CssAuditResult {
  css: string;
  changes: CssFixChange[];
}

export const ROOT_SELECTOR = /(^|[\s,»])(:root|html|:host)(?=$|[\s,{:[])/;

/** A `{ … }` block: its full scope path and the offsets of its braces. */
export interface CssBlock {
  scope: string;
  open: number;
  close: number;
}

/** Extract every custom-property declaration with its scope and value offsets. */
export function parseCssVariables(css: string): CssDeclaration[] {
  return scanCss(css).decls;
}

/** Declarations plus every block's brace offsets, in one pass. */
export function scanCss(css: string): { decls: CssDeclaration[]; blocks: CssBlock[] } {
  if (typeof css !== 'string') throw new ColorError('CSS input must be a string');
  const out: CssDeclaration[] = [];
  const blocks: CssBlock[] = [];
  const stack: string[] = [];
  const opens: number[] = [];
  let segmentStart = 0;
  let i = 0;
  const n = css.length;

  const flushDeclaration = (endIndex: number) => {
    const segment = css.slice(segmentStart, endIndex);
    const match = /^((?:\s|\/\*[\s\S]*?\*\/)*)(--[A-Za-z0-9_-]+)\s*:/.exec(segment);
    if (match && stack.length > 0) {
      const valueOffset = segmentStart + match[0].length;
      let valueStart = valueOffset;
      while (valueStart < endIndex && /\s/.test(css[valueStart])) valueStart++;
      let valueEnd = endIndex;
      while (valueEnd > valueStart && /\s/.test(css[valueEnd - 1])) valueEnd--;
      const value = css.slice(valueStart, valueEnd).replace(/\s*!important$/i, '');
      out.push({
        scope: stack.join(' » '),
        name: match[2].slice(2),
        value,
        start: valueStart,
        end: valueStart + value.length,
      });
    }
  };

  while (i < n) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const close = css.indexOf('*/', i + 2);
      i = close === -1 ? n : close + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      while (i < n && css[i] !== quote) i += css[i] === '\\' ? 2 : 1;
      i++;
      continue;
    }
    if (ch === '(') {
      // Skip balanced parentheses so `;` inside functions is not a terminator.
      let depth = 1;
      i++;
      while (i < n && depth > 0) {
        if (css[i] === '(') depth++;
        else if (css[i] === ')') depth--;
        i++;
      }
      continue;
    }
    if (ch === '{') {
      stack.push(css.slice(segmentStart, i).replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '));
      opens.push(i);
      segmentStart = i + 1;
    } else if (ch === ';') {
      flushDeclaration(i);
      segmentStart = i + 1;
    } else if (ch === '}') {
      flushDeclaration(i);
      const open = opens.pop();
      if (open !== undefined && stack.length > 0) blocks.push({ scope: stack.join(' » '), open, close: i });
      stack.pop();
      segmentStart = i + 1;
    }
    i++;
  }
  return { decls: out, blocks };
}

const HSL_CHANNELS = /^\s*-?[\d.]+(?:deg)?\s+[\d.]+%\s+[\d.]+%\s*(?:\/\s*[\d.]+%?\s*)?$/;

export type ValueFormat = 'hex' | 'oklch' | 'hsl-channels' | 'hsl' | 'rgb' | 'other';

export function detectValueFormat(value: string): ValueFormat {
  const v = value.trim().toLowerCase();
  if (v.startsWith('#')) return 'hex';
  if (v.startsWith('oklch(')) return 'oklch';
  if (v.startsWith('hsl')) return 'hsl';
  if (v.startsWith('rgb')) return 'rgb';
  if (HSL_CHANNELS.test(v)) return 'hsl-channels';
  return 'other';
}

export function parseColorValue(value: string): Color | undefined {
  const trimmed = value.trim();
  if (trimmed === '' || /^var\(/i.test(trimmed)) return undefined;
  try {
    return new Color(HSL_CHANNELS.test(trimmed) ? `hsl(${trimmed})` : trimmed);
  } catch {
    return undefined;
  }
}

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

export function formatLike(original: string, color: Color): string {
  const format = detectValueFormat(original);
  const { alpha } = color.toOklch();
  switch (format) {
    case 'hex':
      return color.hex();
    case 'hsl-channels': {
      const { h, s, l } = color.toHsl();
      const body = `${round(Number.isFinite(h) ? h : 0, 1)} ${round(s, 1)}% ${round(l, 1)}%`;
      return alpha < 1 ? `${body} / ${round(alpha, 3)}` : body;
    }
    case 'hsl':
      return color.hsl();
    case 'rgb':
      return color.rgb();
    case 'oklch':
    default: {
      const o = color.toOklch();
      const chroma = o.c < 0.0005 ? 0 : round(o.c, 3);
      const hue = chroma === 0 ? 0 : round(o.h, 3);
      const body = `${round(o.l, 3)} ${chroma} ${hue}`;
      return alpha < 1 ? `oklch(${body} / ${round(alpha * 100, 1)}%)` : `oklch(${body})`;
    }
  }
}

interface Scope {
  name: string;
  isRoot: boolean;
  own: Map<string, CssDeclaration>;
}

function buildScopes(decls: CssDeclaration[]): Scope[] {
  const scopes = new Map<string, Scope>();
  for (const decl of decls) {
    let scope = scopes.get(decl.scope);
    if (!scope) {
      const innermost = decl.scope.split(' » ').pop() ?? '';
      scope = {
        name: decl.scope,
        isRoot: ROOT_SELECTOR.test(` ${innermost}`) && !/\.dark|\[data-theme|dark\b/.test(innermost),
        own: new Map(),
      };
      scopes.set(decl.scope, scope);
    }
    scope.own.set(decl.name, decl);
  }
  return [...scopes.values()];
}

function lookup(name: string, scope: Scope, roots: Scope[]): CssDeclaration | undefined {
  const own = scope.own.get(name);
  if (own) return own;
  for (const root of roots) {
    const inherited = root.own.get(name);
    if (inherited) return inherited;
  }
  return undefined;
}

function resolveValue(
  name: string,
  scope: Scope,
  roots: Scope[],
  seen: Set<string> = new Set()
): string | undefined {
  if (seen.has(name)) return undefined;
  seen.add(name);
  const decl = lookup(name, scope, roots);
  if (!decl) return undefined;
  const ref = /^var\(\s*--([A-Za-z0-9_-]+)\s*(?:,\s*([^)]*))?\)$/i.exec(decl.value.trim());
  if (!ref) return decl.value;
  // Custom properties compute where they are declared: an inherited
  // \`--card: var(--background)\` keeps the *root* background even inside .dark.
  const owner = scope.own.get(name) === decl ? scope : roots.find(root => root.own.get(name) === decl) ?? scope;
  return resolveValue(ref[1], owner, roots, seen) ?? ref[2]?.trim();
}

function normalizeName(name: string): string {
  return name.replace(/^--/, '');
}

function inferPairs(names: Set<string>): Array<{ fg: string; bg: string; intent: ContrastIntent }> {
  const pairs: Array<{ fg: string; bg: string; intent: ContrastIntent }> = [];
  const add = (fg: string, bg: string) => {
    if (names.has(fg) && names.has(bg) && !pairs.some(p => p.fg === fg && p.bg === bg)) {
      pairs.push({ fg, bg, intent: 'text' });
    }
  };
  for (const name of names) {
    if (name === 'foreground') add('foreground', 'background');
    else if (name.endsWith('-foreground')) add(name, name.slice(0, -'-foreground'.length));
    else if (name.endsWith('-fg')) add(name, name.slice(0, -3));
    else if (name.startsWith('on-')) add(name, name.slice(3));
    // Tailwind v4 @theme naming: --color-x / --color-x-foreground
    if (name.startsWith('color-') && name.endsWith('-foreground')) {
      add(name, name.slice(0, -'-foreground'.length));
    }
  }
  // Muted text is also read on the page background.
  add('muted-foreground', 'background');
  add('color-muted-foreground', 'color-background');
  // Hand-written themes: body text and muted text against every page/surface background.
  const texts = ['text', 'fg', 'ink', 'ink-muted', 'text-primary', 'text-muted', 'muted-text', 'text-secondary',
    'text-subtle', 'color-text', 'color-ink', 'color-ink-muted', 'color-text-muted', 'color-muted-foreground'];
  const backgrounds = ['bg', 'background', 'canvas', 'page', 'surface', 'panel', 'card', 'color-bg', 'color-surface',
    'color-canvas'];
  for (const fg of texts) for (const bg of backgrounds) add(fg, bg);
  return pairs;
}

function requiredFor(intent: ContrastIntent, options: CssAuditOptions): number {
  return contrastTarget(intent, options.algorithm ?? 'wcag2', options.level ?? 'aa');
}

function measure(fg: Color, bg: Color, algorithm: 'wcag2' | 'apca'): number {
  return algorithm === 'apca' ? Math.abs(fg.contrastAPCA(bg)) : fg.contrastRatio(bg);
}

function internalOf(color: Color) {
  const [r, g, b, alpha] = color.toArray('srgb-linear');
  return { r, g, b, alpha };
}

/** Nearest passing value in the original format, re-verified after rounding. */
function suggestValue(
  original: string,
  fg: Color,
  targets: ReadonlyArray<{ bg: Color; required: number }>,
  algorithm: 'wcag2' | 'apca'
): string | undefined {
  let current = original;
  for (let attempt = 0; attempt < 10; attempt++) {
    const parsed = parseColorValue(current);
    if (!parsed) return undefined;
    const failingTarget = targets.find(t => measure(parsed, t.bg, algorithm) < t.required);
    if (!failingTarget) return current;
    const failing = failingTarget.bg;
    const required = failingTarget.required;
    const margin = attempt === 0 ? 0 : (algorithm === 'apca' ? 0.5 : 0.03) * attempt;
    let found;
    for (const preserve of ['hue', 'chroma'] as const) {
      try {
        found = searchContrast(internalOf(attempt === 0 ? fg : parsed), internalOf(failing), {
          algorithm: algorithm === 'apca' ? 'apca' : 'wcag2',
          target: required + margin,
          preserve,
        });
        break;
      } catch (error) {
        if (!(error instanceof ColorError)) throw error;
      }
    }
    if (!found) return undefined;
    current = formatLike(original, new Color({ space: 'srgb-linear', ...found }));
  }
  return undefined;
}

/**
 * Audit color contrast for the custom properties declared in a CSS string.
 *
 * @example
 * ```ts
 * const result = auditCssVariables(fs.readFileSync('app/globals.css', 'utf8'));
 * result.issues.forEach(i => console.log(i.message, i.suggestion?.value));
 * ```
 */
export function auditCssVariables(css: string, options: CssAuditOptions = {}): CssAuditResult {
  if (typeof css !== 'string') {
    throw new ColorError(`auditCssVariables expects a CSS string, got ${css === null ? 'null' : typeof css}`);
  }
  assertOptions('auditCssVariables', options, ['algorithm', 'level', 'pairs', 'autoPairs']);
  assertOneOf('auditCssVariables autoPairs', options.autoPairs, [true, false]);
  const { algorithm, level } = readContrastSpec('auditCssVariables', options);
  options = { ...options, algorithm, level };
  const decls = parseCssVariables(css);
  const scopes = buildScopes(decls);
  const roots = scopes.filter(scope => scope.isRoot);
  const explicit: Array<{ fg: string; bg: string; intent: ContrastIntent; scope?: string }> =
    (options.pairs ?? []).map(pair => Array.isArray(pair)
      ? { fg: normalizeName(pair[0]), bg: normalizeName(pair[1]), intent: 'text' as ContrastIntent }
      : {
          fg: normalizeName((pair as { fg: string }).fg),
          bg: normalizeName((pair as { bg: string }).bg),
          intent: (pair as { intent?: ContrastIntent }).intent ?? 'text',
          ...((pair as { scope?: string }).scope === undefined ? {} : { scope: (pair as { scope: string }).scope }),
        });

  const issues: CssContrastIssue[] = [];
  let checked = 0;

  for (const scope of scopes) {
    const visible = new Set<string>([...roots.flatMap(r => [...r.own.keys()]), ...scope.own.keys()]);
    const pairs = [
      ...(options.autoPairs === false ? [] : inferPairs(visible)),
      ...explicit.filter(pair => pair.scope === undefined || pair.scope === scope.name),
    ];
    const evaluated: Array<{
      pair: { fg: string; bg: string; intent: ContrastIntent };
      fg: Color; bg: Color; fgRaw: string; bgRaw: string; required: number; contrast: number;
    }> = [];
    for (const pair of pairs) {
      if (!scope.isRoot && !scope.own.has(pair.fg) && !scope.own.has(pair.bg)) continue;
      if (pair.intent === 'decorative') continue;
      if (evaluated.some(e => e.pair.fg === pair.fg && e.pair.bg === pair.bg)) continue;
      // `@theme inline { --color-x: var(--x) }` only mirrors tokens that are checked directly.
      const fgDeclared = lookup(pair.fg, scope, roots);
      const bgDeclared = lookup(pair.bg, scope, roots);
      if (fgDeclared && bgDeclared && /^var\(/i.test(fgDeclared.value.trim()) && /^var\(/i.test(bgDeclared.value.trim())
        && /^@theme\b/.test(fgDeclared.scope.split(' » ').pop() ?? '')) continue;
      const fgRaw = resolveValue(pair.fg, scope, roots);
      const bgRaw = resolveValue(pair.bg, scope, roots);
      const fg = fgRaw === undefined ? undefined : parseColorValue(fgRaw);
      const bg = bgRaw === undefined ? undefined : parseColorValue(bgRaw);
      if (!fg || !bg) continue;
      const required = requiredFor(pair.intent, options);
      evaluated.push({ pair, fg, bg, fgRaw: fgRaw!, bgRaw: bgRaw!, required, contrast: measure(fg, bg, algorithm) });
    }
    checked += evaluated.length;

    for (const item of evaluated) {
      const { pair, fg, fgRaw, bgRaw, required, contrast } = item;
      if (contrast >= required) continue;

      // A suggestion must work on every background this foreground is paired with.
      const siblings = evaluated.filter(e => e.pair.fg === pair.fg);
      const targets = siblings.map(e => ({ bg: e.bg, required: e.required }));
      const fgDecl = lookup(pair.fg, scope, roots)!;
      const literal = !/^var\(/i.test(fgDecl.value.trim());
      const ownedHere = scope.isRoot ? roots.some(r => r.own.get(pair.fg) === fgDecl) : scope.own.get(pair.fg) === fgDecl;
      const suggestion = suggestValue(literal ? fgDecl.value : fgRaw, fg, targets, algorithm);
      const fixable = Boolean(suggestion) && literal && ownedHere;
      const conflict = siblings.length > 1
        ? `No single value for --${pair.fg} passes on all of ${siblings.map(e => `--${e.pair.bg}`).join(', ')}` +
          (scope.isRoot ? '' : `; check that those backgrounds are declared in ${scope.name}`)
        : 'No passing color exists near this value within sRGB';
      const unit = algorithm === 'apca' ? ' Lc' : ':1';
      issues.push({
        type: 'contrast',
        severity: 'error',
        message: `--${pair.fg} on --${pair.bg} in ${scope.name}: ` +
          `${round(contrast, 2)}${unit}, needs ${required}${unit}`,
        colors: [`--${pair.fg}`, `--${pair.bg}`],
        actual: round(contrast, 2),
        required,
        scope: scope.name,
        declaredIn: fgDecl.scope,
        values: { foreground: fgRaw, background: bgRaw },
        algorithm,
        intent: pair.intent,
        ...(suggestion ? {
          suggestion: {
            color: `--${pair.fg}`,
            value: suggestion,
            reason: `Nearest value with ${required}${unit} on every paired background`,
          },
        } : {}),
        fixable,
        ...(!literal
          ? { note: `--${pair.fg} is a var() reference; change the referenced variable instead` }
          : !ownedHere
            ? { note: `--${pair.fg} is inherited from ${fgDecl.scope}; declare it in this scope to override` }
            : !suggestion
              ? { note: conflict }
              : {}),
      });
    }
  }

  return { passed: issues.length === 0, checked, scopes: scopes.map(s => s.name), issues };
}

/**
 * Rewrite failing foreground variables in place with the nearest passing
 * value, preserving each value's original format (hex, oklch, hsl, bare HSL
 * channels). Everything else in the file is left byte-for-byte unchanged.
 */
export function fixCssVariables(css: string, options: CssAuditOptions = {}): CssFixResult {
  let current = css;
  const changes: CssFixChange[] = [];
  // A foreground may fail against several backgrounds; iterate to a fixpoint.
  for (let pass = 0; pass < 4; pass++) {
    const result = auditCssVariables(current, options);
    const fixable = result.issues.filter(issue => issue.fixable && issue.suggestion);
    if (fixable.length === 0) break;
    const decls = parseCssVariables(current);
    const edits = new Map<number, { decl: CssDeclaration; to: string }>();
    for (const issue of fixable) {
      const name = issue.colors[0].slice(2);
      const decl = decls.filter(d => d.name === name && d.scope === issue.declaredIn).pop();
      if (!decl || edits.has(decl.start)) continue;
      edits.set(decl.start, { decl, to: issue.suggestion!.value });
    }
    if (edits.size === 0) break;
    const ordered = [...edits.values()].sort((a, b) => b.decl.start - a.decl.start);
    for (const { decl, to } of ordered) {
      current = current.slice(0, decl.start) + to + current.slice(decl.end);
      const prior = changes.find(c => c.scope === decl.scope && c.variable === `--${decl.name}`);
      if (prior) prior.to = to;
      else changes.push({ scope: decl.scope, variable: `--${decl.name}`, from: decl.value, to });
    }
  }
  const final = auditCssVariables(current, options);
  return { ...final, css: current, changes };
}
