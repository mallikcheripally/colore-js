/**
 * Spec-compliant color mixing for CSS color-mix()
 * Implements CSS Color Level 5 color-mix() interpolation with:
 * - Premultiplied alpha interpolation
 * - Alpha multiplier when percentages sum to < 100%
 * - Hue interpolation method selection (shorter/longer/increasing/decreasing)
 */

import { ColorError, type InternalColor, type MixColorSpace } from '../core/types';
import { fromLinear, hueIndex as getHueIndex, toLinear } from '../spaces/convert';
import { clamp, interpolateHueWithMethod, type HueInterpolation } from '../utils/math';
import {
  getCssInterpolationMeta,
  setCssInterpolationMeta,
  type CssComponentSpace,
  type CssInterpolationMeta,
} from './cssInterpolationMeta';

/**
 * CSS color-mix() space identifier — superset of internal MixColorSpace
 * to include CSS-specific names like 'srgb-linear'
 */
export type CssMixSpace = MixColorSpace | 'srgb-linear';


/**
 * Spec-compliant color mixing with premultiplied alpha.
 * @param color1 First color
 * @param color2 Second color
 * @param p1 Normalized weight for color1 (0-1)
 * @param p2 Normalized weight for color2 (0-1)
 * @param space Interpolation color space
 * @param hueMethod Hue interpolation method for polar spaces
 * @param alphaMultiplier Alpha multiplier when p1+p2 < 100%
 */
export function mixSpec(
  color1: InternalColor,
  color2: InternalColor,
  p1: number,
  p2: number,
  space: CssMixSpace = 'oklab',
  hueMethod: HueInterpolation = 'shorter',
  alphaMultiplier: number = 1
): InternalColor {
  if (![p1, p2, alphaMultiplier].every(Number.isFinite)) {
    throw new ColorError('Mix weights and alpha multiplier must be finite');
  }
  if (p1 < 0 || p2 < 0 || alphaMultiplier < 0 || alphaMultiplier > 1) {
    throw new ColorError('Mix weights must be non-negative and alpha multiplier must be between 0 and 1');
  }
  const total = p1 + p2;
  const ratio = total > 0 ? p2 / total : 0;

  const effectiveSpace = space === 'srgb-linear' ? null : space;
  const targetSpace = space as CssComponentSpace;
  const targetHueIdx = effectiveSpace ? getHueIndex(effectiveSpace) : -1;
  const prepared1 = prepareForInterpolation(color1, targetSpace, effectiveSpace, targetHueIdx);
  const prepared2 = prepareForInterpolation(color2, targetSpace, effectiveSpace, targetHueIdx);

  const c1 = prepared1.components;
  const c2 = prepared2.components;
  const resultMissing: [boolean, boolean, boolean, boolean] = [false, false, false, false];

  // A one-sided missing component takes its counterpart's value. If both are
  // missing, the result remains missing so an enclosing color-mix can carry it.
  for (let i = 0; i < 4; i++) {
    if (prepared1.missing[i] && prepared2.missing[i]) {
      resultMissing[i] = true;
      c1[i] = 0;
      c2[i] = 0;
    } else if (prepared1.missing[i]) {
      c1[i] = c2[i];
    } else if (prepared2.missing[i]) {
      c2[i] = c1[i];
    }
  }

  const a1 = c1[3];
  const a2 = c2[3];

  let alpha = a1 * (1 - ratio) + a2 * ratio;

  const hueIdx = targetHueIdx;

  // Premultiplied alpha interpolation for non-hue components
  const result: number[] = [];
  const componentCount = 3;

  for (let i = 0; i < componentCount; i++) {
    if (resultMissing[i]) {
      // A component missing from both endpoints remains absent. Keep a stable
      // numeric zero only for terminal InternalColor conversion; in particular,
      // do not let a hue arc method manufacture an angle from two absent hues.
      result.push(0);
    } else if (i === hueIdx) {
      // Hue component — interpolate directly (not premultiplied)
      result.push(interpolateHueWithMethod(c1[i], c2[i], ratio, hueMethod));
    } else if (resultMissing[3]) {
      // If alpha is missing from both colors, it stays missing and does not
      // participate in premultiplication. The numeric components still mix.
      result.push(c1[i] * (1 - ratio) + c2[i] * ratio);
    } else {
      const pm1 = c1[i] * a1;
      const pm2 = c2[i] * a2;
      const pmResult = pm1 * (1 - ratio) + pm2 * ratio;

      if (alpha > 0) {
        result.push(pmResult / alpha);
      } else {
        // Premultiplied non-hue components are zero when output alpha is zero.
        result.push(0);
      }
    }
  }

  // Apply alpha multiplier (for when p1 + p2 < 100%)
  alpha *= alphaMultiplier;
  alpha = clamp(alpha, 0, 1);

  let mixed: InternalColor;
  if (!effectiveSpace) {
    mixed = { r: result[0], g: result[1], b: result[2], alpha };
  } else {
    const [r, g, b] = toLinear(effectiveSpace, result[0], result[1], result[2]);
    mixed = { r, g, b, alpha };
  }

  return setCssInterpolationMeta(mixed, {
    space: targetSpace,
    components: [result[0], result[1], result[2], alpha],
    missing: resultMissing,
  });
}

type ComponentCategory = 'r' | 'g' | 'b' | 'l' | 'c' | 'h' | 'a' | 'opponent-b' | null;

function componentCategories(space: CssComponentSpace): [ComponentCategory, ComponentCategory, ComponentCategory] {
  switch (space) {
    case 'srgb':
    case 'srgb-linear':
    case 'p3':
    case 'xyz':
      return ['r', 'g', 'b'];
    case 'hsl':
      return ['h', 'c', 'l'];
    case 'hwb':
      return ['h', null, null];
    case 'lab':
    case 'oklab':
      return ['l', 'a', 'opponent-b'];
    case 'lch':
    case 'oklch':
      return ['l', 'c', 'h'];
  }
}

function carryMask(meta: CssInterpolationMeta | undefined, target: CssComponentSpace): [boolean, boolean, boolean, boolean] {
  const carried: [boolean, boolean, boolean, boolean] = [false, false, false, false];
  if (!meta) return carried;

  carried[3] = meta.missing[3];
  if (meta.space === target) {
    for (let i = 0; i < 3; i++) carried[i] = meta.missing[i];
    return carried;
  }

  const sourceCategories = componentCategories(meta.space);
  const targetCategories = componentCategories(target);
  for (let sourceIndex = 0; sourceIndex < 3; sourceIndex++) {
    const category = sourceCategories[sourceIndex];
    if (!category || !meta.missing[sourceIndex]) continue;
    const targetIndex = targetCategories.indexOf(category);
    if (targetIndex >= 0) carried[targetIndex] = true;
  }

  const sourceRemaining = sourceCategories
    .map((category, index) => ({ category, index }))
    .filter(({ category }) => category === null || !targetCategories.includes(category));
  const targetRemaining = targetCategories
    .map((category, index) => ({ category, index }))
    .filter(({ category }) => category === null || !sourceCategories.includes(category));
  if (sourceRemaining.length > 0 && sourceRemaining.every(({ index }) => meta.missing[index])) {
    for (const { index } of targetRemaining) carried[index] = true;
  }
  return carried;
}

function prepareForInterpolation(
  color: InternalColor,
  target: CssComponentSpace,
  effectiveSpace: MixColorSpace | null,
  hueIndex: number
): CssInterpolationMeta {
  const sourceMeta = getCssInterpolationMeta(color);
  if (sourceMeta?.space === target) {
    return {
      space: target,
      components: [...sourceMeta.components],
      missing: [...sourceMeta.missing],
    };
  }

  const converted = effectiveSpace
    ? [...fromLinear(effectiveSpace, color), color.alpha]
    : [color.r, color.g, color.b, color.alpha];
  const missing = carryMask(sourceMeta, target);

  // A hue authored in this same syntax remains numeric even when powerless.
  // Only conversion-produced powerless hues become missing.
  if (hueIndex >= 0 && isPowerlessHue(target, converted)) missing[hueIndex] = true;

  return {
    space: target,
    components: [converted[0], converted[1], converted[2], converted[3]],
    missing,
  };
}

function isPowerlessHue(space: CssComponentSpace, components: number[]): boolean {
  switch (space) {
    case 'hsl': return components[1] <= 0.001;
    case 'hwb': return components[1] + components[2] >= 99.999;
    case 'lch': return components[1] <= 0.0015;
    case 'oklch': return components[1] <= 0.000004;
    default: return false;
  }
}

