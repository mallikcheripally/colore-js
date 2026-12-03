import type {
  ColorObject,
  ColorPair,
  ColorValue,
  CssColorMixSpace,
  ContrastIntent,
  EnsureContrastOptions,
  InterpolationColorSpace,
  MixToCssOptions,
  NearestNamedResult,
  NearestResult,
  StateOptions,
  SystemCSSExportOptions,
  SystemTailwindCssOptions,
  ThemeColors,
  OklchColorInput,
  ParsedColorSpace,
  ParsedColorSpaceValue,
  ResolvedSystemConfig,
} from 'colore-js';
import type {
  AuditOptions,
  ColorInput,
  EnsureContrastOptions as FnEnsureContrastOptions,
  InterpolationColorSpace as FnInterpolationColorSpace,
  MixToCssOptions as FnMixToCssOptions,
  ResolveResult,
  ResolvedSystemConfig as FnResolvedSystemConfig,
  SystemConfig,
  ParsedColorSpace as FnParsedColorSpace,
  ParsedColorSpaceValue as FnParsedColorSpaceValue,
} from 'colore-js/fn';
import { Color } from 'colore-js';
import { toHex } from 'colore-js/fn';
import * as rootPackage from 'colore-js';
import * as fnPackage from 'colore-js/fn';

export type PublicPackageRootTypes =
  | ColorObject
  | ColorPair
  | ColorValue
  | CssColorMixSpace
  | ContrastIntent
  | EnsureContrastOptions
  | InterpolationColorSpace
  | MixToCssOptions
  | NearestNamedResult
  | NearestResult
  | StateOptions
  | SystemCSSExportOptions
  | SystemTailwindCssOptions
  | ThemeColors
  | OklchColorInput;
const parsedSpaceName: ParsedColorSpace | undefined = undefined;
const parsedSpaceValue: ParsedColorSpaceValue | undefined = undefined;
const resolvedSystemConfig: ResolvedSystemConfig | undefined = undefined;

export type PublicPackageFunctionTypes =
  | AuditOptions
  | ColorInput
  | FnEnsureContrastOptions
  | FnInterpolationColorSpace
  | FnMixToCssOptions
  | ResolveResult
  | FnResolvedSystemConfig
  | SystemConfig;
const fnParsedSpaceName: FnParsedColorSpace | undefined = undefined;
const fnParsedSpaceValue: FnParsedColorSpaceValue | undefined = undefined;

if (false) {
  const ensured = rootPackage.ensureContrast(new Color('#777'), '#fff');
  const ensuredDirect = (null as unknown as typeof import('colore-js/fn')).ensureContrast(
    new Color('#777'),
    '#fff'
  );
  const ensuredDirectHex: string = ensuredDirect.color;
  void [ensured, ensuredDirect, ensuredDirectHex];

  const strictRepair: Color = rootPackage.ensureContrast('#3b82f6', '#ffffff', {
    preserve: 'both',
    target: 7,
  }).color;
  const crossEntryHex: string = toHex(new Color('#3b82f6'));
  void [strictRepair, crossEntryHex];

  // @ts-expect-error Internal constants are not part of the public API.
  void rootPackage.NAMED_COLORS;
  // @ts-expect-error Internal constants are not part of the public API.
  void rootPackage.D65_WHITE_POINT;
  // @ts-expect-error Format-specific validators were removed; use isValidColor + detectFormat.
  void rootPackage.isValidHex;
  // @ts-expect-error Internal Color construction is not a public v2 API.
  Color._fromInternal({ r: 0, g: 0, b: 0, alpha: 1 });
  // @ts-expect-error Standalone APIs live at colore-js/fn, not root.fn.
  rootPackage.fn.parse('#000000');
  // @ts-expect-error findAccessible was merged into ensureContrast.
  rootPackage.findAccessible('#777777', '#ffffff');
  // @ts-expect-error monochromatic was merged into palette.
  new Color('#2563eb').monochromatic();
  // @ts-expect-error palette lightness bounds were removed; the curve is shared with generateSystem.
  new Color('#2563eb').palette({ lightestLightness: 0.9 });
  const auditResult = rootPackage.audit({ text: '#777', background: '#fff' }, { pairs: [['text', 'background']] });
  const firstIssue: import('colore-js').AuditIssue | undefined = auditResult.issues[0];
  const checkedPairs: number = auditResult.checked;
  void [firstIssue?.suggestion?.value, checkedPairs];
  // @ts-expect-error errors/warnings were merged into issues (filter by severity).
  void auditResult.errors;
  // @ts-expect-error summary was removed; use checked and issues.
  void auditResult.summary;
  // @ts-expect-error contrastPairs was renamed to pairs, matching auditCssVariables.
  rootPackage.audit({ a: '#000' }, { contrastPairs: [] });
  // @ts-expect-error fixCssVariables returns issues, not remaining.
  void rootPackage.fixCssVariables(':root{}').remaining;
  // @ts-expect-error Color#toTailwindCss was removed; use generateSystem(...).toTailwindCss().
  new Color('#2563eb').toTailwindCss('brand');
  // @ts-expect-error systemToShadcnCss was removed; use generateSystem(...).toShadcnCss().
  rootPackage.systemToShadcnCss(rootPackage.generateSystem('#2563eb'));
  const ciede2000: number = new Color('#ff0000').deltaE('#0000ff');
  const oklabDistance: number = new Color('#ff0000').deltaEOK('#0000ff');
  void [ciede2000, oklabDistance];
  // @ts-expect-error deltaE is CIEDE2000 and takes numeric weights; use deltaEOK for OKLab.
  new Color('#ff0000').deltaE('#0000ff', 'ok');
  // @ts-expect-error deltaE2000 was renamed to deltaE.
  new Color('#ff0000').deltaE2000('#0000ff');
  // @ts-expect-error complementary() was removed; use complement().
  new Color('#ff0000').complementary();
  // @ts-expect-error colorStateSet was merged into generateStates.
  rootPackage.colorStateSet('#2563eb');
  // @ts-expect-error generateStates takes one color; systems already carry role states.
  rootPackage.generateStates(rootPackage.generateSystem('#2563eb'));
  const singleStates: import('colore-js').ColorStates = rootPackage.generateStates('#2563eb', { background: '#ffffff' });
  void singleStates;
  // @ts-expect-error Color#findAccessible was merged into ensureContrast.
  new Color('#777777').findAccessible('#ffffff');
}

void [resolvedSystemConfig, parsedSpaceName, parsedSpaceValue, fnParsedSpaceName, fnParsedSpaceValue];

// deriveRoleHues was an internal step of generateSystem; use roleSeeds to steer roles.
// @ts-expect-error deriveRoleHues is no longer exported.
fnPackage.deriveRoleHues('#7c3aed');

// generateSystem types the modes it was asked for.
{
  const both = rootPackage.generateSystem('#7c3aed');
  const lightPrimary: rootPackage.Color = both.light.primaryBase;
  const darkPrimary: rootPackage.Color = both.dark.primaryBase;
  const lightOnly = fnPackage.generateSystem('#7c3aed', { modes: ['light'] });
  const onlyLight: rootPackage.Color = lightOnly.light.primaryBase;
  // @ts-expect-error dark was not generated, so it is typed as absent.
  lightOnly.dark.primaryBase;
  const runtimeModes: rootPackage.ThemeMode[] = ['dark'];
  const dynamic: rootPackage.ColorSystem = rootPackage.generateSystem('#7c3aed', { modes: runtimeModes });
  // @ts-expect-error modes unknown at compile time stay optional.
  dynamic.light.primaryBase;
  const general: rootPackage.ColorSystem = lightOnly;
  void [lightPrimary, darkPrimary, onlyLight, general];
}

// categoricalColors: Color[] from the root, CSS strings from /fn.
{
  const chartOptions: rootPackage.CategoricalColorOptions = { background: '#0a0a0a', seed: '#7c3aed', target: 3 };
  const rootColors: rootPackage.Color[] = rootPackage.categoricalColors(5, chartOptions);
  const fnColors: string[] = fnPackage.categoricalColors(5, chartOptions);
  // @ts-expect-error categoricalColors has no intent: chart marks are always non-text.
  fnPackage.categoricalColors(5, { intent: 'text' });
  void [rootColors, fnColors];
}

// setOklch: absolute OKLCH channels.
{
  const channels: rootPackage.OklchChannels = { l: 0.6 };
  const viaClass: rootPackage.Color = new Color('#7c3aed').setOklch(channels);
  const viaFn: string = fnPackage.setOklch('#7c3aed', { h: 150 });
  // @ts-expect-error channels use the short OKLCH keys l, c, h.
  fnPackage.setOklch('#7c3aed', { lightness: 0.6 });
  void [viaClass, viaFn];
}
