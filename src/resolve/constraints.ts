import type { InternalColor } from '../core/types';
import type { ColorConstraints, ContrastConstraint, ContrastCheckResult, ConstraintCheckResult } from './types';
import { Color } from '../core/Color';
import { resolveContrastIntent, type ContrastIntent } from './intentMap';

const NUMERIC_CONSTRAINT_TOLERANCE = 1e-7;

/**
 * Helper to convert InternalColor to Color instance
 * InternalColor uses linear sRGB values (0-1), need to convert to sRGB
 */
function internalToColor(color: InternalColor): Color {
  return new Color({ space: 'srgb-linear', ...color });
}

/**
 * Check if a color satisfies a contrast constraint
 */
export function checkContrastConstraint(
  color: InternalColor,
  constraint: ContrastConstraint
): ContrastCheckResult {
  const testColor = internalToColor(color);
  const againstColor = new Color(constraint.against);

  let minRatio = constraint.minRatio;
  let minApcaLc = constraint.minApcaLc;

  if (constraint.intent) {
    const algorithm = constraint.algorithm ?? 'wcag2';
    const threshold = resolveContrastIntent(constraint.intent as ContrastIntent, algorithm);

    if (algorithm === 'apca') {
      minApcaLc = threshold;
    } else {
      minRatio = threshold;
    }
  }

  if (constraint.algorithm === 'apca') {
    const absLc = testColor.contrastAPCA(againstColor);

    if (minApcaLc !== undefined) {
      if (absLc < minApcaLc) {
        return 'too_low';
      }
    }

    // APCA doesn't have a max constraint concept
    return 'pass';
  } else {
    const ratio = testColor.contrastRatio(againstColor);

    if (minRatio !== undefined) {
      if (ratio < minRatio) {
        return 'too_low';
      }
    }

    if (constraint.maxRatio !== undefined) {
      if (ratio > constraint.maxRatio) {
        return 'too_high';
      }
    }

    return 'pass';
  }
}

export function checkLightnessConstraints(
  oklchL: number,
  constraints: ColorConstraints
): boolean {
  if (
    constraints.minLightness !== undefined &&
    oklchL < constraints.minLightness - NUMERIC_CONSTRAINT_TOLERANCE
  ) {
    return false;
  }
  if (
    constraints.maxLightness !== undefined &&
    oklchL > constraints.maxLightness + NUMERIC_CONSTRAINT_TOLERANCE
  ) {
    return false;
  }
  return true;
}

export function checkChromaConstraints(
  oklchC: number,
  constraints: ColorConstraints
): boolean {
  if (
    constraints.minChroma !== undefined &&
    oklchC < constraints.minChroma - NUMERIC_CONSTRAINT_TOLERANCE
  ) {
    return false;
  }
  if (
    constraints.maxChroma !== undefined &&
    oklchC > constraints.maxChroma + NUMERIC_CONSTRAINT_TOLERANCE
  ) {
    return false;
  }
  return true;
}

/**
 * Check if hue value satisfies hue constraints
 * Handles wrapping around 360 degrees
 */
export function checkHueConstraints(
  oklchH: number,
  constraints: ColorConstraints
): boolean {
  const normalizedHue = ((oklchH % 360) + 360) % 360;

  if (constraints.hue !== undefined) {
    // For exact hue, allow small tolerance for floating point comparison
    const tolerance = 0.1;
    const targetHue = ((constraints.hue % 360) + 360) % 360;
    const distance = Math.min(
      Math.abs(normalizedHue - targetHue),
      360 - Math.abs(normalizedHue - targetHue)
    );
    if (distance > tolerance) {
      return false;
    }
  }

  if (constraints.hueRange !== undefined) {
    const [minHue, maxHue] = constraints.hueRange;
    const normalizedMin = ((minHue % 360) + 360) % 360;
    const normalizedMax = ((maxHue % 360) + 360) % 360;

    // Handle wrap-around case (e.g., range [350, 10] includes 350-360 and 0-10)
    if (normalizedMin > normalizedMax) {
      if (normalizedHue < normalizedMin && normalizedHue > normalizedMax) {
        return false;
      }
    } else {
      if (normalizedHue < normalizedMin || normalizedHue > normalizedMax) {
        return false;
      }
    }
  }

  return true;
}

export function checkGamutConstraint(
  color: InternalColor,
  gamut: 'srgb' | 'p3'
): boolean {
  const testColor = internalToColor(color);
  return testColor.isInGamut(gamut);
}

/**
 * Check if a color satisfies relationship constraints (lighter/darker than)
 */
export function checkRelationshipConstraints(
  oklchL: number,
  constraints: ColorConstraints
): boolean {
  if (constraints.lighterThan !== undefined) {
    const refColor = new Color(constraints.lighterThan);
    const refOklch = refColor.toOklch();
    if (oklchL <= refOklch.l) {
      return false;
    }
  }

  if (constraints.darkerThan !== undefined) {
    const refColor = new Color(constraints.darkerThan);
    const refOklch = refColor.toOklch();
    if (oklchL >= refOklch.l) {
      return false;
    }
  }

  return true;
}

/**
 * Check all constraints and return detailed results
 */
export function checkAllConstraints(
  color: InternalColor,
  constraints: ColorConstraints
): ConstraintCheckResult {
  const unsatisfied: string[] = [];

  const testColor = internalToColor(color);
  const oklch = testColor.toOklch();

  if (!checkLightnessConstraints(oklch.l, constraints)) {
    if (
      constraints.minLightness !== undefined &&
      oklch.l < constraints.minLightness - NUMERIC_CONSTRAINT_TOLERANCE
    ) {
      unsatisfied.push('minLightness');
    }
    if (
      constraints.maxLightness !== undefined &&
      oklch.l > constraints.maxLightness + NUMERIC_CONSTRAINT_TOLERANCE
    ) {
      unsatisfied.push('maxLightness');
    }
  }

  if (!checkChromaConstraints(oklch.c, constraints)) {
    if (
      constraints.minChroma !== undefined &&
      oklch.c < constraints.minChroma - NUMERIC_CONSTRAINT_TOLERANCE
    ) {
      unsatisfied.push('minChroma');
    }
    if (
      constraints.maxChroma !== undefined &&
      oklch.c > constraints.maxChroma + NUMERIC_CONSTRAINT_TOLERANCE
    ) {
      unsatisfied.push('maxChroma');
    }
  }

  // Check hue constraints independently so diagnostics identify only failures.
  if (constraints.hue !== undefined && !checkHueConstraints(oklch.h, { hue: constraints.hue })) {
    unsatisfied.push('hue');
  }
  if (
    constraints.hueRange !== undefined &&
    !checkHueConstraints(oklch.h, { hueRange: constraints.hueRange })
  ) {
    unsatisfied.push('hueRange');
  }

  if (constraints.contrast) {
    const contrastArray = Array.isArray(constraints.contrast)
      ? constraints.contrast
      : [constraints.contrast];

    for (let i = 0; i < contrastArray.length; i++) {
      const constraint = contrastArray[i];
      const algorithm = constraint.algorithm ?? 'wcag2';
      const against = new Color(constraint.against);

      if (algorithm === 'apca') {
        const threshold = constraint.intent
          ? resolveContrastIntent(constraint.intent as ContrastIntent, 'apca')
          : constraint.minApcaLc;
        if (
          threshold !== undefined &&
          Math.abs(testColor.contrastAPCA(against)) < threshold
        ) {
          unsatisfied.push(`contrast[${i}].minApcaLc`);
        }
      } else {
        const ratio = testColor.contrastRatio(against);
        const minRatio = constraint.intent
          ? resolveContrastIntent(constraint.intent as ContrastIntent, 'wcag2')
          : constraint.minRatio;
        if (minRatio !== undefined && ratio < minRatio) {
          unsatisfied.push(`contrast[${i}].minRatio`);
        }
        if (constraint.maxRatio !== undefined && ratio > constraint.maxRatio) {
          unsatisfied.push(`contrast[${i}].maxRatio`);
        }
      }
    }
  }

  if (constraints.gamut && !checkGamutConstraint(color, constraints.gamut)) {
    unsatisfied.push('gamut');
  }

  if (constraints.minDistanceFrom) {
    const test = internalToColor(color);
    constraints.minDistanceFrom.forEach((distance, index) => {
      if (test.deltaE(distance.color) < distance.minDeltaE) {
        unsatisfied.push(`minDistanceFrom[${index}].minDeltaE`);
      }
    });
  }

  if (
    constraints.lighterThan !== undefined &&
    !checkRelationshipConstraints(oklch.l, { lighterThan: constraints.lighterThan })
  ) {
    unsatisfied.push('lighterThan');
  }
  if (
    constraints.darkerThan !== undefined &&
    !checkRelationshipConstraints(oklch.l, { darkerThan: constraints.darkerThan })
  ) {
    unsatisfied.push('darkerThan');
  }

  if (constraints.alpha !== undefined) {
    const tolerance = 0.001;
    if (Math.abs(color.alpha - constraints.alpha) > tolerance) {
      unsatisfied.push('alpha');
    }
  }

  return {
    satisfied: unsatisfied.length === 0,
    unsatisfied
  };
}

/**
 * Check all contrast constraints and return the worst result
 * Used during the binary search to determine which direction to go
 */
export function checkAllContrastConstraints(
  color: InternalColor,
  constraints: ContrastConstraint[]
): ContrastCheckResult {
  if (constraints.length === 0) {
    return 'pass';
  }

  let hasTooLow = false;
  let hasTooHigh = false;

  for (const constraint of constraints) {
    const result = checkContrastConstraint(color, constraint);
    if (result === 'too_low') {
      hasTooLow = true;
    } else if (result === 'too_high') {
      hasTooHigh = true;
    }
  }

  // If we have both too_low and too_high, it's impossible to satisfy
  // Return the more common case (too_low) to continue search
  if (hasTooLow && hasTooHigh) {
    return 'too_low';
  }

  if (hasTooLow) return 'too_low';
  if (hasTooHigh) return 'too_high';

  return 'pass';
}
