/**
 * One place for "linear sRGB <-> coordinates in space X". The parser,
 * object input, `mix()`, and CSS `color-mix()` all route through here, so
 * each conversion chain exists once.
 */

import { ColorError, type InternalColor } from '../core/types';
import { linearRgbToSrgb, srgbToLinearRgb } from './srgb';
import { hslToSrgb, srgbToHsl } from './hsl';
import { hsvToSrgb, srgbToHsv } from './hsv';
import { hwbToSrgb, srgbToHwb } from './hwb';
import { labToXyz, xyzToLab } from './lab';
import { labToLch, lchToLab } from './lch';
import { linearRgbToXyz, xyzToLinearRgb } from './xyz';
import { linearRgbToOklab, oklabToLinearRgb } from './oklab';
import { oklabToOklch, oklchToOklab } from './oklch';
import { linearRgbToP3, p3ToLinearRgb } from './p3';

/** Spaces with a direct coordinate conversion. sRGB and P3 are gamma-encoded 0–1. */
export type CoordinateSpace =
  | 'srgb' | 'hsl' | 'hsv' | 'hwb' | 'lab' | 'lch' | 'oklab' | 'oklch' | 'xyz' | 'p3';

type Triplet = [number, number, number];

/** Coordinates in `space` -> linear sRGB. */
export function toLinear(space: CoordinateSpace, c0: number, c1: number, c2: number): Triplet {
  switch (space) {
    case 'srgb': return srgbToLinearRgb(c0, c1, c2);
    case 'hsl': return srgbToLinearRgb(...hslToSrgb(c0, c1, c2));
    case 'hsv': return srgbToLinearRgb(...hsvToSrgb(c0, c1, c2));
    case 'hwb': return srgbToLinearRgb(...hwbToSrgb(c0, c1, c2));
    case 'lab': return xyzToLinearRgb(...labToXyz(c0, c1, c2));
    case 'lch': return xyzToLinearRgb(...labToXyz(...lchToLab(c0, c1, c2)));
    case 'oklab': return oklabToLinearRgb(c0, c1, c2);
    case 'oklch': return oklabToLinearRgb(...oklchToOklab(c0, c1, c2));
    case 'xyz': return xyzToLinearRgb(c0, c1, c2);
    case 'p3': return p3ToLinearRgb(c0, c1, c2);
    default: throw new ColorError(`Unsupported color space: ${String(space)}`);
  }
}

/** Linear sRGB -> coordinates in `space`. */
export function fromLinear(space: CoordinateSpace, color: InternalColor): Triplet {
  const { r, g, b } = color;
  switch (space) {
    case 'srgb': return linearRgbToSrgb(r, g, b);
    case 'hsl': return srgbToHsl(...linearRgbToSrgb(r, g, b));
    case 'hsv': return srgbToHsv(...linearRgbToSrgb(r, g, b));
    case 'hwb': return srgbToHwb(...linearRgbToSrgb(r, g, b));
    case 'lab': return xyzToLab(...linearRgbToXyz(r, g, b));
    case 'lch': return labToLch(...xyzToLab(...linearRgbToXyz(r, g, b)));
    case 'oklab': return linearRgbToOklab(r, g, b);
    case 'oklch': return oklabToOklch(...linearRgbToOklab(r, g, b));
    case 'xyz': return linearRgbToXyz(r, g, b);
    case 'p3': return linearRgbToP3(r, g, b);
    default: throw new ColorError(`Unsupported color space: ${String(space)}`);
  }
}

/** Index of the hue coordinate, or -1 for rectangular spaces. */
export function hueIndex(space: string): number {
  return space === 'hsl' || space === 'hsv' || space === 'hwb' ? 0 : space === 'lch' || space === 'oklch' ? 2 : -1;
}
