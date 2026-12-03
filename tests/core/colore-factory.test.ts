import { colore, Color } from '../../src/index';

describe('colore factory function', () => {
  test('colore works without new keyword', () => {
    const c = colore('#ff0000');

    expect(c).toBeInstanceOf(Color);
    expect(c.hex()).toBe('#ff0000');
  });

  test('colore and new Color produce same results', () => {
    const withColore = colore('#3b82f6').lighten(20).hex();
    const withNew = new Color('#3b82f6').lighten(20).hex();

    expect(withColore).toBe(withNew);
  });

  test('colore supports method chaining', () => {
    const result = colore('#ffffff').darken(10).hex();

    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
    expect(result.startsWith('#')).toBe(true);
  });

  test('colore works with all input types', () => {
    expect(colore('#ff0000').hex()).toBe('#ff0000');

    expect(colore(0xff0000).hex()).toBe('#ff0000');

    expect(colore({ r: 255, g: 0, b: 0 }).hex()).toBe('#ff0000');

    expect(colore({ h: 0, s: 100, l: 50 }).hex()).toBe('#ff0000');
  });

  test('Color class still works with new', () => {
    const c = new Color('#00ff00');

    expect(c).toBeInstanceOf(Color);
    expect(c.hex()).toBe('#00ff00');
  });

  test('colore and Color support full API', () => {
    const c1 = colore('#3b82f6');
    expect(c1.lighten(10)).toBeInstanceOf(Color);
    expect(c1.darken(10)).toBeInstanceOf(Color);
    expect(c1.saturate(10)).toBeInstanceOf(Color);
    expect(typeof c1.luminance()).toBe('number');

    const c2 = new Color('#3b82f6');
    expect(c2.lighten(10)).toBeInstanceOf(Color);
    expect(c2.darken(10)).toBeInstanceOf(Color);
    expect(c2.saturate(10)).toBeInstanceOf(Color);
    expect(typeof c2.luminance()).toBe('number');
  });

  test('colore accepts Color instance', () => {
    const c1 = new Color('#ff0000');
    const c2 = colore(c1);

    expect(c2).toBeInstanceOf(Color);
    expect(c2.hex()).toBe('#ff0000');
  });

  test('complex chaining with colore', () => {
    const result = colore('#3b82f6')
      .lighten(10)
      .saturate(20)
      .adjustHue(30)
      .setAlpha(0.8)
      .hex();

    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
    expect(result.length).toBe(9); // #rrggbbaa
  });

  test('colore has clear factory usage', () => {
    const factory = colore('#ff0000');
    const constructor = new Color('#ff0000');

    expect(factory.hex()).toBe('#ff0000');
    expect(constructor.hex()).toBe('#ff0000');
  });
});
