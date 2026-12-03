import { Color } from '../../src/core/Color';
import { deriveRoleHuesFromValues } from '../../src/system/roleDerivation';
import { generateSystem } from '../../src/system/generator';
import { generateSystem as generateSystemDirect } from '../../src/fn/index';
import type { SemanticRole, SystemConfig } from '../../src/system/types';

function circularDistance(a: number, b: number): number {
  const difference = Math.abs(((a % 360) + 360) % 360 - ((b % 360) + 360) % 360);
  return Math.min(difference, 360 - difference);
}

describe('C6 role derivation edge cases', () => {
  it.each([0, 359, 66, 120, 240])(
    'keeps every chromatic role separated using circular math for brand hue %s',
    brandHue => {
      const hues = deriveRoleHuesFromValues(brandHue, 0.2);
      const roles = ['primary', 'secondary', 'error', 'warning', 'success', 'info'] as const;

      for (let left = 0; left < roles.length; left++) {
        for (let right = left + 1; right < roles.length; right++) {
          expect(circularDistance(hues[roles[left]], hues[roles[right]])).toBeGreaterThanOrEqual(20 - 1e-9);
        }
      }
    }
  );

  it('keeps error red for every brand hue, never orange', () => {
    for (let brandHue = 0; brandHue < 360; brandHue++) {
      const { error } = deriveRoleHuesFromValues(brandHue, 0.2);
      expect(error >= 340 || error <= 40).toBe(true);
    }
  });

  it('moves error away from a red brand across the 0/360 seam', () => {
    const hues = deriveRoleHuesFromValues(25, 0.2);
    expect(circularDistance(hues.primary, hues.error)).toBeGreaterThanOrEqual(25);
    expect(hues.error).toBeGreaterThan(340);
  });

  it('keeps the minimum separation for every whole-degree brand hue', () => {
    const roles = ['primary', 'secondary', 'error', 'warning', 'success', 'info'] as const;
    for (let brandHue = 0; brandHue < 360; brandHue++) {
      const hues = deriveRoleHuesFromValues(brandHue, 0.2);
      for (let left = 0; left < roles.length; left++) {
        for (let right = left + 1; right < roles.length; right++) {
          expect(circularDistance(hues[roles[left]], hues[roles[right]])).toBeGreaterThanOrEqual(20 - 1e-9);
        }
      }
    }
  });

  it.each(['primary', 'secondary', 'error', 'warning', 'success', 'info', 'neutral'] as SemanticRole[])(
    'treats numeric black as a present %s role seed in class-backed and direct system generation',
    role => {
      const config: SystemConfig = { roles: [role], roleSeeds: { [role]: 0 } };
      const systems = [generateSystem('#00ff00', config), generateSystemDirect('#00ff00', config)];

      for (const system of systems) {
        const roleColors = system.light![role]!;
        expect(circularDistance(roleColors.base.toOklch().h, 0)).toBeLessThan(1);
        if (role === 'neutral') {
          expect(roleColors.base.toOklch().c).toBeCloseTo(0, 7);
        }
      }
    }
  );
});
