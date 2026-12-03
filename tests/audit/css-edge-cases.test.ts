import { ColorError } from '../../src/core/types';
import {
  auditCssVariables,
  detectValueFormat,
  fixCssVariables,
  formatLike,
  parseColorValue,
  parseCssVariables,
} from '../../src/audit/cssVariables';
import { adjustCssVariables, applyThemeToCss, inspectCssTheme } from '../../src/audit/themeEdit';
import { generateSystem } from '../../src/system/generator';
import { Color } from '../../src/core/Color';

describe('CSS inputs that are not strings', () => {
  it('names the problem in every entry point', () => {
    const bad = 42 as unknown as string;
    expect(() => parseCssVariables(bad)).toThrow(ColorError);
    expect(() => inspectCssTheme(bad)).toThrow('inspectCssTheme expects a CSS string');
    expect(() => applyThemeToCss(bad, generateSystem('#0f766e'))).toThrow('applyThemeToCss expects a CSS string');
    expect(() => adjustCssVariables(bad, { groups: ['surfaces'], hue: 70 })).toThrow('adjustCssVariables expects a CSS string');
    expect(() => auditCssVariables(null as unknown as string)).toThrow('got null');
    expect(() => auditCssVariables(bad)).toThrow('got number');
  });
});

describe('CSS scanning', () => {
  it('stops at an unterminated comment and skips escaped quotes in strings', () => {
    const decls = parseCssVariables(':root { --a: #fff; --label: "say \\"hi\\""; --b: #000; } /* never closed');
    expect(decls.map(d => d.name)).toEqual(['a', 'label', 'b']);
  });
});

describe('value formats', () => {
  it('detects and writes back hsl and rgb, keeping alpha', () => {
    expect(detectValueFormat('hsl(200 50% 40%)')).toBe('hsl');
    expect(detectValueFormat('rgb(10 20 30)')).toBe('rgb');
    const half = new Color('#0f766e').setAlpha(0.5);
    expect(formatLike('hsl(0 0% 0%)', half)).toMatch(/^hsl\(.* \/ 0\.5\)$/);
    expect(formatLike('rgb(0 0 0)', half)).toMatch(/^rgb\(.* \/ 0\.5\)$/);
    expect(formatLike('0 0% 0%', half)).toMatch(/ \/ 0\.5$/);
    expect(formatLike('oklch(0 0 0)', half)).toMatch(/^oklch\(.* \/ 50%\)$/);
  });

  it('writes a gray in bare HSL channels with hue 0', () => {
    expect(formatLike('0 0% 0%', new Color('#808080'))).toMatch(/^0 0% 50/);
  });

  it('reports a theme that mixes formats as mixed and keeps the format of each value', () => {
    const css = ':root { --background: #ffffff; --foreground: oklch(0.2 0 0); --primary: #111111; --card: oklch(0.98 0 0); }';
    expect(inspectCssTheme(css).format).toBe('mixed');
    const { changes } = applyThemeToCss(css, generateSystem('#0f766e'), { only: ['brand'], modes: ['light'] });
    expect(changes.find(c => c.variable === '--primary')?.to).toMatch(/^#/);
    expect(parseColorValue('not a color')).toBeUndefined();
  });
});

describe('audit pairing and references', () => {
  it('pairs -fg and on- names with their backgrounds', () => {
    const result = auditCssVariables(':root { --badge: #ffffff; --badge-fg: #eeeeee; --accent: #ffffff; --on-accent: #dddddd; }');
    const pairs = result.issues.map(i => i.colors.join(' on '));
    expect(pairs).toContain('--badge-fg on --badge');
    expect(pairs).toContain('--on-accent on --accent');
  });

  it('uses var() fallbacks, and ignores missing or circular references', () => {
    const css = `:root {
      --background: #ffffff;
      --foreground: var(--missing, #cccccc);
      --card: var(--card);
      --card-foreground: #000000;
      --popover: var(--nowhere);
      --popover-foreground: #000000;
    }`;
    const result = auditCssVariables(css);
    expect(result.checked).toBeGreaterThanOrEqual(1);
    expect(result.issues.map(i => i.colors[0])).toEqual(['--foreground']);
  });

  it('skips decorative and repeated pairs', () => {
    const css = ':root { --background: #ffffff; --foreground: #000000; --line: #f5f5f5; }';
    const result = auditCssVariables(css, {
      pairs: [
        { fg: 'line', bg: 'background', intent: 'decorative' },
        { fg: 'foreground', bg: 'background' },
        { fg: 'foreground', bg: 'background' },
      ],
    });
    expect(result.passed).toBe(true);
    expect(result.checked).toBe(1);
  });

  it('reports and repairs APCA failures in Lc', () => {
    const css = ':root { --background: #ffffff; --foreground: #aaaaaa; }';
    const audit = auditCssVariables(css, { algorithm: 'apca' });
    expect(audit.passed).toBe(false);
    expect(audit.issues[0].message).toContain('Lc');
    const fixed = fixCssVariables(css, { algorithm: 'apca' });
    expect(fixed.passed).toBe(true);
  });

  it('leaves a passing file unchanged', () => {
    const css = ':root { --background: #ffffff; --foreground: #000000; }';
    expect(fixCssVariables(css)).toMatchObject({ css, changes: [], passed: true });
  });
});

describe('adjustCssVariables values', () => {
  const css = ':root { --background: oklch(0.9 0 0); }';

  it('accepts plain numbers written as strings', () => {
    expect(adjustCssVariables(css, { groups: ['surfaces'], lightness: '0.5' }).css).toContain('oklch(0.5 0 0)');
  });

  it('rejects values that are not numbers', () => {
    expect(() => adjustCssVariables(css, { groups: ['surfaces'], lightness: Number.NaN })).toThrow('must be a finite number');
  });
});

describe('fixes found by the skill test', () => {
  it('checks a pair only in the scope it names', () => {
    const css = ':root { --background: #ffffff; --foreground: #aaaaaa; } .dark { --background: #000000; --foreground: #333333; }';
    const result = auditCssVariables(css, { autoPairs: false, pairs: [{ fg: 'foreground', bg: 'background', scope: '.dark' }] });
    expect(result.issues.map(i => i.scope)).toEqual(['.dark']);
    expect(fixCssVariables(css, { autoPairs: false, pairs: [{ fg: 'foreground', bg: 'background', scope: '.dark' }] }).css)
      .toContain('--foreground: #aaaaaa;');
  });

  it('finds a brand color set through a var() reference', () => {
    const css = ':root { --brand-plum: #78324e; --primary: var(--brand-plum); --primary-foreground: #ffffff; --muted-foreground: #555555; } .dark { --primary: #ecafc7; }';
    expect(inspectCssTheme(css).brand).toMatchObject({ token: '--primary', hex: '#78324e', dark: '#ecafc7' });
  });

  it('adds status colors without inventing a foreground for an existing destructive', () => {
    const css = ':root { --background: oklch(1 0 0); --foreground: oklch(0.145 0 0); --primary: oklch(0.205 0 0); --primary-foreground: oklch(0.985 0 0); --muted-foreground: oklch(0.556 0 0); --destructive: oklch(0.577 0.245 27.325); }';
    const { changes } = applyThemeToCss(css, generateSystem('#0f766e'), { add: true, replace: false, only: ['status'], modes: ['light'] });
    expect(changes.map(c => c.variable).sort()).toEqual(['--success', '--success-foreground', '--warning', '--warning-foreground']);
  });
});
