/**
 * sRGB gamma encoding and decoding (transfer function)
 * Converts between linear RGB and gamma-encoded sRGB.
 *
 * The sign-reflected form is used for extended-range channels so negative
 * values produced by wide-gamut conversions remain reversible.
 */

import { SRGB_TO_LINEAR, LINEAR_TO_SRGB } from '../core/constants';

/**
 * Convert a single linear RGB component to gamma-encoded sRGB
 * @param value Linear RGB value (0-1)
 * @returns Gamma-encoded sRGB value (0-1)
 */
export function linearToSrgb(value: number): number {
  const magnitude = Math.abs(value);

  if (magnitude <= LINEAR_TO_SRGB.THRESHOLD) {
    return LINEAR_TO_SRGB.SCALE * value;
  }

  const encoded =
    LINEAR_TO_SRGB.MULTIPLIER * Math.pow(magnitude, LINEAR_TO_SRGB.GAMMA) -
    LINEAR_TO_SRGB.OFFSET;
  return value < 0 ? -encoded : encoded;
}

/**
 * Convert a single gamma-encoded sRGB component to linear RGB
 * @param value Gamma-encoded sRGB value (0-1)
 * @returns Linear RGB value (0-1)
 */
export function srgbToLinear(value: number): number {
  const magnitude = Math.abs(value);

  if (magnitude <= SRGB_TO_LINEAR.THRESHOLD) {
    return value * SRGB_TO_LINEAR.SCALE;
  }

  const linear = Math.pow(
    (magnitude + SRGB_TO_LINEAR.OFFSET) / SRGB_TO_LINEAR.DIVISOR,
    SRGB_TO_LINEAR.GAMMA
  );
  return value < 0 ? -linear : linear;
}

/**
 * Convert linear RGB to gamma-encoded sRGB
 * @param r Linear red (0-1)
 * @param g Linear green (0-1)
 * @param b Linear blue (0-1)
 * @returns Gamma-encoded sRGB [r, g, b] (0-1)
 */
export function linearRgbToSrgb(r: number, g: number, b: number): [number, number, number] {
  return [linearToSrgb(r), linearToSrgb(g), linearToSrgb(b)];
}

/**
 * Convert gamma-encoded sRGB to linear RGB
 * @param r Gamma-encoded red (0-1)
 * @param g Gamma-encoded green (0-1)
 * @param b Gamma-encoded blue (0-1)
 * @returns Linear RGB [r, g, b] (0-1)
 */
export function srgbToLinearRgb(r: number, g: number, b: number): [number, number, number] {
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
}
