/**
 * APCA contrast calculation (draft perceptual-contrast method; not part of a finalized WCAG standard)
 * Implements APCA W3 algorithm version 0.0.98G-4g
 * Reference: https://github.com/Myndex/apca-w3
 */

import { InternalColor } from '../core/types';
import { linearToSrgb } from '../spaces/srgb';
import { prepareForContrast } from '../utils/composite';

export interface PreparedApcaBackground {
  readonly color: InternalColor;
  readonly luminance: number;
}

function apcaLuminance(color: InternalColor): number {
  const linearize = (channel: number): number => {
    const encoded = linearToSrgb(channel);
    return Math.sign(encoded) * Math.pow(Math.abs(encoded), 2.4);
  };
  const luminance =
    0.2126729 * linearize(color.r) +
    0.7151522 * linearize(color.g) +
    0.0721750 * linearize(color.b);
  return luminance <= 0.022
    ? luminance + Math.pow(0.022 - luminance, 1.414)
    : luminance;
}

function apcaLcFromLuminance(YText: number, YBg: number): number {
  let SAPC = 0;
  if (Math.abs(YBg - YText) < 0.0005) {
    SAPC = 0;
  } else if (YBg > YText) {
    SAPC = (Math.pow(YBg, 0.56) - Math.pow(YText, 0.57)) * 1.14;
  } else {
    SAPC = (Math.pow(YBg, 0.65) - Math.pow(YText, 0.62)) * 1.14;
  }

  if (Math.abs(SAPC) < 0.1) return 0;
  return (SAPC > 0 ? SAPC - 0.027 : SAPC + 0.027) * 100;
}

/** Prepare the invariant rendered background once for repeated APCA checks. */
export function prepareApcaBackground(
  background: InternalColor,
  assumedBase?: InternalColor
): PreparedApcaBackground {
  const color = background.alpha >= 1 && assumedBase === undefined
    ? background
    : prepareForContrast(
      { r: 0, g: 0, b: 0, alpha: 1 },
      background,
      assumedBase
    ).bg;
  return { color, luminance: apcaLuminance(color) };
}

/** Evaluate only canonical APCA Lc against a prepared background. */
export function contrastApcaLcPrepared(
  textColor: InternalColor,
  background: PreparedApcaBackground
): number {
  const renderedText = textColor.alpha >= 1
    ? textColor
    : prepareForContrast(textColor, background.color).fg;
  return apcaLcFromLuminance(apcaLuminance(renderedText), background.luminance);
}

/**
 * Calculate APCA contrast between text and background colors
 * @param textColor Text color
 * @param bgColor Background color
 * @returns Signed APCA Lc: positive for dark text on light, negative for light on dark
 */
export function contrastApca(
  textColor: InternalColor,
  bgColor: InternalColor,
  assumedBase?: InternalColor
): number {
  const { fg, bg } = prepareForContrast(textColor, bgColor, assumedBase);
  const Lc = apcaLcFromLuminance(apcaLuminance(fg), apcaLuminance(bg));

  return Lc;
}
