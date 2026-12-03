import { Color } from '../../src/core/Color';
import { NAMED_COLORS, NAMED_COLOR_KEYS } from '../../src/core/constants';
import { detectFormat } from '../../src/parse/detect';
import { isValidColor } from '../../src/parse/validate';

describe('named color constant immutability', () => {
  it('deep-freezes the internal named-color map, tuples, and key list', () => {
    expect(Object.isFrozen(NAMED_COLORS)).toBe(true);
    expect(Object.isFrozen(NAMED_COLORS.red)).toBe(true);
    expect(Object.isFrozen(NAMED_COLOR_KEYS)).toBe(true);

    expect(() => ((NAMED_COLORS as any).red[0] = 0)).toThrow(TypeError);
    expect(() => ((NAMED_COLORS as any).brand = [1, 2, 3])).toThrow(TypeError);
    expect(() => delete (NAMED_COLORS as any).red).toThrow(TypeError);
    expect(() => (NAMED_COLOR_KEYS as any).push('brand')).toThrow(TypeError);
  });

  it('keeps parsing, detection, and nearest-name behavior canonical after mutation attempts', () => {
    for (const mutate of [
      () => ((NAMED_COLORS as any).red[0] = 0),
      () => ((NAMED_COLORS as any).brand = [255, 0, 0]),
      () => delete (NAMED_COLORS as any).red,
    ]) {
      expect(mutate).toThrow(TypeError);
    }

    const red = new Color('red');
    expect(red.hex()).toBe('#ff0000');
    expect(red.format()).toBe('named');
    expect(detectFormat('red')).toBe('named');
    expect(red.nearestNamed().name).toBe('red');
    expect(detectFormat('brand')).toBeNull();
  });

  it.each(['constructor', '__proto__', 'prototype', 'toString'])(
    'does not treat prototype-chain key %s as a named color',
    name => {
      expect(detectFormat(name)).toBeNull();
      expect(isValidColor(name)).toBe(false);
      expect(() => new Color(name)).toThrow();
    }
  );
});
