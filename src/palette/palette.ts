import { assertOptions } from '../utils/options';
import { type InternalColor } from '../core/types';
import { buildRamp, hueAndChroma } from './ramp';

export interface PaletteOptions {
  /**
   * Number of shades, lightest first. Default 11, the 50–950 scale used by
   * `generateSystem`; other counts sample the same lightness curve.
   */
  steps?: number;
}

/**
 * Generate a light-to-dark ramp around `base`.
 *
 * Uses the same lightness curve and relative chroma as `generateSystem` role
 * scales. `base` itself sits exactly at the step closest to its lightness;
 * every other step keeps its exact hue and is built inside sRGB.
 */
export function generatePalette(base: InternalColor, options: PaletteOptions = {}): InternalColor[] {
  assertOptions('palette', options, ['steps']);
  const { hue, chroma } = hueAndChroma(base);
  return buildRamp({ hue, chroma, steps: options.steps, anchor: base, alpha: base.alpha }).colors;
}
