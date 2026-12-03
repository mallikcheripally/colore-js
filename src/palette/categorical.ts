/**
 * Select chart colors from one OKLCH lightness band inside sRGB. Candidates
 * must meet the background contrast target, 3:1 by default.
 * Greedy selection maximizes the smallest distance across normal vision,
 * protanopia, and deuteranopia. A shorter palette is a prefix of a longer one.
 */

import { ColorError, type ColorInput, type InternalColor } from '../core/types';
import { contrastRatioWcag } from '../accessibility/contrastWcag';
import { contrastApca } from '../accessibility/contrastApca';
import { simulateColorBlindness, type ColorBlindnessType } from '../blindness/simulate';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklchToOklab } from '../spaces/oklch';
import { maxChromaInGamut } from '../spaces/gamut';
import { readContrastTarget, type TargetOptions } from '../resolve/intentMap';
import { assertOptions } from '../utils/options';
import { normalizeColorInput } from '../core/normalize';
import { clamp } from '../utils/math';

/** Most colors a categorical palette can keep apart; beyond this, use a sequential scale. */
export const MAX_CATEGORICAL_COLORS = 12;

const VISION: readonly (ColorBlindnessType | null)[] = [null, 'protanopia', 'deuteranopia'];
const HUE_STEP = 3;
const LIGHTNESS_STEP = 0.03;
const MIN_CHROMA = 0.07;
const MAX_CHROMA = 0.19;
/** Hue a palette without a seed starts from (a mid blue, the usual first series). */
const DEFAULT_START_HUE = 255;

export interface CategoricalColorOptions extends Omit<TargetOptions, 'intent'> {
  /** Color the chart sits on. Default `'#ffffff'`; pass the dark background for dark mode. */
  background?: ColorInput;
  /** First color, kept exactly (for example the brand). Default: a mid blue. */
  seed?: ColorInput;
}

export const CATEGORICAL_OPTION_KEYS = ['background', 'seed', 'algorithm', 'level', 'target'] as const;

export interface CategoricalOptions extends Omit<TargetOptions, 'intent'> {
  /** Color the chart sits on. Default white. */
  background?: InternalColor;
  /** First color, kept exactly (for example the brand). */
  seed?: InternalColor;
}

interface Candidate {
  color: InternalColor;
  /** OKLab under each entry of VISION. */
  views: [number, number, number][];
}

function views(color: InternalColor): [number, number, number][] {
  return VISION.map(type => {
    const seen = type ? simulateColorBlindness(color, type) : color;
    return linearRgbToOklab(seen.r, seen.g, seen.b);
  });
}

// Downweight lightness for normal vision so hue has more influence on selection.
const NORMAL_LIGHTNESS_WEIGHT = 0.5;

/** Smallest OKLab distance between two candidates across every vision type. */
function distance(a: Candidate, b: Candidate): number {
  let smallest = Infinity;
  for (let i = 0; i < VISION.length; i++) {
    const [l1, a1, b1] = a.views[i];
    const [l2, a2, b2] = b.views[i];
    const weight = i === 0 ? NORMAL_LIGHTNESS_WEIGHT : 1;
    smallest = Math.min(smallest, Math.hypot((l1 - l2) * weight, a1 - a2, b1 - b2));
  }
  return smallest;
}

export function generateCategorical(count: number, options: CategoricalOptions = {}): InternalColor[] {
  assertOptions('categoricalColors', options, CATEGORICAL_OPTION_KEYS);
  if (!Number.isInteger(count) || count < 1 || count > MAX_CATEGORICAL_COLORS) {
    throw new ColorError(
      `categoricalColors count must be an integer from 1 to ${MAX_CATEGORICAL_COLORS}, got ${String(count)}. ` +
        'More categories than that cannot stay distinguishable; group the rest as "Other" or use a sequential scale.'
    );
  }
  const { algorithm, target } = readContrastTarget('categoricalColors', { ...options, intent: 'ui' });
  const background = options.background ?? { r: 1, g: 1, b: 1, alpha: 1 };
  const passes = (color: InternalColor) =>
    algorithm === 'apca'
      ? Math.abs(contrastApca(color, background)) >= target
      : contrastRatioWcag(color, background) >= target;

  // A light background takes mid-dark series; a dark one takes mid-light series.
  const [backgroundL] = linearRgbToOklab(background.r, background.g, background.b);
  const [low, high] = backgroundL >= 0.5 ? [0.5, 0.68] : [0.66, 0.84];

  const candidates: Candidate[] = [];
  for (let l = low; l <= high + 1e-9; l += LIGHTNESS_STEP) {
    for (let h = 0; h < 360; h += HUE_STEP) {
      const chroma = Math.min(MAX_CHROMA, maxChromaInGamut(l, h, 'srgb') * 0.95);
      if (chroma < MIN_CHROMA) continue;
      const [ol, oa, ob] = oklchToOklab(l, chroma, h);
      const [r, g, b] = oklabToLinearRgb(ol, oa, ob);
      const color = { r: clamp(r, 0, 1), g: clamp(g, 0, 1), b: clamp(b, 0, 1), alpha: 1 };
      if (passes(color)) candidates.push({ color, views: views(color) });
    }
  }
  if (candidates.length < count) {
    throw new ColorError(
      `categoricalColors cannot find ${count} chromatic colors with ${algorithm === 'apca' ? `Lc ${target}` : `${target}:1`} ` +
        'contrast against this background; use a lighter or darker background, or lower target'
    );
  }

  const picked: Candidate[] = [];
  if (options.seed) {
    picked.push({ color: { ...options.seed }, views: views(options.seed) });
  } else {
    const middle = (low + high) / 2;
    const [ml, ma, mb] = oklchToOklab(middle, 0.15, DEFAULT_START_HUE);
    picked.push(
      candidates.reduce((best, candidate) => {
        const d = Math.hypot(candidate.views[0][0] - ml, candidate.views[0][1] - ma, candidate.views[0][2] - mb);
        const bestD = Math.hypot(best.views[0][0] - ml, best.views[0][1] - ma, best.views[0][2] - mb);
        return d < bestD ? candidate : best;
      })
    );
  }

  // Greedy farthest-point selection, with each candidate's distance to the
  // picked set kept up to date incrementally.
  const nearest = candidates.map(candidate => distance(candidate, picked[0]));
  while (picked.length < count) {
    let bestIndex = 0;
    for (let i = 1; i < candidates.length; i++) if (nearest[i] > nearest[bestIndex]) bestIndex = i;
    const next = candidates[bestIndex];
    picked.push(next);
    for (let i = 0; i < candidates.length; i++) nearest[i] = Math.min(nearest[i], distance(candidates[i], next));
  }

  return picked.map(candidate => ({ ...candidate.color }));
}

/** Smallest pairwise distance of a palette across normal and color-blind vision (deltaEOK). */
export function categoricalSeparation(colors: InternalColor[]): number {
  const all = colors.map(color => ({ color, views: views(color) }));
  let smallest = Infinity;
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) smallest = Math.min(smallest, distance(all[i], all[j]));
  }
  return smallest;
}

/** Shared by the class and /fn entry points: validate, normalize, generate. */
export function categoricalInternal(count: number, options: CategoricalColorOptions = {}): InternalColor[] {
  assertOptions('categoricalColors', options, CATEGORICAL_OPTION_KEYS);
  const { background, seed, ...target } = options;
  return generateCategorical(count, {
    ...target,
    ...(background !== undefined ? { background: normalizeColorInput(background) } : {}),
    ...(seed !== undefined ? { seed: normalizeColorInput(seed) } : {}),
  });
}
