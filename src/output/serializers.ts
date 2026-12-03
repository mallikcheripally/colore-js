import { InternalColor } from '../core/types';
import { linearToSrgb } from '../spaces/srgb';
import { srgbToHsl } from '../spaces/hsl';
import { srgbToHwb } from '../spaces/hwb';
import { linearRgbToOklab } from '../spaces/oklab';
import { oklabToOklch } from '../spaces/oklch';
import { linearRgbToXyz } from '../spaces/xyz';
import { xyzToLab } from '../spaces/lab';
import { labToLch } from '../spaces/lch';
import { linearRgbToLinearP3, linearRgbToP3 } from '../spaces/p3';

/** `toFixed` without a negative zero: rounding -0.000004 gives "0.00000", not "-0.00000". */
function fixed(value: number, digits: number): string {
  const text = value.toFixed(digits);
  return /^-0(\.0*)?$/.test(text) ? text.slice(1) : text;
}
import { clamp, round } from '../utils/math';

/**
 * Format alpha value for output
 * Strips trailing zeros and limits to 4 decimal places
 */
function formatAlpha(alpha: number): string {
  if (alpha === 1) {
    return '1';
  }
  const rounded = round(alpha, 4);
  if (rounded === 0) {
    return '0';
  }
  return rounded.toString().replace(/\.?0+$/, '');
}

/**
 * Convert InternalColor to hex string
 * @param internal InternalColor
 * @returns Hex string (lowercase, 6 or 8 digits)
 */
export function toHex(internal: InternalColor): string {
  const [rGamma, gGamma, bGamma] = [internal.r, internal.g, internal.b].map(v =>
    clamp(linearToSrgb(v), 0, 1)
  );

  const r = Math.round(rGamma * 255);
  const g = Math.round(gGamma * 255);
  const b = Math.round(bGamma * 255);

  const rHex = r.toString(16).padStart(2, '0');
  const gHex = g.toString(16).padStart(2, '0');
  const bHex = b.toString(16).padStart(2, '0');

  if (internal.alpha < 1) {
    const a = Math.round(clamp(internal.alpha, 0, 1) * 255);
    const aHex = a.toString(16).padStart(2, '0');
    return `#${rHex}${gHex}${bHex}${aHex}`;
  }

  return `#${rHex}${gHex}${bHex}`;
}

/**
 * Convert InternalColor to RGB string
 * @param internal InternalColor
 * @returns RGB string (modern syntax)
 */
export function toRgbString(internal: InternalColor): string {
  const [rGamma, gGamma, bGamma] = [internal.r, internal.g, internal.b].map(v =>
    clamp(linearToSrgb(v), 0, 1)
  );

  const r = Math.round(rGamma * 255);
  const g = Math.round(gGamma * 255);
  const b = Math.round(bGamma * 255);

  if (internal.alpha < 1) {
    return `rgb(${r} ${g} ${b} / ${formatAlpha(internal.alpha)})`;
  }

  return `rgb(${r} ${g} ${b})`;
}

export function toHslString(internal: InternalColor): string {
  const [rGamma, gGamma, bGamma] = [internal.r, internal.g, internal.b].map(v =>
    clamp(linearToSrgb(v), 0, 1)
  );

  const [h, s, l] = srgbToHsl(rGamma, gGamma, bGamma);

  const hInt = Math.round(h);
  const sInt = Math.round(s);
  const lInt = Math.round(l);

  if (internal.alpha < 1) {
    return `hsl(${hInt} ${sInt}% ${lInt}% / ${formatAlpha(internal.alpha)})`;
  }

  return `hsl(${hInt} ${sInt}% ${lInt}%)`;
}

export function toHwbString(internal: InternalColor): string {
  const [rGamma, gGamma, bGamma] = [internal.r, internal.g, internal.b].map(v =>
    clamp(linearToSrgb(v), 0, 1)
  );

  const [h, w, bk] = srgbToHwb(rGamma, gGamma, bGamma);

  const hInt = Math.round(h);
  const wInt = Math.round(w);
  const bInt = Math.round(bk);

  if (internal.alpha < 1) {
    return `hwb(${hInt} ${wInt}% ${bInt}% / ${formatAlpha(internal.alpha)})`;
  }

  return `hwb(${hInt} ${wInt}% ${bInt}%)`;
}

export function toOklabString(internal: InternalColor): string {
  const [l, a, b] = linearRgbToOklab(internal.r, internal.g, internal.b);

  const lStr = fixed(l, 5);
  const aStr = fixed(a, 5);
  const bStr = fixed(b, 5);

  if (internal.alpha < 1) {
    return `oklab(${lStr} ${aStr} ${bStr} / ${formatAlpha(internal.alpha)})`;
  }

  return `oklab(${lStr} ${aStr} ${bStr})`;
}

export function toOklchString(internal: InternalColor): string {
  const [lOklab, a, b] = linearRgbToOklab(internal.r, internal.g, internal.b);
  const [l, c, h] = oklabToOklch(lOklab, a, b);

  const lStr = fixed(l, 5);
  const cStr = fixed(c, 5);
  const hStr = fixed(h, 2);

  if (internal.alpha < 1) {
    return `oklch(${lStr} ${cStr} ${hStr} / ${formatAlpha(internal.alpha)})`;
  }

  return `oklch(${lStr} ${cStr} ${hStr})`;
}

export function toLabString(internal: InternalColor): string {
  const [x, y, z] = linearRgbToXyz(internal.r, internal.g, internal.b);
  const [l, a, b] = xyzToLab(x, y, z);

  const lStr = fixed(l, 2);
  const aStr = fixed(a, 2);
  const bStr = fixed(b, 2);

  if (internal.alpha < 1) {
    return `lab(${lStr} ${aStr} ${bStr} / ${formatAlpha(internal.alpha)})`;
  }

  return `lab(${lStr} ${aStr} ${bStr})`;
}

export function toLchString(internal: InternalColor): string {
  const [x, y, z] = linearRgbToXyz(internal.r, internal.g, internal.b);
  const [lLab, a, b] = xyzToLab(x, y, z);
  const [l, c, h] = labToLch(lLab, a, b);

  const lStr = fixed(l, 2);
  const cStr = fixed(c, 2);
  const hStr = fixed(h, 2);

  if (internal.alpha < 1) {
    return `lch(${lStr} ${cStr} ${hStr} / ${formatAlpha(internal.alpha)})`;
  }

  return `lch(${lStr} ${cStr} ${hStr})`;
}

export function toP3String(internal: InternalColor): string {
  const [r, g, b] = linearRgbToP3(internal.r, internal.g, internal.b);

  const rStr = fixed(r, 5);
  const gStr = fixed(g, 5);
  const bStr = fixed(b, 5);

  if (internal.alpha < 1) {
    return `color(display-p3 ${rStr} ${gStr} ${bStr} / ${formatAlpha(internal.alpha)})`;
  }

  return `color(display-p3 ${rStr} ${gStr} ${bStr})`;
}

function isInSrgbGamut(internal: InternalColor): boolean {
  const threshold = 0.0001; // Small tolerance for floating point errors
  return (
    internal.r >= -threshold &&
    internal.r <= 1 + threshold &&
    internal.g >= -threshold &&
    internal.g <= 1 + threshold &&
    internal.b >= -threshold &&
    internal.b <= 1 + threshold
  );
}

function isInP3Gamut(internal: InternalColor): boolean {
  const [r, g, b] = linearRgbToLinearP3(internal.r, internal.g, internal.b);
  const threshold = 0.0001;
  return (
    r >= -threshold &&
    r <= 1 + threshold &&
    g >= -threshold &&
    g <= 1 + threshold &&
    b >= -threshold &&
    b <= 1 + threshold
  );
}

/** Serialize as hex in sRGB, `color(display-p3 …)` in P3, or OKLCH outside both gamuts. */
export function toCssString(internal: InternalColor): string {
  if (isInSrgbGamut(internal)) {
    return toHex(internal);
  }

  if (isInP3Gamut(internal)) {
    return toP3String(internal);
  }

  return toOklchString(internal);
}

function formatMixComponent(value: number): string {
  const normalized = Object.is(value, -0) ? 0 : value;
  return normalized.toFixed(12).replace(/(?:\.0+|(?:(\.[0-9]*?)0+))$/, '$1');
}

/**
 * Serialize a color-mix() operand without terminal 8-bit/short-decimal
 * quantization. The selected syntax remains gamut-aware while retaining
 * enough precision for browser-side mixing and endpoint identity.
 */
export function toCssMixOperand(internal: InternalColor): string {
  let functionName: 'color(srgb' | 'color(display-p3' | 'oklch(';
  let components: [number, number, number];

  if (isInSrgbGamut(internal)) {
    functionName = 'color(srgb';
    components = [
      linearToSrgb(internal.r),
      linearToSrgb(internal.g),
      linearToSrgb(internal.b),
    ];
  } else if (isInP3Gamut(internal)) {
    functionName = 'color(display-p3';
    components = linearRgbToP3(internal.r, internal.g, internal.b);
  } else {
    functionName = 'oklch(';
    const [l, a, b] = linearRgbToOklab(internal.r, internal.g, internal.b);
    components = oklabToOklch(l, a, b);
  }

  const channels = components.map(formatMixComponent).join(' ');
  const alpha = internal.alpha === 1 ? '' : ` / ${formatMixComponent(internal.alpha)}`;
  const separator = functionName === 'oklch(' ? '' : ' ';
  return `${functionName}${separator}${channels}${alpha})`;
}
