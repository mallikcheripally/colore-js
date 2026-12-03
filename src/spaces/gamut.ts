/**
 * Gamut checking and mapping utilities
 * Implements the CSS Color 4 gamut mapping algorithm
 */

import { ColorError, type InternalColor } from '../core/types';
import { clamp } from '../utils/math';
import { linearRgbToOklab, oklabToLinearRgb } from './oklab';
import { oklabToOklch, oklchToOklab } from './oklch';
import { linearRgbToLinearP3, linearP3ToLinearRgb } from './p3';

/**
 * Epsilon tolerance for gamut checking (per CSS Color 4 spec)
 */
const EPSILON = 0.000075;

/** Just-noticeable difference (deltaEOK) used by CSS Color 4 gamut mapping. */
const JND = 0.02;

/** Chroma search resolution, per CSS Color 4. */
const SEARCH_EPSILON = 0.0001;

const MAX_SEARCH_CHROMA = 0.5;
const MAX_SEARCH_ITERATIONS = 64;

function assertGamutSpace(space: unknown): asserts space is 'srgb' | 'p3' {
  if (space !== 'srgb' && space !== 'p3') {
    throw new ColorError(`Unknown gamut space: ${String(space)}`);
  }
}

/**
 * Check if linear RGB values are within sRGB gamut
 * @param r Linear red (0-1)
 * @param g Linear green (0-1)
 * @param b Linear blue (0-1)
 * @param epsilon Tolerance for considering a value in gamut (default: 0.000075)
 * @returns True if the color is within sRGB gamut
 */
export function isInSrgbGamut(
  r: number,
  g: number,
  b: number,
  epsilon: number = EPSILON
): boolean {
  return (
    r >= -epsilon &&
    r <= 1 + epsilon &&
    g >= -epsilon &&
    g <= 1 + epsilon &&
    b >= -epsilon &&
    b <= 1 + epsilon
  );
}

/**
 * Check if linear RGB values are within Display P3 gamut
 * @param r Linear red (0-1, sRGB space)
 * @param g Linear green (0-1, sRGB space)
 * @param b Linear blue (0-1, sRGB space)
 * @param epsilon Tolerance for considering a value in gamut
 * @returns True if the color is within P3 gamut
 */
export function isInP3Gamut(
  r: number,
  g: number,
  b: number,
  epsilon: number = EPSILON
): boolean {
  const [p3r, p3g, p3b] = linearRgbToLinearP3(r, g, b);

  return (
    p3r >= -epsilon &&
    p3r <= 1 + epsilon &&
    p3g >= -epsilon &&
    p3g <= 1 + epsilon &&
    p3b >= -epsilon &&
    p3b <= 1 + epsilon
  );
}

/**
 * Check if a color is within a specific gamut
 * @param color Internal color representation
 * @param space Color space to check ('srgb' or 'p3')
 * @returns True if the color is within the specified gamut
 */
export function isInGamut(
  color: InternalColor,
  space: 'srgb' | 'p3' = 'srgb'
): boolean {
  assertGamutSpace(space);
  const { r, g, b } = color;

  if (space === 'srgb') {
    return isInSrgbGamut(r, g, b);
  }

  return isInP3Gamut(r, g, b);
}

/**
 * Clamp linear RGB values to [0, 1] range
 * @param r Linear red
 * @param g Linear green
 * @param b Linear blue
 * @returns Clamped [r, g, b]
 */
function clampRgb(r: number, g: number, b: number): [number, number, number] {
  return [clamp(r, 0, 1), clamp(g, 0, 1), clamp(b, 0, 1)];
}

/**
 * Clamp a color to gamut (naive approach - not perceptually accurate)
 * @param color Internal color representation
 * @returns New color with clamped RGB values
 */
export function clampToGamut(color: InternalColor): InternalColor {
  const [r, g, b] = clampRgb(color.r, color.g, color.b);
  return { r, g, b, alpha: color.alpha };
}

function clampToP3Gamut(color: InternalColor): InternalColor {
  const [p3r, p3g, p3b] = linearRgbToLinearP3(color.r, color.g, color.b);
  const [r, g, b] = linearP3ToLinearRgb(
    clamp(p3r, 0, 1),
    clamp(p3g, 0, 1),
    clamp(p3b, 0, 1)
  );
  return { r, g, b, alpha: color.alpha };
}

function gamutEndpoint(lightness: number, alpha: number): InternalColor {
  const channel = Number.isFinite(lightness) && lightness >= 0.5 ? 1 : 0;
  return { r: channel, g: channel, b: channel, alpha };
}

/**
 * Enforce the public postcondition of gamut mapping: the perceptual result
 * when it is finite and inside, otherwise a target-space clip, otherwise the
 * nearest endpoint.
 */
function finalizeMappedColor(
  candidate: InternalColor,
  source: InternalColor,
  space: 'srgb' | 'p3',
  lightness: number
): InternalColor {
  const withSourceAlpha = { ...candidate, alpha: source.alpha };
  const finite = [withSourceAlpha.r, withSourceAlpha.g, withSourceAlpha.b].every(Number.isFinite);

  if (finite && isInGamut(withSourceAlpha, space)) {
    return withSourceAlpha;
  }

  if (finite) {
    const clamped = space === 'srgb'
      ? clampToGamut(withSourceAlpha)
      : clampToP3Gamut(withSourceAlpha);
    if (isInGamut(clamped, space)) {
      return clamped;
    }
  }

  return gamutEndpoint(lightness, source.alpha);
}

/** Euclidean distance in OKLab (deltaEOK) between two linear-sRGB triplets. */
function deltaEOK(a: InternalColor, b: InternalColor): number {
  const [L1, a1, b1] = linearRgbToOklab(a.r, a.g, a.b);
  const [L2, a2, b2] = linearRgbToOklab(b.r, b.g, b.b);
  return Math.hypot(L1 - L2, a1 - a2, b1 - b2);
}

/**
 * CSS Color 4 gamut mapping (https://www.w3.org/TR/css-color-4/#binsearch):
 * binary-search OKLCH chroma at fixed lightness and hue, and stop as soon as
 * clipping the candidate lands within one JND (deltaEOK 0.02) of it. The
 * result keeps more chroma than pure chroma reduction, and matches what
 * browsers are specified to do with out-of-gamut CSS colors.
 *
 * @param color Internal color representation
 * @param space Gamut to map to ('srgb' or 'p3')
 * @returns A color inside the gamut (the input itself when already inside)
 */
export function mapToGamut(
  color: InternalColor,
  space: 'srgb' | 'p3' = 'srgb'
): InternalColor {
  assertGamutSpace(space);
  const inGamut = space === 'srgb' ? isInSrgbGamut : isInP3Gamut;
  const clip = space === 'srgb' ? clampToGamut : clampToP3Gamut;

  if (inGamut(color.r, color.g, color.b)) {
    return color;
  }

  const [okL, okA, okB] = linearRgbToOklab(color.r, color.g, color.b);
  const [L, C, H] = oklabToOklch(okL, okA, okB);

  if (![L, C, H].every(Number.isFinite)) return gamutEndpoint(0, color.alpha);
  // Internal colors are linear sRGB, so oklch(1 …) comes back as 0.9999999…;
  // the tolerance keeps the spec's "L ≥ 100% → white" rule reachable.
  if (L >= 1 - 1e-6) return gamutEndpoint(1, color.alpha);
  if (L <= 1e-6) return gamutEndpoint(0, color.alpha);

  let clipped = clip(color);
  if (deltaEOK(clipped, color) < JND) {
    return finalizeMappedColor(clipped, color, space, L);
  }

  let min = 0;
  // No sRGB or Display P3 color needs more chroma than this; the cap keeps
  // adversarial but finite inputs to a bounded search.
  let max = Math.min(C, MAX_SEARCH_CHROMA);
  let minInGamut = true;

  for (let i = 0; max - min > SEARCH_EPSILON && i < MAX_SEARCH_ITERATIONS; i++) {
    const chroma = (min + max) / 2;
    const [cL, cA, cB] = oklchToOklab(L, chroma, H);
    const [r, g, b] = oklabToLinearRgb(cL, cA, cB);
    const current = { r, g, b, alpha: color.alpha };

    if (minInGamut && inGamut(r, g, b, 0)) {
      min = chroma;
      continue;
    }

    clipped = clip(current);
    const E = deltaEOK(clipped, current);
    if (E < JND) {
      if (JND - E < SEARCH_EPSILON) break;
      minInGamut = false;
      min = chroma;
    } else {
      max = chroma;
    }
  }

  return finalizeMappedColor(clipped, color, space, L);
}

/**
 * Find the maximum OKLCH chroma for a given lightness and hue that stays in gamut.
 * Binary search with configurable precision.
 *
 * @param l OKLCH lightness (0-1)
 * @param h OKLCH hue (degrees)
 * @param gamut Target gamut ('srgb' or 'p3')
 * @param maxChroma Upper bound for search (default: 0.5)
 * @param iterations Number of binary search steps (default: 20)
 * @returns Maximum chroma that stays in gamut
 */
export function maxChromaInGamut(
  l: number,
  h: number,
  gamut: 'srgb' | 'p3' = 'srgb',
  maxChroma: number = 0.5,
  iterations: number = 20
): number {
  assertGamutSpace(gamut);
  const check = gamut === 'p3' ? isInP3Gamut : isInSrgbGamut;
  let low = 0;
  let high = maxChroma;

  for (let i = 0; i < iterations; i++) {
    const mid = (low + high) / 2;
    const [oL, oa, ob] = oklchToOklab(l, mid, h);
    const [r, g, b] = oklabToLinearRgb(oL, oa, ob);

    if (check(r, g, b)) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return low;
}
