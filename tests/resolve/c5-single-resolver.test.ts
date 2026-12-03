import { Color } from '../../src/core/Color';
import { checkAllConstraints, checkHueConstraints } from '../../src/resolve/constraints';
import { resolve } from '../../src/resolve/resolver';

function asInternal(color: Color) {
  const [r, g, b, alpha] = color.toArray('srgb-linear');
  return { r, g, b, alpha };
}

describe('C5 single-color resolver contracts', () => {
  test('revalidates the exact returned color before claiming success', () => {
    const constraints = {
      minLightness: 0.45,
      maxLightness: 0.65,
      minChroma: 0.12,
      hueRange: [350, 15] as [number, number],
      contrast: { against: '#ffffff', minRatio: 4.5 },
      gamut: 'srgb' as const,
    };
    const result = resolve(constraints, { maxIterations: 200 });

    expect(result.satisfied).toBe(true);
    expect(checkAllConstraints(asInternal(result.color), constraints)).toEqual({
      satisfied: true,
      unsatisfied: [],
    });
  });

  test('returns a valid wide-gamut P3 result without collapsing it to sRGB', () => {
    const result = resolve({
      minLightness: 0.64,
      maxLightness: 0.66,
      minChroma: 0.27,
      maxChroma: 0.31,
      hue: 29,
      gamut: 'p3',
    }, { maxIterations: 100 });

    expect(result.satisfied).toBe(true);
    expect(result.color.isInGamut('p3')).toBe(true);
    expect(result.color.isInGamut('srgb')).toBe(false);
    expect(result.color.p3()).toMatch(/^color\(display-p3 /);
  });

  test('returns an already-valid startFrom color and preserves its alpha', () => {
    const start = new Color('rgb(20 40 60 / 0.37)');
    const result = resolve({}, { startFrom: start });

    expect(result.satisfied).toBe(true);
    expect(result.iterations).toBe(1);
    expect(result.color.equals(start, 1e-7)).toBe(true);
    expect(result.color.alpha()).toBeCloseTo(0.37, 12);
  });

  test.each([
    [{ lighterThan: '#808080' }, (color: Color) => color.toOklch().l > new Color('#808080').toOklch().l],
    [{ darkerThan: '#808080' }, (color: Color) => color.toOklch().l < new Color('#808080').toOklch().l],
    [{ minDistanceFrom: [{ color: '#808080', minDeltaE: 35 }] }, (color: Color) => color.deltaE('#808080') >= 35],
    [{ hueRange: [100, 140] as [number, number] }, (color: Color) => {
      const hue = color.toOklch().h;
      return hue >= 100 && hue <= 140;
    }],
  ])('searches a feasible non-contrast constraint: %j', (constraint, verify) => {
    const result = resolve(constraint, { startFrom: '#808080', maxIterations: 150 });
    expect(result.satisfied).toBe(true);
    expect(verify(result.color)).toBe(true);
  });

  test('searches non-contrast constraints in combination', () => {
    const result = resolve({
      minLightness: 0.55,
      maxLightness: 0.75,
      minChroma: 0.1,
      maxChroma: 0.2,
      hueRange: [190, 250],
      lighterThan: '#555555',
      darkerThan: '#eeeeee',
      minDistanceFrom: [{ color: '#ff0000', minDeltaE: 25 }],
      alpha: 0.42,
      gamut: 'srgb',
    }, { startFrom: 'rgb(255 0 0 / 0.8)', maxIterations: 200 });

    expect(result.satisfied).toBe(true);
    expect(checkAllConstraints(asInternal(result.color), {
      minLightness: 0.55,
      maxLightness: 0.75,
      minChroma: 0.1,
      maxChroma: 0.2,
      hueRange: [190, 250],
      lighterThan: '#555555',
      darkerThan: '#eeeeee',
      minDistanceFrom: [{ color: '#ff0000', minDeltaE: 25 }],
      alpha: 0.42,
      gamut: 'srgb',
    }).satisfied).toBe(true);
  });

  test('semantic intent overrides an explicit WCAG threshold', () => {
    const black = asInternal(new Color('#000000'));
    expect(checkAllConstraints(black, {
      contrast: {
        against: '#ffffff',
        intent: 'decorative',
        minRatio: 22,
      },
    }).satisfied).toBe(true);
  });

  test('semantic intent overrides an explicit APCA threshold', () => {
    const gray = asInternal(new Color('#777777'));
    expect(checkAllConstraints(gray, {
      contrast: {
        against: '#ffffff',
        algorithm: 'apca',
        intent: 'decorative',
        minApcaLc: 200,
      },
    }).satisfied).toBe(true);
  });

  test('reports APCA, distance, hue, and relationship failures independently', () => {
    const color = asInternal(Color.oklch(0.5, 0.15, 0));
    const check = checkAllConstraints(color, {
      hue: 0,
      hueRange: [100, 200],
      contrast: { against: '#ffffff', algorithm: 'apca', minApcaLc: 200 },
      minDistanceFrom: [
        { color: Color.oklch(0.5, 0.15, 0), minDeltaE: 10 },
        { color: '#ffffff', minDeltaE: 1 },
      ],
      lighterThan: '#ffffff',
      darkerThan: '#ffffff',
    });

    expect(check.unsatisfied).toContain('hueRange');
    expect(check.unsatisfied).not.toContain('hue');
    expect(check.unsatisfied).toContain('contrast[0].minApcaLc');
    expect(check.unsatisfied).toContain('minDistanceFrom[0].minDeltaE');
    expect(check.unsatisfied).not.toContain('minDistanceFrom[1].minDeltaE');
    expect(check.unsatisfied).toContain('lighterThan');
    expect(check.unsatisfied).not.toContain('darkerThan');
  });

  test('uses circular distance for an exact hue', () => {
    expect(checkHueConstraints(359.98, { hue: 0.02 })).toBe(true);
  });

  test('returns diagnostics for the exact best-effort result', () => {
    const constraints = {
      lighterThan: '#ffffff',
      contrast: { against: '#ffffff', algorithm: 'apca' as const, minApcaLc: 200 },
    };
    const result = resolve(constraints, { startFrom: '#777777', maxIterations: 30 });
    const exact = checkAllConstraints(asInternal(result.color), { ...constraints, gamut: 'srgb' });

    expect(result.satisfied).toBe(false);
    expect(result.unsatisfied).toEqual(exact.unsatisfied);
  });

  test('samples feasible black and white endpoints for contrast repair', () => {
    const result = resolve(
      { contrast: { against: '#555555', minRatio: 7 } },
      { startFrom: '#555555' }
    );

    expect(result.satisfied).toBe(true);
    expect(result.color.contrastRatio('#555555')).toBeGreaterThanOrEqual(7);
  });

  test('accepts exact fixed lightness and chroma within conversion noise', () => {
    const result = resolve({
      minLightness: 0.5,
      maxLightness: 0.5,
      minChroma: 0.1,
      maxChroma: 0.1,
      hue: 11,
      gamut: 'srgb',
    });

    expect(result.satisfied).toBe(true);
    expect(result.unsatisfied).toBeUndefined();
  });

  test('reports simultaneous minimum and maximum contrast failures independently', () => {
    const result = resolve(
      { contrast: { against: '#ffffff', minRatio: 10, maxRatio: 2 } },
      { startFrom: '#777777', maxIterations: 1 }
    );

    expect(result.satisfied).toBe(false);
    expect(result.unsatisfied).toEqual([
      'contrast[0].minRatio',
      'contrast[0].maxRatio',
    ]);
  });

  test.each([
    [{ minLightness: NaN }, {}],
    [{ minChroma: NaN }, {}],
    [{ contrast: { against: '#fff', minRatio: NaN } }, {}],
    [{ contrast: { against: '#fff', algorithm: 'apca' as const, minApcaLc: NaN } }, {}],
    [{ minDistanceFrom: [{ color: '#000', minDeltaE: NaN }] }, {}],
    [{}, { maxIterations: NaN }],
    [{}, { maxIterations: -1 }],
    [{}, { maxIterations: 2.5 }],
    [{}, { maxIterations: Infinity }],
  ])('rejects invalid numeric resolver input %#', (constraints, options) => {
    expect(() => resolve(constraints, options)).toThrow();
  });
});
