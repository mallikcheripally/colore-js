import type { ColorSystem, ThemeColors, RoleColors } from './types';
import { assertSafeCssSelector, cssVariableNamePrefix } from '../utils/cssSafety';
import { Color } from '../core/Color';
import { assertOneOf, assertOptions } from '../utils/options';

export interface TailwindCssOptions {
  format?: 'hex' | 'oklch';
  includeThemeDirective?: boolean;
  darkMode?: 'class' | 'media';
  darkSelector?: string;
  prefix?: string;
}

function formatColorValue(color: Color, format: 'hex' | 'oklch'): string {
  if (format === 'hex') return color.hex();
  // Shared serializer: rounded, achromatic-safe, alpha-aware.
  return color.oklch();
}

function isRoleColors(value: ThemeColors[string]): value is RoleColors {
  return Boolean(value && value instanceof Object && 'base' in value && 'surface' in value);
}

function buildRoleLines(system: ColorSystem, mode: 'light' | 'dark', format: 'hex' | 'oklch', prefix: string, onlyDiffs = false): string[] {
  const lines: string[] = [];
  const theme = system[mode];
  if (!theme) return lines;
  const compare = mode === 'dark' ? system.light : undefined;

  for (const [key, value] of Object.entries(theme)) {
    if (isRoleColors(value)) {
      const compareValue = compare?.[key];
      if (!(onlyDiffs && compareValue && isRoleColors(compareValue) && compareValue.base.hex() === value.base.hex())) {
        lines.push(`  --${prefix}-${key}: ${formatColorValue(value.base, format)};`);
      }
      for (const roleKey of ['50','100','200','300','400','500','600','700','800','900','950','base','surface','surfaceHover','onSurface','onBase','border','borderStrong','subtle','baseHover','baseActive','baseDisabled','baseFocusRing']) {
        const color = (value as any)[roleKey] as Color | undefined;
        if (!color) continue;
        if (onlyDiffs && compare) {
          const otherValue = compare[key];
          const other = isRoleColors(otherValue) ? (otherValue as any)[roleKey] as Color | undefined : undefined;
          if (other && other.hex() === color.hex()) continue;
        }
        const tokenName = roleKey.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);
        lines.push(`  --${prefix}-${key}-${tokenName}: ${formatColorValue(color, format)};`);
      }
      continue;
    }

    if (value) {
      if (onlyDiffs && compare) {
        const other = compare[key];
        const alwaysInclude = key === 'background' || key === 'text';
        if (!alwaysInclude && other instanceof Color && other.hex() === value.hex()) continue;
      }
      const tokenName = key.replace(/[A-Z]/g, m => `-${m.toLowerCase()}`);
      lines.push(`  --${prefix}-${tokenName}: ${formatColorValue(value, format)};`);
    }
  }

  return lines;
}

export function systemToTailwindCss(system: ColorSystem, options: TailwindCssOptions = {}): string {
  assertOptions('toTailwindCss', options, ['format', 'includeThemeDirective', 'darkMode', 'darkSelector', 'prefix']);
  assertOneOf('toTailwindCss format', options.format, ['hex', 'oklch']);
  assertOneOf('toTailwindCss darkMode', options.darkMode, ['class', 'media']);
  assertOneOf('toTailwindCss includeThemeDirective', options.includeThemeDirective, [true, false]);
  const {
    format = 'oklch',
    includeThemeDirective = true,
    darkMode = 'class',
    darkSelector = '.dark',
    prefix: rawPrefix = 'color'
  } = options;
  const prefix = cssVariableNamePrefix(rawPrefix, 'Tailwind CSS prefix');
  if (darkMode === 'class') assertSafeCssSelector(darkSelector, 'Tailwind CSS darkSelector');

  const lines: string[] = [];
  if (system.light) {
    if (includeThemeDirective) lines.push('@theme {');
    lines.push(...buildRoleLines(system, 'light', format, prefix));
    if (includeThemeDirective) lines.push('}');
  }

  if (system.dark) {
    if (lines.length) lines.push('');
    lines.push('@layer theme {');
    if (darkMode === 'class') {
      lines.push(`  ${darkSelector} {`);
    } else {
      lines.push('  @media (prefers-color-scheme: dark) {');
    }
    lines.push(...buildRoleLines(system, 'dark', format, prefix, Boolean(system.light)).map(line => `  ${line}`));
    lines.push('  }');
    lines.push('}');
  }

  return lines.join('\n');
}
