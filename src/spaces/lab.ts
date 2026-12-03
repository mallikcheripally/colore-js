/**
 * CIE Lab color space conversions
 * Converts between internal D65 XYZ and CSS CIE Lab (D50)
 */

import { D50_WHITE_POINT } from '../core/constants';
import { xyzD50ToD65, xyzD65ToD50 } from './chromaticAdaptation';

function labF(t: number): number {
  const delta = 6 / 29; // ≈ 0.206897
  const threshold = delta * delta * delta; // ≈ 0.008856

  if (t > threshold) {
    return Math.cbrt(t);
  }
  return t / (3 * delta * delta) + 4 / 29;
}

function labFInv(t: number): number {
  const delta = 6 / 29; // ≈ 0.206897

  if (t > delta) {
    return t * t * t;
  }
  return 3 * delta * delta * (t - 4 / 29);
}

/**
 * Convert CIE XYZ to CIE Lab
 * @param x X component
 * @param y Y component (luminance)
 * @param z Z component
 * @returns Lab [l, a, b] where l is 0-100, a and b are typically -125 to 125
 */
export function xyzToLab(x: number, y: number, z: number): [number, number, number] {
  const [xD50, yD50, zD50] = xyzD65ToD50(x, y, z);
  const xn = xD50 / D50_WHITE_POINT.X;
  const yn = yD50 / D50_WHITE_POINT.Y;
  const zn = zD50 / D50_WHITE_POINT.Z;

  const fx = labF(xn);
  const fy = labF(yn);
  const fz = labF(zn);

  const l = 116 * fy - 16;
  const a = 500 * (fx - fy);
  const b = 200 * (fy - fz);

  return [l, a, b];
}

/**
 * Convert CIE Lab to CIE XYZ
 * @param l Lightness (0-100)
 * @param a a* component (typically -125 to 125)
 * @param b b* component (typically -125 to 125)
 * @returns XYZ [x, y, z]
 */
export function labToXyz(l: number, a: number, b: number): [number, number, number] {
  const fy = (l + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const xn = labFInv(fx);
  const yn = labFInv(fy);
  const zn = labFInv(fz);

  const x = xn * D50_WHITE_POINT.X;
  const y = yn * D50_WHITE_POINT.Y;
  const z = zn * D50_WHITE_POINT.Z;

  return xyzD50ToD65(x, y, z);
}
