/**
 * CIE XYZ color space conversions
 * Converts between linear sRGB and CIE XYZ (D65 illuminant)
 */

/**
 * Matrix for converting linear sRGB to XYZ (D65)
 */
const RGB_TO_XYZ_MATRIX = [
  [0.4123907992659595, 0.357584339383878, 0.1804807884018343],
  [0.21263900587151027, 0.715168678767756, 0.07219231536073371],
  [0.01933081871559182, 0.11919477979462598, 0.9505321522496607],
] as const;

/**
 * Matrix for converting XYZ to linear sRGB (D65)
 */
const XYZ_TO_RGB_MATRIX = [
  [3.2409699419045226, -1.5373831775700939, -0.4986107602930034],
  [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559],
  [0.05563007969699366, -0.2039769606409152, 1.0569715142428786],
] as const;

/**
 * Convert linear RGB to CIE XYZ
 * @param r Linear red (0-1)
 * @param g Linear green (0-1)
 * @param b Linear blue (0-1)
 * @returns XYZ [x, y, z]
 */
export function linearRgbToXyz(r: number, g: number, b: number): [number, number, number] {
  const x = RGB_TO_XYZ_MATRIX[0][0] * r + RGB_TO_XYZ_MATRIX[0][1] * g + RGB_TO_XYZ_MATRIX[0][2] * b;
  const y = RGB_TO_XYZ_MATRIX[1][0] * r + RGB_TO_XYZ_MATRIX[1][1] * g + RGB_TO_XYZ_MATRIX[1][2] * b;
  const z = RGB_TO_XYZ_MATRIX[2][0] * r + RGB_TO_XYZ_MATRIX[2][1] * g + RGB_TO_XYZ_MATRIX[2][2] * b;

  return [x, y, z];
}

/**
 * Convert CIE XYZ to linear RGB
 * @param x X component
 * @param y Y component (luminance)
 * @param z Z component
 * @returns Linear RGB [r, g, b] (0-1, may be out of gamut)
 */
export function xyzToLinearRgb(x: number, y: number, z: number): [number, number, number] {
  const r = XYZ_TO_RGB_MATRIX[0][0] * x + XYZ_TO_RGB_MATRIX[0][1] * y + XYZ_TO_RGB_MATRIX[0][2] * z;
  const g = XYZ_TO_RGB_MATRIX[1][0] * x + XYZ_TO_RGB_MATRIX[1][1] * y + XYZ_TO_RGB_MATRIX[1][2] * z;
  const b = XYZ_TO_RGB_MATRIX[2][0] * x + XYZ_TO_RGB_MATRIX[2][1] * y + XYZ_TO_RGB_MATRIX[2][2] * z;

  return [r, g, b];
}
