import { ColorError, InternalColor, InterpolationColorSpace } from '../core/types';
import { assertOptions } from '../utils/options';
import { assertInterpolationColorSpace, interpolateColors } from '../utils/interpolateColors';

/**
 * Options for scale generation
 */
export interface ScaleOptions {
  /** Number of steps in the scale (default: 5) */
  steps?: number;
  /** Color space for interpolation (default: 'oklab') */
  space?: InterpolationColorSpace;
}

/**
 * Generate evenly-spaced colors between two colors.
 * Creates a scale with n steps, interpolated in the specified color space.
 *
 * @param from - Starting color
 * @param to - Ending color
 * @param options - Scale options
 * @returns Array of interpolated colors (includes both endpoints)
 */
export function scale(
  from: InternalColor,
  to: InternalColor,
  options: ScaleOptions = {}
): InternalColor[] {
  if (typeof options === 'number') {
    throw new ColorError(`scale() takes an options object: use { steps: ${options} }`);
  }
  assertOptions('scale', options, ['steps', 'space']);
  const steps = options.steps ?? 5;
  const space = options.space ?? 'oklab';

  assertInterpolationColorSpace(space);

  if (typeof steps !== 'number' || !Number.isInteger(steps) || steps < 2) {
    throw new ColorError(`scale steps must be an integer of at least 2, got ${String(steps)}`);
  }

  const result: InternalColor[] = [];

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    result.push(interpolateColors(from, to, t, space));
  }

  return result;
}
