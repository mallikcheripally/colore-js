import { Color } from '../../src/core/Color';

describe('LGC-010 extended numeric output contract', () => {
  const displayP3Red = 'color(display-p3 1 0 0)';

  it('preserves out-of-sRGB coordinates in typed numeric output methods', () => {
    const color = new Color(displayP3Red);

    const rgb = color.toRgb();
    expect(rgb.r).toBeGreaterThan(255);
    expect(rgb.g).toBeLessThan(0);
    expect(rgb.b).toBeLessThan(0);

    const hsl = color.toHsl();
    expect(hsl.s).toBeGreaterThan(100);

    const hsv = color.toHsv();
    expect(hsv.s).toBeGreaterThan(100);
    expect(hsv.v).toBeGreaterThan(100);

    const hwb = color.toHwb();
    expect(hwb.w).toBeLessThan(0);
    expect(hwb.b).toBeLessThan(0);
  });

  it('preserves extended coordinates through generic numeric outputs', () => {
    const color = new Color(displayP3Red);
    const linearSrgb = color.toArray('srgb-linear');

    expect(linearSrgb[0]).toBeGreaterThan(1);
    expect(linearSrgb[1]).toBeLessThan(0);
    expect(linearSrgb[2]).toBeLessThan(0);

    const rgb = color.toObject('srgb');
    expect(rgb.space).toBe('srgb');
    if (rgb.space !== 'srgb') {
      throw new Error('Expected an sRGB object');
    }
    expect(rgb.r).toBeGreaterThan(1);
    expect(rgb.g).toBeLessThan(0);
    expect(rgb.b).toBeLessThan(0);

    const hsl = color.toObject('hsl');
    expect(hsl.space).toBe('hsl');
    if (hsl.space !== 'hsl') {
      throw new Error('Expected an HSL object');
    }
    expect(hsl.s).toBeGreaterThan(100);
  });

  it('does not clamp the other typed conversion spaces', () => {
    const color = new Color('color(srgb 2 -1 2)');

    expect(color.toLab().a).toBeGreaterThan(125);
    expect(color.toLch().c).toBeGreaterThan(150);
    expect(color.toOklab().l).toBeGreaterThan(1);
    expect(color.toOklch().c).toBeGreaterThan(0.4);
    expect(color.toXyz().z).toBeGreaterThan(1.08883);

    const p3 = color.toP3();
    expect(p3.r).toBeGreaterThan(1);
    expect(p3.g).toBeLessThan(0);
  });

  it('bounds sRGB only when an explicit bounded serializer is selected', () => {
    const color = new Color(displayP3Red);

    expect(color.hex()).toBe('#ff0000');
    expect(color.rgb()).toBe('rgb(255 0 0)');
    expect(color.hsl()).toBe('hsl(0 100% 50%)');
    expect(color.hwb()).toBe('hwb(0 0% 0%)');
    expect(color.css()).toMatch(/^color\(display-p3 /);
  });
});
