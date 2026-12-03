import { InternalColor, ColorError, type ColorValue, type ParsedColorSpaceValue } from '../core/types';
import { NAMED_COLORS, TRANSPARENT_ALPHA } from '../core/constants';
import { srgbToLinearRgb } from '../spaces/srgb';
import { fromLinear, toLinear, type CoordinateSpace } from '../spaces/convert';
import { radToDeg } from '../utils/math';
import { parseColorMix } from './colorMix';
import {
    getCssInterpolationMeta,
    setCssInterpolationMeta,
    type CssComponentSpace,
} from '../manipulation/cssInterpolationMeta';
import { assertFiniteInternalColor } from '../core/invariants';

const NUMBER_TOKEN = /^[+-]?(?:(?:\d+(?:\.\d*)?)|(?:\.\d+))(?:e[+-]?\d+)?$/i;

function withInterpolationMeta(
    color: InternalColor,
    space: CssComponentSpace,
    c1: number,
    c2: number,
    c3: number,
    componentTokens: [string, string, string],
    alphaToken: string | undefined,
    capture: boolean,
): InternalColor {
    if (!capture) return color;
    return setCssInterpolationMeta(color, {
        space,
        components: [c1, c2, c3, color.alpha],
        missing: [
            componentTokens[0].toLowerCase() === 'none',
            componentTokens[1].toLowerCase() === 'none',
            componentTokens[2].toLowerCase() === 'none',
            alphaToken?.toLowerCase() === 'none',
        ],
    });
}

function parseFiniteNumber(value: string, label: string): number {
    const token = value.trim();
    if (!NUMBER_TOKEN.test(token)) {
        throw new ColorError(`Invalid ${label}: ${value}`);
    }
    const parsed = Number(token);
    if (!Number.isFinite(parsed)) {
        throw new ColorError(`Invalid ${label}: ${value}`);
    }
    return parsed;
}

function splitAlpha(content: string, label: string): { colorPart: string; alphaPart?: string } {
    const sections = content.split('/');
    if (sections.length > 2) {
        throw new ColorError(`Invalid ${label} format: multiple alpha separators`);
    }
    const colorPart = sections[0].trim();
    const alphaPart = sections[1]?.trim();
    if (!colorPart || (sections.length === 2 && !alphaPart)) {
        throw new ColorError(`Invalid ${label} format`);
    }
    return { colorPart, alphaPart };
}

/**
 * Parse angle value with units (deg, rad, turn, grad) to degrees
 */
function parseAngle(value: string): number {
    value = value.trim().toLowerCase();

    if (value === 'none') {
        return 0;
    }

    const match = value.match(/^(.+?)(deg|rad|turn|grad)?$/);
    if (!match) throw new ColorError(`Invalid angle: ${value}`);
    const numeric = parseFiniteNumber(match[1], 'angle');
    switch (match[2]) {
        case 'rad':
            return radToDeg(numeric);
        case 'turn':
            return numeric * 360;
        case 'grad':
            return numeric * 0.9;
        default:
            return numeric;
    }
}

/**
 * Parse a numeric value, handling percentages and 'none' keyword
 */
function parseNumeric(value: string, percentScale: number = 1): number {
    value = value.trim().toLowerCase();

    if (value === 'none') {
        return 0;
    }

    if (value.endsWith('%')) {
        return (parseFiniteNumber(value.slice(0, -1), 'percentage') / 100) * percentScale;
    }

    return parseFiniteNumber(value, 'number');
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

/**
 * Parse alpha value (handles percentage or decimal, and 'none')
 */
function parseAlpha(value: string): number {
    value = value.trim().toLowerCase();

    if (value === 'none') {
        return 0;
    }

    const parsed = value.endsWith('%')
        ? parseFiniteNumber(value.slice(0, -1), 'alpha percentage') / 100
        : parseFiniteNumber(value, 'alpha');

    // CSS alpha values are clamped at parsed-value time.
    return Math.min(1, Math.max(0, parsed));
}

/**
 * Parse hex color string (#rgb, #rgba, #rrggbb, #rrggbbaa)
 */
function parseHex(hex: string, captureInterpolationMeta = false): InternalColor {
    hex = hex.trim();
    const digits = hex.slice(1);
    const len = digits.length;
    if (!hex.startsWith('#') || !/^[0-9a-fA-F]+$/.test(digits)) {
        throw new ColorError(`Invalid hex color: ${hex}`);
    }
    if (len !== 3 && len !== 4 && len !== 6 && len !== 8) {
        throw new ColorError(`Invalid hex color length: ${hex}`);
    }

    const width = len > 4 ? 2 : 1;
    const channel = (index: number): number => {
        const pair = digits.substr(index * width, width);
        return parseInt(width === 1 ? pair + pair : pair, 16) / 255;
    };
    const r = channel(0);
    const g = channel(1);
    const b = channel(2);
    const alpha = len === 4 || len === 8 ? channel(3) : 1;

    const [rLin, gLin, bLin] = srgbToLinearRgb(r, g, b);
    const color = { r: rLin, g: gLin, b: bLin, alpha };
    return captureInterpolationMeta
        ? setCssInterpolationMeta(color, {
              space: 'srgb',
              components: [r, g, b, alpha],
              missing: [false, false, false, false],
          })
        : color;
}

type ChannelReader = (token: string) => number;

interface FunctionSyntax {
    /** Matches the whole function and captures its arguments. */
    pattern: RegExp;
    /** Name used in error messages. */
    label: string;
    /** Space the three channels are written in. */
    space: CoordinateSpace & CssComponentSpace;
    channels: [ChannelReader, ChannelReader, ChannelReader];
    /** Accepts the legacy `fn(a, b, c[, alpha])` comma form. */
    legacyCommas?: boolean;
    /** Extra syntax rule on the raw channel tokens. */
    check?: (parts: string[]) => void;
}

const rgbChannel: ChannelReader = token => {
    if (token === 'none') return 0;
    if (token.endsWith('%')) {
        return clamp(parseFiniteNumber(token.slice(0, -1), 'RGB percentage') / 100, 0, 1);
    }
    return clamp(parseFiniteNumber(token, 'RGB component') / 255, 0, 1);
};
const scaled = (percentScale: number): ChannelReader => token => parseNumeric(token, percentScale);
const bounded = (percentScale: number, max: number): ChannelReader =>
    token => clamp(parseNumeric(token, percentScale), 0, max);
const chroma = (percentScale: number): ChannelReader => token => Math.max(0, parseNumeric(token, percentScale));
const percentOnly = (label: string, names: string) => (parts: string[]) => {
    if ((parts[1] !== 'none' && !parts[1].endsWith('%')) || (parts[2] !== 'none' && !parts[2].endsWith('%'))) {
        throw new ColorError(`Invalid ${label} format: ${names} must be percentages`);
    }
};

const RGB: FunctionSyntax = {
    pattern: /^rgba?\s*\(\s*([^)]+)\s*\)$/, label: 'RGB', space: 'srgb',
    channels: [rgbChannel, rgbChannel, rgbChannel], legacyCommas: true,
};
const HSL: FunctionSyntax = {
    pattern: /^hsla?\s*\(\s*([^)]+)\s*\)$/, label: 'HSL', space: 'hsl',
    channels: [parseAngle, bounded(100, 100), bounded(100, 100)], legacyCommas: true,
    check: percentOnly('HSL', 'saturation and lightness'),
};
const FUNCTIONS: Record<string, FunctionSyntax> = {
    rgb: RGB,
    rgba: RGB,
    hsl: HSL,
    hsla: HSL,
    hwb: {
        pattern: /^hwb\s*\(\s*([^)]+)\s*\)$/, label: 'HWB', space: 'hwb',
        channels: [parseAngle, bounded(100, 100), bounded(100, 100)],
        check: percentOnly('HWB', 'whiteness and blackness'),
    },
    lab: {
        pattern: /^lab\s*\(\s*([^)]+)\s*\)$/, label: 'Lab', space: 'lab',
        channels: [bounded(100, 100), scaled(125), scaled(125)],
    },
    lch: {
        pattern: /^lch\s*\(\s*([^)]+)\s*\)$/, label: 'LCH', space: 'lch',
        channels: [bounded(100, 100), chroma(150), parseAngle],
    },
    oklab: {
        pattern: /^oklab\s*\(\s*([^)]+)\s*\)$/, label: 'OKLab', space: 'oklab',
        channels: [bounded(1, 1), scaled(0.4), scaled(0.4)],
    },
    oklch: {
        pattern: /^oklch\s*\(\s*([^)]+)\s*\)$/, label: 'OKLCH', space: 'oklch',
        channels: [bounded(1, 1), chroma(0.4), parseAngle],
    },
};
// CSS color(display-p3 ...) and color(srgb ...) channels are gamma-encoded 0-1.
const P3: FunctionSyntax = {
    pattern: /^color\s*\(\s*display-p3\s+([^)]+)\s*\)$/, label: 'P3', space: 'p3',
    channels: [scaled(1), scaled(1), scaled(1)],
};
const SRGB_COLOR: FunctionSyntax = {
    pattern: /^color\s*\(\s*srgb\s+([^)]+)\s*\)$/, label: 'sRGB color()', space: 'srgb',
    channels: [scaled(1), scaled(1), scaled(1)],
};

/**
 * Parse one CSS color function: split channels and alpha, read each channel,
 * and convert to linear sRGB.
 */
function parseFunction(input: string, syntax: FunctionSyntax, captureInterpolationMeta = false): InternalColor {
    const { label } = syntax;
    const match = input.trim().toLowerCase().match(syntax.pattern);
    if (!match) {
        throw new ColorError(`Invalid ${label} format: ${input}`);
    }

    const content = match[1];
    let parts: string[];
    let alpha = 1;
    let alphaToken: string | undefined;

    if (content.includes('/')) {
        const { colorPart, alphaPart } = splitAlpha(content, label);
        if (syntax.legacyCommas && colorPart.includes(',')) {
            throw new ColorError(`Invalid ${label} format: cannot mix commas and slash syntax`);
        }
        parts = colorPart.split(/\s+/).filter(Boolean);
        alphaToken = alphaPart!;
        alpha = parseAlpha(alphaPart!);
    } else if (syntax.legacyCommas && content.includes(',')) {
        const allParts = content.split(',').map((part) => part.trim());
        if ((allParts.length !== 3 && allParts.length !== 4) || allParts.some((part) => !part)) {
            throw new ColorError(`Invalid ${label} format: ${input}`);
        }
        if (allParts.includes('none')) {
            throw new ColorError(`Invalid ${label} format: none is not allowed in legacy comma syntax`);
        }
        parts = allParts.slice(0, 3);
        if (allParts.length === 4) {
            alphaToken = allParts[3];
            alpha = parseAlpha(allParts[3]);
        }
    } else {
        parts = content.split(/\s+/).filter(Boolean);
    }

    if (parts.length !== 3) {
        throw new ColorError(`Invalid ${label} format: ${input}`);
    }
    syntax.check?.(parts);

    const c0 = syntax.channels[0](parts[0]);
    const c1 = syntax.channels[1](parts[1]);
    const c2 = syntax.channels[2](parts[2]);
    const [r, g, b] = toLinear(syntax.space, c0, c1, c2);

    return withInterpolationMeta(
        { r, g, b, alpha },
        syntax.space,
        c0,
        c1,
        c2,
        parts as [string, string, string],
        alphaToken,
        captureInterpolationMeta,
    );
}

function parseNamed(input: string, captureInterpolationMeta = false): InternalColor {
    const normalized = input.trim().toLowerCase();

    if (normalized === 'transparent') {
        const color = { r: 0, g: 0, b: 0, alpha: TRANSPARENT_ALPHA };
        return captureInterpolationMeta
            ? setCssInterpolationMeta(color, {
                  space: 'srgb',
                  components: [0, 0, 0, TRANSPARENT_ALPHA],
                  missing: [false, false, false, false],
              })
            : color;
    }

    const rgb = NAMED_COLORS[normalized];
    if (!rgb) {
        throw new ColorError(`Unknown named color: ${input}`);
    }

    // Named colors are in gamma-encoded sRGB (0-255)
    const [r, g, b] = rgb;
    const [rLin, gLin, bLin] = srgbToLinearRgb(r / 255, g / 255, b / 255);

    const color = { r: rLin, g: gLin, b: bLin, alpha: 1 };
    return captureInterpolationMeta
        ? setCssInterpolationMeta(color, {
              space: 'srgb',
              components: [r / 255, g / 255, b / 255, 1],
              missing: [false, false, false, false],
          })
        : color;
}

/** Parse a CSS color to linear sRGB and alpha. Throws `ColorError` for invalid or unsupported syntax. */
function parseInternalUnchecked(input: string, captureInterpolationMeta = false): InternalColor {
    if (!input || typeof input !== 'string') {
        throw new ColorError('Invalid color input: must be a non-empty string');
    }

    const trimmed = input.trim();

    if (!trimmed) {
        throw new ColorError('Invalid color input: empty string');
    }

    // Fast path for hex: avoid lowercasing and extra branching.
    if (trimmed.charCodeAt(0) === 35) {
        return parseHex(trimmed, captureInterpolationMeta);
    }

    const normalized = trimmed.toLowerCase();

    if (normalized === 'currentcolor') {
        throw new ColorError('currentcolor is not supported - it requires DOM context');
    }

    try {
        if (normalized === 'transparent' || normalized in NAMED_COLORS) {
            return parseNamed(trimmed, captureInterpolationMeta);
        }

        const open = normalized.indexOf('(');
        const name = open > 0 ? normalized.slice(0, open) : '';
        const syntax = Object.prototype.hasOwnProperty.call(FUNCTIONS, name) ? FUNCTIONS[name] : undefined;
        if (syntax) {
            return parseFunction(trimmed, syntax, captureInterpolationMeta);
        }

        if (name === 'color-mix') {
            return parseColorMix(trimmed, (value) => parseInternal(value, true));
        }

        if (name === 'color') {
            if (normalized.includes('display-p3')) {
                return parseFunction(trimmed, P3, captureInterpolationMeta);
            }
            if (normalized.includes('srgb')) {
                return parseFunction(trimmed, SRGB_COLOR, captureInterpolationMeta);
            }
            throw new ColorError(`Unsupported color space in color() function: ${trimmed}`);
        }

        throw new ColorError(`Unrecognized color format: ${trimmed}`);
    } catch (error) {
        if (error instanceof ColorError) {
            throw error;
        }
        throw new ColorError(`Failed to parse color: ${trimmed} - ${error}`);
    }
}

function parseInternal(input: string, captureInterpolationMeta = false): InternalColor {
    return assertFiniteInternalColor(
        parseInternalUnchecked(input, captureInterpolationMeta),
        'CSS color conversion',
    );
}

/** Internal parser entry that retains CSS interpolation metadata. */
export function parseForColorInterpolation(input: string): InternalColor {
    return parseInternal(input, true);
}

/**
 * Parse a CSS color into a tagged, composable plain value.
 */
export function parse(input: string): ColorValue {
    const color = parseInternal(input);
    return {
        space: 'srgb-linear',
        r: color.r,
        g: color.g,
        b: color.b,
        alpha: color.alpha,
    };
}

/**
 * Parse color string and return it in the original color space
 * @param input Color string
 * @returns Object with color values in original space, space identifier, and alpha
 */
export function parseToSpace(input: string): ParsedColorSpaceValue {
    if (typeof input === 'string' && input.trim().toLowerCase().startsWith('color-mix(')) {
        throw new ColorError(`Unrecognized color format: ${input}`);
    }
    const color = parseInternalUnchecked(input, true);
    const space = getCssInterpolationMeta(color)!.space as CoordinateSpace;
    const alpha = color.alpha;
    const [c0, c1, c2] = fromLinear(space, color);
    switch (space) {
        case 'hsl': return freezeParsed({ space, h: c0, s: c1, l: c2, alpha });
        case 'hwb': return freezeParsed({ space, h: c0, w: c1, b: c2, alpha });
        case 'lab':
        case 'oklab': return freezeParsed({ space, l: c0, a: c1, b: c2, alpha });
        case 'lch':
        case 'oklch': return freezeParsed({ space, l: c0, c: c1, h: c2, alpha });
        case 'p3': return freezeParsed({ space, r: c0, g: c1, b: c2, alpha });
        default: return freezeParsed({ space: 'srgb', r: c0, g: c1, b: c2, alpha });
    }
}

function freezeParsed<T extends ParsedColorSpaceValue>(value: T): T {
    return Object.freeze(value);
}
