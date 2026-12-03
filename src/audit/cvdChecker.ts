import type { Color } from '../core/Color';
import type { AuditIssue, AuditOptions, ColorPair } from './types';
import { checkContrastUnderCVD } from './contrastChecker';
import { checkRoleDistinctionUnderCVD } from './distinctionChecker';

export function checkColorBlindness(
  colors: Map<string, Color>,
  pairs: ColorPair[],
  options: AuditOptions
): AuditIssue[] {
  if (options.checkColorBlind === false) {
    return [];
  }

  const issues: AuditIssue[] = [];
  const cvdTypes = options.cvdTypes || ['protanopia' as const, 'deuteranopia' as const, 'tritanopia' as const];

  for (const cvdType of cvdTypes) {
    const contrastIssues = checkContrastUnderCVD(colors, pairs, cvdType, options);
    issues.push(...contrastIssues);

    const distinctionIssues = checkRoleDistinctionUnderCVD(colors, cvdType, options);
    issues.push(...distinctionIssues);
  }

  return issues;
}
