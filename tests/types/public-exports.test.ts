import { Color, generateSystem, parseToSpace } from '../../src/index';
import * as root from '../../src/index';
import * as direct from '../../src/fn/index';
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
} from '../../src/index';
import type {
  AuditOptions,
  ColorInput,
  EnsureContrastOptions as FnEnsureContrastOptions,
  InterpolationColorSpace as FnInterpolationColorSpace,
  MixToCssOptions as FnMixToCssOptions,
  ResolveResult,
  SystemConfig,
  ParsedColorSpace as FnParsedColorSpace,
  ParsedColorSpaceValue as FnParsedColorSpaceValue,
} from '../../src/fn/index';

type PublicRootTypes =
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

type PublicFunctionTypes =
  | AuditOptions
  | ColorInput
  | FnEnsureContrastOptions
  | FnInterpolationColorSpace
  | FnMixToCssOptions
  | ResolveResult
  | SystemConfig;
const fnParsedSpaceName: FnParsedColorSpace | undefined = undefined;
const fnParsedSpaceValue: FnParsedColorSpaceValue | undefined = undefined;

describe('public TypeScript exports', () => {
  it('exports named reusable root and function types', () => {
    const rootTypeCheck: PublicRootTypes | undefined = undefined;
    const functionTypeCheck: PublicFunctionTypes | undefined = undefined;

    expect(rootTypeCheck).toBeUndefined();
    expect(functionTypeCheck).toBeUndefined();
  });

  it('types generateSystem consistently with its accepted Color runtime input', () => {
    const seed = new Color('#2563eb');
    const system = generateSystem(seed);

    expect(system.seed).toBe(seed);
  });

  it('exports parseToSpace through root and direct entries with immutable named results', () => {
    const rootResult = parseToSpace('color(display-p3 -0.2 0.5 1.1 / 0.4)');
    const directResult = direct.parseToSpace('hsl(120 50% 25% / 75%)');

    expect(rootResult.space).toBe('p3');
    if (rootResult.space === 'p3') {
      expect(rootResult.r).toBeCloseTo(-0.2, 12);
      expect(rootResult.g).toBeCloseTo(0.5, 12);
      expect(rootResult.b).toBeCloseTo(1.1, 12);
      expect(rootResult.alpha).toBeCloseTo(0.4, 12);
    }
    expect(Object.isFrozen(rootResult)).toBe(true);
    expect(directResult.space).toBe('hsl');
    expect(directResult.alpha).toBeCloseTo(0.75, 12);
  });

  it('exposes contrast repair only as ensureContrast on root and /fn', () => {
    const rootResult = root.ensureContrast(new Color('#3b82f6'), '#ffffff', { preserve: 'both' });
    const directResult = direct.ensureContrast('#3b82f6', '#ffffff', { preserve: 'chroma' });

    expect(rootResult.color).toBeInstanceOf(Color);
    // /fn returns plain data, like every /fn transform.
    expect(directResult.color).toMatch(/^#[0-9a-f]{6}$/);
    expect('findAccessible' in root).toBe(false);
    expect('findAccessible' in direct).toBe(false);
    expect('findAccessible' in Color.prototype).toBe(false);
  });
});

const validEnsureContrastOptions: EnsureContrastOptions = {
  preserve: 'hue',
  algorithm: 'apca',
  direction: 'darken',
};
const validFnEnsureContrastOptions: FnEnsureContrastOptions = {
  preserve: 'chroma',
  target: 7,
};
// @ts-expect-error unsupported preservation modes are rejected by the public contract.
const invalidEnsureContrastOptions: EnsureContrastOptions = { preserve: 'lightness' };

const taggedInput: ColorInput = { space: 'oklab', l: 0.5, a: 0.1, b: 0.1 };
// @ts-expect-error Shared Lab/OKLab shape requires an explicit space tag.
const ambiguousInput: ColorInput = { l: 0.5, a: 0.1, b: 0.1 };
const cssMixOptions: MixToCssOptions = { space: 'display-p3', weight: 0.1234 };
const fnCssMixOptions: FnMixToCssOptions = { space: 'xyz-d65', weight: 0.5 };
// @ts-expect-error mixToCss supports only the package's declared CSS interpolation spaces.
const invalidCssMixOptions: MixToCssOptions = { space: 'banana' };
void [validEnsureContrastOptions, validFnEnsureContrastOptions, invalidEnsureContrastOptions, taggedInput, ambiguousInput, cssMixOptions, fnCssMixOptions, invalidCssMixOptions];
void [parsedSpaceName, parsedSpaceValue, fnParsedSpaceName, fnParsedSpaceValue];

if (false) {
  // @ts-expect-error Internal Color construction is intentionally private.
  Color._fromInternal({ r: 0, g: 0, b: 0, alpha: 1 });
  // @ts-expect-error The root fn namespace was removed; import colore-js/fn directly.
  root.fn.parse('#000000');
}
