import type { ColorInput } from '../core/types';
import type { Color } from '../core/Color';
import type { ContrastIntent } from './intentMap';

export interface ColorConstraints {
  minLightness?: number;
  maxLightness?: number;

  minChroma?: number;
  maxChroma?: number;

  hue?: number;               // Target hue (exact)
  hueRange?: [number, number]; // Allowed hue range [min, max], wraps around 360

  contrast?: ContrastConstraint | ContrastConstraint[];

  gamut?: 'srgb' | 'p3';     // Must be within this gamut (default: 'srgb')

  minDistanceFrom?: Array<{
    color: ColorInput | Color;
    minDeltaE: number;         // Minimum CIEDE2000 distance
  }>;

  lighterThan?: ColorInput | Color;    // Result must have higher OKLCH L than this color
  darkerThan?: ColorInput | Color;     // Result must have lower OKLCH L than this color

  alpha?: number;              // Fixed alpha value (0-1)
}

export interface ContrastConstraint {
  against: ColorInput | Color;  // Background/foreground to check against
  minRatio?: number;           // WCAG 2.x minimum ratio (e.g., 4.5)
  maxRatio?: number;           // Maximum ratio (useful for "not too harsh" requirements)
  algorithm?: 'wcag2' | 'apca'; // Default: 'wcag2'
  minApcaLc?: number;         // Minimum absolute APCA Lc value (used when algorithm='apca')
  intent?: ContrastIntent; // Semantic intent - overrides minRatio/minApcaLc
}

export interface ResolveOptions {
  startFrom?: ColorInput | Color;  // Starting color for the search (default: derive from constraints)
  prefer?: 'lighter' | 'darker' | 'saturated' | 'desaturated'; // Bias when multiple solutions exist
  maxIterations?: number;      // Default: 50
}

export interface ResolveResult {
  color: Color;                // The resolved color
  satisfied: boolean;          // True if ALL constraints are met
  unsatisfied?: string[];      // List of constraint names that could not be met
  iterations: number;          // How many iterations the search took
}

export type ContrastCheckResult = 'pass' | 'too_low' | 'too_high';

export interface ConstraintCheckResult {
  satisfied: boolean;
  unsatisfied: string[];
}
