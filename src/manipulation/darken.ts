import { InternalColor } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { clamp } from '../utils/math';
import { assertPercentAmount } from '../utils/options';

/**
 * Darken a color by a percentage amount
 * @param color The color to darken
 * @param amount Amount to darken (0-100)
 * @returns New darkened color
 */
export function darken(color: InternalColor, amount: number): InternalColor {
  assertPercentAmount('darken', amount);

  // Return exact black at the endpoint. Keeping chroma at L=0 needs clipping.
  if (amount === 0) return { ...color };
  if (amount === 100) return { r: 0, g: 0, b: 0, alpha: color.alpha };

  const [l, a, b] = linearRgbToOklab(color.r, color.g, color.b);

  const [L, c, h] = oklabToOklch(l, a, b);

  const newL = clamp(L - L * (amount / 100), 0, 1);

  const [newLabL, newLabA, newLabB] = oklchToOklab(newL, c, h);

  const [r, g, bRgb] = oklabToLinearRgb(newLabL, newLabA, newLabB);

  return {
    r,
    g,
    b: bRgb,
    alpha: color.alpha,
  };
}
