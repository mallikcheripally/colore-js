import { D50_WHITE_POINT, D65_WHITE_POINT } from '../../src/core/constants';
import { xyzD50ToD65, xyzD65ToD50 } from '../../src/spaces/chromaticAdaptation';

describe('Bradford D50/D65 adaptation', () => {
  test('maps the CSS D65 white point to the CSS D50 white point', () => {
    const [x, y, z] = xyzD65ToD50(
      D65_WHITE_POINT.X,
      D65_WHITE_POINT.Y,
      D65_WHITE_POINT.Z
    );

    expect(x).toBeCloseTo(D50_WHITE_POINT.X, 12);
    expect(y).toBeCloseTo(D50_WHITE_POINT.Y, 12);
    expect(z).toBeCloseTo(D50_WHITE_POINT.Z, 12);
  });

  test('maps the CSS D50 white point to the CSS D65 white point', () => {
    const [x, y, z] = xyzD50ToD65(
      D50_WHITE_POINT.X,
      D50_WHITE_POINT.Y,
      D50_WHITE_POINT.Z
    );

    expect(x).toBeCloseTo(D65_WHITE_POINT.X, 12);
    expect(y).toBeCloseTo(D65_WHITE_POINT.Y, 12);
    expect(z).toBeCloseTo(D65_WHITE_POINT.Z, 12);
  });

  test('round-trips non-neutral XYZ values without changing the D65 connection space', () => {
    const source = [0.21661, 0.14602, 0.59452] as const;
    const d50 = xyzD65ToD50(...source);
    const restored = xyzD50ToD65(...d50);

    expect(restored[0]).toBeCloseTo(source[0], 12);
    expect(restored[1]).toBeCloseTo(source[1], 12);
    expect(restored[2]).toBeCloseTo(source[2], 12);
  });
});
