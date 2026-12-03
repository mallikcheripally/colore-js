import { InternalColor } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { clamp } from '../utils/math';
import { assertPercentAmount } from '../utils/options';

/**
 * Lighten a color by a percentage amount
 * @param color The color to lighten
 * @param amount Amount to lighten (0-100)
 * @returns New lightened color
 */
export function lighten(color: InternalColor, amount: number): InternalColor {
  assertPercentAmount('lighten', amount);

  // Return exact white at the endpoint. Keeping chroma at L=1 needs clipping.
  if (amount === 0) return { ...color };
  if (amount === 100) return { r: 1, g: 1, b: 1, alpha: color.alpha };

  const [l, a, b] = linearRgbToOklab(color.r, color.g, color.b);

  const [L, c, h] = oklabToOklch(l, a, b);

  const newL = clamp(L + (1 - L) * (amount / 100), 0, 1);

  const [newLabL, newLabA, newLabB] = oklchToOklab(newL, c, h);

  const [r, g, bRgb] = oklabToLinearRgb(newLabL, newLabA, newLabB);

  return {
    r,
    g,
    b: bRgb,
    alpha: color.alpha,
  };
}
