import { normalizeHue, degToRad, radToDeg } from '../utils/math';

/**
 * Convert CIE Lab to CIE LCH
 * @param l Lightness (0-100)
 * @param a a* component
 * @param b b* component
 * @returns LCH [l, c, h] where l is 0-100, c is chroma (0-150+), h is hue (0-360)
 */
export function labToLch(l: number, a: number, b: number): [number, number, number] {
  const c = Math.sqrt(a * a + b * b);

  let h = radToDeg(Math.atan2(b, a));

  h = normalizeHue(h);

  // For achromatic colors (c ≈ 0), set hue to 0
  if (c < 0.0001) {
    h = 0;
  }

  return [l, c, h];
}

/**
 * Convert CIE LCH to CIE Lab
 * @param l Lightness (0-100)
 * @param c Chroma (0-150+)
 * @param h Hue in degrees (0-360)
 * @returns Lab [l, a, b]
 */
export function lchToLab(l: number, c: number, h: number): [number, number, number] {
  h = normalizeHue(h);

  const hRad = degToRad(h);

  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  return [l, a, b];
}
