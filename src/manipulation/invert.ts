import { InternalColor } from '../core/types';
import { linearToSrgb, srgbToLinear } from '../spaces/srgb';

/**
 * Invert a color
 * @param color The color to invert
 * @returns New inverted color
 */
export function invert(color: InternalColor): InternalColor {
  const rGamma = linearToSrgb(color.r);
  const gGamma = linearToSrgb(color.g);
  const bGamma = linearToSrgb(color.b);

  const rInverted = 1 - rGamma;
  const gInverted = 1 - gGamma;
  const bInverted = 1 - bGamma;

  const r = srgbToLinear(rInverted);
  const g = srgbToLinear(gInverted);
  const b = srgbToLinear(bInverted);

  return {
    r,
    g,
    b,
    alpha: color.alpha, // Alpha unchanged
  };
}
