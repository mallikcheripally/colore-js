import { InternalColor } from '../core/types';

/**
 * Calculate relative luminance according to WCAG 2.x formula
 * @param color Color in linear sRGB
 * @returns Relative luminance (0-1)
 */
export function relativeLuminance(color: InternalColor): number {
  return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
}
