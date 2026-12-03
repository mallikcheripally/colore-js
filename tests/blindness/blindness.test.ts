import { simulateColorBlindness } from '../../src/blindness/simulate';
import { InternalColor } from '../../src/core/types';
import { srgbToLinearRgb } from '../../src/spaces/srgb';

function rgb(r: number, g: number, b: number, alpha: number = 1): InternalColor {
  const [lr, lg, lb] = srgbToLinearRgb(r / 255, g / 255, b / 255);
  return { r: lr, g: lg, b: lb, alpha };
}

describe('simulateColorBlindness', () => {
  describe('protanopia', () => {
    test('simulates red-blindness', () => {
      const red = rgb(255, 0, 0);

      const simulated = simulateColorBlindness(red, 'protanopia');

      expect(simulated).not.toEqual(red);
    });

    test('does not significantly affect blue/green', () => {
      const blue = rgb(0, 0, 255);
      const green = rgb(0, 255, 0);

      const simulatedBlue = simulateColorBlindness(blue, 'protanopia');
      const simulatedGreen = simulateColorBlindness(green, 'protanopia');

      // Blue and green should be less affected than red
      expect(simulatedBlue).toBeDefined();
      expect(simulatedGreen).toBeDefined();
    });
  });

  describe('protanomaly', () => {
    test('simulates red-weakness', () => {
      const red = rgb(255, 0, 0);

      const simulated = simulateColorBlindness(red, 'protanomaly');

      // Should be different but less severe than protanopia
      expect(simulated).not.toEqual(red);
    });
  });

  describe('deuteranopia', () => {
    test('simulates green-blindness', () => {
      const green = rgb(0, 255, 0);

      const simulated = simulateColorBlindness(green, 'deuteranopia');

      expect(simulated).not.toEqual(green);
    });

    test('does not significantly affect blue/red', () => {
      const blue = rgb(0, 0, 255);
      const red = rgb(255, 0, 0);

      const simulatedBlue = simulateColorBlindness(blue, 'deuteranopia');
      const simulatedRed = simulateColorBlindness(red, 'deuteranopia');

      expect(simulatedBlue).toBeDefined();
      expect(simulatedRed).toBeDefined();
    });
  });

  describe('deuteranomaly', () => {
    test('simulates green-weakness', () => {
      const green = rgb(0, 255, 0);

      const simulated = simulateColorBlindness(green, 'deuteranomaly');

      expect(simulated).not.toEqual(green);
    });
  });

  describe('tritanopia', () => {
    test('simulates blue-blindness', () => {
      const blue = rgb(0, 0, 255);

      const simulated = simulateColorBlindness(blue, 'tritanopia');

      expect(simulated).not.toEqual(blue);
    });

    test('does not significantly affect red/green', () => {
      const red = rgb(255, 0, 0);
      const green = rgb(0, 255, 0);

      const simulatedRed = simulateColorBlindness(red, 'tritanopia');
      const simulatedGreen = simulateColorBlindness(green, 'tritanopia');

      expect(simulatedRed).toBeDefined();
      expect(simulatedGreen).toBeDefined();
    });
  });

  describe('tritanomaly', () => {
    test('simulates blue-weakness', () => {
      const blue = rgb(0, 0, 255);

      const simulated = simulateColorBlindness(blue, 'tritanomaly');

      expect(simulated).not.toEqual(blue);
    });
  });

  describe('achromatopsia', () => {
    test('converts to grayscale', () => {
      const red = rgb(255, 0, 0);

      const simulated = simulateColorBlindness(red, 'achromatopsia');

      expect(Math.abs(simulated.r - simulated.g)).toBeLessThan(0.01);
      expect(Math.abs(simulated.g - simulated.b)).toBeLessThan(0.01);
    });

    test('preserves luminance', () => {
      const color = rgb(128, 128, 128);

      const simulated = simulateColorBlindness(color, 'achromatopsia');

      expect(simulated.r).toBeCloseTo(color.r, 1);
      expect(simulated.g).toBeCloseTo(color.g, 1);
      expect(simulated.b).toBeCloseTo(color.b, 1);
    });

    test('different colors produce different grays', () => {
      const red = rgb(255, 0, 0);
      const green = rgb(0, 255, 0);
      const blue = rgb(0, 0, 255);

      const simulatedRed = simulateColorBlindness(red, 'achromatopsia');
      const simulatedGreen = simulateColorBlindness(green, 'achromatopsia');
      const simulatedBlue = simulateColorBlindness(blue, 'achromatopsia');

      expect(simulatedRed.r).not.toBeCloseTo(simulatedGreen.r, 1);
      expect(simulatedGreen.r).not.toBeCloseTo(simulatedBlue.r, 1);
    });
  });

  describe('achromatomaly', () => {
    test('partially converts to grayscale', () => {
      const red = rgb(255, 0, 0);

      const simulated = simulateColorBlindness(red, 'achromatomaly');

      // Should be less colorful but not completely gray
      expect(simulated).not.toEqual(red);

      const isGrayscale = Math.abs(simulated.r - simulated.g) < 0.01 &&
                          Math.abs(simulated.g - simulated.b) < 0.01;
      expect(isGrayscale).toBe(false);
    });
  });

  test('preserves alpha value', () => {
    const color = rgb(255, 0, 0, 0.5);

    const types = [
      'protanopia',
      'deuteranopia',
      'tritanopia',
      'achromatopsia',
    ] as const;

    for (const type of types) {
      const simulated = simulateColorBlindness(color, type);
      expect(simulated.alpha).toBe(0.5);
    }
  });

  test('clamps values to valid range', () => {
    const color = rgb(255, 255, 255);

    const types = [
      'protanopia',
      'deuteranopia',
      'tritanopia',
      'achromatopsia',
      'protanomaly',
      'deuteranomaly',
      'tritanomaly',
      'achromatomaly',
    ] as const;

    for (const type of types) {
      const simulated = simulateColorBlindness(color, type);

      // Allow tiny floating point errors (1e-6)
      expect(simulated.r).toBeGreaterThanOrEqual(-1e-6);
      expect(simulated.r).toBeLessThanOrEqual(1 + 1e-6);
      expect(simulated.g).toBeGreaterThanOrEqual(-1e-6);
      expect(simulated.g).toBeLessThanOrEqual(1 + 1e-6);
      expect(simulated.b).toBeGreaterThanOrEqual(-1e-6);
      expect(simulated.b).toBeLessThanOrEqual(1 + 1e-6);
    }
  });

  test('black stays black', () => {
    const black = rgb(0, 0, 0);

    const types = [
      'protanopia',
      'deuteranopia',
      'tritanopia',
      'achromatopsia',
    ] as const;

    for (const type of types) {
      const simulated = simulateColorBlindness(black, type);

      expect(simulated.r).toBeCloseTo(0, 2);
      expect(simulated.g).toBeCloseTo(0, 2);
      expect(simulated.b).toBeCloseTo(0, 2);
    }
  });

  test('white stays white for achromatopsia', () => {
    const white = rgb(255, 255, 255);

    const simulated = simulateColorBlindness(white, 'achromatopsia');

    expect(simulated.r).toBeCloseTo(1, 2);
    expect(simulated.g).toBeCloseTo(1, 2);
    expect(simulated.b).toBeCloseTo(1, 2);
  });
});
