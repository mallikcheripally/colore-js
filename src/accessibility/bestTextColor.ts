import { ColorError, InternalColor } from '../core/types';
import { contrastApca } from './contrastApca';

/**
 * Determine the best text color from candidates for a given background
 * Uses APCA contrast (absolute value of Lc) for comparison
 * @param bg Background color
 * @param candidates Array of candidate text colors (default: black and white)
 * @returns The candidate color with highest contrast
 */
export function bestTextColor(
  bg: InternalColor,
  candidates?: InternalColor[]
): InternalColor {
  const defaultCandidates: InternalColor[] = [
    { r: 0, g: 0, b: 0, alpha: 1 }, // Black
    { r: 1, g: 1, b: 1, alpha: 1 }, // White
  ];

  const colorsToTest = candidates || defaultCandidates;

  if (colorsToTest.length === 0) {
    throw new ColorError('At least one candidate color is required');
  }

  let bestColor = colorsToTest[0];
  let bestContrast = 0;

  for (const candidate of colorsToTest) {
    const contrast = Math.abs(contrastApca(candidate, bg));

    if (contrast > bestContrast) {
      bestContrast = contrast;
      bestColor = candidate;
    }
  }

  return bestColor;
}
