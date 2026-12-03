/**
 * Interaction states (hover, active, disabled, focus ring) for one color.
 * `generateSystem` applies the same generator to every role.
 */

import { Color } from '../core/Color';
import { ColorError, type ColorInput } from '../core/types';
import { resolve } from '../resolve/resolver';
import { searchContrast } from '../accessibility/contrastSearch';
import type { RoleColors } from './types';
import { assertOptions } from '../utils/options';
import {
  readContrastTarget,
  TARGET_OPTION_KEYS,
  type ContrastAlgorithm,
  type TargetOptions,
} from '../resolve/intentMap';

/**
 * `intent` defaults to `'ui'` (3:1, Lc 45): focus rings fall under WCAG's
 * non-text contrast rule, which has no AAA level. Pass `intent: 'text'` or a
 * `target` for a stricter check.
 */
export interface StateOptions extends TargetOptions {
  background?: ColorInput | Color;
  hoverFactor?: number;
  activeFactor?: number;
  disabledOpacity?: number;
  focusOpacity?: number;
  focusColor?: ColorInput | Color;
}

export interface ColorStates {
  base: Color;
  hover: Color;
  active: Color;
  disabled: Color;
  focusRing: Color;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function resolveBackground(input?: ColorInput | Color): Color {
  if (input === undefined) return new Color('#fafafa');
  return input instanceof Color ? input : new Color(input);
}

const STATE_OPTION_KEYS = [
  'background', ...TARGET_OPTION_KEYS, 'hoverFactor', 'activeFactor', 'disabledOpacity', 'focusOpacity', 'focusColor',
];

function measure(fg: Color, bg: Color, algorithm: ContrastAlgorithm): number {
  return algorithm === 'apca' ? fg.contrastAPCA(bg) : fg.contrastRatio(bg);
}

function validateStateOptions(options: StateOptions): void {
  if (typeof options === 'object' && options !== null && 'contrast' in options) {
    throw new ColorError(
      'generateStates contrast was replaced by intent, level, algorithm and target (default intent "ui", 3:1)'
    );
  }
  assertOptions('generateStates', options, STATE_OPTION_KEYS);
  for (const key of ['hoverFactor', 'activeFactor'] as const) {
    const value = options[key];
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1)) {
      throw new ColorError(`${key} must be a finite number between 0 and 1, got ${String(value)}`);
    }
  }
  for (const key of ['disabledOpacity', 'focusOpacity'] as const) {
    const value = options[key];
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || value > 1)) {
      throw new ColorError(`${key} must be a finite number between 0 and 1, got ${String(value)}`);
    }
  }
}

function ensureRenderedContrast(
  state: Color,
  background: Color,
  threshold: number,
  algorithm: ContrastAlgorithm,
  alpha: number,
  label: 'disabled' | 'focus',
  maxChroma?: number,
): Color {
  if (measure(state, background, algorithm) >= threshold) return state;

  // Same minimal-change search as ensureContrast: keep hue, then chroma, and
  // keep the requested alpha. Neither rule raises chroma above the source.
  const [r, g, b, a] = state.toArray('srgb-linear');
  const [br, bgG, bb, ba] = background.toArray('srgb-linear');
  for (const preserve of ['hue', 'chroma'] as const) {
    try {
      const found = searchContrast({ r, g, b, alpha: a }, { r: br, g: bgG, b: bb, alpha: ba }, {
        algorithm,
        target: threshold,
        preserve,
      });
      const repaired = new Color({ space: 'srgb-linear', ...found }).setAlpha(alpha);
      if (measure(repaired, background, algorithm) >= threshold) return repaired;
    } catch (error) {
      if (!(error instanceof ColorError)) throw error;
    }
  }

  const result = resolve({
    contrast: algorithm === 'apca'
      ? { against: background, algorithm, minApcaLc: threshold }
      : { against: background, minRatio: threshold },
    alpha,
    ...(maxChroma === undefined ? {} : { maxChroma }),
  }, { startFrom: state });
  const repaired = result.color.setAlpha(alpha);

  if (!result.satisfied || measure(repaired, background, algorithm) + 1e-9 < threshold) {
    const goal = algorithm === 'apca' ? `APCA Lc ${threshold}` : `${threshold}:1`;
    throw new ColorError(
      `Cannot generate ${label} state with alpha ${alpha} at ${goal} contrast against ${background.hex()}`,
    );
  }
  return repaired;
}

/**
 * Generate hover, active, disabled, and focus-ring colors for `base`.
 *
 * Hover and active move OKLCH lightness away from `background`. When a
 * background or contrast target is given, disabled and focus-ring colors are
 * repaired to meet it after alpha compositing, or a `ColorError` is thrown.
 */
export function generateStates(base: ColorInput | Color, options: StateOptions = {}): ColorStates {
  validateStateOptions(options);
  const baseColor = base instanceof Color ? base : new Color(base);
  const oklch = baseColor.toOklch();
  const bg = resolveBackground(options.background);
  const isOnDarkBg = bg.toOklch().l < 0.5;
  const hoverFactor = options.hoverFactor ?? 0.08;
  const activeFactor = options.activeFactor ?? 0.15;
  const focusOpacity = options.focusOpacity ?? 0.5;
  const disabledOpacity = options.disabledOpacity ?? oklch.alpha;
  const { algorithm, target: targetContrast } = readContrastTarget('generateStates', {
    ...options,
    intent: options.intent ?? 'ui',
  });
  const checkContrast = options.background !== undefined ||
    TARGET_OPTION_KEYS.some(key => options[key] !== undefined);

  // Hover: shift lightness toward background
  const hover = Color.oklch(
    clamp01(oklch.l + (isOnDarkBg ? hoverFactor : -hoverFactor)),
    oklch.c,
    oklch.h,
    oklch.alpha
  );

  // Active: stronger shift in the same direction as hover
  const active = Color.oklch(
    clamp01(oklch.l + (isOnDarkBg ? activeFactor : -activeFactor)),
    oklch.c,
    oklch.h,
    oklch.alpha
  );

  // Disabled: reduce chroma by 60%, blend lightness 30% toward mid-gray
  const disabledL = clamp01(oklch.l * 0.7 + 0.5 * 0.3);
  const disabledC = Math.max(0, oklch.c * 0.4);
  let disabled = Color.oklch(disabledL, disabledC, oklch.h, disabledOpacity);

  // Check the rendered (alpha-composited) state against the selected target.
  if (checkContrast) {
    disabled = ensureRenderedContrast(
      disabled,
      bg,
      targetContrast,
      algorithm,
      disabledOpacity,
      'disabled',
      disabledC,
    );
  }

  // Focus ring: use base or custom focus color, ensure contrast against background
  const focusSeed = options.focusColor !== undefined
    ? (options.focusColor instanceof Color ? options.focusColor : new Color(options.focusColor))
    : baseColor;
  let focusRing = focusSeed.setAlpha(focusOpacity);

  if (checkContrast) {
    focusRing = ensureRenderedContrast(
      focusRing,
      bg,
      targetContrast,
      algorithm,
      focusOpacity,
      'focus',
    );
  }

  return {
    base: baseColor,
    hover,
    active,
    disabled,
    focusRing
  };
}

export function applyStatesToRole(role: RoleColors, options: StateOptions = {}): RoleColors {
  // Default to an opaque ring for contrast. Preserve any caller-supplied opacity.
  const roleOptions = options.background !== undefined && options.focusOpacity === undefined
    ? { ...options, focusOpacity: 1 }
    : options;
  const states = generateStates(role.base, roleOptions);
  return {
    ...role,
    baseHover: states.hover,
    baseActive: states.active,
    baseDisabled: states.disabled,
    baseFocusRing: states.focusRing,
  };
}
