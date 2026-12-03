import { Color, ensureContrast, generateSystem, parseToSpace } from 'colore-js';
import * as rootPackage from 'colore-js';
import type { EnsureContrastOptions, InterpolationColorSpace, ParsedColorSpaceValue, SystemCSSExportOptions } from 'colore-js';
import { ensureContrast as ensureContrastDirect, interpolate, lighten, palette, parse, parseToSpace as parseToSpaceDirect, triadic } from 'colore-js/fn';
import type { ColorInput, ColorValue, MixToCssOptions, OklchColorInput, ParsedColorSpace, ParsedColorSpaceValue as FnParsedColorSpaceValue } from 'colore-js/fn';

const input: ColorInput = '#2563eb';
const parsed: ColorValue = parse(input);
const paletteValues: string[] = palette(input, { steps: 5 });
const triadicValues: [string, string, string] = triadic(input);
// @ts-expect-error /fn collections return CSS strings, not ColorValue objects.
const legacyTriadicHexes: [ColorValue, ColorValue, ColorValue] = triadic(input);
const parsedSpace: ParsedColorSpaceValue = parseToSpace('hsl(120 50% 25% / 75%)');
const directParsedSpace: FnParsedColorSpaceValue = parseToSpaceDirect('rgb(1 2 3)');
const directSpaceName: ParsedColorSpace = directParsedSpace.space;
if (parsedSpace.space === 'hsl') {
  const saturation: number = parsedSpace.s;
  void saturation;
}
if (directParsedSpace.space === 'srgb') {
  const encodedBlue: number = directParsedSpace.b;
  void encodedBlue;
}
// @ts-expect-error HSL results do not expose RGB components after narrowing.
if (parsedSpace.space === 'hsl') parsedSpace.r;
const tagged: OklchColorInput = { space: 'oklch', l: 0.65, c: 0.18, h: 260 };
const color = new Color(input);
const system = generateSystem(color);
const lightened = lighten(input, 10);
const accessibleOptions: EnsureContrastOptions = {
  intent: 'largeText',
  target: 4.5,
  algorithm: 'apca',
  preserve: 'both',
  direction: 'lighten',
};
const accessibleColor: Color = ensureContrast(color, '#ffffff', { preserve: 'both' }).color;
const accessibleSatisfied: boolean = ensureContrastDirect(input, '#ffffff', accessibleOptions).satisfied;
const ensured = ensureContrast(color, '#ffffff');
const ensuredDirect = ensureContrastDirect(color, '#ffffff');
const interpolationSpace: InterpolationColorSpace = 'oklch';
interpolate(['red', 'blue'], 0.5, interpolationSpace);
// @ts-expect-error CMYK is not a supported color space.
interpolate(['red', 'blue'], 0.5, 'cmyk');
// @ts-expect-error algorithm accepts only wcag2 or apca.
const invalidAccessibleAlgorithm: EnsureContrastOptions = { algorithm: 'wcag21' };
ensureContrastDirect(input, '#ffffff', { level: 'aaa' });
// @ts-expect-error level is 'aa' or 'aaa'.
ensureContrastDirect(input, '#ffffff', { level: 'AAA+' });
// @ts-expect-error findAccessible was merged into ensureContrast.
rootPackage.findAccessible(input, '#ffffff');
// @ts-expect-error Color#findAccessible was merged into ensureContrast.
color.findAccessible('#ffffff');
const systemCssOptions: SystemCSSExportOptions = { format: 'oklch' };
const mixOptions: MixToCssOptions = { space: 'oklab' };

void [parsed, paletteValues, triadicValues, legacyTriadicHexes, parsedSpace, directParsedSpace, directSpaceName, tagged, system, lightened, accessibleOptions, accessibleColor, accessibleSatisfied, ensured, ensuredDirect, interpolationSpace, invalidAccessibleAlgorithm, systemCssOptions, mixOptions];

// @ts-expect-error the colore-js/tokens entry point was removed in v2
import('colore-js/tokens');
