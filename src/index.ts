export { Color } from './core/Color';

import { Color as ColorClass } from './core/Color';
import type { ColorInput } from './core/types';

/**
 * Create a `Color` without `new`.
 *
 * @example
 * ```ts
 * colore('#ff0000').darken(10).hex()
 * ```
 */
export function colore(input: ColorInput | ColorClass): ColorClass {
  return new ColorClass(input);
}

export type {
  InternalColor,
  ColorValue,
  ColorInput,
  ColorObject,
  TaggedColorObject,
  SrgbColorInput,
  ColorSpace,
  MixColorSpace,
  InterpolationColorSpace,
  ParsedColorSpace,
  ParsedColorSpaceValue,

  RgbObject,
  RgbaObject,
  HslObject,
  HslaObject,
  HsvObject,
  HsvaObject,
  HwbObject,
  HwbaObject,
  LabObject,
  LabaObject,
  LchObject,
  LchaObject,
  OklabObject,
  OklabaObject,
  OklchObject,
  OklchaObject,
  XyzObject,
  XyzaObject,
  P3Object,
  P3aObject,
  LabColorInput,
  LchColorInput,
  OklabColorInput,
  OklchColorInput,
  XyzColorInput,
  P3ColorInput,

} from './core/types';

export { ColorError } from './core/types';

export type {
  ScaleOptions,
  PaletteOptions,
  ColorBlindnessType,
  NearestResult,
  NearestNamedResult,
} from './core/Color';

export type { MixToCssOptions, CssColorMixSpace } from './output/mixToCss';

export { parse, parseToSpace } from './parse/parser';
export { detectFormat } from './parse/detect';
export type { DetectedFormat } from './parse/detect';

export {
  isValidColor,
} from './parse/validate';

export type {
  AuditOptions,
  AuditResult,
  AuditIssue,
  AuditSuggestion,
  AuditInput,
  ColorPair,
} from './audit/types';

export type { ResolveResult } from './resolve/types';

export type { ContrastIntent, ContrastAlgorithm, ContrastLevel, TargetOptions } from './resolve/intentMap';
export type { ReadableOptions } from './accessibility/isReadable';

export type {
  ColorSystem,
  GeneratedSystem,
  SystemConfig,
  ResolvedSystemConfig,
  SemanticRole,
  ThemeMode,
  RoleColors,
  ThemeColors,
} from './system/types';

export type { CSSExportOptions as SystemCSSExportOptions } from './system/types';
export type { TailwindCssOptions as SystemTailwindCssOptions } from './system/tailwindCss';
export type {
  StateOptions,
  ColorStates,
} from './system/states';


export { audit } from './audit/auditor';
export { ensureContrast } from './resolve/ensureContrast';
export type { EnsureContrastOptions } from './resolve/ensureContrast';
export { generateSystem } from './system/generator';
export { generateStates } from './system/states';
export { categoricalColors } from './palette/categoricalColors';
export type { CategoricalColorOptions } from './palette/categorical';
export type { OklchChannels } from './manipulation/setOklch';

// Exporters live on the generated system: toCSS, toTailwindCss, toShadcnCss, toDTCG, toJSON.
export type { ShadcnCssOptions } from './system/shadcn';
export type { DTCGDocument, DTCGGroup, DTCGToken, DTCGColorValue, DTCGColorSpace } from './system/dtcg';
export { auditCssVariables, fixCssVariables } from './audit/cssVariables';
export type {
  CssAuditOptions,
  CssAuditResult,
  CssContrastIssue,
  CssFixChange,
  CssFixResult,
} from './audit/cssVariables';
export { inspectCssTheme, applyThemeToCss, adjustCssVariables, tokenGroup } from './audit/themeEdit';
export type {
  ThemeGroup,
  ThemeToken,
  ThemeReport,
  ThemeEditChange,
  ThemeEditResult,
  ApplyThemeOptions,
  AdjustThemeOptions,
  ChannelChange,
} from './audit/themeEdit';

export { Color as default } from './core/Color';
