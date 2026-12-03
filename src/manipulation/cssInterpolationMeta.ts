import type { InternalColor } from '../core/types';

/** Private CSS component data used only while resolving color interpolation. */
export type CssComponentSpace =
  | 'srgb'
  | 'srgb-linear'
  | 'hsl'
  | 'hwb'
  | 'lab'
  | 'lch'
  | 'oklab'
  | 'oklch'
  | 'xyz'
  | 'p3';

export interface CssInterpolationMeta {
  space: CssComponentSpace;
  components: [number, number, number, number];
  missing: [boolean, boolean, boolean, boolean];
}

// A WeakMap keeps interpolation-only state out of public values, declarations,
// enumeration, serialization, and the stable InternalColor contract.
const interpolationMeta = new WeakMap<object, CssInterpolationMeta>();

export function setCssInterpolationMeta<T extends InternalColor>(
  color: T,
  meta: CssInterpolationMeta
): T {
  interpolationMeta.set(color, meta);
  return color;
}

export function getCssInterpolationMeta(
  color: InternalColor
): CssInterpolationMeta | undefined {
  return interpolationMeta.get(color);
}
