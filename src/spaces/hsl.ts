/**
 * HSL (Hue, Saturation, Lightness) color space conversions
 * Converts between nominal sRGB/HSL ranges while retaining extended coordinates.
 */

import { normalizeHue } from '../utils/math';

/**
 * Convert sRGB to HSL
 * @param r Red component (nominally 0-1; extended values allowed)
 * @param g Green component (nominally 0-1; extended values allowed)
 * @param b Blue component (nominally 0-1; extended values allowed)
 * @returns HSL [h, s, l], with nominal ranges h 0-360 and s/l 0-100; values may be extended
 */
export function srgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  const l = (max + min) / 2;

  if (delta === 0) {
    return [0, 0, l * 100];
  }

  const s = delta / (1 - Math.abs(2 * l - 1));

  let h: number;
  if (max === r) {
    h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
  } else if (max === g) {
    h = ((b - r) / delta + 2) / 6;
  } else {
    h = ((r - g) / delta + 4) / 6;
  }

  return [normalizeHue(h * 360), s * 100, l * 100];
}

/**
 * Convert HSL to sRGB
 * @param h Hue in degrees (0-360)
 * @param s Saturation percentage (0-100)
 * @param l Lightness percentage (0-100)
 * @returns sRGB [r, g, b] (0-1)
 */
export function hslToSrgb(h: number, s: number, l: number): [number, number, number] {
  h = normalizeHue(h) / 360;
  s = s / 100;
  l = l / 100;

  if (s === 0) {
    return [l, l, l];
  }

  const hueToRgb = (p: number, q: number, t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  const r = hueToRgb(p, q, h + 1 / 3);
  const g = hueToRgb(p, q, h);
  const b = hueToRgb(p, q, h - 1 / 3);

  return [r, g, b];
}
