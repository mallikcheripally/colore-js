/** Shared contrast repair for the root and `/fn` entry points. This function works with internal color values. */

import { ColorError, type InternalColor } from '../core/types';
import {
  searchContrast,
  type ContrastDirection,
  type ContrastPreserve,
} from '../accessibility/contrastSearch';
import { linearRgbToOklab } from '../spaces/oklab';
import { oklabToOklch } from '../spaces/oklch';
import { toLinear } from '../spaces/convert';
import { readContrastTarget, TARGET_OPTION_KEYS, type TargetOptions } from './intentMap';
import { assertOptions } from '../utils/options';

export interface EnsureContrastOptions extends TargetOptions {
  /**
   * What must stay fixed while lightness moves.
   * - `'auto'` (default): keep hue; if that cannot reach the target in sRGB,
   *   keep chroma; then fall back to the closest passing gray.
   * - `'hue'`, `'chroma'`, `'both'`: only that rule. If no color satisfies it,
   *   the result has `satisfied: false` and the original color.
   */
  preserve?: 'auto' | ContrastPreserve;
  /** Which way lightness may move. Default `'auto'` (away from the background first). */
  direction?: ContrastDirection;
}

const OPTION_KEYS = [...TARGET_OPTION_KEYS, 'preserve', 'direction'];

function validate(options: EnsureContrastOptions) {
  assertOptions('ensureContrast', options, OPTION_KEYS);
  const { algorithm, target } = readContrastTarget('ensureContrast', options);
  const preserve = options.preserve ?? 'auto';
  const direction = options.direction ?? 'auto';
  if (preserve !== 'auto' && preserve !== 'hue' && preserve !== 'chroma' && preserve !== 'both') {
    throw new ColorError(
      `contrast preserve must be "auto", "hue", "chroma", or "both", got ${String(preserve)}`
    );
  }
  if (direction !== 'auto' && direction !== 'darken' && direction !== 'lighten') {
    throw new ColorError(`contrast direction must be "auto", "darken", or "lighten", got ${String(direction)}`);
  }
  return { algorithm, target, preserve, direction };
}

export interface ContrastFix {
  color: InternalColor;
  satisfied: boolean;
  unsatisfied?: string[];
  iterations: number;
}

export function ensureContrastCore(
  source: InternalColor,
  against: InternalColor,
  options: EnsureContrastOptions = {}
): ContrastFix {
  const { algorithm, target, preserve, direction } = validate(options);

  const rules: ContrastPreserve[] = preserve === 'auto' ? ['hue', 'chroma'] : [preserve];
  for (const rule of rules) {
    try {
      const color = searchContrast(source, against, { algorithm, target, preserve: rule, direction });
      return { color, satisfied: true, iterations: 1 };
    } catch (error) {
      if (!(error instanceof ColorError)) throw error;
    }
  }

  if (preserve === 'auto' && direction === 'auto') {
    // Neither hue nor chroma can be kept (typically a near-black or near-white
    // answer, where 8-bit rounding scrambles the hue). Fall back to the
    // closest passing gray at the source lightness. Black and white bound
    // both contrast models, so this succeeds whenever any color passes.
    const [L, , H] = oklabToOklch(...linearRgbToOklab(source.r, source.g, source.b));
    const [r, g, b] = toLinear('oklch', L, 0, H);
    try {
      const color = searchContrast({ r, g, b, alpha: source.alpha }, against, {
        algorithm, target, preserve: 'both', direction: 'auto',
      });
      return { color, satisfied: true, iterations: 1 };
    } catch (error) {
      if (!(error instanceof ColorError)) throw error;
    }
  }

  return { color: source, satisfied: false, unsatisfied: ['contrast'], iterations: 1 };
}
