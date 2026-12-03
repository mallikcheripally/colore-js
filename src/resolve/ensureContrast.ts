import { Color } from '../core/Color';
import type { ColorInput } from '../core/types';
import { normalizeColorInput } from '../core/normalize';
import { ensureContrastCore, type EnsureContrastOptions } from './contrastFix';
import type { ResolveResult } from './types';

export type { EnsureContrastOptions } from './contrastFix';

/**
 * Return the nearest passing foreground. Lightness moves first,
 * with hue and chroma preserved according to the selected options.
 * For example, `#777777` becomes `#767676` for WCAG AA on white.
 *
 * Already-passing colors are returned unchanged. A repaired color is
 * checked again after serialization to hex.
 */
export function ensureContrast(
  color: ColorInput | Color,
  background: ColorInput | Color,
  options: EnsureContrastOptions = {}
): ResolveResult {
  const foreground = color instanceof Color ? color : new Color(color);
  const fixedBackground = background instanceof Color ? background : new Color(background);
  const fix = ensureContrastCore(normalizeColorInput(foreground), normalizeColorInput(fixedBackground), options);
  return {
    ...fix,
    color: fix.satisfied ? new Color({ space: 'srgb-linear', ...fix.color }) : foreground,
  };
}
