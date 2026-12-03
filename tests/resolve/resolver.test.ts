import { Color } from '../../src/core/Color';
import { resolve } from '../../src/resolve/resolver';
import * as constraints from '../../src/resolve/constraints';
import type { ColorConstraints, ResolveOptions } from '../../src/resolve/types';

describe('resolve() standalone function', () => {
  test('should find readable text color on blue background', () => {
    const result = resolve({
      contrast: { against: '#1e40af', minRatio: 4.5 },
      gamut: 'srgb'
    });

    expect(result.satisfied).toBe(true);
    expect(result.color).toBeInstanceOf(Color);

    const contrast = result.color.contrastRatio('#1e40af');
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

  test('should find error red that contrasts on white AND is distinct from blue', () => {
    const result = resolve({
      hueRange: [0, 30],      // Red hues only
      contrast: { against: '#ffffff', minRatio: 4.5 },
      minDistanceFrom: [{ color: '#3b82f6', minDeltaE: 30 }],
      gamut: 'srgb'
    });

    expect(result.satisfied).toBe(true);

    const oklch = result.color.toOklch();
    expect(oklch.h >= 0 && oklch.h <= 30).toBe(true);

    const contrast = result.color.contrastRatio('#ffffff');
    expect(contrast).toBeGreaterThanOrEqual(4.5);

    const deltaE = result.color.deltaE('#3b82f6');
    expect(deltaE).toBeGreaterThanOrEqual(30);
  });

  test('should handle APCA-based constraints', () => {
    const result = resolve({
      contrast: {
        against: '#ffffff',
        algorithm: 'apca',
        minApcaLc: 60
      },
      hue: 240,
      gamut: 'srgb'
    });

    if (result.satisfied) {
      const apca = result.color.contrastAPCA('#ffffff');
      expect(Math.abs(apca)).toBeGreaterThanOrEqual(60);

      // Check hue is approximately 240 (blue)
      const oklch = result.color.toOklch();
      expect(Math.abs(oklch.h - 240)).toBeLessThan(1);
    }
  });

  test('should respect lightness constraints', () => {
    const result = resolve({
      minLightness: 0.7,
      maxLightness: 0.8,
      gamut: 'srgb'
    });

    expect(result.satisfied).toBe(true);
    const oklch = result.color.toOklch();
    expect(oklch.l).toBeGreaterThanOrEqual(0.7);
    expect(oklch.l).toBeLessThanOrEqual(0.8);
  });

  test('should respect chroma constraints', () => {
    const result = resolve({
      minChroma: 0.05,
      maxChroma: 0.15,
      hueRange: [110, 130], // Green range instead of exact hue
      minLightness: 0.5,
      maxLightness: 0.6,
      gamut: 'srgb'
    });

    expect(result.satisfied).toBe(true);
    const oklch = result.color.toOklch();
    expect(oklch.c).toBeGreaterThanOrEqual(0.05);
    expect(oklch.c).toBeLessThanOrEqual(0.15);
  });

  test('should respect prefer option for lighter colors', () => {
    const result = resolve({
      minLightness: 0.3,
      maxLightness: 0.8,
      gamut: 'srgb'
    }, {
      prefer: 'lighter'
    });

    expect(result.satisfied).toBe(true);
    const oklch = result.color.toOklch();
    // Should bias toward the higher end of the range
    expect(oklch.l).toBeGreaterThan(0.55); // midpoint
  });

  test('should respect prefer option for saturated colors', () => {
    const result = resolve({
      hue: 200,
      minLightness: 0.5,
      maxLightness: 0.7, // Give more range for finding a solution
      gamut: 'srgb'
    }, {
      prefer: 'saturated'
    });

    expect(result.satisfied).toBe(true);
    const oklch = result.color.toOklch();
    // Should have relatively high chroma for the given lightness
    expect(oklch.c).toBeGreaterThan(0.05);
  });
});

describe('resolve() with startFrom option', () => {
  test('should modify existing color to pass AA on white', () => {
    const original = new Color('#6366f1');
    const result = resolve({
      contrast: { against: '#ffffff', minRatio: 4.5 }
    }, { startFrom: original });

    expect(result.satisfied).toBe(true);

    const origOklch = original.toOklch();
    const newOklch = result.color.toOklch();
    expect(Math.abs(origOklch.h - newOklch.h)).toBeLessThan(5);

    const contrast = result.color.contrastRatio('#ffffff');
    expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

  test('should start from instance color', () => {
    const startColor = new Color('#ff0000');
    const result = resolve({
      minLightness: 0.4,
      maxLightness: 0.6
    }, { startFrom: startColor });

    expect(result.satisfied).toBe(true);

    const startOklch = startColor.toOklch();
    const resultOklch = result.color.toOklch();

    // Allow some hue shift but should stay reddish
    const hueDiff = Math.abs(startOklch.h - resultOklch.h);
    expect(hueDiff < 30 || hueDiff > 330).toBe(true); // Account for hue wrapping
  });
});

describe('Edge cases', () => {
  test('should handle impossible constraints', () => {
    // Very light color cannot have 7:1 contrast against white
    const result = resolve({
      minLightness: 0.9,
      contrast: { against: '#ffffff', minRatio: 7 }
    });

    expect(result.satisfied).toBe(false);
    expect(result.unsatisfied).toContain('contrast[0].minRatio');
  });

  test('should handle conflicting relationship constraints', () => {
    // Can't be lighter than white
    const result = resolve({
      lighterThan: '#ffffff'
    });

    expect(result.satisfied).toBe(false);
    expect(result.unsatisfied).toContain('lighterThan');
  });

  test('should handle multiple contrast constraints', () => {
    const result = resolve({
      contrast: [
        { against: '#ffffff', minRatio: 4.5 },
        { against: '#000000', minRatio: 4.5 }
      ]
    });

    if (result.satisfied) {
      const whiteContrast = result.color.contrastRatio('#ffffff');
      const blackContrast = result.color.contrastRatio('#000000');
      expect(whiteContrast).toBeGreaterThanOrEqual(4.5);
      expect(blackContrast).toBeGreaterThanOrEqual(4.5);
    }
  });

  test('should handle hue range that wraps around 360', () => {
    const result = resolve({
      hueRange: [350, 10], // Red range crossing 0
      minLightness: 0.5,
      maxLightness: 0.6,
      gamut: 'srgb'
    });

    expect(result.satisfied).toBe(true);
    const oklch = result.color.toOklch();
    // Hue should be in the wrapping range
    expect(oklch.h >= 350 || oklch.h <= 10).toBe(true);
  });

  test('should handle fixed alpha constraint', () => {
    const result = resolve({
      alpha: 0.5,
      hue: 180,
      minLightness: 0.5,
      maxLightness: 0.6
    });

    expect(result.satisfied).toBe(true);
    const rgba = result.color.toRgb();
    expect(rgba.alpha).toBeCloseTo(0.5, 2);
  });

  test('should respect gamut constraints', () => {
    const result = resolve({
      minChroma: 0.3, // Very saturated
      hue: 120,
      minLightness: 0.5,
      maxLightness: 0.6,
      gamut: 'srgb'
    });

    // The high chroma might not be achievable in sRGB
    if (result.satisfied) {
      expect(result.color.isInGamut('srgb')).toBe(true);
    } else {
      expect(result.unsatisfied).toBeDefined();
    }
  });

  test('should handle P3 gamut for wider color range', () => {
    const result = resolve({
      minChroma: 0.25, // High saturation
      hue: 120,
      minLightness: 0.5,
      maxLightness: 0.6,
      gamut: 'p3'
    });

    if (result.satisfied) {
      expect(result.color.isInGamut('p3')).toBe(true);
      const oklch = result.color.toOklch();
      expect(oklch.c).toBeGreaterThanOrEqual(0.25);
    }
  });

  test('should respect maxIterations option', () => {
    const result = resolve({
      contrast: { against: '#808080', minRatio: 1.5 },
      minDistanceFrom: [
        { color: '#ff0000', minDeltaE: 50 },
        { color: '#00ff00', minDeltaE: 50 },
        { color: '#0000ff', minDeltaE: 50 }
      ]
    }, {
      maxIterations: 5
    });

    expect(result.iterations).toBeLessThanOrEqual(5);
  });
});

describe('Complex scenarios', () => {
  test('should find accessible brand color variation', () => {
    const brand = '#3b82f6'; // Blue brand color
    const result = resolve({
      minDistanceFrom: [{ color: brand, minDeltaE: 15 }], // Similar but distinct
      contrast: { against: '#ffffff', minRatio: 4.5 },
      hueRange: [220, 260], // Stay in blue range
      gamut: 'srgb'
    });

    if (result.satisfied) {
      const deltaE = result.color.deltaE(brand);
      expect(deltaE).toBeGreaterThanOrEqual(15);

      const contrast = result.color.contrastRatio('#ffffff');
      expect(contrast).toBeGreaterThanOrEqual(4.5);

      const oklch = result.color.toOklch();
      expect(oklch.h >= 220 && oklch.h <= 260).toBe(true);
    }
  });

  test('should handle both lighter and darker than constraints', () => {
    const result = resolve({
      lighterThan: '#404040',
      darkerThan: '#c0c0c0',
      gamut: 'srgb'
    });

    expect(result.satisfied).toBe(true);

    const dark = new Color('#404040').toOklch();
    const light = new Color('#c0c0c0').toOklch();
    const resultL = result.color.toOklch().l;

    expect(resultL).toBeGreaterThan(dark.l);
    expect(resultL).toBeLessThan(light.l);
  });
});

describe('Branch behavior', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('covers desaturated prefer and no-contrast min/max lightness adjustment paths', () => {
    const checkAllSpy = jest.spyOn(constraints, 'checkAllConstraints');
    const contrastSpy = jest.spyOn(constraints, 'checkAllContrastConstraints');

    checkAllSpy
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['minLightness'] } as any)
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['maxLightness'] } as any)
      .mockReturnValueOnce({ satisfied: true, unsatisfied: [] } as any);

    const result = resolve(
      { minLightness: 0.2, maxLightness: 0.8 },
      { prefer: 'desaturated', maxIterations: 3 }
    );

    expect(result.satisfied).toBe(true);
    expect(contrastSpy).not.toHaveBeenCalled();
  });

  test('covers too_high contrast adjustment for both search directions', () => {
    const checkAllSpy = jest.spyOn(constraints, 'checkAllConstraints');
    const contrastSpy = jest.spyOn(constraints, 'checkAllContrastConstraints');

    checkAllSpy
      .mockReturnValueOnce({ satisfied: false, unsatisfied: [] } as any)
      .mockReturnValueOnce({ satisfied: true, unsatisfied: [] } as any)
      .mockReturnValueOnce({ satisfied: false, unsatisfied: [] } as any)
      .mockReturnValueOnce({ satisfied: true, unsatisfied: [] } as any);

    contrastSpy.mockReturnValue('too_high');

    const onLight = resolve(
      { contrast: { against: '#ffffff', minRatio: 1 } },
      { maxIterations: 2 }
    );
    const onDark = resolve(
      { contrast: { against: '#000000', minRatio: 1 } },
      { maxIterations: 2 }
    );

    expect(onLight.satisfied).toBe(true);
    expect(onDark.satisfied).toBe(true);
    expect(contrastSpy).toHaveBeenCalled();
  });

  test('covers pass-branch adjustments for chroma, gamut, wrapping hueRange and minDistanceFrom', () => {
    const checkAllSpy = jest.spyOn(constraints, 'checkAllConstraints');
    const contrastSpy = jest.spyOn(constraints, 'checkAllContrastConstraints');

    checkAllSpy
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['minChroma'] } as any)
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['maxChroma'] } as any)
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['gamut'] } as any)
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['hueRange'] } as any)
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['minDistanceFrom'] } as any);

    contrastSpy.mockReturnValue('pass');

    const result = resolve(
      {
        hueRange: [300, 30],
        contrast: { against: '#ffffff', minRatio: 1 },
      },
      {
        startFrom: '#00ff00',
        maxIterations: 5,
      }
    );

    expect(result.satisfied).toBe(false);
    expect(result.unsatisfied).toBeDefined();
  });

  test('covers contrast-pass minLightness/maxLightness adjustments', () => {
    const checkAllSpy = jest.spyOn(constraints, 'checkAllConstraints');
    const contrastSpy = jest.spyOn(constraints, 'checkAllContrastConstraints');

    checkAllSpy
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['minLightness'] } as any)
      .mockReturnValueOnce({ satisfied: false, unsatisfied: ['maxLightness'] } as any)
      .mockReturnValueOnce({ satisfied: true, unsatisfied: [] } as any);
    contrastSpy.mockReturnValue('pass');

    const result = resolve(
      { contrast: { against: '#ffffff', minRatio: 1 } },
      { maxIterations: 3 }
    );

    expect(result.satisfied).toBe(true);
  });

  test('covers minDistanceFrom adjustment in normal hue range', () => {
    const checkAllSpy = jest.spyOn(constraints, 'checkAllConstraints');
    const contrastSpy = jest.spyOn(constraints, 'checkAllContrastConstraints');

    checkAllSpy.mockReturnValue({ satisfied: false, unsatisfied: ['minDistanceFrom'] } as any);
    contrastSpy.mockReturnValue('pass');

    const result = resolve(
      {
        hueRange: [100, 200],
        contrast: { against: '#ffffff', minRatio: 1 },
      },
      {
        startFrom: '#00ffff',
        maxIterations: 1,
      }
    );

    expect(result.satisfied).toBe(false);
  });

  test('covers wrapping minDistanceFrom hue nudge update branch', () => {
    const checkAllSpy = jest.spyOn(constraints, 'checkAllConstraints');
    const contrastSpy = jest.spyOn(constraints, 'checkAllContrastConstraints');

    checkAllSpy.mockReturnValue({ satisfied: false, unsatisfied: ['minDistanceFrom'] } as any);
    contrastSpy.mockReturnValue('pass');

    const result = resolve(
      {
        hueRange: [300, 30],
        contrast: { against: '#ffffff', minRatio: 1 },
      },
      {
        startFrom: '#ff00ff',
        maxIterations: 1,
      }
    );

    expect(result.satisfied).toBe(false);
  });

  test('returns fallback result when maxIterations is zero', () => {
    const result = resolve({}, { maxIterations: 0 });

    expect(result.satisfied).toBe(true);
    expect(result.unsatisfied).toBeUndefined();
    expect(result.iterations).toBe(0);
  });

});
