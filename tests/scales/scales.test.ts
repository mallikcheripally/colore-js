import { scale } from '../../src/scales/scale';
import { interpolate } from '../../src/scales/interpolate';
import { InternalColor } from '../../src/core/types';
import { srgbToLinearRgb } from '../../src/spaces/srgb';

function rgb(r: number, g: number, b: number, alpha: number = 1): InternalColor {
  const [lr, lg, lb] = srgbToLinearRgb(r / 255, g / 255, b / 255);
  return { r: lr, g: lg, b: lb, alpha };
}

describe('scale', () => {
  test('generates correct number of steps', () => {
    const from = rgb(255, 0, 0);
    const to = rgb(0, 0, 255);

    const result = scale(from, to, { steps: 5 });

    expect(result).toHaveLength(5);
  });

  test('first color matches from color', () => {
    const from = rgb(255, 0, 0);
    const to = rgb(0, 0, 255);

    const result = scale(from, to, { steps: 5 });

    expect(result[0].r).toBeCloseTo(from.r, 5);
    expect(result[0].g).toBeCloseTo(from.g, 5);
    expect(result[0].b).toBeCloseTo(from.b, 5);
    expect(result[0].alpha).toBe(from.alpha);
  });

  test('last color matches to color', () => {
    const from = rgb(255, 0, 0);
    const to = rgb(0, 0, 255);

    const result = scale(from, to, { steps: 5 });

    expect(result[4].r).toBeCloseTo(to.r, 5);
    expect(result[4].g).toBeCloseTo(to.g, 5);
    expect(result[4].b).toBeCloseTo(to.b, 5);
    expect(result[4].alpha).toBe(to.alpha);
  });

  test('works with default steps (5)', () => {
    const from = rgb(255, 0, 0);
    const to = rgb(0, 0, 255);

    const result = scale(from, to);

    expect(result).toHaveLength(5);
  });

  test('works with different color spaces', () => {
    const from = rgb(255, 0, 0);
    const to = rgb(0, 0, 255);

    const oklabScale = scale(from, to, { space: 'oklab' });
    const hslScale = scale(from, to, { space: 'hsl' });

    expect(oklabScale).toHaveLength(5);
    expect(hslScale).toHaveLength(5);
    expect(oklabScale[2]).not.toEqual(hslScale[2]); // Middle colors should differ
  });

  test('interpolates alpha values', () => {
    const from = rgb(255, 0, 0, 0);
    const to = rgb(0, 0, 255, 1);

    const result = scale(from, to, { steps: 3 });

    expect(result[0].alpha).toBe(0);
    expect(result[1].alpha).toBeCloseTo(0.5, 2);
    expect(result[2].alpha).toBe(1);
  });

  test('throws error for less than 2 steps', () => {
    const from = rgb(255, 0, 0);
    const to = rgb(0, 0, 255);

    expect(() => scale(from, to, { steps: 1 })).toThrow('scale steps must be an integer of at least 2');
  });

  test('works with many steps', () => {
    const from = rgb(255, 0, 0);
    const to = rgb(0, 0, 255);

    const result = scale(from, to, { steps: 100 });

    expect(result).toHaveLength(100);
    expect(result[0].r).toBeCloseTo(from.r, 5);
    expect(result[0].g).toBeCloseTo(from.g, 5);
    expect(result[0].b).toBeCloseTo(from.b, 5);
    expect(result[99].r).toBeCloseTo(to.r, 5);
    expect(result[99].g).toBeCloseTo(to.g, 5);
    expect(result[99].b).toBeCloseTo(to.b, 5);
  });
});

describe('interpolate', () => {
  test('interpolates between two colors', () => {
    const colors = [rgb(255, 0, 0), rgb(0, 0, 255)];

    const start = interpolate(colors, 0);
    const middle = interpolate(colors, 0.5);
    const end = interpolate(colors, 1);

    expect(start).toEqual(colors[0]);
    expect(end).toEqual(colors[1]);
    expect(middle).not.toEqual(start);
    expect(middle).not.toEqual(end);
  });

  test('interpolates between three colors', () => {
    const colors = [
      rgb(255, 0, 0),    // red
      rgb(0, 255, 0),    // green
      rgb(0, 0, 255),    // blue
    ];

    const at25 = interpolate(colors, 0.25);
    const at50 = interpolate(colors, 0.5);
    const at75 = interpolate(colors, 0.75);

    // at 0.5 should be close to green
    expect(at50).not.toEqual(colors[0]);
    expect(at50).not.toEqual(colors[2]);

    expect(at25).not.toEqual(at50);
    expect(at50).not.toEqual(at75);
  });

  test('handles t=0 edge case', () => {
    const colors = [rgb(255, 0, 0), rgb(0, 255, 0), rgb(0, 0, 255)];

    const result = interpolate(colors, 0);

    expect(result).toEqual(colors[0]);
  });

  test('handles t=1 edge case', () => {
    const colors = [rgb(255, 0, 0), rgb(0, 255, 0), rgb(0, 0, 255)];

    const result = interpolate(colors, 1);

    expect(result).toEqual(colors[2]);
  });

  test('rejects t values outside 0-1', () => {
    const colors = [rgb(255, 0, 0), rgb(0, 0, 255)];

    expect(() => interpolate(colors, -0.5)).toThrow(/between 0 and 1/);
    expect(() => interpolate(colors, 50)).toThrow(/For 50%, pass 0.5/);
  });

  test('works with different color spaces', () => {
    const colors = [rgb(255, 0, 0), rgb(0, 0, 255)];

    const oklabResult = interpolate(colors, 0.5, 'oklab');
    const hslResult = interpolate(colors, 0.5, 'hsl');

    expect(oklabResult).not.toEqual(hslResult);
  });

  test('interpolates alpha values', () => {
    const colors = [rgb(255, 0, 0, 0), rgb(0, 0, 255, 1)];

    const result = interpolate(colors, 0.5);

    expect(result.alpha).toBeCloseTo(0.5, 2);
  });

  test('throws error for less than 2 colors', () => {
    const colors = [rgb(255, 0, 0)];

    expect(() => interpolate(colors, 0.5)).toThrow('interpolate requires at least 2 colors');
  });

  test('works with many colors', () => {
    const colors = [
      rgb(255, 0, 0),
      rgb(255, 255, 0),
      rgb(0, 255, 0),
      rgb(0, 255, 255),
      rgb(0, 0, 255),
    ];

    // Each segment is 1/4 = 0.25
    const at12 = interpolate(colors, 0.125);  // Middle of first segment
    const at37 = interpolate(colors, 0.375);  // Middle of second segment

    expect(at12).toBeDefined();
    expect(at37).toBeDefined();
    expect(at12).not.toEqual(at37);
  });
});
