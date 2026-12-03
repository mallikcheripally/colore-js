import { InternalColor } from '../core/types';
import { relativeLuminance } from './luminance';
import { prepareForContrast } from '../utils/composite';

/**
 * Calculate WCAG 2.x contrast ratio between two colors
 * @param color1 First color (text/foreground)
 * @param color2 Second color (background)
 * @param assumedBase Optional base color for alpha compositing (default: white)
 * @returns Contrast ratio from 1 to 21
 */
export function contrastRatioWcag(
  color1: InternalColor,
  color2: InternalColor,
  assumedBase?: InternalColor
): number {
  // Composite colors to fully opaque before calculating contrast
  const { fg, bg } = prepareForContrast(color1, color2, assumedBase);

  const lum1 = relativeLuminance(fg);
  const lum2 = relativeLuminance(bg);

  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  const ratio = (lighter + 0.05) / (darker + 0.05);

  return ratio;
}
