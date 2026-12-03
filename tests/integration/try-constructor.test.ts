import { Color } from '../../src/core/Color';

describe('Integration: Color.try() vs Constructor', () => {
  describe('Constructor behavior', () => {
    test('should throw ColorError for invalid color format', () => {
      expect(() => new Color('not-a-color')).toThrow();
      expect(() => new Color('not-a-color')).toThrow('Unrecognized color format');
    });

    test('should throw for empty string', () => {
      expect(() => new Color('')).toThrow();
    });

    test('should throw for invalid hex', () => {
      expect(() => new Color('#gggggg')).toThrow();
    });

    test('should clamp out-of-range rgb channels', () => {
      expect(new Color('rgb(256, 0, 0)').hex()).toBe('#ff0000');
    });

    test('should normalize out-of-range hsl hue', () => {
      expect(() => new Color('hsl(400, 50%, 50%)')).not.toThrow();
      expect(new Color('hsl(400, 50%, 50%)').hex()).toMatch(/^#[0-9a-f]{6}$/);
    });

    test('should throw for malformed strings', () => {
      expect(() => new Color('rgb(100, 50)')).toThrow();
      expect(() => new Color('hsl(200, 50%)')).toThrow();
      expect(() => new Color('#ff')).toThrow();
    });

    test('should succeed for valid colors', () => {
      expect(() => new Color('#ff0000')).not.toThrow();
      expect(() => new Color('rgb(255, 0, 0)')).not.toThrow();
      expect(() => new Color('hsl(0, 100%, 50%)')).not.toThrow();
      expect(() => new Color('red')).not.toThrow();
    });
  });

  describe('Color.try() behavior', () => {
    test('should return null for invalid color format', () => {
      const result = Color.try('not-a-color');
      expect(result).toBeNull();
    });

    test('should return null for empty string', () => {
      const result = Color.try('');
      expect(result).toBeNull();
    });

    test('should return null for invalid hex', () => {
      const result = Color.try('#gggggg');
      expect(result).toBeNull();
    });

    test('should return a clamped Color for out-of-range rgb', () => {
      const result = Color.try('rgb(256, 0, 0)');
      expect(result?.hex()).toBe('#ff0000');
    });

    test('should return Color for out-of-range hsl hue', () => {
      const result = Color.try('hsl(400, 50%, 50%)');
      expect(result).toBeInstanceOf(Color);
    });

    test('should return null for malformed strings', () => {
      expect(Color.try('rgb(100, 50)')).toBeNull();
      expect(Color.try('hsl(200, 50%)')).toBeNull();
      expect(Color.try('#ff')).toBeNull();
    });

    test('should return Color instance for valid colors', () => {
      expect(Color.try('#ff0000')).toBeInstanceOf(Color);
      expect(Color.try('rgb(255, 0, 0)')).toBeInstanceOf(Color);
      expect(Color.try('hsl(0, 100%, 50%)')).toBeInstanceOf(Color);
      expect(Color.try('red')).toBeInstanceOf(Color);
    });

    test('should return valid Color that works normally', () => {
      const color = Color.try('#3b82f6');

      expect(color).toBeInstanceOf(Color);
      expect(color!.hex()).toBe('#3b82f6');
      expect(color!.lighten(10)).toBeInstanceOf(Color);
    });
  });

  describe('Comparison between try() and constructor', () => {
    test('should produce same result for valid input', () => {
      const input = '#ff5733';
      const fromConstructor = new Color(input);
      const fromTry = Color.try(input);

      expect(fromTry).toBeInstanceOf(Color);
      expect(fromTry!.hex()).toBe(fromConstructor.hex());
      expect(fromTry!.rgb()).toBe(fromConstructor.rgb());
    });

    test('should differ in error handling', () => {
      const invalidInput = 'invalid-color';

      expect(() => new Color(invalidInput)).toThrow();

      const result = Color.try(invalidInput);
      expect(result).toBeNull();
    });

    test('should handle edge cases consistently', () => {
      const testCases = [
        '#000000',
        '#ffffff',
        'rgb(0, 0, 0)',
        'rgb(255, 255, 255)',
        'hsl(0, 0%, 0%)',
        'hsl(0, 0%, 100%)',
        'transparent',
      ];

      for (const input of testCases) {
        const fromConstructor = new Color(input);
        const fromTry = Color.try(input);

        expect(fromTry).toBeInstanceOf(Color);
        expect(fromTry!.hex()).toBe(fromConstructor.hex());
      }
    });
  });

  describe('Practical use cases', () => {
    test('should use try() for user input validation', () => {
      const userInputs = ['#ff0000', 'invalid', 'blue', '#zzz', 'rgb(100, 50, 200)'];
      const validColors: Color[] = [];

      for (const input of userInputs) {
        const color = Color.try(input);
        if (color) {
          validColors.push(color);
        }
      }

      expect(validColors).toHaveLength(3);
      expect(validColors[0].hex()).toBe('#ff0000');
      expect(validColors[1].hex()).toBe('#0000ff');
      expect(validColors[2].hex()).toBe('#6432c8');
    });

    test('should use constructor for known valid colors', () => {
      const colors = ['#ff0000', '#00ff00', '#0000ff'];
      const colorObjects = colors.map((c) => new Color(c));

      expect(colorObjects).toHaveLength(3);
      expect(colorObjects[0]).toBeInstanceOf(Color);
      expect(colorObjects[1]).toBeInstanceOf(Color);
      expect(colorObjects[2]).toBeInstanceOf(Color);
    });

    test('should use try() for optional color parameters', () => {
      function applyColor(color?: string): string {
        const parsedColor = color ? Color.try(color) : null;
        return parsedColor ? parsedColor.hex() : '#000000';
      }

      expect(applyColor('#ff0000')).toBe('#ff0000');
      expect(applyColor('invalid')).toBe('#000000');
      expect(applyColor()).toBe('#000000');
    });

    test('should use try() in fallback chains', () => {
      function getColorWithFallback(
        primary?: string,
        secondary?: string,
        tertiary?: string
      ): Color {
        return (
          (primary && Color.try(primary)) ||
          (secondary && Color.try(secondary)) ||
          (tertiary && Color.try(tertiary)) ||
          new Color('#000000')
        );
      }

      expect(getColorWithFallback('invalid', '#ff0000').hex()).toBe('#ff0000');
      expect(getColorWithFallback('invalid', 'also-invalid', 'blue').hex()).toBe('#0000ff');
      expect(getColorWithFallback('invalid', 'nope', 'neither').hex()).toBe('#000000');
    });

    test('should filter invalid colors from array', () => {
      const inputs = ['#ff0000', 'invalid', 'blue', '', '#00ff00', 'rgb(999, 0)'];
      const validColors = inputs
        .map((input) => Color.try(input))
        .filter((color): color is Color => color !== null);

      expect(validColors).toHaveLength(3);
      expect(validColors[0].hex()).toBe('#ff0000');
      expect(validColors[1].hex()).toBe('#0000ff');
      expect(validColors[2].hex()).toBe('#00ff00');
    });

    test('should use try() for safe color parsing in loops', () => {
      const colorStrings = ['red', 'invalid', 'blue', 'bad', 'green'];
      const results: string[] = [];

      for (const str of colorStrings) {
        const color = Color.try(str);
        if (color) {
          results.push(color.hex());
        }
      }

      expect(results).toEqual(['#ff0000', '#0000ff', '#008000']);
    });
  });

  describe('Type safety with try()', () => {
    test('should require null check before using try() result', () => {
      const color = Color.try('maybe-valid');

      if (color) {
        expect(color.hex()).toMatch(/^#[0-9a-f]{6}$/);
      } else {
        expect(color).toBeNull();
      }
    });

    test('should work with optional chaining', () => {
      const maybeColor = Color.try('invalid');
      const hex = maybeColor?.hex();

      expect(hex).toBeUndefined();
    });

    test('should work with nullish coalescing', () => {
      const color = Color.try('invalid') ?? new Color('#000000');

      expect(color).toBeInstanceOf(Color);
      expect(color.hex()).toBe('#000000');
    });
  });

  describe('Deterministic bulk behavior', () => {
    test('returns a Color for every valid input in a batch', () => {
      const inputs = Array.from({ length: 100 }, (_, i) => `#${i.toString(16).padStart(6, '0')}`);

      const colors = inputs.map((input) => Color.try(input));

      expect(colors).toHaveLength(100);
      expect(colors.every((c) => c instanceof Color)).toBe(true);
      expect(colors.map(color => color?.hex())).toEqual(inputs);
    });

    test('returns null for every invalid input in a batch', () => {
      const inputs = Array.from({ length: 100 }, (_, i) => `invalid-${i}`);

      const colors = inputs.map((input) => Color.try(input));

      expect(colors).toHaveLength(100);
      expect(colors.every((c) => c === null)).toBe(true);
      expect(colors).toEqual(Array.from({ length: 100 }, () => null));
    });
  });
});
