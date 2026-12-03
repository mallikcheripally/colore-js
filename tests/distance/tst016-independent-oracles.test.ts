import { Color } from '../../src/core/Color';
import type { InternalColor, InterpolationColorSpace } from '../../src/core/types';
import { normalizeColorInput } from '../../src/core/normalize';
import { deltaE2000 } from '../../src/distance/deltaE2000';
import { interpolate } from '../../src/scales/interpolate';
import { scale } from '../../src/scales/scale';
import { linearToSrgb } from '../../src/spaces/srgb';
import * as fn from '../../src/fn/index';
import { resolve } from '../../src/resolve/resolver';

type Lab = readonly [number, number, number];

function fromLab([l, a, b]: Lab): InternalColor {
  return normalizeColorInput({ space: 'lab', l, a, b });
}

// Published supplementary test data from Sharma, Wu, and Dalal (2005).
const CIEDE2000_VECTORS: ReadonlyArray<readonly [Lab, Lab, number]> = [
  [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
  [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
  [[50, 2.8361, -74.02], [50, 0, -82.7485], 3.4412],
  [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1],
  [[50, -1.1848, -84.8006], [50, 0, -82.7485], 1],
  [[50, -0.9009, -85.5211], [50, 0, -82.7485], 1],
  [[50, 0, 0], [50, -1, 2], 2.3669],
  [[50, -1, 2], [50, 0, 0], 2.3669],
  [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
  // The separate hue-boundary test covers b2 = 0.0010.
  [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
  [[50, 2.49, -0.001], [50, -2.49, 0.0012], 7.2195],
  [[50, -0.001, 2.49], [50, 0.0009, -2.49], 4.8045],
  [[50, -0.001, 2.49], [50, 0.001, -2.49], 4.8045],
  [[50, -0.001, 2.49], [50, 0.0011, -2.49], 4.7461],
  [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
  [[50, 2.5, 0], [73, 25, -18], 27.1492],
  [[50, 2.5, 0], [61, -5, 29], 22.8977],
  [[50, 2.5, 0], [56, -27, -3], 31.903],
  [[50, 2.5, 0], [58, 24, 15], 19.4535],
  [[50, 2.5, 0], [50, 3.1736, 0.5854], 1],
  [[50, 2.5, 0], [50, 3.2972, 0], 1],
  [[50, 2.5, 0], [50, 1.8634, 0.5757], 1],
  [[50, 2.5, 0], [50, 3.2592, 0.335], 1],
  [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
  [[63.0109, -31.0961, -5.8663], [62.8187, -29.7946, -4.0864], 1.263],
  [[61.2901, 3.7196, -5.3901], [61.4292, 2.248, -4.962], 1.8731],
  [[35.0831, -44.1164, 3.7933], [35.0232, -40.0716, 1.5901], 1.8645],
  [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373],
  [[36.4612, 47.858, 18.3852], [36.2715, 50.5065, 21.2231], 1.4146],
  [[90.8027, -2.0831, 1.441], [91.1528, -1.6435, 0.0447], 1.4441],
  [[90.9257, -0.5406, -0.9208], [88.6381, -0.8985, -0.7239], 1.5381],
  [[6.7747, -0.2908, -2.4247], [5.8714, -0.0985, -2.2286], 0.6377],
  [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
];

function encoded(color: InternalColor): [number, number, number] {
  return [linearToSrgb(color.r), linearToSrgb(color.g), linearToSrgb(color.b)];
}

function independentWcagRatio(foreground: string, background: string): number {
  const channels = (hex: string): number[] => {
    const value = hex.length === 4
      ? hex.slice(1).split('').map(channel => channel + channel).join('')
      : hex.slice(1, 7);
    return [0, 2, 4].map(index => Number.parseInt(value.slice(index, index + 2), 16) / 255);
  };
  const luminance = (hex: string): number => {
    const [r, g, b] = channels(hex).map(channel =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('TST-016 independent numerical oracles', () => {
  // In Sharma, Wu, and Dalal (2005), pairs 7 and 8 fall on different sides of the mean-hue branch.
  test.each([
    [0.0009, 7.1792],
    [0.001, 7.2195],
  ])('Sharma hue-boundary pair with b2 = %s gives %s', (b2, expected) => {
    expect(deltaE2000(fromLab([50, 2.49, -0.001]), fromLab([50, -2.49, b2]))).toBeCloseTo(expected, 3);
  });

  test.each(CIEDE2000_VECTORS)(
    'CIEDE2000 published vector %# equals %s',
    (lab1, lab2, expected) => {
      const color1 = fromLab(lab1);
      const color2 = fromLab(lab2);
      expect(deltaE2000(color1, color2)).toBeCloseTo(expected, 3);
      expect(deltaE2000(color2, color1)).toBeCloseTo(expected, 3);
    },
  );

  test.each([
    ['srgb', [0.529411764706, 0.509803921569, 0.450980392157]],
    ['p3', [0.653782126979, 0.544175252522, 0.459972976588]],
    ['hsl', [0.701924911383, 0.911023017903, 0.128192668372]],
    ['lab', [0.733006590749, 0.602081791227, 0.439140976856]],
    ['lch', [0.679160743905, 0.63362727513, -0.066025936593]],
    ['oklab', [0.74605583899, 0.596350903134, 0.451090916167]],
    ['oklch', [0.797951209216, 0.59911889728, -0.30954788835]],
  ] as const)('interpolation in %s matches locked Color.js midpoint coordinates', (space, expected) => {
    const from = normalizeColorInput('rgb(240 40 70 / 20%)');
    const to = normalizeColorInput('rgb(30 220 160 / 90%)');
    const midpoint = interpolate([from, to], 0.5, space as InterpolationColorSpace);
    const scaledMidpoint = scale(from, to, { steps: 3, space: space as InterpolationColorSpace })[1];

    encoded(midpoint).forEach((channel, index) => expect(channel).toBeCloseTo(expected[index], 3));
    encoded(scaledMidpoint).forEach((channel, index) => expect(channel).toBeCloseTo(expected[index], 3));
    expect(midpoint.alpha).toBeCloseTo(0.55, 12);
    expect(scaledMidpoint.alpha).toBeCloseTo(0.55, 12);
  });

  test.each([
    ['#777', '#fff', { direction: 'darken', preserve: 'hue' } as const, '#767676', 4.5],
    ['#475569', '#0f172a', { target: 7, direction: 'lighten', preserve: 'chroma' } as const, '#94a4ba', 7],
  ])('ensureContrast has a locked result and independently passes WCAG for %s', (source, background, options, expected, threshold) => {
    const result = fn.ensureContrast(source, background, options).color;
    expect(result).toBe(expected);
    expect(independentWcagRatio(result, background)).toBeGreaterThanOrEqual(threshold);
  });

  test('APCA accessible search and resolver policies have locked terminal results', () => {
    expect(fn.ensureContrast('#94a3b8', '#f8fafc', {
      algorithm: 'apca',
      direction: 'darken',
      preserve: 'both',
    }).color).toBe('#7a899d');

    const constrained = resolve(
      { minLightness: 0.6, maxLightness: 0.6, hue: 210 },
      { startFrom: '#123456', maxIterations: 20 },
    );
    expect(constrained.color.hex()).toBe('#578a93');
    expect(constrained.satisfied).toBe(true);
    expect(constrained.iterations).toBe(4);

    const fallback = resolve({}, { startFrom: '#636363', maxIterations: 0 });
    expect(fallback.color.hex()).toBe('#636363');
    expect(fallback.satisfied).toBe(true);
    expect(fallback.iterations).toBe(0);
  });
});
