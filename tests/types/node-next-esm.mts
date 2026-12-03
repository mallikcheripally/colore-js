import { Color, ensureContrast, generateSystem, parseToSpace } from 'colore-js';
import * as rootPackage from 'colore-js';
import type {
  EnsureContrastOptions,
  InterpolationColorSpace,
  ResolvedSystemConfig,
  ParsedColorSpace,
  ParsedColorSpaceValue,
  SystemConfig,
  SystemCSSExportOptions,
} from 'colore-js';
import { ensureContrast as ensureContrastDirect, interpolate, lighten, palette, parse, parseToSpace as parseToSpaceDirect, triadic } from 'colore-js/fn';
import type { ColorInput, ColorValue, MixToCssOptions, OklchColorInput, ParsedColorSpaceValue as FnParsedColorSpaceValue } from 'colore-js/fn';

const input: ColorInput = '#2563eb';
const parsed: ColorValue = parse(input);
const paletteValues: string[] = palette(input, { steps: 5 });
const triadicValues: [string, string, string] = triadic(input);
// @ts-expect-error /fn collections return CSS strings, not ColorValue objects.
const legacyPaletteHexes: ColorValue[] = palette(input);
const parsedSpace: ParsedColorSpaceValue = parseToSpace('color(display-p3 1 0 0 / 0.5)');
const directParsedSpace: FnParsedColorSpaceValue = parseToSpaceDirect('oklch(0.6 0.2 250)');
const parsedSpaceName: ParsedColorSpace = parsedSpace.space;
if (parsedSpace.space === 'p3') {
  const encodedRed: number = parsedSpace.r;
  void encodedRed;
}
if (directParsedSpace.space === 'oklch') {
  const chroma: number = directParsedSpace.c;
  void chroma;
}
// @ts-expect-error parseToSpace returns named components, not the removed color array.
parsedSpace.color;
// @ts-expect-error parseToSpace results are readonly.
parsedSpace.alpha = 1;
const tagged: OklchColorInput = { space: 'oklch', l: 0.65, c: 0.18, h: 260 };
const color = new Color(input);
const system = generateSystem(color);
const resolvedConfig: ResolvedSystemConfig = system.config;
const lightened = lighten(input, 10);
const accessibleOptions: EnsureContrastOptions = {
  intent: 'text',
  algorithm: 'wcag2',
  preserve: 'chroma',
  direction: 'auto',
};
const accessibleColor: Color = ensureContrast(color, '#ffffff', { preserve: 'both' }).color;
const accessibleSatisfied: boolean = ensureContrastDirect(input, '#ffffff', accessibleOptions).satisfied;
const ensured = ensureContrast(color, '#ffffff');
const ensuredDirect = ensureContrastDirect(color, '#ffffff');
const interpolationSpace: InterpolationColorSpace = 'p3';
interpolate(['red', 'blue'], 0.5, interpolationSpace);
// @ts-expect-error HSV conversion remains supported, but HSV scale/interpolation is not in the v2 boundary.
interpolate(['red', 'blue'], 0.5, 'hsv');
// @ts-expect-error preserve accepts only auto, hue, chroma, or both.
const invalidAccessiblePreserve: EnsureContrastOptions = { preserve: 'lightness' };
// @ts-expect-error direction accepts only darken, lighten, or auto.
ensureContrast(input, '#ffffff', { direction: 'nearest' });
// @ts-expect-error findAccessible was merged into ensureContrast.
rootPackage.findAccessible(input, '#ffffff');
// @ts-expect-error Color#findAccessible was merged into ensureContrast.
color.findAccessible('#ffffff');
const systemCssOptions: SystemCSSExportOptions = { format: 'oklch' };
const mixOptions: MixToCssOptions = { space: 'oklab' };
// @ts-expect-error system shade count is fixed; SystemConfig.steps was removed
const removedSystemSteps: SystemConfig = { steps: 5 };
// @ts-expect-error RoleColors.on was removed; use onBase
const removedRoleOn = system.theme('light').primary!.on;

void [parsed, paletteValues, triadicValues, legacyPaletteHexes, parsedSpace, directParsedSpace, parsedSpaceName, tagged, system, resolvedConfig, lightened, accessibleOptions, accessibleColor, accessibleSatisfied, ensured, ensuredDirect, interpolationSpace, invalidAccessiblePreserve, systemCssOptions, mixOptions, removedSystemSteps, removedRoleOn];

// @ts-expect-error the colore-js/tokens entry point was removed in v2
import('colore-js/tokens');
