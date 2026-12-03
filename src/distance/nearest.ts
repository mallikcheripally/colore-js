import { InternalColor } from '../core/types';
import { deltaEOK } from './deltaEOK';

export interface NearestResult {
  color: InternalColor;
  distance: number;
  /** The index of the nearest color in the original list */
  index: number;
}

/**
 * Finds the nearest color from a list of colors.
 * Uses OKLab-based distance by default for perceptual uniformity.
 *
 * @param target - The target color to match
 * @param colors - List of colors to search through
 * @param distanceFn - Optional custom distance function (default: deltaEOK)
 * @returns The nearest color result with distance and index
 * @throws Error if colors array is empty
 */
export function nearest(
  target: InternalColor,
  colors: InternalColor[],
  distanceFn: (c1: InternalColor, c2: InternalColor) => number = deltaEOK
): NearestResult {
  if (colors.length === 0) {
    throw new Error('Cannot find nearest color from an empty list');
  }

  let minDistance = Infinity;
  let nearestIndex = 0;

  for (let i = 0; i < colors.length; i++) {
    const distance = distanceFn(target, colors[i]);
    if (distance < minDistance) {
      minDistance = distance;
      nearestIndex = i;
    }
  }

  return {
    color: colors[nearestIndex],
    distance: minDistance,
    index: nearestIndex,
  };
}
