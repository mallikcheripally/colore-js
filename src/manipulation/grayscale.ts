import { InternalColor } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';

/**
 * Convert a color to grayscale
 * @param color The color to convert to grayscale
 * @returns New grayscale color
 */
export function grayscale(color: InternalColor): InternalColor {
  const [l, a, b] = linearRgbToOklab(color.r, color.g, color.b);

  const [L, , h] = oklabToOklch(l, a, b);

  const newC = 0;

  const [newLabL, newLabA, newLabB] = oklchToOklab(L, newC, h);

  const [r, g, bRgb] = oklabToLinearRgb(newLabL, newLabA, newLabB);

  return {
    r,
    g,
    b: bRgb,
    alpha: color.alpha,
  };
}
