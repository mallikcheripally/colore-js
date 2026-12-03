import type { ColorInput, ColorValue, InternalColor } from './types';
import { ColorError } from './types';
import { parse } from '../parse/parser';
import { srgbToLinearRgb } from '../spaces/srgb';
import { toLinear, type CoordinateSpace } from '../spaces/convert';
import { assertFiniteInternalColor } from './invariants';
import { readInteroperableColor } from './interoperability';
import type { Color } from './Color';

type InputRecord = Record<string, unknown>;

function isRecord(value: unknown): value is InputRecord {
  return typeof value === 'object' && value !== null;
}

function readFinite(record: InputRecord, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ColorError(`${key} must be a finite number, got ${value}`);
  }
  return value;
}

function hasFiniteKeys(record: InputRecord, keys: string[]): boolean {
  return keys.every(key => typeof record[key] === 'number' && Number.isFinite(record[key]));
}

function readAlpha(record: InputRecord, tagged: boolean, allowShortAlpha = true): number {
  const key = tagged
    ? ('alpha' in record ? 'alpha' : allowShortAlpha ? 'a' : 'alpha')
    : ('a' in record ? 'a' : 'alpha');
  if (!(key in record)) return 1;
  const alpha = readFinite(record, key);
  if (alpha < 0 || alpha > 1) {
    throw new ColorError(`Alpha must be a finite number between 0 and 1, got ${alpha}`);
  }
  return alpha;
}

/**
 * True when every value is within 0–1 and at least one is fractional: the
 * shape of a 0–1 float color (Figma, three.js, Canvas APIs) passed where a
 * 0–100 or 0–255 range is expected. Reading it literally gives near-black.
 */
function looksLikeUnitFloats(values: number[]): boolean {
  return values.every(v => v >= 0 && v <= 1) && values.some(v => !Number.isInteger(v));
}

/** `{ space: 'srgb' }`: gamma-encoded 0–1, like CSS `color(srgb ...)`. */
function fromTaggedSrgb(record: InputRecord): InternalColor {
  const channels = [readFinite(record, 'r'), readFinite(record, 'g'), readFinite(record, 'b')];
  if (channels.some(v => Math.abs(v) > 2)) {
    throw new ColorError(
      `space: 'srgb' channels are 0–1 like CSS color(srgb ...), got { r: ${channels[0]}, g: ${channels[1]}, b: ${channels[2]} }. ` +
      `For 0–255 channels, drop the space tag: { r, g, b }`
    );
  }
  const [r, g, b] = toLinear('srgb', channels[0], channels[1], channels[2]);
  return { r, g, b, alpha: readAlpha(record, true) };
}

function fromSrgb(record: InputRecord, tagged: boolean): InternalColor {
  const channels = [readFinite(record, 'r'), readFinite(record, 'g'), readFinite(record, 'b')];
  if (looksLikeUnitFloats(channels)) {
    throw new ColorError(
      `RGB object channels are 0–255, got { r: ${channels[0]}, g: ${channels[1]}, b: ${channels[2]} }, ` +
      `which looks like 0–1 floats (Figma, three.js). Tag it as 0–1 sRGB: ` +
      `{ space: 'srgb', r: ${channels[0]}, g: ${channels[1]}, b: ${channels[2]} }`
    );
  }
  const [r, g, b] = srgbToLinearRgb(channels[0] / 255, channels[1] / 255, channels[2] / 255);
  return { r, g, b, alpha: readAlpha(record, tagged) };
}

function assertPercentChannels(record: InputRecord, k1: string, k2: string, label: string): void {
  const v1 = readFinite(record, k1);
  const v2 = readFinite(record, k2);
  if (looksLikeUnitFloats([v1, v2])) {
    throw new ColorError(
      `${label} ${k1} and ${k2} are 0–100, got ${k1}: ${v1}, ${k2}: ${v2}, which looks like 0–1 fractions. ` +
      `Multiply by 100 (${k1}: ${Number((v1 * 100).toFixed(6))}, ${k2}: ${Number((v2 * 100).toFixed(6))})`
    );
  }
}

/** OKLab/OKLCH lightness is 0–1; reject percent-style values like 54. */
function readOkLightness(record: InputRecord, label: string): number {
  const l = readFinite(record, 'l');
  if (l > 1 + 1e-4 || l < -1e-4) {
    const hint = l >= 2 && l <= 100 ? `. For ${l}%, pass ${Number((l / 100).toFixed(6))}` : '';
    throw new ColorError(`${label} lightness must be between 0 and 1, got ${l}${hint}`);
  }
  return l;
}

type CoordinateObjectSpace = Exclude<CoordinateSpace, 'srgb'>;

const OBJECT_KEYS: Record<CoordinateObjectSpace, [string, string, string]> = {
  hsl: ['h', 's', 'l'],
  hsv: ['h', 's', 'v'],
  hwb: ['h', 'w', 'b'],
  lab: ['l', 'a', 'b'],
  lch: ['l', 'c', 'h'],
  oklab: ['l', 'a', 'b'],
  oklch: ['l', 'c', 'h'],
  xyz: ['x', 'y', 'z'],
  p3: ['r', 'g', 'b'],
};

/**
 * Read a `{ h, s, l }`, `{ space: 'oklch', l, c, h }`, ... object. HSL, HSV
 * and HWB take alpha as `a` or `alpha`; the others only as `alpha`, since
 * Lab/OKLab use `a` as a channel.
 */
function fromCoordinates(record: InputRecord, space: CoordinateObjectSpace, tagged: boolean): InternalColor {
  const [k0, k1, k2] = OBJECT_KEYS[space];
  const cylindricalSrgb = space === 'hsl' || space === 'hsv' || space === 'hwb';
  if (cylindricalSrgb) assertPercentChannels(record, k1, k2, space.toUpperCase());
  const first = space === 'oklab' || space === 'oklch'
    ? readOkLightness(record, space === 'oklab' ? 'OKLab' : 'OKLCH')
    : readFinite(record, k0);
  const [r, g, b] = toLinear(space, first, readFinite(record, k1), readFinite(record, k2));
  return { r, g, b, alpha: cylindricalSrgb ? readAlpha(record, tagged) : readAlpha(record, true, false) };
}

export function toColorValue(color: InternalColor): ColorValue {
  const finite = assertFiniteInternalColor(color, 'Color value conversion');
  return { space: 'srgb-linear', r: finite.r, g: finite.g, b: finite.b, alpha: finite.alpha };
}

function normalizeColorInputUnchecked(input: ColorInput | Color): InternalColor {
  if (typeof input === 'string') return parse(input);

  if (typeof input === 'number') {
    if (!Number.isInteger(input) || input < 0 || input > 0xffffff) {
      throw new ColorError(`Invalid color number: ${input} (must be 0x000000 to 0xFFFFFF)`);
    }
    return parse(`#${input.toString(16).padStart(6, '0')}`);
  }

  if (!isRecord(input)) {
    throw new ColorError(`Invalid color input: ${input}`);
  }

  const interoperable = readInteroperableColor(input);
  if (interoperable !== undefined) return interoperable;

  if (input.space !== undefined) {
    switch (input.space) {
      case 'srgb-linear':
        return {
          r: readFinite(input, 'r'),
          g: readFinite(input, 'g'),
          b: readFinite(input, 'b'),
          alpha: readAlpha(input, true),
        };
      case 'srgb': return fromTaggedSrgb(input);
      case 'hsl':
      case 'hsv':
      case 'hwb':
      case 'lab':
      case 'lch':
      case 'oklab':
      case 'oklch':
      case 'xyz':
      case 'p3':
        return fromCoordinates(input, input.space as CoordinateObjectSpace, true);
      default:
        throw new ColorError(`Unsupported object color space: ${String(input.space)}`);
    }
  }

  if (hasFiniteKeys(input, ['r', 'g', 'b'])) return fromSrgb(input, false);
  if (hasFiniteKeys(input, ['h', 's', 'l'])) return fromCoordinates(input, 'hsl', false);
  if (hasFiniteKeys(input, ['h', 's', 'v'])) return fromCoordinates(input, 'hsv', false);
  if (hasFiniteKeys(input, ['h', 'w', 'b'])) return fromCoordinates(input, 'hwb', false);

  if (hasFiniteKeys(input, ['l', 'a', 'b'])) {
    throw new ColorError(`Ambiguous { l, a, b } input: add space: 'lab' or space: 'oklab'`);
  }
  if (hasFiniteKeys(input, ['l', 'c', 'h'])) {
    throw new ColorError(`Ambiguous { l, c, h } input: add space: 'lch' or space: 'oklch'`);
  }

  throw new ColorError(`Unable to determine color space from object: ${JSON.stringify(input)}`);
}

export function normalizeColorInput(input: ColorInput | Color): InternalColor {
  return assertFiniteInternalColor(
    normalizeColorInputUnchecked(input),
    'Color input conversion',
  );
}
