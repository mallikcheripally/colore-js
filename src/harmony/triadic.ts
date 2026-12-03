/**
 * Color harmonies: hue rotations in OKLCH that stay in the input's gamut.
 *
 * A harmony is "the same color at another hue", so each partner keeps the
 * input's lightness and as much of its chroma as the input's gamut allows at
 * the new hue. A hex input gets displayable sRGB partners; a Display P3 input
 * stays in P3; anything wider is left as is. Chroma is reduced at the exact
 * rotated hue, so the spacing stays exactly 120° (or 180°).
 */

import { InternalColor } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { isInGamut, maxChromaInGamut } from '../spaces/gamut';
import { normalizeHue } from '../utils/math';

function rotateInGamut(color: InternalColor, degrees: number): InternalColor {
  const [l, a, b] = linearRgbToOklab(color.r, color.g, color.b);
  const [lightness, chroma, hue] = oklabToOklch(l, a, b);
  const gamut = isInGamut(color, 'srgb') ? 'srgb' : isInGamut(color, 'p3') ? 'p3' : undefined;
  const rotated = normalizeHue(hue + degrees);
  const fitted = gamut && lightness > 0 && lightness < 1
    ? Math.min(chroma, maxChromaInGamut(lightness, rotated, gamut))
    : chroma;
  const [rl, ra, rb] = oklchToOklab(lightness, fitted, rotated);
  const [r, g, bl] = oklabToLinearRgb(rl, ra, rb);
  return { r, g, b: bl, alpha: color.alpha };
}

/**
 * The complementary color: hue + 180° in OKLCH, kept in the input's gamut.
 */
export function complement(color: InternalColor): InternalColor {
  return rotateInGamut(color, 180);
}

/**
 * Triadic colors: the input and two partners at +120° and +240° in OKLCH,
 * kept in the input's gamut.
 * @returns [original, hue+120, hue+240]
 */
export function triadic(color: InternalColor): [InternalColor, InternalColor, InternalColor] {
  return [{ ...color }, rotateInGamut(color, 120), rotateInGamut(color, 240)];
}
