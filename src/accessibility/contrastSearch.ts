/**
 * Minimal-change contrast search used by `ensureContrast()`, audit suggestions
 * and the shadcn exporter. Moves OKLCH lightness only as far as a numeric
 * target requires, under an explicit hue/chroma preservation rule.
 */

import { InternalColor, ColorError } from '../core/types';
import {
  contrastApca,
  contrastApcaLcPrepared,
  prepareApcaBackground,
} from './contrastApca';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { isInSrgbGamut } from '../spaces/gamut';
import { linearToSrgb, srgbToLinear } from '../spaces/srgb';
import { toHex } from '../output/serializers';
import { parse } from '../parse/parser';
import { clamp, normalizeHue } from '../utils/math';
import { prepareForContrast } from '../utils/composite';
import { relativeLuminance } from './luminance';

export type ContrastPreserve = 'hue' | 'chroma' | 'both';
export type ContrastDirection = 'darken' | 'lighten' | 'auto';

/** Options for the internal explicit-threshold search. */
export interface ContrastSearchOptions {
  algorithm: 'wcag2' | 'apca';
  /** WCAG ratio (e.g. 4.5) or absolute APCA Lc (e.g. 60). */
  target: number;
  preserve?: ContrastPreserve;
  direction?: ContrastDirection;
}

interface ResolvedOptions {
  algorithm: 'wcag2' | 'apca';
  preserve: ContrastPreserve;
  direction: ContrastDirection;
  /** Required WCAG 2.x ratio for this search. */
  ratio: number;
  /** Required absolute APCA Lc for this search. */
  apca: number;
}
type Direction = 'darken' | 'lighten';

const GAMUT_COARSE_SAMPLES = 8;
const LIGHTNESS_ITERATIONS = 20;
const CHROMA_ITERATIONS = 14;
const HUE_STEP = 24;
const HUE_ITERATIONS = 6;
const MAX_CANDIDATES = 20_000;
const CHROMA_SERIALIZATION_TOLERANCE = 0.004;
const BASE_HUE_SERIALIZATION_TOLERANCE = 2;
const POWERLESS_HUE_CHROMA = 0.01;

function meetsContrast(
  color: InternalColor,
  background: InternalColor,
  options: ResolvedOptions
): boolean {
  if (options.algorithm === 'wcag2') {
    const bothOpaque = color.alpha >= 1 && background.alpha >= 1;
    const prepared = bothOpaque ? null : prepareForContrast(color, background);
    const foregroundLuminance = relativeLuminance(prepared?.fg ?? color);
    const backgroundLuminance = relativeLuminance(prepared?.bg ?? background);
    const lighter = Math.max(foregroundLuminance, backgroundLuminance);
    const darker = Math.min(foregroundLuminance, backgroundLuminance);
    return (lighter + 0.05) / (darker + 0.05) >= options.ratio;
  }
  return Math.abs(contrastApca(color, background)) >= options.apca;
}

/** Numerically reproduce the exact 8-bit boundary emitted by toHex(). */
function quantizeChannelForPublicHex(channel: number): number {
  return srgbToLinear(Math.round(clamp(linearToSrgb(channel), 0, 1) * 255) / 255);
}

function quantizeForPublicHex(color: InternalColor): InternalColor {
  return {
    r: quantizeChannelForPublicHex(color.r),
    g: quantizeChannelForPublicHex(color.g),
    b: quantizeChannelForPublicHex(color.b),
    alpha: color.alpha < 1 ? Math.round(clamp(color.alpha, 0, 1) * 255) / 255 : 1,
  };
}

function determineDirection(colorL: number, bgL: number): Direction {
  if (colorL > 0.99) return 'darken';
  if (colorL < 0.01) return 'lighten';
  return colorL < bgL ? 'darken' : 'lighten';
}

function angularDistance(a: number, b: number): number {
  const delta = Math.abs(normalizeHue(a) - normalizeHue(b));
  return Math.min(delta, 360 - delta);
}

/**
 * Hue uncertainty grows as an OKLab vector approaches the origin. The second
 * term bounds the angular effect of an 8-bit channel step without pretending
 * that near-neutral hue is stable.
 */
function hueSerializationTolerance(chroma: number): number {
  return Math.max(BASE_HUE_SERIALIZATION_TOLERANCE, 0.12 / chroma);
}

function deltaEFromSource(
  lightness: number,
  chroma: number,
  hue: number,
  sourceLab: readonly [number, number, number]
): number {
  const [l, a, b] = oklchToOklab(lightness, chroma, hue);
  return Math.hypot(l - sourceLab[0], a - sourceLab[1], b - sourceLab[2]);
}

function passesWcagBoundary(
  foreground: InternalColor,
  preparedBackground: InternalColor,
  backgroundLuminance: number,
  lighterBoundary: number,
  darkerBoundary: number
): boolean {
  const foregroundLuminance = foreground.alpha >= 1
    ? relativeLuminance(foreground)
    : relativeLuminance(prepareForContrast(foreground, preparedBackground).fg);
  return foregroundLuminance >= backgroundLuminance
    ? foregroundLuminance >= lighterBoundary
    : foregroundLuminance <= darkerBoundary;
}

/**
 * The search context counts all raw candidates and caches hue vectors within
 * one call. Nothing persists between calls.
 */
function createSearchContext(
  alpha: number,
  background: InternalColor,
  options: ResolvedOptions
) {
  let candidates = 0;
  let cachedHue = Number.NaN;
  let cachedCos = 1;
  let cachedSin = 0;
  const preparedBackground = background.alpha >= 1
    ? background
    : prepareForContrast({ r: 0, g: 0, b: 0, alpha: 1 }, background).bg;
  const backgroundLuminance = relativeLuminance(preparedBackground);
  const requiredRatio = options.ratio;
  const requiredApca = options.apca;
  const preparedApca = options.algorithm === 'apca'
    ? prepareApcaBackground(background)
    : null;
  const lighterBoundary = requiredRatio * (backgroundLuminance + 0.05) - 0.05;
  const darkerBoundary = (backgroundLuminance + 0.05) / requiredRatio - 0.05;

  function raw(lightness: number, chroma: number, hue: number): InternalColor {
    const normalizedHue = normalizeHue(hue);
    if (++candidates > MAX_CANDIDATES) {
      throw new ColorError(
        `Contrast search exceeded its deterministic ${MAX_CANDIDATES}-candidate limit`
      );
    }
    if (normalizedHue !== cachedHue) {
      const radians = normalizedHue * Math.PI / 180;
      cachedHue = normalizedHue;
      cachedCos = Math.cos(radians);
      cachedSin = Math.sin(radians);
    }
    const [r, g, b] = oklabToLinearRgb(
      lightness,
      chroma * cachedCos,
      chroma * cachedSin
    );
    return { r, g, b, alpha };
  }

  function passesPublic(candidate: InternalColor): boolean {
    const publicCandidate = quantizeForPublicHex(candidate);
    if (options.algorithm === 'apca') {
      if (Math.abs(contrastApcaLcPrepared(publicCandidate, preparedApca!)) < requiredApca) {
        return false;
      }
      return publicCandidate.alpha === candidate.alpha ||
        Math.abs(contrastApcaLcPrepared(
          { ...publicCandidate, alpha: candidate.alpha },
          preparedApca!
        )) >= requiredApca;
    }

    // WCAG's threshold can be tested directly against the rendered foreground
    // luminance. This avoids constructing the full reporting object at every
    // inner-loop candidate.
    if (!passesWcagBoundary(
      publicCandidate, preparedBackground, backgroundLuminance,
      lighterBoundary, darkerBoundary
    )) return false;
    return publicCandidate.alpha === candidate.alpha ||
      passesWcagBoundary(
        { ...publicCandidate, alpha: candidate.alpha },
        preparedBackground, backgroundLuminance, lighterBoundary, darkerBoundary
      );
  }

  return { raw, passesPublic };
}

type SearchContext = ReturnType<typeof createSearchContext>;

/** Find the closest passing L while keeping C and H exactly fixed. */
function searchFixed(
  context: SearchContext,
  startL: number,
  chroma: number,
  hue: number,
  direction: Direction
): { color: InternalColor; lightness: number } | null {
  const endL = direction === 'darken' ? 0 : 1;

  // Fast path: contrast is monotonic while moving away from the background in
  // the requested direction. Locate that boundary first, then verify that the
  // exact fixed-C/H color is in gamut. Difficult gamut slices fall through to
  // the exhaustive bounded bracket below.
  const endpoint = context.raw(endL, chroma, hue);
  let contrastFailDistance = 0;
  let contrastPassDistance = 1;
  let contrastBest = endpoint;
  const endpointPasses = context.passesPublic(endpoint);
  if (endpointPasses) {
    for (let iteration = 0; iteration < 12; iteration++) {
      const midDistance = (contrastFailDistance + contrastPassDistance) / 2;
      const midL = startL + (endL - startL) * midDistance;
      const mid = context.raw(midL, chroma, hue);
      if (context.passesPublic(mid)) {
        contrastPassDistance = midDistance;
        contrastBest = mid;
      } else {
        contrastFailDistance = midDistance;
      }
    }
    if (isInSrgbGamut(contrastBest.r, contrastBest.g, contrastBest.b)) {
      return {
        color: contrastBest,
        lightness: startL + (endL - startL) * contrastPassDistance,
      };
    }
  } else {
    // An out-of-gamut endpoint is clipped at the public boundary, so its
    // contrast need not describe an in-gamut interior slice.
    contrastPassDistance = 0;
  }

  const gamutMargin = (candidate: InternalColor): number => Math.min(
    candidate.r, candidate.g, candidate.b,
    1 - candidate.r, 1 - candidate.g, 1 - candidate.b
  );
  let previousDistance = contrastPassDistance;
  let bestMargin = Number.NEGATIVE_INFINITY;
  let bestSample = 0;

  const refineEntry = (
    fromDistance: number,
    toDistance: number,
    samples: number
  ): { color: InternalColor; lightness: number } | null => {
    let previous = fromDistance;
    for (let sample = 0; sample <= samples; sample++) {
      const distance = fromDistance + (toDistance - fromDistance) * sample / samples;
      const lightness = startL + (endL - startL) * distance;
      const candidate = context.raw(lightness, chroma, hue);
      if (!isInSrgbGamut(candidate.r, candidate.g, candidate.b) ||
          !context.passesPublic(candidate)) {
        previous = distance;
        continue;
      }
      let fail = previous;
      let pass = distance;
      let best = candidate;
      for (let iteration = 0; iteration < 8; iteration++) {
        const midDistance = (fail + pass) / 2;
        const midL = startL + (endL - startL) * midDistance;
        const mid = context.raw(midL, chroma, hue);
        if (isInSrgbGamut(mid.r, mid.g, mid.b) && context.passesPublic(mid)) {
          pass = midDistance;
          best = mid;
        } else {
          fail = midDistance;
        }
      }
      return { color: best, lightness: startL + (endL - startL) * pass };
    }
    return null;
  };

  for (let sample = 0; sample <= GAMUT_COARSE_SAMPLES; sample++) {
    const distance = contrastPassDistance +
      (1 - contrastPassDistance) * sample / GAMUT_COARSE_SAMPLES;
    const lightness = startL + (endL - startL) * distance;
    const candidate = context.raw(lightness, chroma, hue);
    const margin = context.passesPublic(candidate)
      ? gamutMargin(candidate)
      : Number.NEGATIVE_INFINITY;
    if (margin > bestMargin) {
      bestMargin = margin;
      bestSample = sample;
    }
    if (isInSrgbGamut(candidate.r, candidate.g, candidate.b) &&
        context.passesPublic(candidate)) {
      return refineEntry(previousDistance, distance, 1);
    }
    previousDistance = distance;
  }

  // A high-chroma gamut slice can be narrower than the coarse spacing. Search
  // only around the best coarse margin rather than rescanning all lightnesses.
  const localLowIndex = Math.max(0, bestSample - 1);
  const localHighIndex = Math.min(GAMUT_COARSE_SAMPLES, bestSample + 1);
  const localLow = contrastPassDistance +
    (1 - contrastPassDistance) * localLowIndex / GAMUT_COARSE_SAMPLES;
  const localHigh = contrastPassDistance +
    (1 - contrastPassDistance) * localHighIndex / GAMUT_COARSE_SAMPLES;

  // Maximize the minimum channel margin inside the promising coarse bracket.
  // Fixed-C/H sRGB slices are smooth here; ternary refinement locates even a
  // narrow interior without a dense full-range scan.
  let left = localLow;
  let right = localHigh;
  for (let iteration = 0; iteration < 8; iteration++) {
    const first = left + (right - left) / 3;
    const second = right - (right - left) / 3;
    const firstL = startL + (endL - startL) * first;
    const secondL = startL + (endL - startL) * second;
    const firstMargin = gamutMargin(context.raw(firstL, chroma, hue));
    const secondMargin = gamutMargin(context.raw(secondL, chroma, hue));
    if (firstMargin < secondMargin) left = first;
    else right = second;
  }
  const peak = (left + right) / 2;
  const peakL = startL + (endL - startL) * peak;
  const peakCandidate = context.raw(peakL, chroma, hue);
  if (!isInSrgbGamut(peakCandidate.r, peakCandidate.g, peakCandidate.b) ||
      !context.passesPublic(peakCandidate)) {
    return null;
  }
  return refineEntry(localLow, peak, 1);
}

/** Maximum in-gamut chroma at fixed L/H, never exceeding the source chroma. */
function gamutChroma(
  context: SearchContext,
  lightness: number,
  chroma: number,
  hue: number
): number {
  const exact = context.raw(lightness, chroma, hue);
  if (isInSrgbGamut(exact.r, exact.g, exact.b)) return chroma;

  let low = 0;
  let high = chroma;
  for (let iteration = 0; iteration < CHROMA_ITERATIONS; iteration++) {
    const mid = (low + high) / 2;
    const candidate = context.raw(lightness, mid, hue);
    if (isInSrgbGamut(candidate.r, candidate.g, candidate.b)) low = mid;
    else high = mid;
  }
  return low;
}

/** Fast default: fixed hue; C is reduced only at the sRGB boundary. */
function searchHue(
  context: SearchContext,
  startL: number,
  chroma: number,
  hue: number,
  direction: Direction
): InternalColor | null {
  const endL = direction === 'darken' ? 0 : 1;
  const atDistance = (distance: number): InternalColor => {
    const lightness = startL + (endL - startL) * distance;
    const availableChroma = gamutChroma(context, lightness, chroma, hue);
    return context.raw(lightness, availableChroma, hue);
  };

  const endpoint = atDistance(1);
  if (!context.passesPublic(endpoint)) return null;

  let failDistance = 0;
  let passDistance = 1;
  let best = endpoint;
  for (let iteration = 0; iteration < LIGHTNESS_ITERATIONS; iteration++) {
    const midDistance = (failDistance + passDistance) / 2;
    const candidate = atDistance(midDistance);
    if (context.passesPublic(candidate)) {
      passDistance = midDistance;
      best = candidate;
    } else {
      failDistance = midDistance;
    }
  }
  return best;
}

function finalResult(
  candidate: InternalColor,
  source: InternalColor,
  background: InternalColor,
  options: ResolvedOptions,
  sourceC: number,
  sourceH: number
): InternalColor | null {
  const publicColor = parse(toHex(candidate));
  if (!meetsContrast(publicColor, background, options)) return null;
  const exactAlphaColor = { ...publicColor, alpha: source.alpha };
  if (!meetsContrast(exactAlphaColor, background, options)) return null;

  const [l, a, b] = linearRgbToOklab(publicColor.r, publicColor.g, publicColor.b);
  const [, publicC, publicH] = oklabToOklch(l, a, b);
  if ((options.preserve === 'chroma' || options.preserve === 'both') &&
      Math.abs(publicC - sourceC) > CHROMA_SERIALIZATION_TOLERANCE) {
    return null;
  }
  if ((options.preserve === 'hue' || options.preserve === 'both') &&
      sourceC >= POWERLESS_HUE_CHROMA && publicC >= POWERLESS_HUE_CHROMA &&
      angularDistance(publicH, sourceH) > hueSerializationTolerance(sourceC)) {
    return null;
  }

  // RGB is exactly the public 8-bit result. Retain exact caller alpha for the
  // class/internal API; /fn serializes it to the same rechecked alpha byte.
  return exactAlphaColor;
}

function searchChromaDirection(
  context: SearchContext,
  L: number,
  C: number,
  H: number,
  direction: Direction,
  color: InternalColor,
  background: InternalColor,
  opts: ResolvedOptions,
  sourceLab: readonly [number, number, number]
): InternalColor | null {
  let priorShift = 0;
  for (let coarseShift = 0; coarseShift <= 180; coarseShift += HUE_STEP) {
    const signs = coarseShift === 0 || coarseShift === 180 ? [1] : [1, -1];
    const coarseResults = signs.map(sign => ({
      sign,
      result: searchFixed(context, L, C, H + sign * coarseShift, direction),
    })).filter(item => item.result !== null);

    if (coarseResults.length === 0) {
      priorShift = coarseShift;
      continue;
    }

    if (coarseShift === 0) {
      const exactHue = finalResult(
        coarseResults[0].result!.color,
        color,
        background,
        opts,
        C,
        H
      );
      if (exactHue) return exactHue;
    }

    const refined: Array<{ sign: number; shift: number; color: InternalColor; delta: number }> = [];
    for (const item of coarseResults) {
      let failShift = priorShift;
      let passShift = coarseShift;
      let best = item.result!;
      for (let iteration = 0; iteration < HUE_ITERATIONS; iteration++) {
        const midShift = (failShift + passShift) / 2;
        const result = searchFixed(context, L, C, H + item.sign * midShift, direction);
        if (result) {
          passShift = midShift;
          best = result;
        } else {
          failShift = midShift;
        }
      }
      refined.push({
        sign: item.sign,
        shift: passShift,
        color: best.color,
        delta: deltaEFromSource(best.lightness, C, H + item.sign * passShift, sourceLab),
      });
    }

    refined.sort((a, b) => a.shift - b.shift || a.delta - b.delta);
    const terminalCandidates: Array<{
      color: InternalColor;
      publicShift: number;
      delta: number;
    }> = [];
    for (const candidate of refined) {
      const final = finalResult(candidate.color, color, background, opts, C, H);
      if (!final) continue;
      const finalLab = linearRgbToOklab(final.r, final.g, final.b);
      const [, , finalHue] = oklabToOklch(...finalLab);
      terminalCandidates.push({
        color: final,
        publicShift: angularDistance(H, finalHue),
        delta: Math.hypot(
          finalLab[0] - sourceLab[0],
          finalLab[1] - sourceLab[1],
          finalLab[2] - sourceLab[2]
        ),
      });
    }
    if (terminalCandidates.length > 0) {
      terminalCandidates.sort((a, b) =>
        a.publicShift - b.publicShift || a.delta - b.delta
      );
      return terminalCandidates[0].color;
    }
    priorShift = coarseShift;
  }
  return null;
}

function impossibleError(options: ResolvedOptions): ColorError {
  const target = options.algorithm === 'apca' ? `APCA ${options.apca} Lc` : `WCAG ${options.ratio}:1`;
  return new ColorError(
    `Could not find a color meeting ${target} while preserving ${options.preserve} ` +
    `in the ${options.direction} direction within sRGB.`
  );
}

/**
 * Find the closest color to `color` that meets `target` against `background`
 * under the preservation, direction, sRGB-gamut and public 8-bit
 * serialization constraints. Throws `ColorError` when no such color exists.
 */
export function searchContrast(
  color: InternalColor,
  background: InternalColor,
  options: ContrastSearchOptions
): InternalColor {
  const { algorithm, target } = options;
  const preserve = options.preserve ?? 'hue';
  const direction = options.direction ?? 'auto';
  if (algorithm !== 'wcag2' && algorithm !== 'apca') {
    throw new ColorError(`contrast algorithm must be "wcag2" or "apca", got ${String(algorithm)}`);
  }
  if (typeof target !== 'number' || !Number.isFinite(target) || target < 0) {
    throw new ColorError(`contrast target must be a finite non-negative number, got ${String(target)}`);
  }
  if (preserve !== 'hue' && preserve !== 'chroma' && preserve !== 'both') {
    throw new ColorError(`contrast preserve must be "hue", "chroma", or "both", got ${String(preserve)}`);
  }
  if (direction !== 'darken' && direction !== 'lighten' && direction !== 'auto') {
    throw new ColorError(`contrast direction must be "darken", "lighten", or "auto", got ${String(direction)}`);
  }
  return searchAccessible(color, background, {
    algorithm,
    preserve,
    direction,
    ratio: algorithm === 'wcag2' ? target : 0,
    apca: algorithm === 'apca' ? target : 0,
  });
}

function searchAccessible(
  color: InternalColor,
  background: InternalColor,
  opts: ResolvedOptions
): InternalColor {
  const sourceLab = linearRgbToOklab(color.r, color.g, color.b);
  const [L, C, H] = oklabToOklch(...sourceLab);
  const [bgL] = linearRgbToOklab(background.r, background.g, background.b);

  const alreadyPublic = quantizeForPublicHex(color);
  if (isInSrgbGamut(color.r, color.g, color.b) &&
      meetsContrast(color, background, opts) &&
      meetsContrast(alreadyPublic, background, opts)) {
    return color;
  }

  const context = createSearchContext(color.alpha, background, opts);
  const primary = opts.direction === 'auto' ? determineDirection(L, bgL) : opts.direction;
  const directions: Direction[] = opts.direction === 'auto'
    ? [primary, primary === 'darken' ? 'lighten' : 'darken']
    : [primary];

  if (opts.preserve === 'chroma') {
    const candidates = directions
      .map(direction => searchChromaDirection(
        context, L, C, H, direction, color, background, opts, sourceLab
      ))
      .filter((candidate): candidate is InternalColor => candidate !== null)
      .map(candidate => {
        const lab = linearRgbToOklab(candidate.r, candidate.g, candidate.b);
        const [, , hue] = oklabToOklch(...lab);
        return {
          candidate,
          publicShift: angularDistance(H, hue),
          delta: Math.hypot(
            lab[0] - sourceLab[0],
            lab[1] - sourceLab[1],
            lab[2] - sourceLab[2]
          ),
        };
      });
    candidates.sort((a, b) => a.publicShift - b.publicShift || a.delta - b.delta);
    if (candidates.length > 0) return candidates[0].candidate;
    throw impossibleError(opts);
  }

  for (const direction of directions) {
    if (opts.preserve === 'hue') {
      const candidate = searchHue(context, L, C, H, direction);
      if (candidate) {
        const final = finalResult(candidate, color, background, opts, C, H);
        if (final) return final;
      }
      continue;
    }

    if (opts.preserve === 'both') {
      const candidate = searchFixed(context, L, C, H, direction);
      if (candidate) {
        const final = finalResult(candidate.color, color, background, opts, C, H);
        if (final) return final;
      }
      continue;
    }

  }

  throw impossibleError(opts);
}
