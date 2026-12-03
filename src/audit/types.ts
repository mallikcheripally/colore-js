import type { ContrastAlgorithm, ContrastLevel } from '../resolve/intentMap';

import type { ColorInput } from '../core/types';
import type { ColorBlindnessType } from '../blindness/simulate';
import type { Color } from '../core/Color';

export type AuditInput = Record<string, ColorInput | Color>;

export interface AuditOptions {
  /** Contrast model. Default `'wcag2'`. */
  algorithm?: ContrastAlgorithm;
  /** Text level: WCAG 4.5 / 7, APCA Lc 60 / 75. Default `'aa'`. */
  level?: ContrastLevel;
  gamut?: 'srgb' | 'p3';
  minDeltaE?: number;            // Minimum distinction between colors (default: 10 for deltaE2000)
  minCvdDeltaE?: number;         // Min distinction under colorblindness (default: 8 for deltaE2000)
  checkColorBlind?: boolean;     // Default: true
  cvdTypes?: ColorBlindnessType[];  // Which CVD simulations to check (default: ['protanopia', 'deuteranopia', 'tritanopia'])
  pairs?: Array<ColorPair | [string, string]>;   // Explicit foreground/background pairs
  autoPairs?: boolean;           // Infer pairs from naming (default: true)
}

/** A replacement that fixes an issue. */
export interface AuditSuggestion {
  /** Name of the color to change: an audit key, or a `--variable` for CSS. */
  color: string;
  /** Nearest passing value: hex for `audit()`, the variable's own format for CSS. */
  value: string;
  reason: string;
}

/** One finding. `audit()`, `auditCssVariables()` and `fixCssVariables()` all report these. */
export interface AuditIssue {
  type: 'configuration' | 'contrast' | 'gamut' | 'distinction' | 'colorblind';
  /** Errors fail the audit; warnings do not. */
  severity: 'error' | 'warning';
  message: string;
  /** Names involved. For contrast issues: `[foreground, background]`. */
  colors: string[];
  /** Measured value: WCAG ratio, absolute APCA Lc, or ΔE2000. */
  actual?: number;
  /** Threshold `actual` had to meet. */
  required?: number;
  /** Simulation the issue appears under, for `colorblind` issues. */
  cvdType?: ColorBlindnessType;
  suggestion?: AuditSuggestion;
}

/** Result shape shared by every audit. */
export interface AuditResult {
  /** True when no issue has `severity: 'error'`. */
  passed: boolean;
  /** Number of foreground/background pairs evaluated. */
  checked: number;
  /** Errors first, then warnings. */
  issues: AuditIssue[];
}

export interface ColorPair {
  fg: string;
  bg: string;
}

