export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function round(value: number, precision: number): number {
  const multiplier = Math.pow(10, precision);
  return Math.round(value * multiplier) / multiplier;
}

/** Interpolate with `t = 0` at `a` and `t = 1` at `b`. */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Modulo with a nonnegative result for a positive modulus. */
export function modulo(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Normalizes a hue value to the 0-360 range.
 * @param hue - Hue value in degrees
 * @returns Normalized hue (0-360)
 */
export function normalizeHue(hue: number): number {
  return modulo(hue, 360);
}

/**
 * Hue interpolation method as defined by CSS Color Level 4 Section 12.4
 */
export type HueInterpolation = 'shorter' | 'longer' | 'increasing' | 'decreasing';

/**
 * Interpolates between two hue values using the shortest path around the color wheel.
 * @param h1 - Start hue in degrees
 * @param h2 - End hue in degrees
 * @param t - Interpolation factor (0-1)
 * @returns The interpolated hue
 */
export function interpolateHue(h1: number, h2: number, t: number): number {
  return interpolateHueWithMethod(h1, h2, t, 'shorter');
}

/**
 * Interpolates between two hue values using a specified method.
 * Implements CSS Color Level 4 Section 12.4 hue interpolation.
 * @param h1 - Start hue in degrees
 * @param h2 - End hue in degrees
 * @param t - Interpolation factor (0-1)
 * @param method - Hue interpolation method
 * @returns The interpolated hue
 */
/**
 * Hermite smoothstep interpolation.
 * Returns 0 when x <= edge0, 1 when x >= edge1, smooth curve between.
 */
export function smoothstep(x: number, edge0: number, edge1: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function interpolateHueWithMethod(
  h1: number,
  h2: number,
  t: number,
  method: HueInterpolation = 'shorter'
): number {
  h1 = normalizeHue(h1);
  h2 = normalizeHue(h2);

  let diff = h2 - h1;

  switch (method) {
    case 'shorter':
      if (diff > 180) {
        diff -= 360;
      } else if (diff < -180) {
        diff += 360;
      }
      break;

    case 'longer':
      if (diff > 0 && diff < 180) {
        diff -= 360;
      } else if (diff > -180 && diff <= 0) {
        diff += 360;
      }
      break;

    case 'increasing':
      if (diff < 0) {
        diff += 360;
      }
      break;

    case 'decreasing':
      if (diff > 0) {
        diff -= 360;
      }
      break;
  }

  return normalizeHue(h1 + diff * t);
}
