/**
 * Display P3 color space conversions
 * Converts between linear sRGB and linear P3 via XYZ (D65)
 * P3 uses the same transfer function (gamma) as sRGB but different primaries
 */

import { linearRgbToSrgb, srgbToLinearRgb } from './srgb';

/**
 * Matrix for converting linear sRGB to XYZ (D65)
 */
const SRGB_TO_XYZ = [
  [0.4123907992659595, 0.357584339383878, 0.1804807884018343],
  [0.21263900587151027, 0.715168678767756, 0.07219231536073371],
  [0.01933081871559182, 0.11919477979462598, 0.9505321522496607],
] as const;

/**
 * Matrix for converting XYZ to linear sRGB (D65)
 */
const XYZ_TO_SRGB = [
  [3.2409699419045226, -1.5373831775700939, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.20397695888897657, 1.0569715142428786],
] as const;

/**
 * Matrix for converting linear P3 to XYZ (D65)
 */
const P3_TO_XYZ = [
  [0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
  [0.2289745640697488, 0.6917385218365064, 0.079286914093745],
  [0.0000000000000000, 0.04511338185890264, 1.043944368900976],
] as const;

/**
 * Matrix for converting XYZ to linear P3
 */
const XYZ_TO_P3 = [
  [2.493496911941425, -0.9313836179191239, -0.40271078445071684],
  [-0.8294889695615747, 1.7626640603183463, 0.023624685841943577],
  [0.03584583024378447, -0.07617238926804182, 0.9568845240076872],
] as const;

/**
 * Convert linear sRGB to linear P3
 * @param r Linear red (0-1)
 * @param g Linear green (0-1)
 * @param b Linear blue (0-1)
 * @returns Linear P3 [r, g, b] (0-1, may be out of gamut)
 */
export function linearRgbToLinearP3(r: number, g: number, b: number): [number, number, number] {
  // Step 1: Linear sRGB to XYZ
  const x = SRGB_TO_XYZ[0][0] * r + SRGB_TO_XYZ[0][1] * g + SRGB_TO_XYZ[0][2] * b;
  const y = SRGB_TO_XYZ[1][0] * r + SRGB_TO_XYZ[1][1] * g + SRGB_TO_XYZ[1][2] * b;
  const z = SRGB_TO_XYZ[2][0] * r + SRGB_TO_XYZ[2][1] * g + SRGB_TO_XYZ[2][2] * b;

  // Step 2: XYZ to linear P3
  const rP3 = XYZ_TO_P3[0][0] * x + XYZ_TO_P3[0][1] * y + XYZ_TO_P3[0][2] * z;
  const gP3 = XYZ_TO_P3[1][0] * x + XYZ_TO_P3[1][1] * y + XYZ_TO_P3[1][2] * z;
  const bP3 = XYZ_TO_P3[2][0] * x + XYZ_TO_P3[2][1] * y + XYZ_TO_P3[2][2] * z;

  return [rP3, gP3, bP3];
}

/**
 * Convert linear P3 to linear sRGB
 * @param r Linear P3 red (0-1)
 * @param g Linear P3 green (0-1)
 * @param b Linear P3 blue (0-1)
 * @returns Linear sRGB [r, g, b] (0-1, may be out of gamut)
 */
export function linearP3ToLinearRgb(r: number, g: number, b: number): [number, number, number] {
  // Step 1: Linear P3 to XYZ
  const x = P3_TO_XYZ[0][0] * r + P3_TO_XYZ[0][1] * g + P3_TO_XYZ[0][2] * b;
  const y = P3_TO_XYZ[1][0] * r + P3_TO_XYZ[1][1] * g + P3_TO_XYZ[1][2] * b;
  const z = P3_TO_XYZ[2][0] * r + P3_TO_XYZ[2][1] * g + P3_TO_XYZ[2][2] * b;

  // Step 2: XYZ to linear sRGB
  const rSrgb = XYZ_TO_SRGB[0][0] * x + XYZ_TO_SRGB[0][1] * y + XYZ_TO_SRGB[0][2] * z;
  const gSrgb = XYZ_TO_SRGB[1][0] * x + XYZ_TO_SRGB[1][1] * y + XYZ_TO_SRGB[1][2] * z;
  const bSrgb = XYZ_TO_SRGB[2][0] * x + XYZ_TO_SRGB[2][1] * y + XYZ_TO_SRGB[2][2] * z;

  return [rSrgb, gSrgb, bSrgb];
}

/**
 * Decode gamma-encoded Display-P3 components to linear Display-P3.
 * Display-P3 uses the same sign-reflected transfer function as sRGB.
 */
export function p3ToLinearP3(r: number, g: number, b: number): [number, number, number] {
  return srgbToLinearRgb(r, g, b);
}

/**
 * Encode linear Display-P3 components for CSS and public Display-P3 values.
 * Display-P3 uses the same sign-reflected transfer function as sRGB.
 */
export function linearP3ToP3(r: number, g: number, b: number): [number, number, number] {
  return linearRgbToSrgb(r, g, b);
}

/**
 * Convert gamma-encoded Display-P3 components to internal linear sRGB.
 */
export function p3ToLinearRgb(r: number, g: number, b: number): [number, number, number] {
  const [rLinear, gLinear, bLinear] = p3ToLinearP3(r, g, b);
  return linearP3ToLinearRgb(rLinear, gLinear, bLinear);
}

/**
 * Convert internal linear sRGB to gamma-encoded Display-P3 components.
 */
export function linearRgbToP3(r: number, g: number, b: number): [number, number, number] {
  const [rLinear, gLinear, bLinear] = linearRgbToLinearP3(r, g, b);
  return linearP3ToP3(rLinear, gLinear, bLinear);
}
