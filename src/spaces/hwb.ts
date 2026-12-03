/**
 * HWB (Hue, Whiteness, Blackness) color space conversions
 * Converts between nominal sRGB/HWB ranges while retaining extended coordinates.
 */

import { normalizeHue } from '../utils/math';

/**
 * Convert sRGB to HWB
 * @param r Red component (nominally 0-1; extended values allowed)
 * @param g Green component (nominally 0-1; extended values allowed)
 * @param b Blue component (nominally 0-1; extended values allowed)
 * @returns HWB [h, w, bk], with nominal ranges h 0-360 and w/bk 0-100; values may be extended
 */
export function srgbToHwb(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h: number;
  if (delta === 0) {
    h = 0;
  } else if (max === r) {
    h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
  } else if (max === g) {
    h = ((b - r) / delta + 2) / 6;
  } else {
    h = ((r - g) / delta + 4) / 6;
  }

  const w = min;
  const bk = 1 - max;

  return [normalizeHue(h * 360), w * 100, bk * 100];
}

/**
 * Convert HWB to sRGB
 * @param h Hue in degrees (0-360)
 * @param w Whiteness percentage (0-100)
 * @param bk Blackness percentage (0-100)
 * @returns sRGB [r, g, b] (0-1)
 */
export function hwbToSrgb(h: number, w: number, bk: number): [number, number, number] {
  h = normalizeHue(h);
  w = w / 100;
  bk = bk / 100;

  // If W + B >= 1, the color is a gray
  if (w + bk >= 1) {
    const gray = w / (w + bk);
    return [gray, gray, gray];
  }

  // Calculate RGB from hue at full saturation
  const hueToRgb = (hDeg: number): [number, number, number] => {
    const hNorm = hDeg / 360;
    const i = Math.floor(hNorm * 6);
    const f = hNorm * 6 - i;
    const remainder = i % 6;

    switch (remainder) {
      case 0:
        return [1, f, 0];
      case 1:
        return [1 - f, 1, 0];
      case 2:
        return [0, 1, f];
      case 3:
        return [0, 1 - f, 1];
      case 4:
        return [f, 0, 1];
      case 5:
        return [1, 0, 1 - f];
      default:
        return [1, 0, 0];
    }
  };

  const [rBase, gBase, bBase] = hueToRgb(h);

  const ratio = 1 - w - bk;
  const r = rBase * ratio + w;
  const g = gBase * ratio + w;
  const b = bBase * ratio + w;

  return [r, g, b];
}
