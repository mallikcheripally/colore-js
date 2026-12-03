import {
  checkContrastConstraint,
  checkLightnessConstraints,
  checkChromaConstraints,
  checkHueConstraints,
  checkGamutConstraint,
  checkRelationshipConstraints,
  checkAllConstraints,
  checkAllContrastConstraints
} from '../../src/resolve/constraints';
import type { InternalColor } from '../../src/core/types';
import type { ColorConstraints, ContrastConstraint } from '../../src/resolve/types';
import { Color } from '../../src/core/Color';

function colorToInternal(color: Color): InternalColor {
  const rgb = color.toRgb();

  const linearize = (val: number): number => {
    const normalized = val / 255;
    if (normalized <= 0.04045) {
      return normalized / 12.92;
    }
    return Math.pow((normalized + 0.055) / 1.055, 2.4);
  };

  return {
    r: linearize(rgb.r),
    g: linearize(rgb.g),
    b: linearize(rgb.b),
    alpha: rgb.alpha ?? 1
  };
}

describe('checkContrastConstraint', () => {
  test('should pass when contrast ratio meets minimum WCAG requirement', () => {
    const white = colorToInternal(new Color('#ffffff'));
    const black = colorToInternal(new Color('#000000'));

    const constraint: ContrastConstraint = {
      against: '#ffffff',
      minRatio: 4.5
    };

    expect(checkContrastConstraint(black, constraint)).toBe('pass');
  });

  test('should return too_low when contrast is insufficient', () => {
    const lightGray = colorToInternal(new Color('#cccccc'));
    const white = colorToInternal(new Color('#ffffff'));

    const constraint: ContrastConstraint = {
      against: '#ffffff',
      minRatio: 4.5
    };

    expect(checkContrastConstraint(lightGray, constraint)).toBe('too_low');
  });

  test('should return too_high when contrast exceeds maximum', () => {
    const black = colorToInternal(new Color('#000000'));

    const constraint: ContrastConstraint = {
      against: '#ffffff',
      maxRatio: 10
    };

    expect(checkContrastConstraint(black, constraint)).toBe('too_high');
  });

  test('uses the APCA Lc threshold for passing and failing pairs', () => {
    const darkGray = colorToInternal(new Color('#333333'));
    const lightGray = colorToInternal(new Color('#aaaaaa'));

    const constraint: ContrastConstraint = {
      against: '#ffffff',
      algorithm: 'apca',
      minApcaLc: 60
    };

    expect(checkContrastConstraint(darkGray, constraint)).toBe('pass');
    expect(checkContrastConstraint(lightGray, constraint)).toBe('too_low');
  });
});

describe('checkLightnessConstraints', () => {
  test('should pass when lightness is within range', () => {
    const constraints: ColorConstraints = {
      minLightness: 0.3,
      maxLightness: 0.7
    };

    expect(checkLightnessConstraints(0.5, constraints)).toBe(true);
    expect(checkLightnessConstraints(0.3, constraints)).toBe(true);
    expect(checkLightnessConstraints(0.7, constraints)).toBe(true);
  });

  test('should fail when lightness is out of range', () => {
    const constraints: ColorConstraints = {
      minLightness: 0.3,
      maxLightness: 0.7
    };

    expect(checkLightnessConstraints(0.2, constraints)).toBe(false);
    expect(checkLightnessConstraints(0.8, constraints)).toBe(false);
  });

  test('should handle single-sided constraints', () => {
    expect(checkLightnessConstraints(0.8, { minLightness: 0.5 })).toBe(true);
    expect(checkLightnessConstraints(0.3, { minLightness: 0.5 })).toBe(false);
    expect(checkLightnessConstraints(0.3, { maxLightness: 0.5 })).toBe(true);
    expect(checkLightnessConstraints(0.7, { maxLightness: 0.5 })).toBe(false);
  });
});

describe('checkChromaConstraints', () => {
  test('should pass when chroma is within range', () => {
    const constraints: ColorConstraints = {
      minChroma: 0.1,
      maxChroma: 0.3
    };

    expect(checkChromaConstraints(0.2, constraints)).toBe(true);
    expect(checkChromaConstraints(0.1, constraints)).toBe(true);
    expect(checkChromaConstraints(0.3, constraints)).toBe(true);
  });

  test('should fail when chroma is out of range', () => {
    const constraints: ColorConstraints = {
      minChroma: 0.1,
      maxChroma: 0.3
    };

    expect(checkChromaConstraints(0.05, constraints)).toBe(false);
    expect(checkChromaConstraints(0.4, constraints)).toBe(false);
  });
});

describe('checkHueConstraints', () => {
  test('should pass for exact hue match', () => {
    const constraints: ColorConstraints = {
      hue: 180
    };

    expect(checkHueConstraints(180, constraints)).toBe(true);
    expect(checkHueConstraints(180.05, constraints)).toBe(true); // within tolerance
    expect(checkHueConstraints(181, constraints)).toBe(false);
  });

  test('should handle hue ranges', () => {
    const constraints: ColorConstraints = {
      hueRange: [90, 180]
    };

    expect(checkHueConstraints(120, constraints)).toBe(true);
    expect(checkHueConstraints(90, constraints)).toBe(true);
    expect(checkHueConstraints(180, constraints)).toBe(true);
    expect(checkHueConstraints(200, constraints)).toBe(false);
    expect(checkHueConstraints(45, constraints)).toBe(false);
  });

  test('should handle wrap-around hue ranges', () => {
    const constraints: ColorConstraints = {
      hueRange: [350, 10]  // Red range that crosses 0
    };

    expect(checkHueConstraints(355, constraints)).toBe(true);
    expect(checkHueConstraints(0, constraints)).toBe(true);
    expect(checkHueConstraints(5, constraints)).toBe(true);
    expect(checkHueConstraints(180, constraints)).toBe(false);
  });

  test('should normalize negative hues', () => {
    const constraints: ColorConstraints = {
      hue: 180
    };

    expect(checkHueConstraints(-180, constraints)).toBe(true); // -180 = 180
    expect(checkHueConstraints(540, constraints)).toBe(true);  // 540 = 180
  });
});

describe('checkGamutConstraint', () => {
  test('should check sRGB gamut', () => {
    const inGamut = colorToInternal(new Color('#ff0000'));
    const outGamut: InternalColor = { r: 1.5, g: 0, b: 0, alpha: 1 }; // over-saturated red

    expect(checkGamutConstraint(inGamut, 'srgb')).toBe(true);
    expect(checkGamutConstraint(outGamut, 'srgb')).toBe(false);
  });

  test('should check P3 gamut', () => {
    const color = colorToInternal(new Color('#ff0000'));
    // P3 has wider gamut than sRGB, so sRGB colors should be in P3
    expect(checkGamutConstraint(color, 'p3')).toBe(true);
  });
});

describe('checkRelationshipConstraints', () => {
  test('should check lighterThan constraint', () => {
    const constraints: ColorConstraints = {
      lighterThan: '#404040'  // dark gray
    };

    const darkGray = new Color('#404040').toOklch();

    expect(checkRelationshipConstraints(darkGray.l + 0.1, constraints)).toBe(true);
    expect(checkRelationshipConstraints(darkGray.l - 0.1, constraints)).toBe(false);
    expect(checkRelationshipConstraints(darkGray.l, constraints)).toBe(false); // equal fails
  });

  test('should check darkerThan constraint', () => {
    const constraints: ColorConstraints = {
      darkerThan: '#c0c0c0'  // light gray
    };

    const lightGray = new Color('#c0c0c0').toOklch();

    expect(checkRelationshipConstraints(lightGray.l - 0.1, constraints)).toBe(true);
    expect(checkRelationshipConstraints(lightGray.l + 0.1, constraints)).toBe(false);
    expect(checkRelationshipConstraints(lightGray.l, constraints)).toBe(false); // equal fails
  });

  test('should handle both constraints', () => {
    const constraints: ColorConstraints = {
      lighterThan: '#404040',
      darkerThan: '#c0c0c0'
    };

    const dark = new Color('#404040').toOklch();
    const light = new Color('#c0c0c0').toOklch();
    const mid = (dark.l + light.l) / 2;

    expect(checkRelationshipConstraints(mid, constraints)).toBe(true);
    expect(checkRelationshipConstraints(dark.l - 0.1, constraints)).toBe(false);
    expect(checkRelationshipConstraints(light.l + 0.1, constraints)).toBe(false);
  });
});

describe('checkAllConstraints', () => {
  test('should check all constraint types', () => {
    const color = colorToInternal(new Color('#3b82f6')); // blue

    const constraints: ColorConstraints = {
      minLightness: 0.4,
      maxLightness: 0.7,
      minChroma: 0.1,
      hueRange: [200, 280],
      contrast: {
        against: '#ffffff',
        minRatio: 3.0
      },
      gamut: 'srgb',
      alpha: 1
    };

    const result = checkAllConstraints(color, constraints);
    expect(result.satisfied).toBe(true);
    expect(result.unsatisfied).toEqual([]);
  });

  test('should report all unsatisfied constraints', () => {
    const color = colorToInternal(new Color('#ffff00')); // bright yellow

    const constraints: ColorConstraints = {
      maxLightness: 0.5,  // Yellow is too light
      hue: 180,            // Yellow is ~60, not cyan (180)
      contrast: {
        against: '#ffffff',
        minRatio: 7.0      // Yellow on white has poor contrast
      }
    };

    const result = checkAllConstraints(color, constraints);
    expect(result.satisfied).toBe(false);
    expect(result.unsatisfied).toContain('maxLightness');
    expect(result.unsatisfied).toContain('hue');
    expect(result.unsatisfied).toContain('contrast[0].minRatio');
  });

  test('should handle multiple contrast constraints', () => {
    const color = colorToInternal(new Color('#595959')); // darker gray

    const constraints: ColorConstraints = {
      contrast: [
        { against: '#ffffff', minRatio: 4.5 },  // Should pass (~7:1)
        { against: '#000000', minRatio: 2.9 }   // Should pass (just under 3:1)
      ]
    };

    const result = checkAllConstraints(color, constraints);
    expect(result.satisfied).toBe(true);
  });
});

describe('checkAllContrastConstraints', () => {
  test('should return pass when all constraints are satisfied', () => {
    const darkGray = colorToInternal(new Color('#333333'));
    const constraints: ContrastConstraint[] = [
      { against: '#ffffff', minRatio: 7.0 },
      { against: '#ffffff', maxRatio: 15.0 }
    ];

    expect(checkAllContrastConstraints(darkGray, constraints)).toBe('pass');
  });

  test('should return too_low when any constraint is too low', () => {
    const lightGray = colorToInternal(new Color('#cccccc'));
    const constraints: ContrastConstraint[] = [
      { against: '#ffffff', minRatio: 7.0 }  // Light gray on white won't meet this
    ];

    expect(checkAllContrastConstraints(lightGray, constraints)).toBe('too_low');
  });

  test('should return too_high when any constraint is too high', () => {
    const black = colorToInternal(new Color('#000000'));
    const constraints: ContrastConstraint[] = [
      { against: '#ffffff', maxRatio: 10.0 }  // Black on white is ~21:1
    ];

    expect(checkAllContrastConstraints(black, constraints)).toBe('too_high');
  });

  test('should prioritize too_low over too_high for conflicting constraints', () => {
    const gray = colorToInternal(new Color('#777777'));
    const constraints: ContrastConstraint[] = [
      { against: '#ffffff', minRatio: 10.0 },  // Can't satisfy - too low
      { against: '#000000', maxRatio: 2.0 }    // Can't satisfy - too high
    ];

    expect(checkAllContrastConstraints(gray, constraints)).toBe('too_low');
  });
});
