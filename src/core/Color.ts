import {
    ColorError,
    ColorInput,
    ColorSpace,
    MixColorSpace,
    InterpolationColorSpace,
    HslaObject,
    HsvaObject,
    HwbaObject,
    TaggedColorObject,
    InternalColor,
    LabObject,
    LchObject,
    OklabObject,
    OklchObject,
    P3Object,
    RgbaObject,
    XyzObject,
} from './types';

import { DetectedFormat, detectFormat } from '../parse/detect';
import { parseForColorInterpolation } from '../parse/parser';
import { parseColorMixExpression } from '../parse/colorMix';
import { normalizeColorInput } from './normalize';
import { COLOR_INTERNAL } from './interoperability';

import { linearToSrgb } from '../spaces/srgb';
import { srgbToHsl } from '../spaces/hsl';
import { srgbToHsv } from '../spaces/hsv';
import { srgbToHwb } from '../spaces/hwb';
import { linearRgbToXyz } from '../spaces/xyz';
import { xyzToLab } from '../spaces/lab';
import { labToLch } from '../spaces/lch';
import { linearRgbToOklab } from '../spaces/oklab';
import { oklabToOklch } from '../spaces/oklch';
import { linearRgbToP3 } from '../spaces/p3';
import { isInGamut as isInGamutUtil, mapToGamut } from '../spaces/gamut';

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

import {
    complement as complementFn,
    triadic as triadicFn,
} from '../harmony/index';

import { deltaE2000 as deltaE2000Fn } from '../distance/deltaE2000';
import { deltaEOK as deltaEOKFn } from '../distance/deltaEOK';
import { nearest as nearestFn } from '../distance/nearest';
import { nearestNamed as nearestNamedFn } from '../distance/nearestNamed';

import {
    toCssString,
    toHex,
    toHslString,
    toHwbString,
    toLabString,
    toLchString,
    toOklabString,
    toOklchString,
    toP3String,
    toRgbString,
} from '../output/serializers';
import { mixToCss as mixToCssFn, type MixToCssOptions } from '../output/mixToCss';


import {
    bestTextColor as bestTextColorFn,
    contrastApca as contrastApcaFn,
    contrastRatioWcag as contrastRatioWcagFn,
    isReadable as isReadableFn,
    type ReadableOptions,
} from '../accessibility/index';

import { scale as scaleFn, ScaleOptions } from '../scales/scale';
import { assertColorList, interpolate as interpolateFn } from '../scales/interpolate';
import { assertArray } from '../utils/options';
import { generatePalette as generatePaletteFn, PaletteOptions } from '../palette/palette';
import {
    ColorBlindnessType,
    simulateColorBlindness as simulateColorBlindnessFn,
} from '../blindness/index';


export type { ScaleOptions } from '../scales/scale';
export type { PaletteOptions } from '../palette/palette';
export type { ColorBlindnessType } from '../blindness/index';

function isColor(input: unknown): input is Color {
    return input instanceof Color;
}

type ColorFormat = DetectedFormat | 'object' | 'number' | 'unknown';


export interface NearestResult {
    color: Color;
    distance: number;
    index: number;
}

export interface NearestNamedResult {
    name: string;
    color: Color;
    distance: number;
}

type StringOutputCache = {
    hex?: string;
    rgb?: string;
    hsl?: string;
    hwb?: string;
    oklab?: string;
    oklch?: string;
    lab?: string;
    lch?: string;
    p3?: string;
    css?: string;
};

/** An immutable color with conversion, manipulation, and accessibility methods. */
export class Color {
    private readonly _internal: Readonly<InternalColor>;
    private _format: ColorFormat;
    private _sourceString: string | undefined;
    private _stringCache: StringOutputCache | undefined;

    /** Accepts CSS color strings, RGB integers, supported color objects, and other `Color` instances. */
    constructor(input: ColorInput | Color) {
        if (isColor(input)) {
            this._internal = { ...input._internal };
            this._format = input._format;
            this._sourceString = input._sourceString;
            return;
        }

        this._internal = normalizeColorInput(input);

        if (typeof input === 'string') {
            // Defer detectFormat until format() is requested.
            this._format = 'unknown';
            this._sourceString = input;
        } else if (typeof input === 'number') {
            this._format = 'number';
        } else {
            this._format = 'object';
        }
    }

    /** @internal Cross-package-entry normalization protocol. */
    [COLOR_INTERNAL](): InternalColor {
        return { ...this._internal };
    }

    /**
     * Create a color from RGB values
     * @param r Red (0-255)
     * @param g Green (0-255)
     * @param b Blue (0-255)
     * @param a Alpha (0-1, optional)
     */
    static rgb(r: number, g: number, b: number, a: number = 1): Color {
        return new Color({ r, g, b, a });
    }

    /**
     * Create a color from HSL values
     * @param h Hue (0-360)
     * @param s Saturation (0-100)
     * @param l Lightness (0-100)
     * @param a Alpha (0-1, optional)
     */
    static hsl(h: number, s: number, l: number, a: number = 1): Color {
        return new Color({ h, s, l, a });
    }

    /**
     * Create a color from HWB values
     * @param h Hue (0-360)
     * @param w Whiteness (0-100)
     * @param b Blackness (0-100)
     * @param a Alpha (0-1, optional)
     */
    static hwb(h: number, w: number, b: number, a: number = 1): Color {
        return new Color({ h, w, b, a });
    }

    /**
     * Create a color from HSV values
     * @param h Hue (0-360)
     * @param s Saturation (0-100)
     * @param v Value (0-100)
     * @param a Alpha (0-1, optional)
     */
    static hsv(h: number, s: number, v: number, a: number = 1): Color {
        return new Color({ h, s, v, a });
    }

    /**
     * Create a color from CIE Lab values
     * @param l Lightness (0-100)
     * @param a A component (typically -125 to 125)
     * @param b B component (typically -125 to 125)
     * @param alpha Alpha (0-1, optional)
     */
    static lab(l: number, a: number, b: number, alpha: number = 1): Color {
        return new Color({ space: 'lab', l, a, b, alpha });
    }

    /**
     * Create a color from CIE LCH values
     * @param l Lightness (0-100)
     * @param c Chroma (0-150+)
     * @param h Hue (0-360)
     * @param alpha Alpha (0-1, optional)
     */
    static lch(l: number, c: number, h: number, alpha: number = 1): Color {
        return new Color({ space: 'lch', l, c, h, alpha });
    }

    /**
     * Create a color from OKLab values
     * @param l Lightness (0-1)
     * @param a A component (typically -0.4 to 0.4)
     * @param b B component (typically -0.4 to 0.4)
     * @param alpha Alpha (0-1, optional)
     */
    static oklab(l: number, a: number, b: number, alpha: number = 1): Color {
        return new Color({ space: 'oklab', l, a, b, alpha });
    }

    /**
     * Create a color from OKLCH values
     * @param l Lightness (0-1)
     * @param c Chroma (0-0.4+)
     * @param h Hue (0-360)
     * @param alpha Alpha (0-1, optional)
     */
    static oklch(l: number, c: number, h: number, alpha: number = 1): Color {
        return new Color({ space: 'oklch', l, c, h, alpha });
    }

    /**
     * Create a color from Display P3 values
     * @param r Red (0-1)
     * @param g Green (0-1)
     * @param b Blue (0-1)
     * @param alpha Alpha (0-1, optional)
     */
    static p3(r: number, g: number, b: number, alpha: number = 1): Color {
        return new Color({ space: 'p3', r, g, b, alpha });
    }

    /** Return `null` if the input is invalid. */
    static try(input: ColorInput | Color): Color | null {
        try {
            return new Color(input);
        } catch {
            return null;
        }
    }

    private _resolvedFormat(): ColorFormat {
        if (this._format !== 'unknown') {
            return this._format;
        }

        const resolved = this._sourceString ? detectFormat(this._sourceString) || 'unknown' : 'unknown';
        this._format = resolved;
        this._sourceString = undefined;
        return resolved;
    }

    private _cachedString(key: keyof StringOutputCache, compute: () => string): string {
        if (!this._stringCache) {
            this._stringCache = {};
        }

        const cached = this._stringCache[key];
        if (cached !== undefined) {
            return cached;
        }

        const value = compute();
        this._stringCache[key] = value;
        return value;
    }

    private _coerce(input: ColorInput | Color): InternalColor {
        return isColor(input) ? input._internal : new Color(input)._internal;
    }

    /**
     * Get a gamma-encoded sRGB triplet from internal linear RGB. Channels are
     * nominally 0-1 but remain extended for colors outside sRGB.
     */
    private _toSrgbTriplet(): [number, number, number] {
        return [linearToSrgb(this._internal.r), linearToSrgb(this._internal.g), linearToSrgb(this._internal.b)];
    }

    /** Create a Color without reparsing an already-normalized internal value. */
    static #fromInternal(internal: InternalColor, format: string = 'unknown'): Color {
        const color = Object.create(Color.prototype);
        color._internal = Object.freeze({ ...internal });
        color._format = format;
        color._sourceString = undefined;
        color._stringCache = undefined;
        return color;
    }

    hex(): string {
        return this._cachedString('hex', () => toHex(this._internal));
    }

    rgb(): string {
        return this._cachedString('rgb', () => toRgbString(this._internal));
    }

    hsl(): string {
        return this._cachedString('hsl', () => toHslString(this._internal));
    }

    hwb(): string {
        return this._cachedString('hwb', () => toHwbString(this._internal));
    }

    oklab(): string {
        return this._cachedString('oklab', () => toOklabString(this._internal));
    }

    oklch(): string {
        return this._cachedString('oklch', () => toOklchString(this._internal));
    }

    lab(): string {
        return this._cachedString('lab', () => toLabString(this._internal));
    }

    lch(): string {
        return this._cachedString('lch', () => toLchString(this._internal));
    }

    p3(): string {
        return this._cachedString('p3', () => toP3String(this._internal));
    }

    /** Serialize as hex in sRGB, `color(display-p3 …)` in P3, or OKLCH outside both gamuts. */
    css(): string {
        return this._cachedString('css', () => toCssString(this._internal));
    }

    /**
     * Convert to string (alias for css())
     */
    toString(): string {
        return this.css();
    }

    /** `JSON.stringify` writes the CSS string, which `new Color()` reads back. */
    toJSON(): string {
        return this.css();
    }

    /** Node and DevTools show `Color(#7c3aed)` instead of internal fields. */
    [Symbol.for('nodejs.util.inspect.custom')](): string {
        return `Color(${this.css()})`;
    }

    get [Symbol.toStringTag](): string {
        return 'Color';
    }

    /**
     * Convert to an unclamped RGBA object. Wide-gamut colors may produce
     * channels outside the nominal 0-255 range.
     */
    toRgb(): RgbaObject {
        const [rG, gG, bG] = this._toSrgbTriplet();
        return { r: Math.round(rG * 255), g: Math.round(gG * 255), b: Math.round(bG * 255), alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped HSLA object. Wide-gamut colors may produce
     * components outside their nominal ranges.
     */
    toHsl(): HslaObject {
        const [h, s, l] = srgbToHsl(...this._toSrgbTriplet());
        return { h, s, l, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped HSVA object. Wide-gamut colors may produce
     * components outside their nominal ranges.
     */
    toHsv(): HsvaObject {
        const [h, s, v] = srgbToHsv(...this._toSrgbTriplet());
        return { h, s, v, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped HWB object with alpha. Wide-gamut colors may
     * produce components outside their nominal ranges.
     */
    toHwb(): HwbaObject {
        const [h, w, b] = srgbToHwb(...this._toSrgbTriplet());
        return { h, w, b, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped Lab object with alpha
     */
    toLab(): LabObject & { alpha: number } {
        const [x, y, z] = linearRgbToXyz(this._internal.r, this._internal.g, this._internal.b);
        const [l, a, b] = xyzToLab(x, y, z);
        return { l, a, b, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped LCH object with alpha
     */
    toLch(): LchObject & { alpha: number } {
        const [x, y, z] = linearRgbToXyz(this._internal.r, this._internal.g, this._internal.b);
        const [lLab, a, b] = xyzToLab(x, y, z);
        const [l, c, h] = labToLch(lLab, a, b);
        return { l, c, h, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped OKLab object with alpha
     */
    toOklab(): OklabObject & { alpha: number } {
        const [l, a, b] = linearRgbToOklab(this._internal.r, this._internal.g, this._internal.b);
        return { l, a, b, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped OKLCH object with alpha
     */
    toOklch(): OklchObject & { alpha: number } {
        const [lOklab, a, b] = linearRgbToOklab(this._internal.r, this._internal.g, this._internal.b);
        const [l, c, h] = oklabToOklch(lOklab, a, b);
        return { l, c, h, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped XYZ object with alpha
     */
    toXyz(): XyzObject & { alpha: number } {
        const [x, y, z] = linearRgbToXyz(this._internal.r, this._internal.g, this._internal.b);
        return { x, y, z, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped Display P3 object with alpha
     */
    toP3(): P3Object & { alpha: number } {
        const [r, g, b] = linearRgbToP3(this._internal.r, this._internal.g, this._internal.b);
        return { space: 'p3', r, g, b, alpha: this._internal.alpha };
    }

    /**
     * Convert to an unclamped numeric array. Wide-gamut colors may produce
     * coordinates outside the selected space's nominal ranges.
     * Units follow CSS: `'srgb'` and `'p3'` are gamma-encoded 0–1 like
     * `color(srgb …)`; `'srgb-linear'` is linear-light 0–1.
     * @param space Color space (default: 'srgb')
     * @returns [components..., alpha]
     */
    toArray(space: ColorSpace | 'srgb-linear' = 'srgb'): number[] {
        switch (space) {
            case 'srgb-linear':
                return [this._internal.r, this._internal.g, this._internal.b, this._internal.alpha];

            case 'srgb':
                return [...this._toSrgbTriplet(), this._internal.alpha];

            case 'hsl': {
                const hsl = this.toHsl();
                return [hsl.h, hsl.s, hsl.l, hsl.alpha];
            }

            case 'hsv': {
                const hsv = this.toHsv();
                return [hsv.h, hsv.s, hsv.v, hsv.alpha];
            }

            case 'hwb': {
                const hwb = this.toHwb();
                return [hwb.h, hwb.w, hwb.b, hwb.alpha];
            }

            case 'lab': {
                const lab = this.toLab();
                return [lab.l, lab.a, lab.b, lab.alpha];
            }

            case 'lch': {
                const lch = this.toLch();
                return [lch.l, lch.c, lch.h, lch.alpha];
            }

            case 'oklab': {
                const oklab = this.toOklab();
                return [oklab.l, oklab.a, oklab.b, oklab.alpha];
            }

            case 'oklch': {
                const oklch = this.toOklch();
                return [oklch.l, oklch.c, oklch.h, oklch.alpha];
            }

            case 'xyz': {
                const xyz = this.toXyz();
                return [xyz.x, xyz.y, xyz.z, xyz.alpha];
            }

            case 'p3': {
                const p3 = this.toP3();
                return [p3.r, p3.g, p3.b, p3.alpha];
            }

            default:
                throw new ColorError(`Unknown color space: ${space}`);
        }
    }

    /**
     * Convert to an unclamped object with named keys. Wide-gamut colors may
     * produce coordinates outside the selected space's nominal ranges.
     * Tagged with `space`, in the same units `new Color()` reads back:
     * `'srgb'` and `'p3'` are 0–1 like CSS `color()`; use `toRgb()` for 0–255.
     * @param space Color space (default: 'srgb')
     * @returns Object with named properties
     */
    toObject(space: ColorSpace | 'srgb-linear' = 'srgb'): TaggedColorObject {
        switch (space) {
            case 'srgb-linear':
                return { space: 'srgb-linear', r: this._internal.r, g: this._internal.g, b: this._internal.b, alpha: this._internal.alpha };

            case 'srgb': {
                const [r, g, b] = this._toSrgbTriplet();
                return { space: 'srgb', r, g, b, alpha: this._internal.alpha };
            }

            case 'hsl': {
                const hsl = this.toHsl();
                return { space: 'hsl', h: hsl.h, s: hsl.s, l: hsl.l, alpha: hsl.alpha };
            }

            case 'hsv': {
                const hsv = this.toHsv();
                return { space: 'hsv', h: hsv.h, s: hsv.s, v: hsv.v, alpha: hsv.alpha };
            }

            case 'hwb': {
                const hwb = this.toHwb();
                return { space: 'hwb', h: hwb.h, w: hwb.w, b: hwb.b, alpha: hwb.alpha };
            }

            case 'lab': {
                const lab = this.toLab();
                return { space: 'lab', l: lab.l, a: lab.a, b: lab.b, alpha: lab.alpha };
            }

            case 'lch': {
                const lch = this.toLch();
                return { space: 'lch', l: lch.l, c: lch.c, h: lch.h, alpha: lch.alpha };
            }

            case 'oklab': {
                const oklab = this.toOklab();
                return { space: 'oklab', l: oklab.l, a: oklab.a, b: oklab.b, alpha: oklab.alpha };
            }

            case 'oklch': {
                const oklch = this.toOklch();
                return { space: 'oklch', l: oklch.l, c: oklch.c, h: oklch.h, alpha: oklch.alpha };
            }

            case 'xyz': {
                const xyz = this.toXyz();
                return { space: 'xyz', x: xyz.x, y: xyz.y, z: xyz.z, alpha: xyz.alpha };
            }

            case 'p3': {
                const p3 = this.toP3();
                return { space: 'p3', r: p3.r, g: p3.g, b: p3.b, alpha: p3.alpha };
            }

            default:
                throw new ColorError(`Unknown color space: ${space}`);
        }
    }

    /**
     * Get alpha value. To change it, use `setAlpha(value)`.
     */
    alpha(...args: never[]): number {
        if (args.length > 0) {
            throw new ColorError('alpha() only reads the alpha value; use setAlpha(value) to change it');
        }
        return this._internal.alpha;
    }

    clone(): Color {
        return new Color(this);
    }

    /**
     * Compare colors for equality
     * @param other Color to compare
     * @param tolerance Maximum per-channel linear RGB/alpha delta (default: 0.01)
     */
    equals(other: ColorInput | Color, tolerance: number = 0.01): boolean {
        if (!Number.isFinite(tolerance) || tolerance < 0) {
            throw new ColorError(
                `Tolerance must be a finite non-negative number, got ${String(tolerance)}`
            );
        }

        const o = this._coerce(other);
        const deltaR = Math.abs(this._internal.r - o.r);
        const deltaG = Math.abs(this._internal.g - o.g);
        const deltaB = Math.abs(this._internal.b - o.b);
        const deltaA = Math.abs(this._internal.alpha - o.alpha);

        if (tolerance === 0) {
            return deltaR === 0 && deltaG === 0 && deltaB === 0 && deltaA === 0;
        }

        return deltaR < tolerance && deltaG < tolerance && deltaB < tolerance && deltaA < tolerance;
    }

    /**
     * Check if color is in gamut
     * @param space Color space to check ('srgb' or 'p3')
     */
    isInGamut(space: 'srgb' | 'p3' = 'srgb'): boolean {
        return isInGamutUtil(this._internal, space);
    }

    /**
     * Map the color to a specific gamut using perceptual gamut mapping
     * @param space Color space to map to ('srgb' or 'p3')
     */
    toGamut(space: 'srgb' | 'p3' = 'srgb'): Color {
        const mapped = mapToGamut(this._internal, space);
        return Color.#fromInternal(mapped, this._resolvedFormat());
    }

    /**
     * Get the original format of the color
     */
    format(): string {
        return this._resolvedFormat();
    }

    /**
     * Calculate relative luminance (WCAG 2.x formula)
     */
    luminance(): number {
        const r = this._internal.r;
        const g = this._internal.g;
        const b = this._internal.b;

        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    /**
     * Check if color is light (luminance > 0.179)
     */
    isLight(): boolean {
        return this.luminance() > 0.179;
    }

    /**
     * Check if color is dark (luminance <= 0.179)
     */
    isDark(): boolean {
        return this.luminance() <= 0.179;
    }

    /**
     * Lighten the color
     * @param amount Amount to lighten (0-100)
     */
    lighten(amount: number): Color {
        const result = lightenFn(this._internal, amount);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Darken the color
     * @param amount Amount to darken (0-100)
     */
    darken(amount: number): Color {
        const result = darkenFn(this._internal, amount);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Increase saturation
     * @param amount Amount to saturate (0-100)
     */
    saturate(amount: number): Color {
        const result = saturateFn(this._internal, amount);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Decrease saturation
     * @param amount Amount to desaturate (0-100)
     */
    desaturate(amount: number): Color {
        const result = desaturateFn(this._internal, amount);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Adjust hue by degrees
     * @param degrees Degrees to rotate hue
     */
    adjustHue(degrees: number): Color {
        const result = adjustHueFn(this._internal, degrees);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    grayscale(): Color {
        const result = grayscaleFn(this._internal);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    invert(): Color {
        const result = invertFn(this._internal);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Complementary color: hue + 180° in OKLCH, kept in this color's gamut
     * (an sRGB color gets an sRGB complement). Use `adjustHue(180)` for the
     * unmapped rotation.
     */
    complement(): Color {
        return Color.#fromInternal(complementFn(this._internal), this._resolvedFormat());
    }

    /**
     * Set alpha to a specific value
     * @param alpha Alpha value (0-1)
     */
    setAlpha(alpha: number): Color {
        const result = setAlphaFn(this._internal, alpha);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Set OKLCH channels to absolute values; omitted channels are kept.
     * `setOklch({ l: 0.6 })` sets lightness to 60%. Not gamut-mapped.
     * @param channels `l` (0–1), `c` (0 and up, sRGB tops out near 0.37), `h` (degrees)
     */
    setOklch(channels: OklchChannels): Color {
        const result = setOklchFn(this._internal, channels);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Mix with another color
     * @param other Color to mix with
     * @param ratio Mix ratio (0 = all this, 1 = all other), default 0.5
     * @param space Color space to mix in, default 'oklab'
     */
    mix(other: ColorInput | Color, ratio: number = 0.5, space: MixColorSpace = 'oklab'): Color {
        const result = mixFn(this._internal, this._coerce(other), ratio, space);
        return Color.#fromInternal(result, this._resolvedFormat());
    }


    /**
     * Triadic colors: hue +120° and +240° in OKLCH, kept in this color's
     * gamut (an sRGB color gets sRGB partners).
     * @returns [original, hue+120, hue+240]
     */
    triadic(): [Color, Color, Color] {
        const [color1, color2, color3] = triadicFn(this._internal);
        return [
            Color.#fromInternal(color1, this._resolvedFormat()),
            Color.#fromInternal(color2, this._resolvedFormat()),
            Color.#fromInternal(color3, this._resolvedFormat()),
        ];
    }

    /**
     * Calculate WCAG 2.x contrast ratio with another color
     * @param other Color to compare with
     * @returns Ratio from 1 to 21, e.g. `4.5` for the AA text minimum
     */
    contrastRatio(other: ColorInput | Color): number {
        return contrastRatioWcagFn(this._internal, this._coerce(other));
    }

    /**
     * APCA is a draft contrast method outside the finalized WCAG standard.
     * @param other Background color. This color is the foreground.
     * @returns Absolute APCA Lc, from 0 to about 108. The default text target is 60.
     */
    contrastAPCA(other: ColorInput | Color): number {
        return Math.abs(contrastApcaFn(this._internal, this._coerce(other)));
    }

    /**
     * @param other Background color. This color is the foreground.
     * @param options WCAG AA by default. Pass a level or configure intent, algorithm, and target.
     */
    isReadable(other: ColorInput | Color, options?: ReadableOptions): boolean {
        return isReadableFn(this._internal, this._coerce(other), options);
    }

    /**
     * Find the best text color for this background from a list of candidates
     * @param candidates Array of candidate text colors (default: black and white)
     * @returns The candidate color with highest contrast
     */
    bestTextColor(candidates?: ColorInput[]): Color {
        if (candidates !== undefined) assertArray('bestTextColor', candidates, "bestTextColor(['#111', '#fff'])");
        const candidatesInternal = candidates?.map((c) => this._coerce(c));
        const result = bestTextColorFn(this._internal, candidatesInternal);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * CIEDE2000 (ΔE00) difference, the standard perceptual metric. About 1 is
     * a just-noticeable difference; 2–3 reads as a small difference.
     * @param other Color to compare with
     * @param kL Lightness weight (default 1; textiles often use 2)
     * @param kC Chroma weight (default 1)
     * @param kH Hue weight (default 1)
     */
    deltaE(other: ColorInput | Color, kL?: number, kC?: number, kH?: number): number {
        return deltaE2000Fn(this._internal, this._coerce(other), kL, kC, kH);
    }

    /**
     * Euclidean distance in OKLab (ΔEOK). On a 0–1 scale: about 0.02 is a
     * just-noticeable difference. Faster than `deltaE`.
     * @param other Color to compare with
     */
    deltaEOK(other: ColorInput | Color): number {
        return deltaEOKFn(this._internal, this._coerce(other));
    }

    /**
     * Find the nearest color from a list of colors
     * @param colors List of colors to search through
     * @param distanceFn Optional custom distance function (default: deltaEOK)
     * @returns The nearest color result with distance and index
     */
    nearest(
        colors: (ColorInput | Color)[],
        distanceFn?: (c1: InternalColor, c2: InternalColor) => number,
    ): NearestResult {
        assertArray('nearest', colors, "nearest(['#ff0000', '#00ff00'])");
        const internalColors = colors.map((c) => this._coerce(c));
        const result = nearestFn(this._internal, internalColors, distanceFn);
        return {
            color: Color.#fromInternal(result.color, this._resolvedFormat()),
            distance: result.distance,
            index: result.index,
        };
    }

    /**
     * Find the nearest CSS named color. Matching compares color channels and
     * intentionally ignores alpha; handle opacity separately when it matters.
     * @param distanceFn Optional custom distance function (default: deltaEOK)
     * @returns The nearest named color result with name, color, and distance
     */
    nearestNamed(distanceFn?: (c1: InternalColor, c2: InternalColor) => number): NearestNamedResult {
        const result = nearestNamedFn(this._internal, distanceFn);
        return {
            name: result.name,
            color: Color.#fromInternal(result.color, this._resolvedFormat()),
            distance: result.distance,
        };
    }

    /**
     * Generate a scale between this color and another color
     * @param to - End color
     * @param options - Scale options (steps, space)
     * @returns Array of colors in the scale
     */
    scale(to: ColorInput | Color, options?: ScaleOptions): Color[] {
        const colors = scaleFn(this._internal, this._coerce(to), options);
        return colors.map((c) => Color.#fromInternal(c, this._resolvedFormat()));
    }

    /**
     * Static method: Interpolate between multiple colors
     * @param colors - Array of colors to interpolate between
     * @param t - Position (0-1)
     * @param space - Color space for interpolation
     * @returns Interpolated color
     */
    static interpolate(colors: (ColorInput | Color)[], t: number, space?: InterpolationColorSpace): Color {
        assertColorList(colors);
        const internalColors = colors.map((c) => (isColor(c) ? c._internal : new Color(c)._internal));
        const result = interpolateFn(internalColors, t, space);
        return Color.#fromInternal(result);
    }

    /**
     * Light-to-dark ramp around this color, on the same curve as
     * `generateSystem` role scales. This color sits exactly at its nearest step.
     * @param options - `steps` (default 11, the 50–950 scale)
     * @returns Colors, lightest first
     */
    palette(options?: PaletteOptions): Color[] {
        const colors = generatePaletteFn(this._internal, options);
        return colors.map((c) => Color.#fromInternal(c, this._resolvedFormat()));
    }

    /**
     * Simulate how this color appears to someone with color vision deficiency
     * @param type - Type of color blindness to simulate
     * @returns Simulated color
     */
    simulate(type: ColorBlindnessType): Color {
        const result = simulateColorBlindnessFn(this._internal, type);
        return Color.#fromInternal(result, this._resolvedFormat());
    }

    /**
     * Parse and evaluate a CSS color-mix() expression
     * @param expression CSS color-mix() string, e.g. 'color-mix(in oklch, red 30%, blue)'
     * @returns The resulting mixed Color
     */
    static fromCssMix(expression: string): Color {
        const mixed = parseColorMixExpression(expression, parseForColorInterpolation);
        return Color.#fromInternal(mixed, 'color-mix');
    }

    /**
     * Output a CSS color-mix() expression for mixing this color with another
     * @param other Color to mix with
     * @param options Mix options
     * @returns CSS color-mix() expression string
     */
    mixToCss(other: ColorInput | Color, options: MixToCssOptions = {}): string {
        return mixToCssFn(this._internal, this._coerce(other), options);
    }
}
