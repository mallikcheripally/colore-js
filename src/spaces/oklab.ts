/**
 * OKLab color space conversions
 * Converts between linear sRGB and OKLab
 * Reference: Björn Ottosson, "A perceptual color space for image processing" (2020)
 */

/**
 * Matrix for converting linear sRGB to LMS (cone response)
 */
const SRGB_TO_LMS = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
] as const;

/**
 * Matrix for converting LMS' to OKLab
 */
const LMS_TO_OKLAB = [
  [0.2104542553, 0.7936177850, -0.0040720468],
  [1.9779984951, -2.4285922050, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.8086757660],
] as const;

/**
 * Matrix for converting OKLab to LMS'
 */
const OKLAB_TO_LMS = [
  [1.0000000000, 0.3963377774, 0.2158037573],
  [1.0000000000, -0.1055613458, -0.0638541728],
  [1.0000000000, -0.0894841775, -1.2914855480],
] as const;

/**
 * Matrix for converting LMS to linear sRGB
 */
const LMS_TO_SRGB = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.7076147010],
] as const;

/**
 * Convert linear RGB to OKLab
 * @param r Linear red (0-1)
 * @param g Linear green (0-1)
 * @param b Linear blue (0-1)
 * @returns OKLab [L, a, b] where L is 0-1, a and b are typically -0.4 to 0.4
 */
export function linearRgbToOklab(r: number, g: number, b: number): [number, number, number] {
  // Step 1: Linear sRGB to LMS
  const l = SRGB_TO_LMS[0][0] * r + SRGB_TO_LMS[0][1] * g + SRGB_TO_LMS[0][2] * b;
  const m = SRGB_TO_LMS[1][0] * r + SRGB_TO_LMS[1][1] * g + SRGB_TO_LMS[1][2] * b;
  const s = SRGB_TO_LMS[2][0] * r + SRGB_TO_LMS[2][1] * g + SRGB_TO_LMS[2][2] * b;

  // Step 2: Cube root of LMS
  const lPrime = Math.cbrt(l);
  const mPrime = Math.cbrt(m);
  const sPrime = Math.cbrt(s);

  // Step 3: LMS' to OKLab
  const L = LMS_TO_OKLAB[0][0] * lPrime + LMS_TO_OKLAB[0][1] * mPrime + LMS_TO_OKLAB[0][2] * sPrime;
  const a = LMS_TO_OKLAB[1][0] * lPrime + LMS_TO_OKLAB[1][1] * mPrime + LMS_TO_OKLAB[1][2] * sPrime;
  const bOk = LMS_TO_OKLAB[2][0] * lPrime + LMS_TO_OKLAB[2][1] * mPrime + LMS_TO_OKLAB[2][2] * sPrime;

  return [L, a, bOk];
}

/**
 * Convert OKLab to linear RGB
 * @param L Lightness (0-1)
 * @param a a* component (typically -0.4 to 0.4)
 * @param b b* component (typically -0.4 to 0.4)
 * @returns Linear RGB [r, g, b] (0-1, may be out of gamut)
 */
export function oklabToLinearRgb(L: number, a: number, b: number): [number, number, number] {
  // Step 1: OKLab to LMS'
  const lPrime = OKLAB_TO_LMS[0][0] * L + OKLAB_TO_LMS[0][1] * a + OKLAB_TO_LMS[0][2] * b;
  const mPrime = OKLAB_TO_LMS[1][0] * L + OKLAB_TO_LMS[1][1] * a + OKLAB_TO_LMS[1][2] * b;
  const sPrime = OKLAB_TO_LMS[2][0] * L + OKLAB_TO_LMS[2][1] * a + OKLAB_TO_LMS[2][2] * b;

  // Step 2: Cube of LMS'
  const l = lPrime * lPrime * lPrime;
  const m = mPrime * mPrime * mPrime;
  const s = sPrime * sPrime * sPrime;

  // Step 3: LMS to linear sRGB
  const r = LMS_TO_SRGB[0][0] * l + LMS_TO_SRGB[0][1] * m + LMS_TO_SRGB[0][2] * s;
  const g = LMS_TO_SRGB[1][0] * l + LMS_TO_SRGB[1][1] * m + LMS_TO_SRGB[1][2] * s;
  const bRgb = LMS_TO_SRGB[2][0] * l + LMS_TO_SRGB[2][1] * m + LMS_TO_SRGB[2][2] * s;

  return [r, g, bRgb];
}
