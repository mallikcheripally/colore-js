import type { Color } from '../core/Color';
import type { AuditIssue, AuditOptions, ColorPair } from './types';
import { contrastTarget, describeContrast } from '../resolve/intentMap';
import type { ColorBlindnessType } from '../blindness/simulate';
import { generateContrastSuggestion } from './suggestionGenerator';

export function checkContrastPair(
  fg: Color,
  bg: Color,
  fgName: string,
  bgName: string,
  options: AuditOptions
): AuditIssue | null {
  const spec = { algorithm: options.algorithm ?? 'wcag2', level: options.level ?? 'aa' } as const;
  const threshold = contrastTarget('text', spec.algorithm, spec.level);
  const isApca = spec.algorithm === 'apca';
  const level = describeContrast(spec);

  if (isApca) {
    const apcaLc = fg.contrastAPCA(bg);

    if (apcaLc < threshold) {
      return {
        type: 'contrast',
        severity: 'error',
        message: `${fgName} on ${bgName}: APCA Lc ${apcaLc.toFixed(1)} fails ${level} (requires |Lc| >= ${threshold})`,
        colors: [fgName, bgName],
        actual: apcaLc,
        required: threshold,
        suggestion: generateContrastSuggestion(fg, bg, fgName, threshold, 'apca')
      };
    }
  } else {
    const ratio = fg.contrastRatio(bg);

    if (ratio < threshold) {
      return {
        type: 'contrast',
        severity: 'error',
        message: `${fgName} on ${bgName}: contrast ratio ${ratio.toFixed(2)}:1 fails ${level} (requires ${threshold}:1)`,
        colors: [fgName, bgName],
        actual: ratio,
        required: threshold,
        suggestion: generateContrastSuggestion(fg, bg, fgName, threshold, 'wcag')
      };
    }
  }

  return null;
}

export function checkContrast(
  colors: Map<string, Color>,
  pairs: ColorPair[],
  options: AuditOptions
): AuditIssue[] {
  const issues: AuditIssue[] = [];

  for (const { fg, bg } of pairs) {
    const fgColor = colors.get(fg);
    const bgColor = colors.get(bg);

    if (!fgColor || !bgColor) {
      continue; // Skip if colors not found
    }

    const issue = checkContrastPair(fgColor, bgColor, fg, bg, options);
    if (issue) {
      issues.push(issue);
    }
  }

  return issues;
}

/**
 * Check contrast under color blindness simulation
 */
export function checkContrastUnderCVD(
  colors: Map<string, Color>,
  pairs: ColorPair[],
  cvdType: ColorBlindnessType,
  options: AuditOptions
): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const spec = { algorithm: options.algorithm ?? 'wcag2', level: options.level ?? 'aa' } as const;
  const threshold = contrastTarget('text', spec.algorithm, spec.level);
  const isApca = spec.algorithm === 'apca';

  const simulatedColors = new Map<string, Color>();
  for (const [name, color] of colors) {
    simulatedColors.set(name, color.simulate(cvdType));
  }

  for (const { fg, bg } of pairs) {
    const simFg = simulatedColors.get(fg);
    const simBg = simulatedColors.get(bg);

    if (!simFg || !simBg) {
      continue;
    }

    // The regular audit reports existing failures. Simulation reports newly failing pairs.
    const originalFg = colors.get(fg)!;
    const originalBg = colors.get(bg)!;
    const passesNormally = isApca
      ? Math.abs(originalFg.contrastAPCA(originalBg)) >= threshold
      : originalFg.contrastRatio(originalBg) >= threshold;
    if (!passesNormally) {
      continue;
    }

    if (isApca) {
      const simLc = Math.abs(simFg.contrastAPCA(simBg));
      if (simLc < threshold) {
        issues.push({
          type: 'colorblind',
          severity: 'warning',
          message: `${fg} on ${bg} fails APCA under ${cvdType} (|Lc| ${simLc.toFixed(1)} < ${threshold})`,
          colors: [fg, bg],
          cvdType,
          actual: simLc,
          required: threshold,
        });
      }
    } else {
      const simRatio = simFg.contrastRatio(simBg);
      if (simRatio < threshold) {
        issues.push({
          type: 'colorblind',
          severity: 'warning',
          message: `${fg} on ${bg} fails contrast under ${cvdType} (${simRatio.toFixed(2)}:1 < ${threshold}:1)`,
          colors: [fg, bg],
          cvdType,
          actual: simRatio,
          required: threshold,
        });
      }
    }
  }

  return issues;
}
