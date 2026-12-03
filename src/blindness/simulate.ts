import { ColorError, type InternalColor } from '../core/types';

export type ColorBlindnessType =
  | 'protanopia'     // Red-blind (no L cones)
  | 'protanomaly'    // Red-weak
  | 'deuteranopia'   // Green-blind (no M cones)
  | 'deuteranomaly'  // Green-weak
  | 'tritanopia'     // Blue-blind (no S cones)
  | 'tritanomaly'    // Blue-weak
  | 'achromatopsia'  // Complete color blindness
  | 'achromatomaly'; // Incomplete color blindness

export const COLOR_BLINDNESS_TYPES: readonly ColorBlindnessType[] = [
  'protanopia',
  'protanomaly',
  'deuteranopia',
  'deuteranomaly',
  'tritanopia',
  'tritanomaly',
  'achromatopsia',
  'achromatomaly',
];

export function isColorBlindnessType(value: unknown): value is ColorBlindnessType {
  return COLOR_BLINDNESS_TYPES.includes(value as ColorBlindnessType);
}

/**
 * LMS transformation matrix (from linear sRGB to LMS cone response)
 * Based on Hunt-Pointer-Estevez matrix
 */
const RGB_TO_LMS = [
  [0.31399022, 0.63951294, 0.04649755],
  [0.15537241, 0.75789446, 0.08670142],
  [0.01775239, 0.10944209, 0.87256922],
];

/**
 * Inverse LMS transformation matrix (from LMS to linear sRGB)
 */
const LMS_TO_RGB = [
  [5.47221206, -4.6419601, 0.16963708],
  [-1.1252419, 2.29317094, -0.1678952],
  [0.02980165, -0.19318073, 1.16364789],
];

/**
 * Protanopia simulation matrix (applied to LMS)
 * Red-blind: L cone response is replaced
 */
const PROTANOPIA_LMS = [
  [0.0, 1.05118294, -0.05116099],
  [0.0, 1.0, 0.0],
  [0.0, 0.0, 1.0],
];

/**
 * Deuteranopia simulation matrix (applied to LMS)
 * Green-blind: M cone response is replaced
 */
const DEUTERANOPIA_LMS = [
  [1.0, 0.0, 0.0],
  [0.9513092, 0.0, 0.04866992],
  [0.0, 0.0, 1.0],
];

/**
 * Tritanopia simulation matrix (applied to LMS)
 * Blue-blind: S cone response is replaced
 */
const TRITANOPIA_LMS = [
  [1.0, 0.0, 0.0],
  [0.0, 1.0, 0.0],
  [-0.86744736, 1.86727089, 0.0],
];

/**
 * Simulate how a color appears to someone with color vision deficiency.
 * Uses the Brettel, Viénot & Mollon (1997) algorithm.
 *
 * @param color - Color to simulate
 * @param type - Type of color blindness to simulate
 * @returns Simulated color as it would appear to someone with the deficiency
 */
export function simulateColorBlindness(
  color: InternalColor,
  type: ColorBlindnessType
): InternalColor {
  if (!isColorBlindnessType(type)) {
    throw new ColorError(`Unsupported color blindness type: ${String(type)}`);
  }

  if (type === 'achromatopsia' || type === 'achromatomaly') {
    return simulateAchromatopsia(color, type === 'achromatomaly');
  }

  const lms = multiplyMatrix(RGB_TO_LMS, [color.r, color.g, color.b]);

  let simulatedLms: number[];

  switch (type) {
    case 'protanopia':
      simulatedLms = multiplyMatrix(PROTANOPIA_LMS, lms);
      break;
    case 'protanomaly':
      simulatedLms = interpolateSimulation(lms, multiplyMatrix(PROTANOPIA_LMS, lms), 0.6);
      break;
    case 'deuteranopia':
      simulatedLms = multiplyMatrix(DEUTERANOPIA_LMS, lms);
      break;
    case 'deuteranomaly':
      simulatedLms = interpolateSimulation(lms, multiplyMatrix(DEUTERANOPIA_LMS, lms), 0.6);
      break;
    case 'tritanopia':
      simulatedLms = multiplyMatrix(TRITANOPIA_LMS, lms);
      break;
    case 'tritanomaly':
      simulatedLms = interpolateSimulation(lms, multiplyMatrix(TRITANOPIA_LMS, lms), 0.6);
      break;
    default:
      throw new ColorError(`Unsupported color blindness type: ${String(type)}`);
  }

  const [r, g, b] = multiplyMatrix(LMS_TO_RGB, simulatedLms);

  return {
    r: Math.max(0, Math.min(1, r)),
    g: Math.max(0, Math.min(1, g)),
    b: Math.max(0, Math.min(1, b)),
    alpha: color.alpha,
  };
}

/**
 * Simulate achromatopsia (complete or incomplete color blindness).
 * Converts to grayscale using relative luminance.
 *
 * @param color - Color to simulate
 * @param partial - If true, mix with original (achromatomaly), otherwise full grayscale
 * @returns Grayscale color
 */
function simulateAchromatopsia(color: InternalColor, partial: boolean): InternalColor {
  const Y = 0.2126729 * color.r + 0.7151522 * color.g + 0.0721750 * color.b;

  if (partial) {
    return {
      r: Y * 0.6 + color.r * 0.4,
      g: Y * 0.6 + color.g * 0.4,
      b: Y * 0.6 + color.b * 0.4,
      alpha: color.alpha,
    };
  }

  return {
    r: Y,
    g: Y,
    b: Y,
    alpha: color.alpha,
  };
}

/**
 * Interpolate between original and simulated LMS values.
 * Used for anomaly types (partial deficiencies).
 *
 * @param original - Original LMS values
 * @param simulated - Fully simulated LMS values
 * @param severity - Severity of the anomaly (0-1)
 * @returns Interpolated LMS values
 */
function interpolateSimulation(
  original: number[],
  simulated: number[],
  severity: number
): number[] {
  return [
    original[0] * (1 - severity) + simulated[0] * severity,
    original[1] * (1 - severity) + simulated[1] * severity,
    original[2] * (1 - severity) + simulated[2] * severity,
  ];
}

function multiplyMatrix(matrix: number[][], vector: number[]): number[] {
  return [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1] + matrix[0][2] * vector[2],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1] + matrix[1][2] * vector[2],
    matrix[2][0] * vector[0] + matrix[2][1] * vector[1] + matrix[2][2] * vector[2],
  ];
}
