import { InternalColor } from '../core/types';
import { NAMED_COLOR_KEYS, NAMED_COLORS } from '../core/constants';
import { srgbToLinearRgb } from '../spaces/srgb';
import { deltaEOK } from './deltaEOK';

export interface NearestNamedResult {
  name: string;
  color: InternalColor;
  distance: number;
}

/**
 * Finds the nearest CSS named color.
 * Uses OKLab-based distance by default for perceptual uniformity.
 * Alpha is intentionally ignored by the default distance calculation; named
 * color matching describes color channels rather than opacity.
 *
 * @param target - The target color to match
 * @param distanceFn - Optional custom distance function (default: deltaEOK)
 * @returns The nearest named color result with name, color, and distance
 */
export function nearestNamed(
  target: InternalColor,
  distanceFn: (c1: InternalColor, c2: InternalColor) => number = deltaEOK
): NearestNamedResult {
  let minDistance = Infinity;
  let nearestName = '';
  let nearestColor: InternalColor | null = null;

  for (const name of NAMED_COLOR_KEYS) {
    const [r, g, b] = NAMED_COLORS[name];

    // Convert sRGB (0-255) to linear RGB (0-1)
    const [lr, lg, lb] = srgbToLinearRgb(r / 255, g / 255, b / 255);

    const namedColor: InternalColor = {
      r: lr,
      g: lg,
      b: lb,
      alpha: name === 'transparent' ? 0 : 1,
    };

    const distance = distanceFn(target, namedColor);

    if (distance < minDistance) {
      minDistance = distance;
      nearestName = name;
      nearestColor = namedColor;
    }
  }

  return {
    name: nearestName,
    color: nearestColor!,
    distance: minDistance,
  };
}
