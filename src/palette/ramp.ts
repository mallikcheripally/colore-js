/**
 * `palette()` and `generateSystem()` share the 50–950 lightness curve.
 * At each step, keep the input’s proportion of available sRGB chroma,
 * capped at the input’s chroma. This preserves the ramp hue without
 * clipping. An optional anchor replaces the step closest to its lightness.
 */

import { ColorError, type InternalColor } from '../core/types';
import { clamp } from '../utils/math';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { maxChromaInGamut } from '../spaces/gamut';

/** Standard shade names, lightest first. */
export const RAMP_SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

/** OKLCH lightness of each standard shade. */
export const RAMP_LIGHTNESS: Readonly<Record<number, number>> = Object.freeze({
  50: 0.97,
  100: 0.93,
  200: 0.87,
  300: 0.78,
  400: 0.68,
  500: 0.55,
  600: 0.47,
  700: 0.37,
  800: 0.27,
  900: 0.21,
  950: 0.13,
});

const CURVE = RAMP_SHADES.map(shade => RAMP_LIGHTNESS[shade]);
const MAX_STEPS = 101;

/** Lightness at which an anchor-less ramp's `chroma` is measured. */
const REFERENCE_LIGHTNESS = 0.55;

/**
 * Share of the in-gamut chroma limit that `chroma` uses at `lightness` and
 * `hue`, capped at 1. Achromatic and near-black/white references give 0.
 */
export function relativeChroma(chroma: number, lightness: number, hue: number): number {
  if (!(chroma > 0)) return 0;
  const limit = maxChromaInGamut(lightness, hue, 'srgb');
  return limit > 1e-6 ? Math.min(1, chroma / limit) : 0;
}

/** Sample the standard curve at `steps` evenly spaced positions, lightest first. */
export function rampLightness(steps: number): number[] {
  if (!Number.isInteger(steps) || steps < 2 || steps > MAX_STEPS) {
    throw new ColorError(`palette steps must be an integer from 2 to ${MAX_STEPS}, got ${String(steps)}`);
  }
  if (steps === CURVE.length) return [...CURVE];
  const out: number[] = [];
  for (let i = 0; i < steps; i++) {
    const position = (i / (steps - 1)) * (CURVE.length - 1);
    const low = Math.floor(position);
    const high = Math.min(CURVE.length - 1, low + 1);
    const t = position - low;
    out.push(CURVE[low] + (CURVE[high] - CURVE[low]) * t);
  }
  return out;
}

export interface RampOptions {
  /** Ramp hue in OKLCH degrees. */
  hue: number;
  /**
   * Ramp chroma, measured at the anchor's lightness (or 0.55 without one).
   * Every step keeps the same share of its own in-gamut chroma limit.
   */
  chroma: number;
  /** Number of steps. Default 11 (the 50–950 scale). */
  steps?: number;
  /** Color to place exactly at its nearest step. */
  anchor?: InternalColor;
  /** Alpha for generated steps. Default 1. */
  alpha?: number;
}

export interface Ramp {
  colors: InternalColor[];
  /** Index of the anchored step, or -1 without an anchor. */
  anchorIndex: number;
}

/** Index of the step whose lightness is closest to `lightness`. */
function nearestStep(lightnesses: number[], lightness: number): number {
  let best = 0;
  for (let i = 1; i < lightnesses.length; i++) {
    if (Math.abs(lightnesses[i] - lightness) < Math.abs(lightnesses[best] - lightness)) best = i;
  }
  return best;
}

export function buildRamp(options: RampOptions): Ramp {
  const lightnesses = rampLightness(options.steps ?? CURVE.length);
  const alpha = options.alpha ?? 1;
  const anchor = options.anchor;
  const anchorL = anchor ? linearRgbToOklab(anchor.r, anchor.g, anchor.b)[0] : REFERENCE_LIGHTNESS;
  const share = relativeChroma(options.chroma, anchorL, options.hue);
  const colors = lightnesses.map(lightness => {
    const chroma = Math.min(options.chroma, share * maxChromaInGamut(lightness, options.hue, 'srgb'));
    const [l, a, b] = oklchToOklab(lightness, chroma, options.hue);
    const [r, g, bl] = oklabToLinearRgb(l, a, b);
    // maxChromaInGamut returns the last in-gamut chroma of its search, so the
    // step is inside sRGB; the clamp only removes float noise at the edge.
    return { r: clamp(r, 0, 1), g: clamp(g, 0, 1), b: clamp(bl, 0, 1), alpha };
  });

  if (!anchor) return { colors, anchorIndex: -1 };
  const anchorIndex = nearestStep(lightnesses, anchorL);
  colors[anchorIndex] = { ...anchor };
  return { colors, anchorIndex };
}

/** OKLCH hue and chroma of a color, for building a ramp around it. */
export function hueAndChroma(color: InternalColor): { hue: number; chroma: number } {
  const [l, a, b] = linearRgbToOklab(color.r, color.g, color.b);
  const [, chroma, hue] = oklabToOklch(l, a, b);
  return { hue, chroma };
}
