import { ColorError, type InternalColor } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { normalizeHue } from '../utils/math';
import { assertOptions, assertUnitRatio } from '../utils/options';

/** OKLCH channels to set. Omitted channels keep the color's own value. */
export interface OklchChannels {
  /** Lightness, 0–1. */
  l?: number;
  /** Chroma, 0 and up (sRGB tops out near 0.37, CSS `100%` is 0.4). */
  c?: number;
  /** Hue in degrees; any finite value, normalized to 0–360. */
  h?: number;
}

const KEYS = ['l', 'c', 'h'] as const;

/** Below this chroma a color is treated as gray, whose hue is meaningless. */
const ACHROMATIC = 1e-4;

/**
 * Return `color` with the given OKLCH channels replaced. Alpha is kept. The
 * result is not gamut-mapped, like `lighten` and `saturate`: a chroma the
 * caller asked for is kept, and `toCss` serializes it beyond sRGB if needed.
 */
export function setOklch(color: InternalColor, channels: OklchChannels): InternalColor {
  assertOptions('setOklch', channels, KEYS);
  const { l, c, h } = channels;
  if (l === undefined && c === undefined && h === undefined) {
    throw new ColorError('setOklch needs at least one of l, c or h, for example setOklch(color, { l: 0.6 })');
  }
  if (l !== undefined) assertUnitRatio('setOklch l (OKLCH lightness)', l);
  if (c !== undefined) {
    if (typeof c !== 'number' || !Number.isFinite(c) || c < 0) {
      throw new ColorError(`setOklch c (OKLCH chroma) must be a finite number of 0 or more, got ${String(c)}`);
    }
    if (c > 1) {
      throw new ColorError(
        `setOklch c (OKLCH chroma) is a number around 0–0.4 (CSS 100% is 0.4), got ${c}. ` +
          `For ${c}%, pass ${Number(((c / 100) * 0.4).toFixed(6))}`
      );
    }
  }
  if (h !== undefined && (typeof h !== 'number' || !Number.isFinite(h))) {
    throw new ColorError(`setOklch h (OKLCH hue) must be a finite number of degrees, got ${String(h)}`);
  }

  const [okL, okA, okB] = linearRgbToOklab(color.r, color.g, color.b);
  const [L, C, H] = oklabToOklch(okL, okA, okB);
  const chroma = c ?? C;
  if (h === undefined && C < ACHROMATIC && chroma >= ACHROMATIC) {
    throw new ColorError(
      'setOklch cannot add chroma to a gray: it has no hue to keep. Pass h too, for example { c: 0.1, h: 250 }'
    );
  }

  const [nl, na, nb] = oklchToOklab(l ?? L, chroma, h === undefined ? H : normalizeHue(h));
  const [r, g, b] = oklabToLinearRgb(nl, na, nb);
  return { r, g, b, alpha: color.alpha };
}
