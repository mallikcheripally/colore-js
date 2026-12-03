import { InternalColor } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { assertPercentAmount } from '../utils/options';

/**
 * Desaturate a color by a percentage amount
 * @param color The color to desaturate
 * @param amount Amount to desaturate (0-100)
 * @returns New desaturated color
 */
export function desaturate(color: InternalColor, amount: number): InternalColor {
  assertPercentAmount('desaturate', amount);

  const [l, a, b] = linearRgbToOklab(color.r, color.g, color.b);

  const [L, c, h] = oklabToOklch(l, a, b);

  const newC = Math.max(0, c - c * (amount / 100));

  const [newLabL, newLabA, newLabB] = oklchToOklab(L, newC, h);

  const [r, g, bRgb] = oklabToLinearRgb(newLabL, newLabA, newLabB);

  return {
    r,
    g,
    b: bRgb,
    alpha: color.alpha,
  };
}
