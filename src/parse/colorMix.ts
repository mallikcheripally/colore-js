/**
 * CSS color-mix() parser
 * Implements CSS Color Level 5 color-mix() function parsing.
 *
 * Syntax: color-mix(in <color-space> [<hue-interpolation>], <color> [<percentage>], <color> [<percentage>])
 *
 * Supports:
 * - All rectangular spaces: srgb, srgb-linear, lab, oklab, xyz, xyz-d65, display-p3
 * - All polar spaces with hue methods: hsl, hwb, lch, oklch
 * - Percentage normalization per CSS spec
 * - Nested color-mix() expressions
 * - Named colors, hex, rgb(), hsl(), oklch(), etc. as color arguments
 * - 'transparent' and 'none' keywords
 */

import type { InternalColor } from '../core/types';
import { ColorError } from '../core/types';
import type { HueInterpolation } from '../utils/math';
import type { CssMixSpace } from '../manipulation/mixSpec';
import { mixSpec } from '../manipulation/mixSpec';

/**
 * Map CSS color space names to internal CssMixSpace identifiers
 */
export const CSS_COLOR_MIX_SPACES = [
  'srgb',
  'srgb-linear',
  'hsl',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'xyz',
  'xyz-d65',
  'display-p3',
] as const;

export type CssColorMixSpace = typeof CSS_COLOR_MIX_SPACES[number];

const CSS_COLOR_MIX_SPACE_SET = new Set<string>(CSS_COLOR_MIX_SPACES);

const CSS_SPACE_MAP: Record<CssColorMixSpace, CssMixSpace> = {
  'srgb': 'srgb',
  'srgb-linear': 'srgb-linear',
  'hsl': 'hsl',
  'hwb': 'hwb',
  'lab': 'lab',
  'lch': 'lch',
  'oklab': 'oklab',
  'oklch': 'oklch',
  'xyz': 'xyz',
  'xyz-d65': 'xyz',
  'display-p3': 'p3',
};

export function normalizeCssColorMixSpace(value: unknown): CssColorMixSpace | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  return CSS_COLOR_MIX_SPACE_SET.has(normalized)
    ? normalized as CssColorMixSpace
    : null;
}

export function isColorMixExpression(value: unknown): value is string {
  return typeof value === 'string' && value.trim().toLowerCase().startsWith('color-mix(');
}

const POLAR_SPACES = new Set(['hsl', 'hwb', 'lch', 'oklch']);

const HUE_METHODS = new Set(['shorter', 'longer', 'increasing', 'decreasing']);

/**
 * Split a string on top-level commas, respecting nested parentheses.
 * e.g. "in oklch, color-mix(in srgb, red, blue) 30%, green"
 *   → ["in oklch", "color-mix(in srgb, red, blue) 30%", "green"]
 */
function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(') {
      depth++;
    } else if (ch === ')') {
      depth--;
    } else if (ch === ',' && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }

  parts.push(input.slice(start).trim());
  return parts;
}

/**
 * Find the matching closing parenthesis for a color-mix( prefix,
 * accounting for nested parentheses.
 */
function findMatchingParen(input: string, openIndex: number): number {
  let depth = 1;
  for (let i = openIndex + 1; i < input.length; i++) {
    if (input[i] === '(') depth++;
    else if (input[i] === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * Parse the interpolation method part: "in <space> [<hue-method> hue]"
 */
function parseInterpolationMethod(part: string): {
  space: CssMixSpace;
  hueMethod: HueInterpolation;
} {
  const tokens = part.trim().toLowerCase().split(/\s+/);

  if (tokens[0] !== 'in') {
    throw new ColorError('color-mix() must start with "in <color-space>"');
  }

  if (tokens.length < 2) {
    throw new ColorError('color-mix() missing color space after "in"');
  }

  const spaceName = tokens[1].toLowerCase();
  const normalizedSpace = normalizeCssColorMixSpace(spaceName);
  const space = normalizedSpace ? CSS_SPACE_MAP[normalizedSpace] : undefined;

  if (!space) {
    throw new ColorError(
      `Unsupported color space in color-mix(): "${spaceName}". ` +
      `Supported: ${Object.keys(CSS_SPACE_MAP).join(', ')}`
    );
  }

  let hueMethod: HueInterpolation = 'shorter';

  // Check for hue interpolation method (only valid for polar spaces)
  if (tokens.length >= 3) {
    const possibleMethod = tokens[2].toLowerCase();

    if (HUE_METHODS.has(possibleMethod)) {
      if (!POLAR_SPACES.has(spaceName)) {
        throw new ColorError(
          `Hue interpolation method "${possibleMethod}" is only valid for polar color spaces (hsl, hwb, lch, oklch), not "${spaceName}"`
        );
      }

      hueMethod = possibleMethod as HueInterpolation;

      // CSS requires `hue` after the interpolation method keyword.
      if (tokens.length < 4 || tokens[3].toLowerCase() !== 'hue') {
        throw new ColorError(
          `Expected "hue" after "${possibleMethod}" in color-mix() interpolation method`
        );
      }

      if (tokens.length > 4) {
        throw new ColorError(
          `Unexpected token "${tokens[4]}" after "hue" in color-mix() interpolation method`
        );
      }
    } else {
      throw new ColorError(
        `Unexpected token "${tokens[2]}" after color-mix() interpolation space`
      );
    }
  }

  return { space, hueMethod };
}

type BaseParse = (input: string) => InternalColor;

/**
 * Parse a color argument part: "<color> [<percentage>]"
 * The color can be any CSS color including nested color-mix().
 * The percentage is optional and appears after the color.
 */
function parseColorArg(part: string, baseParse: BaseParse): {
  color: InternalColor;
  percentage: number | null;
} {
  const trimmed = part.trim();

  let percentage: number | null = null;
  let colorStr = trimmed;

  let depth = 0;
  let lastTopLevelWhitespace = -1;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0 && /\s/.test(ch)) lastTopLevelWhitespace = i;
  }

  if (lastTopLevelWhitespace >= 0) {
    const candidate = trimmed.slice(lastTopLevelWhitespace + 1);
    const percentageMatch = candidate.match(
      /^([+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:e[+-]?\d+)?)%$/i
    );
    if (percentageMatch) {
      percentage = Number(percentageMatch[1]);
      colorStr = trimmed.slice(0, lastTopLevelWhitespace).trim();
    } else if (candidate.includes('%')) {
      throw new ColorError(`Invalid color-mix() percentage: "${candidate}"`);
    }
  }

  // Parse the color string — supports nested color-mix() via recursive call
  const color = parseColorMix(colorStr, baseParse);

  return { color, percentage };
}

/**
 * Parse a CSS color-mix() expression and return the resulting color.
 *
 * @param input CSS color-mix() expression string
 * @param baseParse Parser for resolving color arguments (e.g. "red", "#ff0000")
 * @returns Parsed and mixed InternalColor
 * @throws ColorError if input is not a valid color-mix() expression
 */
export function parseColorMix(input: string, baseParse: BaseParse): InternalColor {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  // color-mix() only — non-color-mix input is the caller's responsibility
  if (!lower.startsWith('color-mix(')) {
    return baseParse(trimmed);
  }

  const openParen = trimmed.indexOf('(');
  const closeParen = findMatchingParen(trimmed, openParen);

  if (closeParen === -1) {
    throw new ColorError('Unmatched parenthesis in color-mix() expression');
  }

  if (closeParen !== trimmed.length - 1) {
    throw new ColorError('Unexpected content after color-mix() closing parenthesis');
  }

  const content = trimmed.slice(openParen + 1, closeParen).trim();

  // Split on top-level commas
  const parts = splitTopLevelCommas(content);

  if (parts.length !== 3) {
    throw new ColorError(
      `color-mix() requires exactly 3 comma-separated arguments (interpolation method, color1, color2), got ${parts.length}`
    );
  }

  const { space, hueMethod } = parseInterpolationMethod(parts[0]);

  const arg1 = parseColorArg(parts[1], baseParse);
  const arg2 = parseColorArg(parts[2], baseParse);

  // Percentage normalization per CSS Color Level 5 spec
  const rawP1 = arg1.percentage;
  const rawP2 = arg2.percentage;
  let p1: number;
  let p2: number;

  // Rule: if both omitted → 50% each
  if (rawP1 === null && rawP2 === null) {
    p1 = 50;
    p2 = 50;
  }
  // Rule: if one omitted → complement of the other
  else if (rawP1 === null) {
    p2 = rawP2!;
    p1 = 100 - p2;
  } else if (rawP2 === null) {
    p1 = rawP1;
    p2 = 100 - p1;
  } else {
    p1 = rawP1;
    p2 = rawP2;
  }

  if (p1 === 0 && p2 === 0) {
    throw new ColorError('color-mix() is invalid when both percentages are 0%');
  }

  if (!Number.isFinite(p1) || !Number.isFinite(p2) || p1 < 0 || p1 > 100 || p2 < 0 || p2 > 100) {
    throw new ColorError('color-mix() percentages must be between 0% and 100%');
  }

  // Calculate alpha multiplier for when sum < 100%
  const sum = p1 + p2;
  let alphaMultiplier = 1;

  if (sum < 100) {
    alphaMultiplier = sum / 100;
  }

  const np1 = sum > 0 ? p1 / sum : 0;
  const np2 = sum > 0 ? p2 / sum : 0;

  return mixSpec(arg1.color, arg2.color, np1, np2, space, hueMethod, alphaMultiplier);
}

/** Parse a public color-mix-specific entry point without accepting ordinary colors. */
export function parseColorMixExpression(input: string, baseParse: BaseParse): InternalColor {
  if (!isColorMixExpression(input)) {
    throw new ColorError('Expected a color-mix() expression');
  }
  return parseColorMix(input, baseParse);
}
