import { InternalColor, ColorError } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { normalizeHue } from '../utils/math';

/**
 * Adjust the hue of a color by a number of degrees
 * @param color The color to adjust
 * @param degrees Degrees to rotate the hue (can be negative)
 * @returns New color with adjusted hue
 */
export function adjustHue(color: InternalColor, degrees: number): InternalColor {
  if (!Number.isFinite(degrees)) {
    throw new ColorError(`Hue adjustment must be finite, got ${degrees}`);
  }
  const [l, a, b] = linearRgbToOklab(color.r, color.g, color.b);

  const [L, c, h] = oklabToOklch(l, a, b);

  const newH = normalizeHue(h + degrees);

  const [newLabL, newLabA, newLabB] = oklchToOklab(L, c, newH);

  const [r, g, bRgb] = oklabToLinearRgb(newLabL, newLabA, newLabB);

  return {
    r,
    g,
    b: bRgb,
    alpha: color.alpha,
  };
}
