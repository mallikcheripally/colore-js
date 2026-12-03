import { deltaE2000 } from '../../src/distance/deltaE2000';
import { deltaEOK } from '../../src/distance/deltaEOK';
import { nearest } from '../../src/distance/nearest';
import { nearestNamed } from '../../src/distance/nearestNamed';
import { InternalColor } from '../../src/core/types';
import { srgbToLinearRgb } from '../../src/spaces/srgb';

function rgb(r: number, g: number, b: number, alpha: number = 1): InternalColor {
  const [lr, lg, lb] = srgbToLinearRgb(r / 255, g / 255, b / 255);
  return { r: lr, g: lg, b: lb, alpha };
}

describe('deltaE2000', () => {
  test('identical colors have distance of 0', () => {
    const red = rgb(255, 0, 0);
    expect(deltaE2000(red, red)).toBe(0);
  });

  test('black and white have high distance', () => {
    const black = rgb(0, 0, 0);
    const white = rgb(255, 255, 255);
    const distance = deltaE2000(black, white);
    expect(distance).toBeGreaterThan(50);
  });

  test('similar colors have small distance', () => {
    const red1 = rgb(255, 0, 0);
    const red2 = rgb(250, 5, 5);
    const distance = deltaE2000(red1, red2);
    expect(distance).toBeLessThan(10);
  });

  test('works with custom weighting factors', () => {
    const red = rgb(255, 0, 0);
    const blue = rgb(0, 0, 255);
    const distance = deltaE2000(red, blue, 2, 1, 1);
    expect(distance).toBeGreaterThan(0);
  });
});

describe('deltaEOK', () => {
  test('identical colors have distance of 0', () => {
    const red = rgb(255, 0, 0);
    expect(deltaEOK(red, red)).toBe(0);
  });

  test('black and white have distance around 1', () => {
    const black = rgb(0, 0, 0);
    const white = rgb(255, 255, 255);
    const distance = deltaEOK(black, white);
    expect(distance).toBeGreaterThan(0.5);
    expect(distance).toBeLessThan(1.5);
  });

  test('similar colors have small distance', () => {
    const red1 = rgb(255, 0, 0);
    const red2 = rgb(250, 5, 5);
    const distance = deltaEOK(red1, red2);
    expect(distance).toBeLessThan(0.1);
  });

  test('perceptually different colors have large distance', () => {
    const red = rgb(255, 0, 0);
    const blue = rgb(0, 0, 255);
    const distance = deltaEOK(red, blue);
    expect(distance).toBeGreaterThan(0.3);
  });
});

describe('nearest', () => {
  test('finds the nearest color from a list', () => {
    const target = rgb(100, 100, 100);
    const colors = [
      rgb(0, 0, 0),      // black
      rgb(255, 255, 255), // white
      rgb(128, 128, 128), // gray (closest)
      rgb(255, 0, 0),     // red
    ];

    const result = nearest(target, colors);

    expect(result.index).toBe(2); // gray at index 2
    expect(result.distance).toBeGreaterThan(0);
    expect(result.color).toBe(colors[2]);
  });

  test('returns exact match with distance 0', () => {
    const target = rgb(255, 0, 0);
    const colors = [
      rgb(0, 0, 255),
      rgb(255, 0, 0), // exact match
      rgb(0, 255, 0),
    ];

    const result = nearest(target, colors);

    expect(result.index).toBe(1);
    expect(result.distance).toBe(0);
  });

  test('works with custom distance function', () => {
    const target = rgb(128, 128, 128);
    const colors = [
      rgb(0, 0, 0),
      rgb(255, 255, 255),
    ];

    const result = nearest(target, colors, deltaE2000);

    expect(result.index).toBeGreaterThanOrEqual(0);
    expect(result.index).toBeLessThan(colors.length);
  });

  test('throws error for empty list', () => {
    const target = rgb(128, 128, 128);
    expect(() => nearest(target, [])).toThrow('Cannot find nearest color from an empty list');
  });

  test('handles single color list', () => {
    const target = rgb(100, 100, 100);
    const colors = [rgb(255, 0, 0)];

    const result = nearest(target, colors);

    expect(result.index).toBe(0);
    expect(result.color).toBe(colors[0]);
  });
});

describe('nearestNamed', () => {
  test('finds red for a red color', () => {
    const red = rgb(255, 0, 0);
    const result = nearestNamed(red);

    expect(result.name).toBe('red');
    expect(result.distance).toBeLessThan(0.01);
  });

  test('finds white for a white color', () => {
    const white = rgb(255, 255, 255);
    const result = nearestNamed(white);

    expect(result.name).toBe('white');
    expect(result.distance).toBeLessThan(0.01);
  });

  test('finds black for a black color', () => {
    const black = rgb(0, 0, 0);
    const result = nearestNamed(black);

    expect(result.name).toBe('black');
    expect(result.distance).toBeLessThan(0.01);
  });

  test('intentionally ignores alpha when matching named colors', () => {
    const opaque = nearestNamed({ ...rgb(0, 0, 0), alpha: 1 });
    const transparent = nearestNamed({ ...rgb(0, 0, 0), alpha: 0 });

    expect(transparent.name).toBe(opaque.name);
    expect(transparent.name).toBe('black');
    expect(transparent.distance).toBe(opaque.distance);
  });

  test('finds closest named color for arbitrary color', () => {
    const customGray = rgb(130, 125, 120);
    const result = nearestNamed(customGray);

    expect(result.name).toBeDefined();
    expect(result.distance).toBeGreaterThan(0);
    expect(result.color).toBeDefined();
  });

  test('works with custom distance function', () => {
    const color = rgb(100, 150, 200);
    const result = nearestNamed(color, deltaE2000);

    expect(result.name).toBeDefined();
    expect(result.color).toBeDefined();
    expect(result.distance).toBeGreaterThanOrEqual(0);
  });

  test('finds blue-ish color for blue input', () => {
    const blue = rgb(0, 0, 200);
    const result = nearestNamed(blue);

    expect(result.name).toContain('blue');
  });

  test('finds green-ish color for green input', () => {
    const green = rgb(0, 200, 0);
    const result = nearestNamed(green);

    expect(result.name).toContain('green');
  });
});

describe('Color.deltaE and deltaEOK', () => {
  const { Color } = require('../../src/core/Color');
  const fn = require('../../src/fn/index');

  const red = new Color('#ff0000');
  const blue = new Color('#0000ff');

  test('deltaE is CIEDE2000, with optional weights', () => {
    expect(red.deltaE(blue)).toBeCloseTo(55.7998, 4);
    expect(red.deltaE(blue, 2, 1, 1)).not.toBe(red.deltaE(blue));
    expect(fn.deltaE('#ff0000', '#0000ff')).toBe(red.deltaE(blue));
  });

  test('deltaEOK is the OKLab distance on a 0-1 scale', () => {
    expect(red.deltaEOK(blue)).toBeCloseTo(0.53709, 5);
    expect(fn.deltaEOK('#ff0000', '#0000ff')).toBe(red.deltaEOK(blue));
  });

  test('the removed method argument fails loudly and points to deltaEOK', () => {
    expect(() => red.deltaE(blue, 'ok' as never)).toThrow(/use deltaEOK for the OKLab distance/);
    expect(() => red.deltaE(blue, 'ciede2000' as never)).toThrow(/use deltaEOK/);
    expect(red.deltaE2000).toBeUndefined();
    expect(fn.deltaE2000).toBeUndefined();
  });
});
