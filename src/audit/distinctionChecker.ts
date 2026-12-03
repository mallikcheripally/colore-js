import type { Color } from '../core/Color';
import type { AuditIssue, AuditOptions } from './types';
import type { ColorBlindnessType } from '../blindness/simulate';

export function checkDistinction(
  colors: Map<string, Color>,
  options: AuditOptions
): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const minDeltaE = options.minDeltaE ?? 10;
  const colorNames = Array.from(colors.keys());

  for (let i = 0; i < colorNames.length - 1; i++) {
    for (let j = i + 1; j < colorNames.length; j++) {
      const name1 = colorNames[i];
      const name2 = colorNames[j];
      const color1 = colors.get(name1)!;
      const color2 = colors.get(name2)!;

      // Distinct roles with equal values have ΔE zero. AuditInput has no alias metadata.
      const distance = color1.deltaE(color2);

      if (distance < minDeltaE) {
        issues.push({
          type: 'distinction',
          severity: 'warning',
          message: `${name1} and ${name2} are very similar (ΔE=${distance.toFixed(1)})`,
          colors: [name1, name2],
          actual: distance,
          required: minDeltaE,
        });
      }
    }
  }

  return issues;
}

/**
 * Check distinction of role colors under color blindness
 */
export function checkRoleDistinctionUnderCVD(
  colors: Map<string, Color>,
  cvdType: ColorBlindnessType,
  options: AuditOptions
): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const minCvdDeltaE = options.minCvdDeltaE ?? 8;

  const ROLE_PATTERNS = /(?:^|[-_.])(?:error|danger|warning|success|info|primary|secondary|accent)(?:[-_.]|$)/i;

  const roleColors: Array<[string, Color]> = [];
  for (const [name, color] of colors) {
    if (ROLE_PATTERNS.test(name)) {
      roleColors.push([name, color]);
    }
  }

  if (roleColors.length < 2) {
    return [];
  }

  const simulatedColors = new Map<string, Color>();
  for (const [name, color] of roleColors) {
    simulatedColors.set(name, color.simulate(cvdType));
  }

  for (let i = 0; i < roleColors.length - 1; i++) {
    for (let j = i + 1; j < roleColors.length; j++) {
      const [name1] = roleColors[i];
      const [name2] = roleColors[j];
      const sim1 = simulatedColors.get(name1)!;
      const sim2 = simulatedColors.get(name2)!;

      const simDistance = sim1.deltaE(sim2);

      if (simDistance < minCvdDeltaE) {
        issues.push({
          type: 'colorblind',
          severity: 'warning',
          message: `${name1} and ${name2} are hard to distinguish under ${cvdType} (simulated ΔE=${simDistance.toFixed(1)})`,
          colors: [name1, name2],
          cvdType,
          actual: simDistance,
          required: minCvdDeltaE,
        });
      }
    }
  }

  return issues;
}
