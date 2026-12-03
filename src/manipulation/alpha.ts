import { InternalColor, ColorError } from '../core/types';

/**
 * Set the alpha value of a color
 * @param color The color to modify
 * @param alpha New alpha value (0-1)
 * @returns New color with updated alpha
 */
export function setAlpha(color: InternalColor, alpha: number): InternalColor {
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) {
    throw new ColorError(`Alpha must be between 0 and 1, got ${alpha}`);
  }

  return {
    r: color.r,
    g: color.g,
    b: color.b,
    alpha,
  };
}
