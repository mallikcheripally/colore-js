import { RAMP_SHADES } from '../palette/ramp';
import type { Color } from '../core/Color';
import type { ColorInput } from '../core/types';
import type { ContrastAlgorithm, ContrastLevel } from '../resolve/intentMap';
import type { AuditResult } from '../audit/types';
import type { DTCGDocument } from './dtcg';
import type { TailwindCssOptions } from './tailwindCss';
import type { ShadcnCssOptions } from './shadcn';

export type SemanticRole = 'primary' | 'secondary' | 'error' | 'warning' | 'success' | 'info' | 'neutral';
export type ThemeMode = 'light' | 'dark';

export interface SystemConfig {
  roles?: SemanticRole[];
  modes?: readonly ThemeMode[];
  /** Contrast model for text pairs. Default `'wcag2'`. */
  algorithm?: ContrastAlgorithm;
  /** Level for text pairs: WCAG 4.5 / 7, APCA Lc 60 / 75. Default `'aa'`. */
  level?: ContrastLevel;
  neutralHue?: number | 'auto';
  roleSeeds?: Partial<Record<SemanticRole, ColorInput>>;
  /**
   * Keep the brand color (and any `roleSeeds`) exactly as the role `base`
   * whenever it already meets the contrast target against white or black
   * text. Seeds that fail still fall back to the nearest accessible shade.
   * Default: `true`; pass `false` to always use the generated shade.
   */
  preserveSeed?: boolean;
}

/** The immutable configuration after defaults and validation. */
export interface ResolvedSystemConfig {
  readonly roles: readonly SemanticRole[];
  readonly modes: readonly ThemeMode[];
  readonly algorithm: ContrastAlgorithm;
  readonly level: ContrastLevel;
  readonly neutralHue: number | 'auto';
  readonly roleSeeds: Readonly<Partial<Record<SemanticRole, string>>>;
  readonly preserveSeed: boolean;
}

export interface RoleColors {
  50?: Color;
  100?: Color;
  200?: Color;
  300?: Color;
  400?: Color;
  500?: Color;
  600?: Color;
  700?: Color;
  800?: Color;
  900?: Color;
  950?: Color;
  base: Color;
  surface: Color;
  surfaceHover: Color;
  onSurface: Color;
  onBase: Color;
  border: Color;
  borderStrong: Color;
  subtle: Color;

  baseHover: Color;
  baseActive: Color;
  baseDisabled: Color;
  baseFocusRing: Color;
}

export interface ThemeColors {
  primary?: RoleColors;
  secondary?: RoleColors;
  error?: RoleColors;
  warning?: RoleColors;
  success?: RoleColors;
  info?: RoleColors;
  neutral?: RoleColors;

  background: Color;
  surface: Color;
  text: Color;
  textSubtle: Color;
  border: Color;
  onPrimary: Color;
  primaryBase: Color;
  secondaryBase: Color;
  errorBase: Color;

  [role: string]: RoleColors | Color | undefined;
}

/**
 * What `generateSystem` returns: the modes you requested are always present,
 * and the others are typed as absent. With `modes` omitted both are present.
 * A `modes` array whose contents are not known at compile time falls back to
 * `ColorSystem`, where both are optional.
 */
export type GeneratedSystem<M extends readonly ThemeMode[] = readonly ['light', 'dark']> =
  ThemeMode[] extends M
    ? ColorSystem
    : Omit<ColorSystem, ThemeMode> &
        { readonly [K in M[number]]: ThemeColors } &
        { readonly [K in Exclude<ThemeMode, M[number]>]?: undefined };

export interface ColorSystem {
  /** Present only when `light` was requested. */
  readonly light?: ThemeColors;
  /** Present only when `dark` was requested. */
  readonly dark?: ThemeColors;

  readonly config: ResolvedSystemConfig;
  seed: ColorInput | Color;

  audit(): AuditResult;

  toDTCG(): DTCGDocument;
  toCSS(options?: CSSExportOptions): string;
  toTailwindCss(options?: TailwindCssOptions): string;
  /** shadcn/ui `globals.css` theme blocks, contrast-checked after serialization. */
  toShadcnCss(options?: ShadcnCssOptions): string;
  toJSON(): Partial<Record<ThemeMode, Record<string, Record<string, string>>>>;

  theme(mode: ThemeMode): ThemeColors;
}

export interface CSSExportOptions {
  prefix?: string;
  format?: 'hex' | 'oklch' | 'rgb';
  selector?: string;
  darkSelector?: string;
}

export interface RoleHueTargets {
  primary: number;
  secondary: number;
  error: number;
  warning: number;
  success: number;
  info: number;
  neutral: number;
}

/** The system shade scale is the shared ramp: one lightness curve for palette() and every role. */
export const STANDARD_SHADE_NAMES = RAMP_SHADES;
