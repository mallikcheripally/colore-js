/**
 * Standalone functions for tree-shakable imports. Functions that
 * serialize a color return CSS strings. Lossless APIs such as `parse`
 * return tagged `ColorValue` objects.
 */

import { ColorInput as CoreColorInput, MixColorSpace, InternalColor, type ColorValue, type InterpolationColorSpace } from '../core/types';
import { normalizeColorInput, toColorValue } from '../core/normalize';
import type { Color } from '../core/Color';
import type { ScaleOptions, PaletteOptions, ColorBlindnessType } from '../core/Color';
import { categoricalInternal, type CategoricalColorOptions } from '../palette/categorical';
import type { AuditInput, AuditOptions, AuditResult } from '../audit/types';
import type { SystemConfig, GeneratedSystem, ThemeMode } from '../system/types';
import { ensureContrastCore } from '../resolve/contrastFix';
import { lighten as lightenFn } from '../manipulation/lighten';
import { darken as darkenFn } from '../manipulation/darken';
import { saturate as saturateFn } from '../manipulation/saturate';
import { desaturate as desaturateFn } from '../manipulation/desaturate';
import { adjustHue as adjustHueFn } from '../manipulation/adjustHue';
import { grayscale as grayscaleFn } from '../manipulation/grayscale';
import { invert as invertFn } from '../manipulation/invert';
import { setAlpha as setAlphaFn } from '../manipulation/alpha';
import { setOklch as setOklchFn, type OklchChannels } from '../manipulation/setOklch';
import { mix as mixFn } from '../manipulation/mix';
import { complement as complementFn, triadic as triadicFn } from '../harmony/triadic';
import { deltaEOK as deltaEOKFn } from '../distance/deltaEOK';
import { deltaE2000 as deltaE2000Fn } from '../distance/deltaE2000';
import { nearestNamed as nearestNamedFn } from '../distance/nearestNamed';
import { scale as scaleFn } from '../scales/scale';
import { assertColorList, interpolate as interpolateFn } from '../scales/interpolate';
import { assertArray } from '../utils/options';
import { generatePalette as generatePaletteFn } from '../palette/palette';
import { contrastRatioWcag as contrastRatioWcagFn } from '../accessibility/contrastWcag';
import { contrastApca as contrastApcaFn } from '../accessibility/contrastApca';
import { relativeLuminance } from '../accessibility/luminance';
import { isReadable as isReadableFn, type ReadableOptions } from '../accessibility/isReadable';
import { bestTextColor as bestTextColorFn } from '../accessibility/bestTextColor';
import { simulateColorBlindness as simulateColorBlindnessFn } from '../blindness/simulate';
import { toHex as toHexString, toRgbString, toHslString, toOklabString, toOklchString, toCssString } from '../output/serializers';
import { mixToCss as mixToCssFn, type MixToCssOptions } from '../output/mixToCss';
import { parseColorMixExpression as parseColorMixExpressionFn } from '../parse/colorMix';
import { parseForColorInterpolation } from '../parse/parser';
import { generateSystem as generateSystemFn } from '../system/generator';
import { audit as auditFn } from '../audit/auditor';

type ColorInput = CoreColorInput | Color;

export type {
  ColorInput,
  ColorValue,
  ColorObject,
  TaggedColorObject,
  SrgbColorInput,
  LabColorInput,
  LchColorInput,
  OklabColorInput,
  OklchColorInput,
  XyzColorInput,
  P3ColorInput,
  ColorSpace,
  MixColorSpace,
  InterpolationColorSpace,
  ParsedColorSpace,
  ParsedColorSpaceValue,
  InternalColor,
} from '../core/types';
export type { ScaleOptions, PaletteOptions, ColorBlindnessType } from '../core/Color';
export type { CategoricalColorOptions } from '../palette/categorical';
export type { OklchChannels } from '../manipulation/setOklch';
export type { MixToCssOptions, CssColorMixSpace } from '../output/mixToCss';
export type { ResolveResult } from '../resolve/types';
export type { EnsureContrastOptions } from '../resolve/contrastFix';
export type { ContrastIntent, ContrastAlgorithm, ContrastLevel, TargetOptions } from '../resolve/intentMap';
export type { ReadableOptions } from '../accessibility/isReadable';
export type { AuditInput, AuditOptions, AuditResult, AuditIssue, AuditSuggestion, ColorPair } from '../audit/types';
export type { SystemConfig, ResolvedSystemConfig, ColorSystem, GeneratedSystem } from '../system/types';

export { parse, parseToSpace } from '../parse/parser';
export { detectFormat } from '../parse/detect';
export {
  isValidColor,
} from '../parse/validate';

function toInternalColor(input: ColorInput): InternalColor {
  return normalizeColorInput(input);
}

/**
 * Lighten a color by a percentage
 * @param color - Input color (string or object)
 * @param amount - Amount to lighten (0-100)
 * @returns The lightened color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function lighten(color: ColorInput, amount: number): string {
  return toCssString(lightenFn(toInternalColor(color), amount));
}

/**
 * Darken a color by a percentage
 * @param color - Input color (string or object)
 * @param amount - Amount to darken (0-100)
 * @returns The darkened color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function darken(color: ColorInput, amount: number): string {
  return toCssString(darkenFn(toInternalColor(color), amount));
}

/**
 * Increase saturation of a color
 * @param color - Input color (string or object)
 * @param amount - Amount to saturate (0-100)
 * @returns The saturated color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function saturate(color: ColorInput, amount: number): string {
  return toCssString(saturateFn(toInternalColor(color), amount));
}

/**
 * Decrease saturation of a color
 * @param color - Input color (string or object)
 * @param amount - Amount to desaturate (0-100)
 * @returns The desaturated color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function desaturate(color: ColorInput, amount: number): string {
  return toCssString(desaturateFn(toInternalColor(color), amount));
}

/**
 * Adjust the hue of a color
 * @param color - Input color (string or object)
 * @param degrees - Degrees to rotate hue
 * @returns The adjusted color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function adjustHue(color: ColorInput, degrees: number): string {
  return toCssString(adjustHueFn(toInternalColor(color), degrees));
}

/**
 * Convert a color to grayscale
 * @param color - Input color (string or object)
 * @returns The grayscale color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function grayscale(color: ColorInput): string {
  return toCssString(grayscaleFn(toInternalColor(color)));
}

/**
 * Invert a color
 * @param color - Input color (string or object)
 * @returns The inverted color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function invert(color: ColorInput): string {
  return toCssString(invertFn(toInternalColor(color)));
}

/**
 * Get the complementary color: hue + 180° in OKLCH, kept in the input's gamut
 * @param color - Input color (string or object)
 * @returns The complement as CSS: hex for an sRGB input, `color(display-p3 …)` for a P3 input
 */
export function complement(color: ColorInput): string {
  return toCssString(complementFn(toInternalColor(color)));
}

/**
 * Set the alpha/opacity of a color
 * @param color - Input color (string or object)
 * @param alpha - Alpha value (0-1)
 * @returns CSS color with the new alpha (8-digit hex when it fits sRGB)
 */
export function setAlpha(color: ColorInput, alpha: number): string {
  return toCssString(setAlphaFn(toInternalColor(color), alpha));
}

/**
 * Set OKLCH channels to absolute values; omitted channels are kept
 * @param color - Input color
 * @param channels - `l` (0–1), `c` (0 and up; sRGB tops out near 0.37), `h` (degrees)
 * @returns CSS color: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)` (not gamut-mapped)
 */
export function setOklch(color: ColorInput, channels: OklchChannels): string {
  return toCssString(setOklchFn(toInternalColor(color), channels));
}

/**
 * Mix two colors together
 * @param color1 - First color
 * @param color2 - Second color
 * @param ratio - Mix ratio (0-1, default 0.5)
 * @param space - Color space for mixing (default: 'oklab')
 * @returns The mixed color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function mix(
  color1: ColorInput,
  color2: ColorInput,
  ratio: number = 0.5,
  space: MixColorSpace = 'oklab'
): string {
  return toCssString(mixFn(toInternalColor(color1), toInternalColor(color2), ratio, space));
}

/**
 * Output a CSS color-mix() expression for mixing two colors
 * @param color1 - First color
 * @param color2 - Second color
 * @param options - Mix options (weight, space)
 * @returns CSS color-mix() expression string
 */
export function mixToCss(
  color1: ColorInput,
  color2: ColorInput,
  options?: MixToCssOptions
): string {
  return mixToCssFn(toInternalColor(color1), toInternalColor(color2), options);
}

/**
 * Parse and evaluate a CSS color-mix() expression
 */
export function parseColorMix(expression: string): ColorValue {
  return toColorValue(parseColorMixExpressionFn(expression, parseForColorInterpolation));
}


/**
 * Get triadic colors: the input plus hue +120° and +240° in OKLCH, kept in the input's gamut
 * @param color - Input color
 * @returns Three CSS colors: hex for an sRGB input, `color(display-p3 …)` for a P3 input
 */
export function triadic(color: ColorInput): [string, string, string] {
  const [c1, c2, c3] = triadicFn(toInternalColor(color));
  return [toCssString(c1), toCssString(c2), toCssString(c3)];
}

/**
 * Calculate WCAG contrast ratio between two colors
 * @param color1 - First color
 * @param color2 - Second color
 * @returns Ratio from 1 to 21, e.g. `4.5` for the AA text minimum
 */
export function contrastRatio(color1: ColorInput, color2: ColorInput): number {
  return contrastRatioWcagFn(toInternalColor(color1), toInternalColor(color2));
}

/**
 * Calculate APCA contrast between text and background
 * @param textColor - Text color
 * @param bgColor - Background color
 * @returns APCA Lc magnitude from 0 to about 108, e.g. `60` for body text.
 *   Polarity is dropped because thresholds compare the magnitude.
 */
export function contrastAPCA(textColor: ColorInput, bgColor: ColorInput): number {
  return Math.abs(contrastApcaFn(toInternalColor(textColor), toInternalColor(bgColor)));
}

/**
 * Return the closest color to `color` that meets a contrast target against
 * `background`, moving only lightness and only as far as needed.
 * @param color - Foreground color to adjust
 * @param background - Background color
 * @param options - `intent`, `algorithm`, `target`, `preserve`, `direction`
 * @returns `{ color, satisfied }`, where `color` is a hex string that is rechecked
 *   against the target (the original color when `satisfied` is false)
 */
export function ensureContrast(
  color: ColorInput | Color,
  background: ColorInput | Color,
  options: import('../resolve/contrastFix').EnsureContrastOptions = {}
): { color: string; satisfied: boolean; unsatisfied?: string[]; iterations: number } {
  const fix = ensureContrastCore(toInternalColor(color), toInternalColor(background), options);
  return { ...fix, color: toCssString(fix.color) };
}

/**
 * Get the relative luminance of a color
 * @param color - Input color
 * @returns Luminance value (0-1)
 */
export function luminance(color: ColorInput): number {
  return relativeLuminance(toInternalColor(color));
}

/**
 * Check if text color is readable on background
 * @param textColor - Text color
 * @param bgColor - Background color
 * @param options - `'aa'` (default) or `'aaa'`, or `{ intent, algorithm, level, target }`
 * @returns true if the pair meets the target
 */
export function isReadable(
  textColor: ColorInput,
  bgColor: ColorInput,
  options?: ReadableOptions
): boolean {
  return isReadableFn(toInternalColor(textColor), toInternalColor(bgColor), options);
}

/**
 * Find the best text color for a background
 * @param bgColor - Background color
 * @param candidates - Array of candidate text colors (default: black and white)
 * @returns Best text color as hex string
 */
export function bestTextColor(bgColor: ColorInput, candidates?: ColorInput[]): string {
  if (candidates !== undefined) assertArray('bestTextColor', candidates, "bestTextColor(bg, ['#111', '#fff'])");
  const candidateColors = candidates?.map(toInternalColor);
  return toCssString(bestTextColorFn(toInternalColor(bgColor), candidateColors));
}

/**
 * CIEDE2000 (ΔE00) difference between two colors, the standard perceptual
 * metric. About 1 is a just-noticeable difference.
 * @param color1 - First color
 * @param color2 - Second color
 * @param kL - Lightness weight (default 1)
 * @param kC - Chroma weight (default 1)
 * @param kH - Hue weight (default 1)
 */
export function deltaE(color1: ColorInput, color2: ColorInput, kL?: number, kC?: number, kH?: number): number {
  return deltaE2000Fn(toInternalColor(color1), toInternalColor(color2), kL, kC, kH);
}

/**
 * Euclidean distance in OKLab (ΔEOK), 0–1 scale. About 0.02 is a
 * just-noticeable difference.
 * @param color1 - First color
 * @param color2 - Second color
 */
export function deltaEOK(color1: ColorInput, color2: ColorInput): number {
  return deltaEOKFn(toInternalColor(color1), toInternalColor(color2));
}

/**
 * Find nearest named color. Matching intentionally ignores alpha.
 * @param color - Input color
 * @returns Object with name, color (hex), and distance
 */
export function nearestNamed(color: ColorInput): { name: string; color: string; distance: number } {
  const result = nearestNamedFn(toInternalColor(color));
  return {
    name: result.name,
    color: toHexString(result.color),
    distance: result.distance,
  };
}

/**
 * Generate a color scale between two colors
 * @param from - Start color
 * @param to - End color
 * @param options - Scale options
 * @returns Array of hex strings
 */
export function scale(from: ColorInput, to: ColorInput, options?: ScaleOptions): string[] {
  return scaleFn(toInternalColor(from), toInternalColor(to), options).map(toCssString);
}

/**
 * Interpolate between multiple colors at a specific position
 * @param colors - Array of colors
 * @param t - Position (0-1)
 * @param space - Color space for interpolation
 * @returns The interpolated color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function interpolate(colors: ColorInput[], t: number, space?: InterpolationColorSpace): string {
  assertColorList(colors);
  return toCssString(interpolateFn(colors.map(toInternalColor), t, space));
}

/**
 * Generate a design-system palette from a base color
 * @param baseColor - Base color for palette
 * @param options - `steps` (default 11, the 50–950 scale used by generateSystem)
 * @returns CSS colors, lightest first. The input sits exactly at its nearest step; other steps are in sRGB.
 */
export function palette(baseColor: ColorInput, options?: PaletteOptions): string[] {
  return generatePaletteFn(toInternalColor(baseColor), options).map(toCssString);
}

/**
 * `count` distinct colors for chart series, legends or tags
 *
 * Each reaches 3:1 against `background`, all share one lightness band, and
 * they are picked to stay apart for normal and red-green color-blind vision.
 * The first k colors of a result are always the best k.
 * @param count - 1 to 12
 * @param options - `background` (default white), `seed` (kept exactly as the first color), `algorithm`/`level`/`target`
 * @returns Hex colors, most distinct first
 */
export function categoricalColors(count: number, options?: CategoricalColorOptions): string[] {
  return categoricalInternal(count, options).map(toCssString);
}

/**
 * Simulate color blindness
 * @param color - Input color
 * @param type - Type of color blindness
 * @returns The simulated color as CSS: hex when it fits sRGB, else `color(display-p3 …)` or `oklch(…)`
 */
export function simulate(color: ColorInput, type: ColorBlindnessType): string {
  return toCssString(simulateColorBlindnessFn(toInternalColor(color), type));
}

export function toHex(color: ColorInput): string {
  return toHexString(toInternalColor(color));
}

export function toRgb(color: ColorInput): string {
  return toRgbString(toInternalColor(color));
}

export function toHsl(color: ColorInput): string {
  return toHslString(toInternalColor(color));
}

export function toOklab(color: ColorInput): string {
  return toOklabString(toInternalColor(color));
}

export function toOklch(color: ColorInput): string {
  return toOklchString(toInternalColor(color));
}

/** Serialize as hex in sRGB, `color(display-p3 …)` in P3, or OKLCH outside both gamuts. */
export function toCss(color: ColorInput): string {
  return toCssString(toInternalColor(color));
}

/** Audit a record of named colors for contrast, gamut, and perceptual distinction. */
export function audit(input: AuditInput, options?: AuditOptions): AuditResult {
  return auditFn(input, options);
}

/** Generate semantic colors for the requested modes. Defaults to light and dark. */
export function generateSystem<const M extends readonly ThemeMode[] = readonly ['light', 'dark']>(
  brand: ColorInput | Color,
  config?: SystemConfig & { modes?: M }
): GeneratedSystem<M> {
  return generateSystemFn(brand, config);
}

