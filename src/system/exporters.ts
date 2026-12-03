import type { ColorSystem, CSSExportOptions, ThemeColors, RoleColors } from './types';
import type { Color } from '../core/Color';
import { assertSafeCssSelector, cssVariableNamePrefix } from '../utils/cssSafety';
import { assertOneOf, assertOptions } from '../utils/options';

function formatColorValue(color: Color, format: 'hex' | 'oklch' | 'rgb'): string {
  switch (format) {
    case 'oklch':
      return color.oklch();
    case 'rgb':
      return color.rgb();
    case 'hex':
    default:
      return color.hex();
  }
}

function tokenEntriesForRole(role: string, rc: RoleColors): Array<[string, Color]> {
  const entries: Array<[string, Color]> = [[role, rc.base]];
  for (const shade of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
    const shadeColor = (rc as unknown as Record<string, Color>)[String(shade)];
    if (shadeColor) entries.push([`${role}-${shade}`, shadeColor]);
  }
  entries.push([`${role}-base`, rc.base]);
  entries.push([`${role}-surface`, rc.surface]);
  entries.push([`${role}-surface-hover`, rc.surfaceHover]);
  entries.push([`${role}-on-surface`, rc.onSurface]);
  entries.push([`${role}-on-base`, rc.onBase]);
  entries.push([`${role}-border`, rc.border]);
  entries.push([`${role}-border-strong`, rc.borderStrong]);
  entries.push([`${role}-subtle`, rc.subtle]);
  entries.push([`${role}-base-hover`, rc.baseHover]);
  entries.push([`${role}-base-active`, rc.baseActive]);
  entries.push([`${role}-base-disabled`, rc.baseDisabled]);
  entries.push([`${role}-base-focus-ring`, rc.baseFocusRing]);
  return entries;
}

function isRoleColors(value: ThemeColors[string]): value is RoleColors {
  return Boolean(value && value instanceof Object && 'base' in value && 'surface' in value);
}

function themeToVarLines(theme: ThemeColors, prefix: string, format: 'hex' | 'oklch' | 'rgb', indent = '  '): string[] {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(theme)) {
    if (isRoleColors(value)) {
      for (const [name, color] of tokenEntriesForRole(key, value)) {
        lines.push(`${indent}--${prefix}-${name}: ${formatColorValue(color, format)};`);
      }
      continue;
    }
    if (value) {
      const tokenName = key.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);
      lines.push(`${indent}--${prefix}-${tokenName}: ${formatColorValue(value, format)};`);
    }
  }
  return lines;
}

function themeToJSON(theme: ThemeColors): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  const semantic: Record<string, string> = {};

  for (const [key, value] of Object.entries(theme)) {
    if (isRoleColors(value)) {
      out[key] = {};
      for (const [name, color] of tokenEntriesForRole(key, value)) {
        out[key][name === key ? 'DEFAULT' : name.slice(key.length + 1)] = color.hex();
      }
      continue;
    }
    if (value) {
      semantic[key] = value.hex();
    }
  }

  if (Object.keys(semantic).length > 0) {
    out.semantic = semantic;
  }

  return out;
}

export function exportToCSS(system: ColorSystem, options: CSSExportOptions = {}): string {
  assertOptions('toCSS', options, ['prefix', 'format', 'selector', 'darkSelector']);
  assertOneOf('toCSS format', options.format, ['hex', 'oklch', 'rgb']);
  const prefix = cssVariableNamePrefix(options.prefix ?? 'color', 'System CSS prefix');
  const format = options.format ?? 'hex';
  const selector = options.selector ?? ':root';
  const darkSelector = options.darkSelector ?? ':root.dark';
  assertSafeCssSelector(selector, 'System CSS selector');
  assertSafeCssSelector(darkSelector, 'System CSS darkSelector');

  const blocks: string[] = [];
  if (system.light) {
    blocks.push([`${selector} {`, ...themeToVarLines(system.light, prefix, format, '  '), `}`].join('\n'));
  }
  if (system.dark) {
    blocks.push([`${darkSelector} {`, ...themeToVarLines(system.dark, prefix, format, '  '), `}`].join('\n'));
  }
  return blocks.join('\n\n');
}

export function exportToJSON(system: ColorSystem): Partial<Record<'light' | 'dark', Record<string, Record<string, string>>>> {
  return Object.fromEntries(
    (['light', 'dark'] as const)
      .filter(mode => system[mode] !== undefined)
      .map(mode => [mode, themeToJSON(system[mode]!)])
  );
}
