import { ColorError, InternalColor } from '../core/types';
import {
  normalizeCssColorMixSpace,
  type CssColorMixSpace,
} from '../parse/colorMix';
export type { CssColorMixSpace } from '../parse/colorMix';
import { toCssMixOperand } from './serializers';
import { assertOptions, assertUnitRatio } from '../utils/options';

export interface MixToCssOptions {
  /** Mix weight (0-1), where 0 = all color1, 1 = all color2. Default: 0.5 */
  weight?: number;
  /** CSS color space for mixing. Default: 'oklab' */
  space?: CssColorMixSpace;
}

function formatPercentage(value: number): string {
  return value.toFixed(6).replace(/\.?0+$/, '');
}

/**
 * Output a CSS color-mix() expression for mixing two colors
 * @param color1 First color
 * @param color2 Second color
 * @param options Mix options
 * @returns CSS color-mix() expression string
 */
export function mixToCss(
  color1: InternalColor,
  color2: InternalColor,
  options: MixToCssOptions = {}
): string {
  if (typeof options === 'number') {
    throw new ColorError(`mixToCss() takes an options object: use { weight: ${options} }`);
  }
  assertOptions('mixToCss', options, ['weight', 'space']);
  const { weight = 0.5, space = 'oklab' } = options as MixToCssOptions;
  assertUnitRatio('mixToCss weight (the share of the second color)', weight);

  const normalizedSpace = normalizeCssColorMixSpace(space);
  if (!normalizedSpace) {
    throw new ColorError(`Unsupported color-mix() interpolation space: ${String(space)}`);
  }

  const p1 = Number(((1 - weight) * 100).toFixed(6));
  const c1 = toCssMixOperand(color1);
  const c2 = toCssMixOperand(color2);

  // Omit percentages when both are 50%
  if (p1 === 50) {
    return `color-mix(in ${normalizedSpace}, ${c1}, ${c2})`;
  }

  return `color-mix(in ${normalizedSpace}, ${c1} ${formatPercentage(p1)}%, ${c2})`;
}
