import { ColorError, type InternalColor } from './types';

/**
 * Enforce the internal representation contract at conversion boundaries.
 * Extended-gamut channel values are allowed, but every component must remain
 * finite and alpha must stay within its normalized range.
 */
export function assertFiniteInternalColor(
  color: InternalColor,
  context = 'Color conversion',
): InternalColor {
  if (
    !Number.isFinite(color.r) ||
    !Number.isFinite(color.g) ||
    !Number.isFinite(color.b) ||
    !Number.isFinite(color.alpha)
  ) {
    throw new ColorError(`${context} produced non-finite color components`);
  }

  if (color.alpha < 0 || color.alpha > 1) {
    throw new ColorError(`${context} produced alpha outside the 0 to 1 range`);
  }

  return color;
}
