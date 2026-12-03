import { NAMED_COLORS } from '../core/constants';

export type DetectedFormat =
  | 'hex'
  | 'hex-alpha'
  | 'rgb'
  | 'rgba'
  | 'hsl'
  | 'hsla'
  | 'hwb'
  | 'lab'
  | 'lch'
  | 'oklab'
  | 'oklch'
  | 'p3'
  | 'srgb-color'
  | 'color-mix'
  | 'named'
  | 'transparent';

/** Recognize color syntax without parsing channel values. Return `null` for unrecognized syntax. */
export function detectFormat(input: string): DetectedFormat | null {
  if (!input || typeof input !== 'string') {
    return null;
  }

  const normalized = input.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  if (normalized === 'transparent') {
    return 'transparent';
  }

  // Check for hex format (#RGB, #RRGGBB, #RGBA, #RRGGBBAA)
  if (normalized.startsWith('#')) {
    const hexPart = normalized.slice(1);
    if (/^[0-9a-f]+$/i.test(hexPart)) {
      const len = hexPart.length;
      if (len === 3 || len === 6) {
        return 'hex';
      }
      if (len === 4 || len === 8) {
        return 'hex-alpha';
      }
    }
    return null;
  }

  if (normalized.includes('(')) {
    const funcMatch = normalized.match(/^([a-z-]+)\s*\(/i);
    if (!funcMatch) {
      return null;
    }

    const funcName = funcMatch[1].toLowerCase();

    switch (funcName) {
      case 'rgb': {
        // Check if it contains alpha (4 values or / separator)
        const rgbContent = normalized.slice(funcMatch[0].length, -1).trim();
        if (!rgbContent) {
          return null;
        }
        if (rgbContent.includes('/') || (rgbContent.split(/[\s,]+/).filter(Boolean).length === 4 && !rgbContent.includes('/'))) {
          return 'rgba';
        }
        return 'rgb';
      }

      case 'rgba':
        return 'rgba';

      case 'hsl': {
        const hslContent = normalized.slice(funcMatch[0].length, -1).trim();
        if (!hslContent) {
          return null;
        }
        if (hslContent.includes('/') || (hslContent.split(/[\s,]+/).filter(Boolean).length === 4 && !hslContent.includes('/'))) {
          return 'hsla';
        }
        return 'hsl';
      }

      case 'hsla':
        return 'hsla';

      case 'hwb':
        return 'hwb';

      case 'lab':
        return 'lab';

      case 'lch':
        return 'lch';

      case 'oklab':
        return 'oklab';

      case 'oklch':
        return 'oklch';

      case 'color': {
        const colorContent = normalized.slice(funcMatch[0].length);
        if (colorContent.trim().startsWith('display-p3')) {
          return 'p3';
        }
        if (colorContent.trim().startsWith('srgb')) {
          return 'srgb-color';
        }
        return null;
      }

      case 'color-mix':
        return 'color-mix';

      default:
        return null;
    }
  }

  if (normalized in NAMED_COLORS) {
    return 'named';
  }

  return null;
}
