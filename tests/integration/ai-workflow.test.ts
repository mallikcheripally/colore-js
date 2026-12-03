import { resolve } from '../../src/resolve/resolver';
import { generateSystem } from '../../src/system/generator';
import { audit } from '../../src/audit/auditor';

describe('Integration: AI Workflow', () => {
  it('runs end-to-end workflow: system -> ensure contrast -> audit', () => {
    const system = generateSystem('#0ea5e9', { level: 'aa' });
    const bg = system.light!.background;

    const errorColor = resolve({
      hue: 25,
      minChroma: 0.12,
      contrast: { against: bg, minRatio: 4.5 },
      gamut: 'srgb',
    }).color;

    const errorOklch = errorColor.toOklch();
    const accessibleError = resolve({
      hue: errorOklch.h,
      minLightness: Math.max(0, errorOklch.l - 0.3),
      maxLightness: Math.min(1, errorOklch.l + 0.3),
      minChroma: Math.max(0, errorOklch.c - 0.1),
      maxChroma: Math.min(0.4, errorOklch.c + 0.1),
      contrast: {
        against: bg,
        intent: 'text',
        algorithm: 'wcag2',
      },
      gamut: 'srgb',
    }).color;

    expect(accessibleError.contrastRatio(bg)).toBeGreaterThanOrEqual(4.5);

    const auditResult = audit(
      {
        text: system.light!.text,
        background: bg,
        error: accessibleError,
      },
      {
        pairs: [
          ['text', 'background'],
          ['error', 'background'],
        ],
        level: 'aa',
        autoPairs: false,
      }
    );

    expect(auditResult.passed).toBe(true);
  });
});
