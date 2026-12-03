import { Color } from '../../src/core/Color';

describe('Integration: Immutability', () => {
  test('should not modify original color when lightening', () => {
    const original = new Color('red');
    const originalHex = original.hex();
    const originalAlpha = original.alpha();

    const lightened = original.lighten(50);

    expect(original.hex()).toBe(originalHex);
    expect(original.alpha()).toBe(originalAlpha);

    expect(lightened.hex()).not.toBe(originalHex);
    expect(lightened).not.toBe(original);
  });

  test('should not modify original color when darkening', () => {
    const original = new Color('#3b82f6');
    const originalHex = original.hex();

    const darkened = original.darken(30);

    expect(original.hex()).toBe(originalHex);
    expect(darkened.hex()).not.toBe(originalHex);
    expect(darkened).not.toBe(original);
  });

  test('should not modify original color when saturating', () => {
    const original = new Color('hsl(200 50% 50%)');
    const originalHsl = original.hsl();

    const saturated = original.saturate(20);

    expect(original.hsl()).toBe(originalHsl);
    expect(saturated.hsl()).not.toBe(originalHsl);
  });

  test('should not modify original color when desaturating', () => {
    const original = new Color('#ff5733');
    const originalHex = original.hex();

    const desaturated = original.desaturate(40);

    expect(original.hex()).toBe(originalHex);
    expect(desaturated.hex()).not.toBe(originalHex);
  });

  test('should not modify original color when rotating', () => {
    const original = new Color('#ff0000');
    const originalHex = original.hex();

    const rotated = original.adjustHue(180);

    expect(original.hex()).toBe(originalHex);
    expect(rotated.hex()).not.toBe(originalHex);
  });

  test('should not modify original color when inverting', () => {
    const original = new Color('#ffffff');
    const originalHex = original.hex();

    const inverted = original.invert();

    expect(original.hex()).toBe(originalHex);
    expect(inverted.hex()).toBe('#000000');
  });

  test('should not modify original color when converting to grayscale', () => {
    const original = new Color('#ff5733');
    const originalHex = original.hex();

    const gray = original.grayscale();

    expect(original.hex()).toBe(originalHex);
    expect(gray.hex()).not.toBe(originalHex);
  });

  test('should not modify original color when mixing', () => {
    const original = new Color('#ff0000');
    const originalHex = original.hex();

    const mixed = original.mix('#0000ff', 0.5);

    expect(original.hex()).toBe(originalHex);
    expect(mixed.hex()).not.toBe(originalHex);
  });

  test('should not modify original color when setting alpha', () => {
    const original = new Color('rgba(255, 0, 0, 1)');
    const originalAlpha = original.alpha();

    const withAlpha = original.setAlpha(0.5);

    expect(original.alpha()).toBe(originalAlpha);
    expect(withAlpha.alpha()).toBe(0.5);
    expect(withAlpha).not.toBe(original);
  });

  test('should not modify original color when simulating color blindness', () => {
    const original = new Color('#3b82f6');
    const originalHex = original.hex();

    const simulated = original.simulate('protanopia');

    expect(original.hex()).toBe(originalHex);
    expect(simulated.hex()).not.toBe(originalHex);
  });

  test('should not modify original in long chains', () => {
    const original = new Color('#ff5733');
    const originalHex = original.hex();
    const originalAlpha = original.alpha();

    const modified = original
      .lighten(10)
      .saturate(5)
      .adjustHue(30)
      .setAlpha(0.7)
      .darken(5);

    expect(original.hex()).toBe(originalHex);
    expect(original.alpha()).toBe(originalAlpha);

    expect(modified).not.toBe(original);
    expect(modified.hex()).not.toBe(originalHex);
  });

  test('should create independent copies with clone()', () => {
    const original = new Color('#ff0000');
    const cloned = original.clone();

    expect(cloned.hex()).toBe(original.hex());
    expect(cloned).not.toBe(original);

    const modified = cloned.lighten(50);
    expect(original.hex()).toBe('#ff0000');
    expect(modified.hex()).not.toBe('#ff0000');
  });

  test('should not modify original when generating palette', () => {
    const original = new Color('#3b82f6');
    const originalHex = original.hex();

    const palette = original.palette({ steps: 9 });

    expect(original.hex()).toBe(originalHex);
    expect(palette[0]).not.toBe(original);
  });

  test('should not modify original when generating scale', () => {
    const original = new Color('#ff0000');
    const originalHex = original.hex();

    const scale = original.scale('#0000ff', { steps: 5 });

    expect(original.hex()).toBe(originalHex);
    expect(scale[0].hex()).toBe(originalHex);
    expect(scale[0]).not.toBe(original);
  });

  test('should not modify when getting the complement', () => {
    const original = new Color('#ff0000');
    const originalHex = original.hex();

    const complement = original.complement();

    expect(original.hex()).toBe(originalHex);
    expect(complement).not.toBe(original);
  });

  test('should not modify when getting triadic colors', () => {
    const original = new Color('#3b82f6');
    const originalHex = original.hex();

    const triadic = original.triadic();

    expect(original.hex()).toBe(originalHex);
    expect(triadic[0]).not.toBe(original);
  });

  test('should not modify when finding nearest color', () => {
    const original = new Color('#ff5733');
    const originalHex = original.hex();

    const colors = [new Color('#ff0000'), new Color('#00ff00'), new Color('#0000ff')];
    const result = original.nearest(colors);

    expect(original.hex()).toBe(originalHex);
    expect(result.color).not.toBe(original);
  });

  test('should maintain immutability with multiple references', () => {
    const color1 = new Color('#ff0000');
    const color2 = color1;
    const color3 = color1.lighten(20);

    expect(color2.hex()).toBe(color1.hex());

    expect(color3).not.toBe(color1);
    expect(color3.hex()).not.toBe(color1.hex());

    expect(color1.hex()).toBe('#ff0000');
  });

  test('should not modify original through method chaining references', () => {
    const base = new Color('#3b82f6');
    const step1 = base.lighten(10);
    const step2 = step1.saturate(5);
    const step3 = step2.darken(5);

    expect(base.hex()).toBe('#3b82f6');
    expect(step1.hex()).not.toBe(base.hex());
    expect(step2.hex()).not.toBe(step1.hex());
    expect(step3.hex()).not.toBe(step2.hex());

    expect(step1).not.toBe(base);
    expect(step2).not.toBe(step1);
    expect(step3).not.toBe(step2);
  });

  test('should preserve internal state immutability', () => {
    const original = new Color('#ff5733');
    const originalArray = original.toArray('srgb-linear');

    original.lighten(20);
    original.saturate(10);
    original.setAlpha(0.5);

    const currentArray = original.toArray('srgb-linear');
    expect(currentArray).toEqual(originalArray);
  });
});
