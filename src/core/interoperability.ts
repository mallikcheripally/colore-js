import type { InternalColor } from './types';

/**
 * Private cross-bundle protocol used when separate package entry points contain
 * separate copies of the Color class.
 */
export const COLOR_INTERNAL = Symbol.for('colore-js.color.internal');

interface InteroperableColor {
  [COLOR_INTERNAL](): InternalColor;
}

export function readInteroperableColor(value: object): InternalColor | undefined {
  const reader = (value as Partial<InteroperableColor>)[COLOR_INTERNAL];
  return typeof reader === 'function' ? reader.call(value) : undefined;
}
