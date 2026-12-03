import {
  clamp,
  round,
  lerp,
  modulo,
  degToRad,
  radToDeg,
  normalizeHue,
  interpolateHue,
} from '../../src/utils/math';

describe('clamp', () => {
  test('should clamp values below minimum', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(-100, -50, 50)).toBe(-50);
  });

  test('should clamp values above maximum', () => {
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(200, -50, 50)).toBe(50);
  });

  test('should not modify values within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(0, 0, 10)).toBe(0);
    expect(clamp(10, 0, 10)).toBe(10);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
  });

  test('should handle negative ranges', () => {
    expect(clamp(-3, -10, -1)).toBe(-3);
    expect(clamp(-15, -10, -1)).toBe(-10);
    expect(clamp(0, -10, -1)).toBe(-1);
  });
});

describe('round', () => {
  test('should round to specified decimal places', () => {
    expect(round(1.2345, 0)).toBe(1);
    expect(round(1.2345, 1)).toBe(1.2);
    expect(round(1.2345, 2)).toBe(1.23);
    expect(round(1.2345, 3)).toBe(1.235);
    expect(round(1.2345, 4)).toBe(1.2345);
  });

  test('should handle rounding up', () => {
    expect(round(1.5, 0)).toBe(2);
    expect(round(1.95, 1)).toBe(2.0);
    expect(round(1.999, 2)).toBe(2.0);
  });

  test('should handle negative numbers', () => {
    expect(round(-1.2345, 2)).toBe(-1.23);
    expect(round(-1.5, 0)).toBe(-1);
    expect(round(-1.995, 2)).toBeCloseTo(-2.0, 1);
  });

  test('should handle edge cases', () => {
    expect(round(0, 5)).toBe(0);
    expect(round(0.0000001, 5)).toBe(0);
    expect(round(999.999, 0)).toBe(1000);
  });
});

describe('lerp', () => {
  test('should interpolate between two values', () => {
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(0, 10, 1)).toBe(10);
  });

  test('should handle reverse interpolation', () => {
    expect(lerp(10, 0, 0)).toBe(10);
    expect(lerp(10, 0, 0.5)).toBe(5);
    expect(lerp(10, 0, 1)).toBe(0);
  });

  test('should handle negative values', () => {
    expect(lerp(-10, 10, 0.5)).toBe(0);
    expect(lerp(-5, -1, 0.5)).toBe(-3);
  });

  test('should allow extrapolation', () => {
    expect(lerp(0, 10, 1.5)).toBe(15);
    expect(lerp(0, 10, -0.5)).toBe(-5);
  });

  test('should handle decimal values', () => {
    expect(lerp(0, 1, 0.25)).toBe(0.25);
    expect(lerp(0.5, 1.5, 0.5)).toBe(1.0);
  });
});

describe('modulo', () => {
  test('should compute positive modulo for positive numbers', () => {
    expect(modulo(5, 3)).toBe(2);
    expect(modulo(10, 7)).toBe(3);
    expect(modulo(8, 4)).toBe(0);
  });

  test('should always return positive result for negative numbers', () => {
    expect(modulo(-1, 360)).toBe(359);
    expect(modulo(-5, 3)).toBe(1);
    expect(modulo(-10, 7)).toBe(4);
  });

  test('should handle edge cases', () => {
    expect(modulo(0, 5)).toBe(0);
    expect(modulo(360, 360)).toBe(0);
    expect(modulo(-360, 360)).toBe(0);
  });

  test('should handle large negative values', () => {
    expect(modulo(-720, 360)).toBe(0);
    expect(modulo(-370, 360)).toBe(350);
  });
});

describe('degToRad', () => {
  test('should convert degrees to radians', () => {
    expect(degToRad(0)).toBe(0);
    expect(degToRad(180)).toBeCloseTo(Math.PI, 10);
    expect(degToRad(360)).toBeCloseTo(2 * Math.PI, 10);
    expect(degToRad(90)).toBeCloseTo(Math.PI / 2, 10);
    expect(degToRad(45)).toBeCloseTo(Math.PI / 4, 10);
  });

  test('should handle negative degrees', () => {
    expect(degToRad(-180)).toBeCloseTo(-Math.PI, 10);
    expect(degToRad(-90)).toBeCloseTo(-Math.PI / 2, 10);
  });

  test('should handle decimal degrees', () => {
    expect(degToRad(30.5)).toBeCloseTo(0.532325, 5);
  });
});

describe('radToDeg', () => {
  test('should convert radians to degrees', () => {
    expect(radToDeg(0)).toBe(0);
    expect(radToDeg(Math.PI)).toBeCloseTo(180, 10);
    expect(radToDeg(2 * Math.PI)).toBeCloseTo(360, 10);
    expect(radToDeg(Math.PI / 2)).toBeCloseTo(90, 10);
    expect(radToDeg(Math.PI / 4)).toBeCloseTo(45, 10);
  });

  test('should handle negative radians', () => {
    expect(radToDeg(-Math.PI)).toBeCloseTo(-180, 10);
    expect(radToDeg(-Math.PI / 2)).toBeCloseTo(-90, 10);
  });

  test('should be inverse of degToRad', () => {
    expect(radToDeg(degToRad(45))).toBeCloseTo(45, 10);
    expect(radToDeg(degToRad(120))).toBeCloseTo(120, 10);
    expect(radToDeg(degToRad(-30))).toBeCloseTo(-30, 10);
  });
});

describe('normalizeHue', () => {
  test('should normalize positive hues to 0-360 range', () => {
    expect(normalizeHue(0)).toBe(0);
    expect(normalizeHue(180)).toBe(180);
    expect(normalizeHue(360)).toBe(0);
    expect(normalizeHue(361)).toBe(1);
    expect(normalizeHue(720)).toBe(0);
  });

  test('should normalize negative hues to 0-360 range', () => {
    expect(normalizeHue(-1)).toBe(359);
    expect(normalizeHue(-90)).toBe(270);
    expect(normalizeHue(-360)).toBe(0);
    expect(normalizeHue(-361)).toBe(359);
  });

  test('should handle large values', () => {
    expect(normalizeHue(1000)).toBe(280);
    expect(normalizeHue(-1000)).toBe(80);
  });

  test('should handle decimal values', () => {
    expect(normalizeHue(45.5)).toBe(45.5);
    expect(normalizeHue(360.5)).toBe(0.5);
    expect(normalizeHue(-0.5)).toBe(359.5);
  });
});

describe('interpolateHue', () => {
  test('should interpolate between hues using shortest path', () => {
    expect(interpolateHue(0, 90, 0.5)).toBe(45);
    expect(interpolateHue(90, 180, 0.5)).toBe(135);
  });

  test('should take shortest path across 0/360 boundary', () => {
    // From 350 to 10 should go through 0 (shortest path)
    expect(interpolateHue(350, 10, 0.5)).toBe(0);
    expect(interpolateHue(10, 350, 0.5)).toBe(0);
  });

  test('should return start hue when t=0', () => {
    expect(interpolateHue(30, 120, 0)).toBe(30);
    expect(interpolateHue(350, 10, 0)).toBe(350);
  });

  test('should return end hue when t=1', () => {
    expect(interpolateHue(30, 120, 1)).toBe(120);
    expect(interpolateHue(350, 10, 1)).toBe(10);
  });

  test('should handle hues outside 0-360 range', () => {
    expect(interpolateHue(370, 10, 0.5)).toBe(10); // 370 -> 10, 10 -> 10
    expect(interpolateHue(-10, 10, 0.5)).toBe(0); // -10 -> 350, 10 -> 10, shortest is through 0
  });

  test('should interpolate correctly across different quadrants', () => {
    // At this half-turn tie, take the decreasing-hue arc.
    expect(interpolateHue(270, 90, 0.5)).toBe(180);

    // Either midpoint is valid for hues exactly 180 degrees apart.
    const result = interpolateHue(180, 0, 0.5);
    expect(result === 90 || result === 270).toBe(true);
  });

  test('should handle edge cases', () => {
    expect(interpolateHue(0, 0, 0.5)).toBe(0);
    expect(interpolateHue(360, 0, 0.5)).toBe(0);
    expect(normalizeHue(interpolateHue(359, 1, 0.5))).toBe(0);
  });

  test('should allow extrapolation', () => {
    const result = interpolateHue(0, 90, 1.5);
    expect(result).toBe(135);
  });
});
