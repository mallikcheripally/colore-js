import { Color } from '../../src/core/Color';

const stringSerializers: Array<(color: Color) => string> = [
  color => color.oklch(),
  color => color.oklab(),
  color => color.lab(),
  color => color.lch(),
  color => color.hsl(),
  color => color.hwb(),
  color => color.p3(),
];

describe('Integration: Roundtrip Conversions', () => {
  test('should roundtrip hex → oklch → hex', () => {
    const original = '#ff5733';
    const oklchString = new Color(original).oklch();
    const roundtrip = new Color(oklchString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should roundtrip rgb → hsl → rgb', () => {
    const original = 'rgb(255 87 51)';
    const hslString = new Color(original).hsl();
    const roundtrip = new Color(hslString).rgb();

    const originalRgb = new Color(original).toRgb();
    const roundtripRgb = new Color(roundtrip).toRgb();
    expect(Math.abs(roundtripRgb.r - originalRgb.r)).toBeLessThanOrEqual(1);
    expect(Math.abs(roundtripRgb.g - originalRgb.g)).toBeLessThanOrEqual(1);
    expect(Math.abs(roundtripRgb.b - originalRgb.b)).toBeLessThanOrEqual(1);
  });

  test('should roundtrip hex → oklab → hex', () => {
    const original = '#3b82f6';
    const oklabString = new Color(original).oklab();
    const roundtrip = new Color(oklabString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should roundtrip hex → lab → hex', () => {
    const original = '#ff0000';
    const labString = new Color(original).lab();
    const roundtrip = new Color(labString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should roundtrip hex → lch → hex', () => {
    const original = '#00ff00';
    const lchString = new Color(original).lch();
    const roundtrip = new Color(lchString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should roundtrip hex → hwb → hex', () => {
    const original = '#0000ff';
    const hwbString = new Color(original).hwb();
    const roundtrip = new Color(hwbString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should roundtrip rgba with alpha → oklch → rgba', () => {
    const original = new Color('rgba(255, 100, 50, 0.7)');
    const oklchString = original.oklch();
    const roundtrip = new Color(oklchString);

    expect(roundtrip.alpha()).toBeCloseTo(original.alpha(), 4);
    expect(roundtrip.hex()).toBe(original.hex());
  });

  test('should roundtrip hsla → rgb → hsla', () => {
    const original = 'hsla(210 100% 50% / 0.5)';
    const rgbString = new Color(original).rgb();
    const roundtrip = new Color(rgbString).hsl();

    const origColor = new Color(original);
    const rtColor = new Color(roundtrip);

    expect(rtColor.alpha()).toBeCloseTo(origColor.alpha(), 4);
  });

  test('should roundtrip through all major color spaces', () => {
    const original = new Color('#8b5cf6');

    // Chain through multiple spaces
    const hex1 = original.hex();
    const oklch = new Color(hex1).oklch();
    const lab = new Color(oklch).lab();
    const hsl = new Color(lab).hsl();
    const rgb = new Color(hsl).rgb();
    const final = new Color(rgb).hex();

    // Allow minor precision loss after multiple serializations.
    expect(new Color(final).deltaE(new Color(hex1))).toBeLessThan(2);
  });

  test('should preserve precision through P3 roundtrip', () => {
    const original = new Color('#ff5733');
    const p3String = original.p3();
    const roundtrip = new Color(p3String);

    expect(roundtrip.hex()).toBe(original.hex());
  });

  test('should preserve XYZ values through roundtrip', () => {
    const original = new Color('#3b82f6');
    const roundtrip = new Color(original.oklch());
    const originalXyz = original.toXyz();
    const roundtripXyz = roundtrip.toXyz();

    expect(roundtripXyz.x).toBeCloseTo(originalXyz.x, 4);
    expect(roundtripXyz.y).toBeCloseTo(originalXyz.y, 4);
    expect(roundtripXyz.z).toBeCloseTo(originalXyz.z, 4);
  });

  test('should handle grayscale roundtrips', () => {
    const original = '#808080';
    const oklchString = new Color(original).oklch();
    const roundtrip = new Color(oklchString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should handle black roundtrip through all spaces', () => {
    const original = '#000000';

    for (const serialize of stringSerializers) {
      const converted = serialize(new Color(original));
      const roundtrip = new Color(converted).hex();
      expect(roundtrip).toBe(original);
    }
  });

  test('should handle white roundtrip through all spaces', () => {
    const original = '#ffffff';

    for (const serialize of stringSerializers) {
      const converted = serialize(new Color(original));
      const roundtrip = new Color(converted).hex();
      expect(roundtrip).toBe(original);
    }
  });

  test('should handle red roundtrip through all spaces', () => {
    const original = '#ff0000';

    for (const serialize of stringSerializers) {
      const converted = serialize(new Color(original));
      const roundtrip = new Color(converted).hex();
      expect(roundtrip).toBe(original);
    }
  });

  test('should roundtrip named colors', () => {
    const namedColors = ['red', 'blue', 'green', 'yellow', 'cyan', 'magenta', 'white', 'black'];

    for (const name of namedColors) {
      const color = new Color(name);
      const hex = color.hex();
      const oklch = color.oklch();
      const roundtrip = new Color(oklch).hex();

      expect(roundtrip).toBe(hex);
    }
  });

  test('should preserve alpha through multiple conversions', () => {
    const original = new Color('rgba(100, 150, 200, 0.75)');

    const oklch = new Color(original.oklch());
    const lab = new Color(oklch.lab());
    const hsl = new Color(lab.hsl());
    const final = new Color(hsl.rgb());

    expect(final.alpha()).toBeCloseTo(0.75, 4);
  });

  test('should handle very saturated colors', () => {
    const original = '#ff00ff';
    const oklchString = new Color(original).oklch();
    const roundtrip = new Color(oklchString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should handle dark colors', () => {
    const original = '#0a0a0a';
    const oklchString = new Color(original).oklch();
    const roundtrip = new Color(oklchString).hex();

    expect(roundtrip).toBe(original);
  });

  test('should handle mid-tone colors', () => {
    const original = '#7f7f7f';
    const oklchString = new Color(original).oklch();
    const roundtrip = new Color(oklchString).hex();

    expect(roundtrip).toBe(original);
  });
});
