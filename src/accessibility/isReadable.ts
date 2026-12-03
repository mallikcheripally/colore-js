import { ColorError, type InternalColor } from '../core/types';
import { contrastRatioWcag } from './contrastWcag';
import { contrastApca } from './contrastApca';
import {
  readContrastTarget,
  TARGET_OPTION_KEYS,
  type ContrastLevel,
  type TargetOptions,
} from '../resolve/intentMap';
import { assertOptions } from '../utils/options';

/** `'aa'` / `'aaa'`, or the same target options `ensureContrast` takes. */
export type ReadableOptions = ContrastLevel | 'AA' | 'AAA' | TargetOptions;

/**
 * @param text Text color
 * @param bg Background color
 * @param options `'aa'` (default) or `'aaa'`, or `{ intent, algorithm, level, target }`
 * @returns true if the pair meets the target
 */
export function isReadable(text: InternalColor, bg: InternalColor, options: ReadableOptions = 'aa'): boolean {
  if (typeof options === 'string' && /^large/i.test(options)) {
    throw new ColorError(`isReadable has no "${options}" level; for large text pass { intent: 'largeText' }`);
  }
  const resolved: TargetOptions = typeof options === 'string' ? { level: options as ContrastLevel } : options;
  assertOptions('isReadable', resolved, TARGET_OPTION_KEYS);
  const { algorithm, target } = readContrastTarget('isReadable', resolved);
  const measured = algorithm === 'apca' ? Math.abs(contrastApca(text, bg)) : contrastRatioWcag(text, bg);
  return measured >= target;
}
