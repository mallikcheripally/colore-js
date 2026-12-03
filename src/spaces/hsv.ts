/**
 * HSV (Hue, Saturation, Value) color space conversions
 * Converts between nominal sRGB/HSV ranges while retaining extended coordinates.
 */

import { normalizeHue } from '../utils/math';

/**
 * Convert sRGB to HSV
 * @param r Red component (nominally 0-1; extended values allowed)
 * @param g Green component (nominally 0-1; extended values allowed)
 * @param b Blue component (nominally 0-1; extended values allowed)
 * @returns HSV [h, s, v], with nominal ranges h 0-360 and s/v 0-100; values may be extended
 */
export function srgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  const v = max;

  if (delta === 0) {
    return [0, 0, v * 100];
  }

  const s = delta / max;

  let h: number;
  if (max === r) {
    h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
  } else if (max === g) {
    h = ((b - r) / delta + 2) / 6;
  } else {
    h = ((r - g) / delta + 4) / 6;
  }

  return [normalizeHue(h * 360), s * 100, v * 100];
}

/**
 * Convert HSV to sRGB
 * @param h Hue in degrees (0-360)
 * @param s Saturation percentage (0-100)
 * @param v Value percentage (0-100)
 * @returns sRGB [r, g, b] (0-1)
 */
export function hsvToSrgb(h: number, s: number, v: number): [number, number, number] {
  h = normalizeHue(h) / 360;
  s = s / 100;
  v = v / 100;

  if (s === 0) {
    return [v, v, v];
  }

  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);

  const remainder = i % 6;

  switch (remainder) {
    case 0:
      return [v, t, p];
    case 1:
      return [q, v, p];
    case 2:
      return [p, v, t];
    case 3:
      return [p, q, v];
    case 4:
      return [t, p, v];
    case 5:
      return [v, p, q];
    default:
      return [v, v, v];
  }
}
