import { ColorError, InternalColor, InterpolationColorSpace } from '../core/types';
import { assertUnitRatio } from '../utils/options';
import { assertInterpolationColorSpace, interpolateColors } from '../utils/interpolateColors';

/**
 * Interpolate between multiple colors at a specific position.
 * The position (t) is mapped across all color segments.
 *
 * @param colors - Array of colors to interpolate between (minimum 2)
 * @param t - Position (0-1), where 0 = first color, 1 = last color
 * @param space - Color space for interpolation (default: 'oklab')
 * @returns Interpolated color at position t
 */
/** Guard for the public wrappers, which map over `colors` before calling in. */
export function assertColorList(colors: unknown): asserts colors is unknown[] {
  if (!Array.isArray(colors)) {
    throw new ColorError('interpolate takes an array of colors and a position: interpolate([a, b], 0.5)');
  }
}

export function interpolate(
  colors: InternalColor[],
  t: number,
  space: InterpolationColorSpace = 'oklab'
): InternalColor {
  assertInterpolationColorSpace(space);
  if (colors.length < 2) {
    throw new ColorError('interpolate requires at least 2 colors');
  }
  assertUnitRatio('interpolate position', t);

  if (t === 0) return colors[0];
  if (t === 1) return colors[colors.length - 1];

  const segments = colors.length - 1;
  const segmentSize = 1 / segments;
  const segmentIndex = Math.floor(t / segmentSize);

  const actualSegmentIndex = Math.min(segmentIndex, segments - 1);

  const segmentT = (t - actualSegmentIndex * segmentSize) / segmentSize;

  const color1 = colors[actualSegmentIndex];
  const color2 = colors[actualSegmentIndex + 1];

  return interpolateColors(color1, color2, segmentT, space);
}
