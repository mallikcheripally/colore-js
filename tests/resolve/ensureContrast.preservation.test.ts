import { Color } from '../../src/core/Color';
import { ColorError } from '../../src/core/types';
import * as fn from '../../src/fn/index';
import { ensureContrast, type EnsureContrastOptions } from '../../src/resolve/ensureContrast';

/** Strict repair for these contracts: the passing color, or a ColorError when the target is unreachable. */
function repair(color: string | Color, background: string | Color, options: EnsureContrastOptions = {}): Color {
  const result = ensureContrast(color, background, { preserve: 'hue', ...options });
  if (!result.satisfied) throw new ColorError('Could not reach the contrast target');
  return result.color;
}
const repairHex = (color: string | Color, background: string | Color, options?: EnsureContrastOptions): string =>
  repair(color, background, options).hex();

type Algorithm = 'wcag2' | 'apca';
type Preserve = 'hue' | 'chroma' | 'both';

const CHROMA_SERIALIZATION_TOLERANCE = 0.004;
const MIN_HUE_SERIALIZATION_TOLERANCE = 2;

function hueDistance(a: number, b: number): number {
    const difference = Math.abs((((a - b) % 360) + 360) % 360);
    return Math.min(difference, 360 - difference);
}

function expectPasses(result: Color, background: Color, algorithm: Algorithm): void {
    const reparsed = new Color(result.hex());
    if (algorithm === 'wcag2') {
        expect(reparsed.contrastRatio(background)).toBeGreaterThanOrEqual(4.5);
    } else {
        expect(Math.abs(reparsed.contrastAPCA(background))).toBeGreaterThanOrEqual(60);
    }
    expect(reparsed.isInGamut('srgb')).toBe(true);
}

function expectPreserved(source: Color, result: Color, preserve: Preserve): void {
    const original = source.toOklch();
    const adjusted = result.toOklch();

    if (preserve === 'hue' || preserve === 'both') {
        // Hue has no visual meaning for a nearly achromatic result.
        if (original.c >= 0.01 && adjusted.c >= 0.01) {
            const quantizationAwareTolerance = Math.max(MIN_HUE_SERIALIZATION_TOLERANCE, 0.12 / original.c);
            expect(hueDistance(original.h, adjusted.h)).toBeLessThanOrEqual(quantizationAwareTolerance);
        }
    }

    if (preserve === 'chroma' || preserve === 'both') {
        expect(Math.abs(original.c - adjusted.c)).toBeLessThanOrEqual(CHROMA_SERIALIZATION_TOLERANCE);
    }
}

function coarseChromaOracle(
    source: Color,
    background: Color,
    algorithm: Algorithm,
    direction: 'darken' | 'lighten',
): { hueShift: number; deltaE: number } {
    const original = source.toOklch();
    let hueShift = Number.POSITIVE_INFINITY;
    let deltaE = Number.POSITIVE_INFINITY;
    const start = direction === 'darken' ? 0 : original.l;
    const end = direction === 'darken' ? original.l : 1;

    for (let hue = 0; hue < 360; hue += 1) {
        for (let lightness = start; lightness <= end; lightness += 0.005) {
            const candidate = Color.oklch(lightness, original.c, hue, original.alpha);
            if (!candidate.isInGamut('srgb')) continue;
            const serialized = new Color(candidate.hex());
            if (Math.abs(serialized.toOklch().c - original.c) > CHROMA_SERIALIZATION_TOLERANCE) {
                continue;
            }
            const passes =
                algorithm === 'wcag2'
                    ? serialized.contrastRatio(background) >= 4.5
                    : Math.abs(serialized.contrastAPCA(background)) >= 60;
            if (!passes) continue;

            const shift = hueDistance(original.h, serialized.toOklch().h);
            const candidateDelta = source.deltaEOK(serialized);
            if (shift < hueShift - 0.5 || (Math.abs(shift - hueShift) <= 0.5 && candidateDelta < deltaE)) {
                hueShift = shift;
                deltaE = candidateDelta;
            }
        }
    }
    return { hueShift, deltaE };
}

describe('LGC-025 ensureContrast preservation contract', () => {
    const matrix = [
        ['wcag2', '#f8fafc', '#94a3b8', 'darken'],
        ['wcag2', '#0f172a', '#475569', 'lighten'],
        ['apca', '#f8fafc', '#94a3b8', 'darken'],
        ['apca', '#0f172a', '#475569', 'lighten'],
    ] as const;

    test.each(
        matrix.flatMap(([algorithm, background, foreground, direction]) =>
            (['hue', 'chroma', 'both'] as const).map(
                (preserve) => [algorithm, background, foreground, direction, preserve] as const,
            ),
        ),
    )(
        '%s on %s adjusts %s toward %s with preserve=%s',
        (algorithm, backgroundInput, foregroundInput, direction, preserve) => {
            const source = new Color(foregroundInput);
            const background = new Color(backgroundInput);
            const result = repair(source, background, {
                algorithm,
                direction,
                preserve,
            });

            expectPasses(result, background, algorithm);
            expectPreserved(source, new Color(result.hex()), preserve);
            expect(result.alpha()).toBe(source.alpha());
        },
    );

    test.each(['hue', 'chroma', 'both'] as const)(
        'preserve=%s retains alpha through search and public serialization',
        (preserve) => {
            const source = new Color('oklch(72% 0.08 250 / 85%)');
            const background = new Color('#ffffff');
            const result = repair(source, background, {
                preserve,
                direction: 'darken',
            });

            expectPasses(result, background, 'wcag2');
            expect(result.alpha()).toBeCloseTo(source.alpha(), 2);
            expectPreserved(source, new Color(result.hex()), preserve);
        },
    );

    test.each(['wcag2', 'apca'] as const)(
        '%s validates exact caller alpha as well as its serialized alpha byte',
        (algorithm) => {
            const background = new Color('#ffffff');
            for (let byte = 96; byte <= 248; byte += 8) {
                // Choose an alpha that rounds up to the next byte. The rounded color
                // can pass when the exact alpha still misses the target.
                const alpha = (byte + 0.5001) / 255;
                const source = Color.oklch(0.72, 0.08, 250, alpha);
                try {
                    const classResult = repair(source, background, {
                        algorithm,
                        preserve: 'hue',
                        direction: 'darken',
                    });
                    expectPasses(classResult, background, algorithm);
                    expect(classResult.alpha()).toBe(alpha);

                    const directResult = repairHex(`oklch(72% 0.08 250 / ${alpha})`, '#ffffff', {
                        algorithm,
                        preserve: 'hue',
                        direction: 'darken',
                    });
                    expectPasses(new Color(directResult), background, algorithm);
                } catch (error) {
                    expect(error).toBeInstanceOf(ColorError);
                }
            }
        },
    );

    test.each(['hue', 'chroma', 'both'] as const)(
        'preserve=%s reports fully transparent contrast as impossible',
        (preserve) => {
            expect(() =>
                repairHex('oklch(60% 0.1 220 / 0%)', '#ffffff', {
                    preserve,
                    direction: 'darken',
                }),
            ).toThrow(ColorError);
        },
    );

    test('the already-accessible serialized fast path is unchanged in every mode', () => {
        const source = '#123456cc';
        for (const preserve of ['hue', 'chroma', 'both'] as const) {
            expect(repairHex(source, '#ffffff', { preserve })).toBe(source);
        }
    });

    test.each([
        [0.001, 15],
        [0.005, 145],
        [0.01, 275],
        [0.02, 355],
    ] as const)(
        'low-chroma quantization at C=%s never produces a false successful preservation claim',
        (chroma, hue) => {
            const source = Color.oklch(0.7, chroma, hue);
            const background = new Color('#ffffff');

            for (const preserve of ['hue', 'both'] as const) {
                try {
                    const result = repair(source, background, {
                        preserve,
                        direction: 'darken',
                    });
                    expectPasses(result, background, 'wcag2');
                    expectPreserved(source, new Color(result.hex()), preserve);
                } catch (error) {
                    // Some preservation modes have no passing color at 8-bit precision.
                    // Report that failure instead of relaxing the requested mode.
                    expect(error).toBeInstanceOf(ColorError);
                }
            }
        },
    );

    test('hue may reduce impossible chroma, while strict preservation throws', () => {
        const source = 'oklch(65% 0.5 40)';
        const background = '#ffffff';

        const hueResult = repairHex(source, background, {
            target: 7,
            preserve: 'hue',
            direction: 'darken',
        });
        expect(fn.contrastRatio(hueResult, background)).toBeGreaterThanOrEqual(7);

        for (const preserve of ['chroma', 'both'] as const) {
            expect(() =>
                repairHex(source, background, {
                    target: 7,
                    preserve,
                    direction: 'darken',
                }),
            ).toThrow(ColorError);
            expect(() =>
                repairHex(source, background, {
                    target: 7,
                    preserve,
                    direction: 'darken',
                }),
            ).toThrow(/contrast target/);
        }
    });

    test.each([
        ['wcag2', '#bbbbbb', '#ffffff', 'lighten'],
        ['apca', '#999999', '#ffffff', 'lighten'],
        ['wcag2', '#555555', '#000000', 'darken'],
        ['apca', '#777777', '#000000', 'darken'],
    ] as const)(
        '%s explicit impossible direction throws instead of relaxing preservation (%s)',
        (algorithm, foreground, background, direction) => {
            expect(() =>
                repairHex(foreground, background, {
                    algorithm,
                    preserve: 'both',
                    direction,
                }),
            ).toThrow(ColorError);
        },
    );

    test('rejects unsupported runtime option values instead of silently defaulting', () => {
        const invalidOptions = [
            { level: 'max' },
            { level: 'aa', target: 4.5 },
            { type: 'large' },
            { intent: 'body' },
            { target: -1 },
            { target: Number.NaN },
            { algorithm: 'wcag3' },
            { preserve: 'lightness' },
            { direction: 'nearest' },
            { unknown: true },
        ];

        for (const options of invalidOptions) {
            expect(() => repairHex('#777777', '#ffffff', options as never)).toThrow(ColorError);
            expect(() => repair(new Color('#777777'), '#ffffff', options as never)).toThrow(ColorError);
        }

        expect(() => ensureContrast('#777777', '#ffffff', null as never)).toThrow(ColorError);
        expect(ensureContrast('#777777', '#ffffff', { level: 'aaa' }).color.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(7);
    });

    test('chroma fallback chooses a near-minimum hue shift and Delta E against a grid oracle', () => {
        const source = new Color('oklch(70% 0.25 100)');
        const background = new Color('#ffffff');
        const original = source.toOklch();
        const result = repair(source, background, {
            preserve: 'chroma',
            direction: 'darken',
        });
        const resultSerialized = new Color(result.hex());

        expectPasses(resultSerialized, background, 'wcag2');
        expectPreserved(source, resultSerialized, 'chroma');

        // This independent exhaustive oracle covers every whole-degree hue and
        // 0.5%-lightness point in the requested direction.
        const oracle = coarseChromaOracle(source, background, 'wcag2', 'darken');

        expect(Number.isFinite(oracle.hueShift)).toBe(true);
        expect(hueDistance(original.h, resultSerialized.toOklch().h)).toBeLessThanOrEqual(oracle.hueShift + 2);
        expect(source.deltaEOK(resultSerialized)).toBeLessThanOrEqual(oracle.deltaE + 0.015);
    });

    test.each([
        ['oklch(25% 0.16 210)', '#000000', 'wcag2', 'lighten'],
        ['oklch(25% 0.16 0)', '#0f172a', 'apca', 'lighten'],
        ['oklch(25% 0.16 0)', '#f8fafc', 'apca', 'darken'],
    ] as const)(
        'chroma fallback tracks the coarse oracle for %s on %s with %s/%s',
        (sourceInput, backgroundInput, algorithm, direction) => {
            const source = new Color(sourceInput);
            const background = new Color(backgroundInput);
            const result = repair(source, background, {
                preserve: 'chroma',
                algorithm,
                direction,
            });
            const serialized = new Color(result.hex());
            const original = source.toOklch();
            const oracle = coarseChromaOracle(source, background, algorithm, direction);

            expectPasses(serialized, background, algorithm);
            expectPreserved(source, serialized, 'chroma');
            expect(Number.isFinite(oracle.hueShift)).toBe(true);
            expect(hueDistance(original.h, serialized.toOklch().h)).toBeLessThanOrEqual(oracle.hueShift + 2);
            expect(source.deltaEOK(serialized)).toBeLessThanOrEqual(oracle.deltaE + 0.015);
        },
    );

    test('chroma auto chooses lexicographically by public hue shift then Delta E across directions', () => {
        const source = new Color('oklch(45% 0.01 60)');
        const background = new Color('#757575');
        const original = source.toOklch();
        const directional: Color[] = [];

        for (const direction of ['darken', 'lighten'] as const) {
            try {
                directional.push(
                    repair(source, background, {
                        preserve: 'chroma',
                        direction,
                    }),
                );
            } catch (error) {
                expect(error).toBeInstanceOf(ColorError);
            }
        }
        expect(directional).toHaveLength(2);

        directional.sort((a, b) => {
            const hueA = hueDistance(original.h, a.toOklch().h);
            const hueB = hueDistance(original.h, b.toOklch().h);
            return hueA - hueB || source.deltaEOK(a) - source.deltaEOK(b);
        });

        const automatic = repair(source, background, {
            preserve: 'chroma',
            direction: 'auto',
        });
        expect(automatic.hex()).toBe(directional[0].hex());
    });

    test('repeated hard cases have deterministic terminal outcomes', () => {
        const cases = [
            ['oklch(70% 0.25 100)', '#ffffff', 'chroma'],
            ['oklch(65% 0.5 40)', '#ffffff', 'both'],
            ['oklch(45% 0.23 280 / 80%)', '#000000', 'chroma'],
        ] as const;
        for (let repeat = 0; repeat < 8; repeat += 1) {
            for (const [source, background, preserve] of cases) {
                let first: string;
                try {
                    first = repairHex(source, background, { preserve });
                } catch (error) {
                    expect(error).toBeInstanceOf(ColorError);
                    first = 'THROW';
                }
                try {
                    expect(repairHex(source, background, { preserve })).toBe(first);
                } catch (error) {
                    expect(first).toBe('THROW');
                    expect(error).toBeInstanceOf(ColorError);
                }
            }
        }

    });
});
