import { ColorError, type InternalColor } from '../core/types';
import type {
    ColorConstraints,
    ResolveOptions,
    ResolveResult,
    ContrastConstraint,
} from './types';
import { Color } from '../core/Color';
import { checkAllConstraints, checkAllContrastConstraints } from './constraints';
import { oklchToOklab } from '../spaces/oklch';
import { oklabToLinearRgb } from '../spaces/oklab';

function oklchToInternal(l: number, c: number, h: number, alpha: number = 1): InternalColor {
    const [L, a, b] = oklchToOklab(l, c, h);
    const [r, g, bRgb] = oklabToLinearRgb(L, a, b);
    return { r, g, b: bRgb, alpha };
}

function internalToColor(color: InternalColor): Color {
    return new Color({ space: 'srgb-linear', ...color });
}

function colorToInternal(color: Color): InternalColor {
    const [r, g, b, alpha] = color.toArray('srgb-linear');
    return { r, g, b, alpha };
}

function candidateToResultColor(color: InternalColor, gamut: 'srgb' | 'p3'): Color {
    if (gamut === 'p3') {
        const p3 = internalToColor(color).toP3();
        return new Color(p3);
    }
    return internalToColor(color);
}

function normalizeHue(hue: number): number {
    return ((hue % 360) + 360) % 360;
}

function hueRangePosition(range: [number, number], position: number): number {
    const start = normalizeHue(range[0]);
    const end = normalizeHue(range[1]);
    const length = end >= start ? end - start : 360 - start + end;
    return normalizeHue(start + length * position);
}

function hueIsInRange(hue: number, range: [number, number]): boolean {
    const normalized = normalizeHue(hue);
    const start = normalizeHue(range[0]);
    const end = normalizeHue(range[1]);
    return start <= end ? normalized >= start && normalized <= end : normalized >= start || normalized <= end;
}

function halton(index: number, base: number): number {
    let fraction = 1;
    let result = 0;
    let value = index;
    while (value > 0) {
        fraction /= base;
        result += fraction * (value % base);
        value = Math.floor(value / base);
    }
    return result;
}

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function assertFiniteConstraint(
    name: string,
    value: unknown,
    min = Number.NEGATIVE_INFINITY,
    max = Number.POSITIVE_INFINITY,
): asserts value is number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
        throw new ColorError(
            `${name} must be a finite number between ${min} and ${max}, got ${String(value)}`,
        );
    }
}

function validateResolveInput(constraints: ColorConstraints, options: ResolveOptions): void {
    for (const name of ['minLightness', 'maxLightness'] as const) {
        const value = constraints[name];
        if (value !== undefined) assertFiniteConstraint(name, value, 0, 1);
    }
    for (const name of ['minChroma', 'maxChroma'] as const) {
        const value = constraints[name];
        if (value !== undefined) assertFiniteConstraint(name, value, 0);
    }
    if (constraints.hue !== undefined) assertFiniteConstraint('hue', constraints.hue);
    if (constraints.alpha !== undefined) assertFiniteConstraint('alpha', constraints.alpha, 0, 1);

    if (constraints.hueRange !== undefined) {
        if (!Array.isArray(constraints.hueRange) || constraints.hueRange.length !== 2) {
            throw new ColorError('hueRange must contain exactly two finite hue values');
        }
        assertFiniteConstraint('hueRange[0]', constraints.hueRange[0]);
        assertFiniteConstraint('hueRange[1]', constraints.hueRange[1]);
    }

    if (constraints.gamut !== undefined && constraints.gamut !== 'srgb' && constraints.gamut !== 'p3') {
        throw new ColorError(`gamut must be "srgb" or "p3", got ${String(constraints.gamut)}`);
    }

    const contrast = constraints.contrast === undefined
        ? []
        : Array.isArray(constraints.contrast)
          ? constraints.contrast
          : [constraints.contrast];
    contrast.forEach((item, index) => {
        if (!item || typeof item !== 'object') {
            throw new ColorError(`contrast[${index}] must be a contrast constraint object`);
        }
        if (item.algorithm !== undefined && item.algorithm !== 'wcag2' && item.algorithm !== 'apca') {
            throw new ColorError(`contrast[${index}].algorithm is unsupported: ${String(item.algorithm)}`);
        }
        if (item.intent !== undefined && !['text', 'largeText', 'ui', 'focus', 'decorative'].includes(item.intent)) {
            throw new ColorError(`contrast[${index}].intent is unsupported: ${String(item.intent)}`);
        }
        for (const field of ['minRatio', 'maxRatio', 'minApcaLc'] as const) {
            const value = item[field];
            if (value !== undefined) assertFiniteConstraint(`contrast[${index}].${field}`, value, 0);
        }
    });

    if (constraints.minDistanceFrom !== undefined) {
        if (!Array.isArray(constraints.minDistanceFrom)) {
            throw new ColorError('minDistanceFrom must be an array');
        }
        constraints.minDistanceFrom.forEach((item, index) => {
            if (!item || typeof item !== 'object') {
                throw new ColorError(`minDistanceFrom[${index}] must be a distance constraint object`);
            }
            assertFiniteConstraint(`minDistanceFrom[${index}].minDeltaE`, item.minDeltaE, 0);
        });
    }

    if (options.maxIterations !== undefined) {
        if (
            !Number.isFinite(options.maxIterations) ||
            !Number.isInteger(options.maxIterations) ||
            options.maxIterations < 0
        ) {
            throw new ColorError(
                `maxIterations must be a finite nonnegative integer, got ${String(options.maxIterations)}`,
            );
        }
    }
    if (
        options.prefer !== undefined &&
        !['lighter', 'darker', 'saturated', 'desaturated'].includes(options.prefer)
    ) {
        throw new ColorError(`Unsupported resolve preference: ${String(options.prefer)}`);
    }
}

import { maxChromaInGamut as getMaxChromaInGamut } from '../spaces/gamut';

function normalizeContrastConstraints(constraints: ColorConstraints): ContrastConstraint[] {
    if (!constraints.contrast) return [];
    return Array.isArray(constraints.contrast) ? constraints.contrast : [constraints.contrast];
}

/** Search OKLCH for a color that satisfies the supplied constraints. */
export function resolve(constraints: ColorConstraints, options: ResolveOptions = {}): ResolveResult {
    validateResolveInput(constraints, options);
    const maxIterations = options.maxIterations ?? 50;
    const targetGamut = constraints.gamut ?? 'srgb';
    const effectiveConstraints: ColorConstraints = { ...constraints, gamut: targetGamut };
    const startColor = options.startFrom
        ? options.startFrom instanceof Color
            ? options.startFrom
            : new Color(options.startFrom)
        : undefined;
    const startOklch = startColor?.toOklch();
    const startAlpha = startOklch?.alpha ?? 1;
    const alpha = constraints.alpha ?? startAlpha;

    let minL = constraints.minLightness ?? 0;
    let maxL = constraints.maxLightness ?? 1;
    if (constraints.lighterThan !== undefined) {
        minL = Math.max(minL, new Color(constraints.lighterThan).toOklch().l + 1e-6);
    }
    if (constraints.darkerThan !== undefined) {
        maxL = Math.min(maxL, new Color(constraints.darkerThan).toOklch().l - 1e-6);
    }

    const minC = constraints.minChroma ?? 0;
    const maxC = constraints.maxChroma ?? 0.5;
    const derivedL = minL <= maxL ? (minL + maxL) / 2 : clamp(startOklch?.l ?? 0.5, 0, 1);
    const derivedC = minC <= maxC ? (minC + maxC) / 2 : Math.max(0, startOklch?.c ?? 0.15);
    const derivedH =
        constraints.hue !== undefined
            ? normalizeHue(constraints.hue)
            : constraints.hueRange
              ? hueRangePosition(constraints.hueRange, 0.5)
              : normalizeHue(startOklch?.h ?? 0);

    const contrastTargets = normalizeContrastConstraints(constraints);
    let bestColor: Color | null = null;
    let bestUnsatisfied: string[] = [];
    let bestScore = Number.POSITIVE_INFINITY;

    for (let iterations = 0; iterations < maxIterations; iterations++) {
        let l: number;
        let c: number;
        let h: number;

        if (iterations === 0 && startOklch) {
            // A valid start color must be returned unchanged, including its alpha.
            l = startOklch.l;
            c = startOklch.c;
            h = startOklch.h;
        } else if (iterations === 0) {
            l =
                options.prefer === 'lighter'
                    ? minL + (maxL - minL) * 0.75
                    : options.prefer === 'darker'
                      ? minL + (maxL - minL) * 0.25
                      : derivedL;
            c = options.prefer === 'saturated' ? maxC : options.prefer === 'desaturated' ? minC : derivedC;
            h = derivedH;
        } else if (iterations === 1) {
            // Contrast and relationship constraints can have their only
            // feasible result at the darkest allowed endpoint.
            l = minL <= maxL ? minL : derivedL;
            c = minC;
            h = derivedH;
        } else if (iterations === 2) {
            // Sample the lightest allowed endpoint explicitly as well.
            l = minL <= maxL ? maxL : derivedL;
            c = minC;
            h = derivedH;
        } else {
            const sequenceIndex = iterations;
            l = minL <= maxL ? minL + (maxL - minL) * halton(sequenceIndex, 2) : derivedL;
            c = minC <= maxC ? minC + (maxC - minC) * halton(sequenceIndex, 3) : derivedC;
            h =
                constraints.hue !== undefined
                    ? normalizeHue(constraints.hue)
                    : constraints.hueRange
                      ? hueRangePosition(constraints.hueRange, halton(sequenceIndex, 5))
                      : startOklch && iterations <= Math.ceil(maxIterations / 2)
                        ? normalizeHue(startOklch.h)
                        : 360 * halton(sequenceIndex, 5);
        }

        l = clamp(l, 0, 1);
        c = Math.max(0, c);
        h = constraints.hue !== undefined ? normalizeHue(constraints.hue) : normalizeHue(h);
        if (constraints.hueRange && !hueIsInRange(h, constraints.hueRange)) {
            h = hueRangePosition(constraints.hueRange, 0.5);
        }

        const gamutChroma = getMaxChromaInGamut(l, h, targetGamut);
        c = Math.min(c, gamutChroma);
        const candidate = oklchToInternal(l, c, h, alpha);
        const resultColor = candidateToResultColor(candidate, targetGamut);
        const returnedCandidate = colorToInternal(resultColor);
        const checkResult = checkAllConstraints(returnedCandidate, effectiveConstraints);

        // Prefer fewer failed constraints, then the smallest perceptual change.
        const distanceFromStart = startColor ? resultColor.deltaE(startColor) : 0;
        const score = checkResult.unsatisfied.length * 1_000 + distanceFromStart;
        if (!bestColor || score < bestScore) {
            bestColor = resultColor;
            bestUnsatisfied = checkResult.unsatisfied;
            bestScore = score;
        }

        if (checkResult.satisfied) {
            // Keep the passing endpoint as a fallback while searching for a closer match.
            if (startColor && (iterations === 1 || iterations === 2)) {
                continue;
            }
            return {
                color: resultColor,
                satisfied: true,
                iterations: iterations + 1,
            };
        }
        // Retain this call for the exported aggregate diagnostic and for callers
        // that instrument search behavior; sampling itself is multidimensional.
        if (contrastTargets.length > 0) {
            checkAllContrastConstraints(returnedCandidate, contrastTargets);
        }
    }

    if (bestColor) {
        const satisfied = bestUnsatisfied.length === 0;
        return {
            color: bestColor,
            satisfied,
            unsatisfied: satisfied ? undefined : bestUnsatisfied,
            iterations: maxIterations,
        };
    }

    const fallbackColor = candidateToResultColor(
        oklchToInternal(clamp(derivedL, 0, 1), 0, derivedH, alpha),
        targetGamut,
    );
    const fallbackCheck = checkAllConstraints(colorToInternal(fallbackColor), effectiveConstraints);

    return {
        color: fallbackColor,
        satisfied: fallbackCheck.satisfied,
        unsatisfied: fallbackCheck.satisfied ? undefined : fallbackCheck.unsatisfied,
        iterations: maxIterations,
    };
}
