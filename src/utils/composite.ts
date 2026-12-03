/**
 * Alpha compositing utilities for CSS-rendered colors.
 *
 * Internal colors use linear sRGB, but ordinary CSS alpha compositing is
 * evaluated over gamma-encoded sRGB channel values. Results are converted
 * back to the internal linear representation.
 */

import type { InternalColor } from '../core/types';
import { linearToSrgb, srgbToLinear } from '../spaces/srgb';

/**
 * Composite a foreground over an opaque background using source-over in
 * encoded sRGB, matching the displayed result of ordinary CSS colors.
 * Inputs and output use Colore's internal linear-sRGB representation.
 */
export function compositeOver(
  fg: InternalColor,
  bg: InternalColor
): InternalColor {
  if (fg.alpha <= 0) {
    return { ...bg, alpha: 1 };
  }
  if (fg.alpha >= 1) {
    return { ...fg, alpha: 1 };
  }

  const compositeChannel = (fgChannel: number, bgChannel: number): number => {
    const encodedFg = linearToSrgb(fgChannel);
    const encodedBg = linearToSrgb(bgChannel);
    const encoded = encodedFg * fg.alpha + encodedBg * (1 - fg.alpha);
    return srgbToLinear(encoded);
  };

  return {
    r: compositeChannel(fg.r, bg.r),
    g: compositeChannel(fg.g, bg.g),
    b: compositeChannel(fg.b, bg.b),
    alpha: 1,
  };
}

/**
 * Prepare colors for contrast calculation by compositing to fully opaque
 * @param fg - Foreground color in linear sRGB
 * @param bg - Background color in linear sRGB; treated as the opaque backdrop
 * @param assumedBase - Base color for compositing (default: white)
 * @returns Fully opaque foreground and background colors
 */
export function prepareForContrast(
  fg: InternalColor,
  bg: InternalColor,
  assumedBase?: InternalColor
): { fg: InternalColor; bg: InternalColor } {
  const suppliedBase = assumedBase ?? { r: 1, g: 1, b: 1, alpha: 1 };
  // Contrast needs an opaque rendered canvas. A supplied base contributes its
  // color as that canvas; its own alpha is not another unresolved layer.
  const base = { ...suppliedBase, alpha: 1 };

  const opaqueBg = bg.alpha < 1 ? compositeOver(bg, base) : bg;

  const opaqueFg = fg.alpha < 1 ? compositeOver(fg, opaqueBg) : fg;

  return { fg: opaqueFg, bg: opaqueBg };
}
