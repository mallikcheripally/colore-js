export class ColorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ColorError';
    // V8 can omit this constructor from the stack trace.
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, ColorError);
    }
    Object.setPrototypeOf(this, ColorError.prototype);
  }
}

export interface InternalColor {
  r: number;  // linear sRGB, 0-1 (may exceed for out-of-gamut)
  g: number;
  b: number;
  alpha: number; // 0-1
}

/**
 * Stable plain value returned by public parsers and lossless palette/harmony
 * collection generators, and accepted by public color-input APIs.
 * The tag prevents linear channels from being mistaken for encoded 8-bit RGB.
 */
export interface ColorValue extends InternalColor {
  readonly space: 'srgb-linear';
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly alpha: number;
}

/**
 * Channel ranges below are nominal ranges for ordinary in-gamut colors.
 * Numeric conversion and object output APIs intentionally do not gamut-map or
 * clamp converted coordinates, so wide-gamut colors can produce values outside
 * these ranges. Use an explicit bounded sRGB string serializer such as hex(),
 * rgb(), or hsl() when a clipped display value is required.
 */
/**
 * Untagged RGB, 0-255 like legacy `rgb()`. For 0-1 floats (Figma, three.js,
 * CSS `color(srgb ...)`) use `SrgbColorInput` with `space: 'srgb'`.
 */
export interface RgbObject {
  r: number; // nominally 0-255; extended values allowed
  g: number; // nominally 0-255; extended values allowed
  b: number; // nominally 0-255; extended values allowed
  alpha?: number; // 0-1
  /** Input-only alias of `alpha`, as Figma and many CSS-in-JS objects write it. */
  a?: number;
}

/** `toRgb()` output: 0-255 channels plus alpha. */
export interface RgbaObject {
  r: number;
  g: number;
  b: number;
  alpha: number; // 0-1
}

/** Tagged sRGB, gamma-encoded 0-1 like CSS `color(srgb ...)`; `toObject('srgb')` output. */
export interface SrgbColorInput {
  space: 'srgb';
  r: number; // nominally 0-1; extended values allowed
  g: number;
  b: number;
  alpha?: number;
}

export interface HslObject {
  space?: 'hsl';
  h: number; // 0-360
  s: number; // nominally 0-100; extended values allowed
  l: number; // nominally 0-100; extended values allowed
  alpha?: number;
  /** Input-only alias of `alpha` (untagged objects). */
  a?: number;
}

export interface HslaObject extends HslObject {
  alpha: number; // 0-1
}

export interface HsvObject {
  space?: 'hsv';
  h: number; // 0-360
  s: number; // nominally 0-100; extended values allowed
  v: number; // nominally 0-100; extended values allowed
  alpha?: number;
  /** Input-only alias of `alpha` (untagged objects). */
  a?: number;
}

export interface HsvaObject extends HsvObject {
  alpha: number; // 0-1
}

export interface HwbObject {
  space?: 'hwb';
  h: number; // 0-360
  w: number; // nominally 0-100; extended values allowed
  b: number; // nominally 0-100; extended values allowed
  alpha?: number;
  /** Input-only alias of `alpha` (untagged objects). */
  a?: number;
}

export interface HwbaObject extends HwbObject {
  alpha: number; // 0-1
}

export interface LabObject {
  l: number; // nominally 0-100; extended values allowed
  a: number; // typically -125 to 125
  b: number; // typically -125 to 125
  alpha?: number;
}

export interface LabaObject extends LabObject {
  alpha: number; // 0-1
}

export interface LchObject {
  l: number; // nominally 0-100; extended values allowed
  c: number; // 0-150+
  h: number; // 0-360
  alpha?: number;
}

export interface LchaObject extends LchObject {
  alpha: number; // 0-1
}

export interface OklabObject {
  l: number; // nominally 0-1; extended values allowed
  a: number; // typically -0.4 to 0.4
  b: number; // typically -0.4 to 0.4
  alpha?: number;
}

export interface OklabaObject extends OklabObject {
  alpha: number; // 0-1
}

export interface OklchObject {
  l: number; // nominally 0-1; extended values allowed
  c: number; // 0-0.4+
  h: number; // 0-360
  alpha?: number;
}

export interface OklchaObject extends OklchObject {
  alpha: number; // 0-1
}

export interface XyzObject {
  x: number; // nominal reference-white range: 0-0.95047 (D65)
  y: number; // nominal reference-white range: 0-1
  z: number; // nominal reference-white range: 0-1.08883
  alpha?: number;
}

export interface XyzaObject extends XyzObject {
  alpha: number; // 0-1
}

export interface P3Object {
  readonly space: 'p3';
  r: number; // Gamma-encoded Display-P3 (normally 0-1; extended values allowed)
  g: number; // Gamma-encoded Display-P3 (normally 0-1; extended values allowed)
  b: number; // Gamma-encoded Display-P3 (normally 0-1; extended values allowed)
  alpha?: number;
}

export interface P3aObject extends P3Object {
  alpha: number; // 0-1
}

export type LabColorInput = LabObject & { space: 'lab' };
export type LchColorInput = LchObject & { space: 'lch' };
export type OklabColorInput = OklabObject & { space: 'oklab' };
export type OklchColorInput = OklchObject & { space: 'oklch' };
export type XyzColorInput = XyzObject & { space: 'xyz' };
export type P3ColorInput = P3Object;

export type ColorObject =
  | RgbObject
  | RgbaObject
  | SrgbColorInput
  | HslObject
  | HslaObject
  | HsvObject
  | HsvaObject
  | HwbObject
  | HwbaObject
  | LabColorInput
  | LchColorInput
  | OklabColorInput
  | OklchColorInput
  | XyzColorInput
  | P3ColorInput;

/** `toObject()` output: always tagged with `space` and always carrying `alpha`. */
export type TaggedColorObject =
  | ColorValue
  | (SrgbColorInput & { alpha: number })
  | { space: 'hsl'; h: number; s: number; l: number; alpha: number }
  | { space: 'hsv'; h: number; s: number; v: number; alpha: number }
  | { space: 'hwb'; h: number; w: number; b: number; alpha: number }
  | (LabColorInput & { alpha: number })
  | (LchColorInput & { alpha: number })
  | (OklabColorInput & { alpha: number })
  | (OklchColorInput & { alpha: number })
  | (XyzColorInput & { alpha: number })
  | (P3ColorInput & { alpha: number });

export type ColorSpace =
  | 'srgb'
  | 'hsl'
  | 'hwb'
  | 'hsv'
  | 'lab'
  | 'lch'
  | 'oklab'
  | 'oklch'
  | 'xyz'
  | 'p3';

/**
 * Color spaces `mix()` interpolates in: the CSS Color 4 interpolation spaces
 * plus `xyz` and `p3`. HSV is a conversion target only (not a CSS
 * interpolation space), so it is excluded.
 */
export type MixColorSpace = Exclude<ColorSpace, 'hsv'>;

/** Color spaces implemented by scale() and interpolate(). */
export type InterpolationColorSpace =
  | 'srgb'
  | 'p3'
  | 'hsl'
  | 'lab'
  | 'lch'
  | 'oklab'
  | 'oklch';

/** Color spaces whose original CSS coordinates can be returned by parseToSpace(). */
export type ParsedColorSpace =
  | 'srgb'
  | 'hsl'
  | 'hwb'
  | 'lab'
  | 'lch'
  | 'oklab'
  | 'oklch'
  | 'p3';

/**
 * Immutable, named-component result returned by parseToSpace().
 * Units follow the corresponding CSS color grammar.
 */
export type ParsedColorSpaceValue =
  | {
      readonly space: 'srgb';
      readonly r: number;
      readonly g: number;
      readonly b: number;
      readonly alpha: number;
    }
  | {
      readonly space: 'hsl';
      readonly h: number;
      readonly s: number;
      readonly l: number;
      readonly alpha: number;
    }
  | {
      readonly space: 'hwb';
      readonly h: number;
      readonly w: number;
      readonly b: number;
      readonly alpha: number;
    }
  | {
      readonly space: 'lab';
      readonly l: number;
      readonly a: number;
      readonly b: number;
      readonly alpha: number;
    }
  | {
      readonly space: 'lch';
      readonly l: number;
      readonly c: number;
      readonly h: number;
      readonly alpha: number;
    }
  | {
      readonly space: 'oklab';
      readonly l: number;
      readonly a: number;
      readonly b: number;
      readonly alpha: number;
    }
  | {
      readonly space: 'oklch';
      readonly l: number;
      readonly c: number;
      readonly h: number;
      readonly alpha: number;
    }
  | {
      readonly space: 'p3';
      readonly r: number;
      readonly g: number;
      readonly b: number;
      readonly alpha: number;
    };

export type ColorInput =
  | string                // CSS string: '#ff0000', 'rgb(255,0,0)', 'oklch(70% 0.15 240)', 'red', etc.
  | number                // Hex integer: 0xff0000
  | ColorValue
  | RgbObject
  | RgbaObject
  | SrgbColorInput
  | HslObject
  | HslaObject
  | HsvObject
  | HsvaObject
  | HwbObject
  | HwbaObject
  | OklabColorInput
  | OklchColorInput
  | LabColorInput
  | LchColorInput
  | XyzColorInput
  | P3ColorInput;

