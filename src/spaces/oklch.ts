import { normalizeHue, degToRad, radToDeg } from '../utils/math';

/**
 * Convert OKLab to OKLCH
 * @param l Lightness (0-1)
 * @param a a* component
 * @param b b* component
 * @returns OKLCH [l, c, h] where l is 0-1, c is chroma, h is hue (0-360)
 */
export function oklabToOklch(l: number, a: number, b: number): [number, number, number] {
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
 * Convert OKLCH to OKLab
 * @param l Lightness (0-1)
 * @param c Chroma
 * @param h Hue in degrees (0-360)
 * @returns OKLab [l, a, b]
 */
export function oklchToOklab(l: number, c: number, h: number): [number, number, number] {
  h = normalizeHue(h);

  const hRad = degToRad(h);

  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  return [l, a, b];
}
