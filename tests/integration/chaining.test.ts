import { Color } from '../../src/core/Color';

describe('Integration: Method Chaining', () => {
  test('should chain multiple manipulation methods', () => {
    const result = new Color('#ff6633').lighten(20).saturate(10).darken(5).hex();

    expect(result).toMatch(/^#[0-9a-f]{6}$/);

    expect(result).not.toBe('#ff0000');
  });

  test('should chain conversions and manipulations', () => {
    const result = new Color('rgb(100, 150, 200)')
      .lighten(10)
      .saturate(20)
      .hsl();

    expect(result).toMatch(/^hsl\(\d+\s+\d+%\s+\d+%\)/);
  });

  test('should chain with alpha modifications', () => {
    const result = new Color('#ff0000')
      .setAlpha(0.5)
      .lighten(20)
      .setAlpha(0.8)
      .rgb();

    expect(result).toContain('0.8');
    expect(result).toMatch(/^rgba?\(/);
  });

  test('should chain harmony methods', () => {
    const colors = new Color('#3b82f6').complement().triadic();

    expect(colors).toHaveLength(3);
    expect(colors[0]).toBeInstanceOf(Color);
    expect(colors[1]).toBeInstanceOf(Color);
  });

  test('should chain multiple space conversions', () => {
    const result = new Color('#ff5733')
      .oklch()
      .split('(')[1]
      .split(')')[0];

    const parsed = new Color(`oklch(${result})`);
    const finalHex = parsed.hex();

    expect(finalHex).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('should chain with mix operations', () => {
    const result = new Color('#ff0000')
      .mix('#0000ff', 0.5)
      .lighten(10)
      .saturate(5)
      .hex();

    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('should chain color distance calculations', () => {
    const color1 = new Color('#ff0000');
    const color2 = new Color('#00ff00');

    const distance = color1.deltaE(color2);

    expect(typeof distance).toBe('number');
    expect(distance).toBeGreaterThan(0);
  });

  test('should chain palette generation', () => {
    const palette = new Color('#3b82f6').palette({ steps: 9 });

    expect(palette).toHaveLength(9);
    expect(palette[0]).toBeInstanceOf(Color);
    expect(palette[8]).toBeInstanceOf(Color);

    expect(palette[0].luminance()).toBeGreaterThan(palette[8].luminance());
  });

  test('should chain scale generation', () => {
    const scale = new Color('#ff0000').scale('#0000ff', { steps: 5 });

    expect(scale).toHaveLength(5);
    expect(scale[0].hex()).toBe('#ff0000');
    expect(scale[4].hex()).toBe('#0000ff');
  });

  test('should chain color blindness simulation', () => {
    const result = new Color('#3b82f6')
      .simulate('deuteranopia')
      .lighten(10)
      .hex();

    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('should chain with rotation', () => {
    const result = new Color('#ff0000')
      .adjustHue(180)
      .saturate(10)
      .hex();

    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('should chain complex operations maintaining precision', () => {
    const original = new Color('#3b82f6');
    const result = original
      .lighten(10)
      .saturate(5)
      .adjustHue(15)
      .darken(5)
      .desaturate(3)
      .setAlpha(0.9);

    expect(result).toBeInstanceOf(Color);
    expect(result.hex()).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
    expect(result.alpha()).toBeCloseTo(0.9, 4);
  });

  test('should chain with invert', () => {
    const result = new Color('#ffffff')
      .invert()
      .lighten(20)
      .hex();

    expect(result).toMatch(/^#[0-9a-f]{6}$/);
  });

  test('should chain with grayscale', () => {
    const result = new Color('#ff5733')
      .grayscale()
      .lighten(10)
      .hex();

    expect(result).toMatch(/^#[0-9a-f]{6}$/);

    const color = new Color(result);
    const [r, g, b] = color.toArray('srgb-linear');
    expect(Math.abs(r - g)).toBeLessThan(2);
    expect(Math.abs(g - b)).toBeLessThan(2);
  });

  test('should maintain alpha through long chains', () => {
    const result = new Color('rgba(255, 0, 0, 0.5)')
      .lighten(10)
      .saturate(5)
      .adjustHue(30)
      .darken(5)
      .mix('#0000ff', 0.3);

    expect(result.alpha()).toBeCloseTo(0.65, 2);
  });
});
