import { Color } from '../../src/core/Color';
import {
  auditCssVariables,
  fixCssVariables,
  parseCssVariables,
} from '../../src/audit/cssVariables';
import { generateSystem } from '../../src/system/generator';
import { SHADCN_TEXT_PAIRS, SHADCN_VARIABLES } from '../../src/system/shadcn';

// shadcn/ui v4 fixture with two failing contrast pairs.
const AGENT_GLOBALS = `@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.65 0.2 260);
  --primary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.72 0 0); /* too light */
  --card: var(--background);
  --card-foreground: var(--foreground);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.45 0 0);
}

@theme inline {
  --color-background: var(--background);
  --radius-lg: var(--radius);
}

@layer base {
  * { @apply border-border; }
}
`;

describe('parseCssVariables', () => {
  it('captures scopes, values, and exact offsets', () => {
    const decls = parseCssVariables(AGENT_GLOBALS);
    const muted = decls.find(d => d.scope === ':root' && d.name === 'muted-foreground')!;
    expect(muted.value).toBe('oklch(0.72 0 0)');
    expect(AGENT_GLOBALS.slice(muted.start, muted.end)).toBe('oklch(0.72 0 0)');
    expect(decls.some(d => d.scope === '.dark' && d.name === 'background')).toBe(true);
    expect(decls.some(d => d.scope === '@theme inline' && d.name === 'color-background')).toBe(true);
  });

  it('handles nested at-rules and semicolons inside functions', () => {
    const decls = parseCssVariables('@layer base { :root { --a: url("x;y"); --b: rgb(0 0 0 / 50%); } }');
    expect(decls.map(d => [d.scope, d.name, d.value])).toEqual([
      ['@layer base » :root', 'a', 'url("x;y")'],
      ['@layer base » :root', 'b', 'rgb(0 0 0 / 50%)'],
    ]);
  });
});

describe('auditCssVariables', () => {
  it('finds failing pairs in light and dark scopes with suggestions', () => {
    const result = auditCssVariables(AGENT_GLOBALS);
    expect(result.passed).toBe(false);
    const keys = result.issues.map(i => `${i.scope} ${i.colors[0]}/${i.colors[1]}`);
    expect(keys).toEqual(expect.arrayContaining([
      ':root --muted-foreground/--muted',
      ':root --muted-foreground/--background',
      ':root --primary-foreground/--primary',
      '.dark --muted-foreground/--muted',
      '.dark --muted-foreground/--background',
    ]));
    for (const issue of result.issues) {
      expect(issue.fixable).toBe(true);
      expect(issue.suggestion?.value).toMatch(/^oklch\(/);
    }
  });

  it('resolves var() references and inherited root values', () => {
    const result = auditCssVariables(AGENT_GLOBALS);
    // card / card-foreground resolve to background / foreground and pass.
    expect(result.issues.some(i => i.colors[0] === '--card-foreground')).toBe(false);
    expect(result.checked).toBe(8);
  });

  it('resolves inherited var() values where they are declared, like the browser', () => {
    const css = ':root { --background: #fff; --card: var(--background); --card-foreground: #111; } ' +
      '.dark { --background: #000; --card-foreground: #eee; }';
    // In .dark, --card still computes to the root #fff, so #eee on it fails.
    const [issue] = auditCssVariables(css).issues;
    expect(issue.scope).toBe('.dark');
    expect(issue.colors[0]).toBe('--card-foreground');
    expect(issue.values.background).toBe('#fff');
  });

  it('supports shadcn v3 bare HSL channels and preserves the format on fix', () => {
    const css = ':root { --background: 0 0% 100%; --foreground: 0 0% 60%; }';
    const fixed = fixCssVariables(css);
    expect(fixed.passed).toBe(true);
    const value = fixed.changes[0].to;
    expect(value).toMatch(/^0 0% [\d.]+%$/);
    expect(new Color(`hsl(${value})`).contrastRatio('#fff')).toBeGreaterThanOrEqual(4.5);
  });

  it('supports explicit pairs and intents', () => {
    const css = ':root { --page: #ffffff; --brand-link: #60a5fa; --icon: #cbd5e1; }';
    const result = auditCssVariables(css, {
      autoPairs: false,
      pairs: [['--brand-link', '--page'], { fg: 'icon', bg: 'page', intent: 'ui' }],
    });
    expect(result.issues.map(i => [i.colors[0], i.required])).toEqual([
      ['--brand-link', 4.5],
      ['--icon', 3],
    ]);
  });

  it('reports var() foregrounds as not auto-fixable', () => {
    const css = ':root { --gray: #aaaaaa; --background: #ffffff; --foreground: var(--gray); }';
    const [issue] = auditCssVariables(css).issues;
    expect(issue.fixable).toBe(false);
    expect(issue.note).toMatch(/var\(\) reference/);
  });

  it('supports AAA and APCA', () => {
    const css = ':root { --background: #ffffff; --foreground: #666666; }';
    expect(auditCssVariables(css).passed).toBe(true);
    expect(auditCssVariables(css, { level: 'aaa' }).passed).toBe(false);
    expect(auditCssVariables(css, { algorithm: 'apca' }).issues.length).toBeLessThanOrEqual(1);
  });
});

describe('fixCssVariables', () => {
  it('fixes every fixable issue and leaves the rest of the file untouched', () => {
    const result = fixCssVariables(AGENT_GLOBALS);
    expect(result.passed).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.changes.map(c => `${c.scope} ${c.variable}`).sort()).toEqual([
      '.dark --muted-foreground',
      ':root --muted-foreground',
      ':root --primary-foreground',
    ].sort());

    // Only the changed values differ.
    let restored = result.css;
    for (const change of result.changes) restored = restored.replace(change.to, change.from);
    expect(restored).toBe(AGENT_GLOBALS);
  });

  it('makes minimal changes', () => {
    const { changes } = fixCssVariables(':root { --background: #ffffff; --foreground: #777777; }');
    expect(changes).toEqual([{ scope: ':root', variable: '--foreground', from: '#777777', to: '#767676' }]);
  });

  it('is idempotent', () => {
    const once = fixCssVariables(AGENT_GLOBALS).css;
    const twice = fixCssVariables(once);
    expect(twice.css).toBe(once);
    expect(twice.changes).toEqual([]);
  });
});

describe('ColorSystem.toShadcnCss', () => {
  it.each(['#7c3aed', '#0ea5e9', '#facc15', '#16a34a', '#64748b'])(
    'emits a complete, passing shadcn theme for %s',
    (seed) => {
      for (const format of ['oklch', 'hex', 'hsl-channels'] as const) {
        const css = generateSystem(seed, { preserveSeed: true }).toShadcnCss({ format });
        for (const name of SHADCN_VARIABLES) {
          expect(css).toContain(`--${name}:`);
        }
        expect(css).toContain(':root {');
        expect(css).toContain('.dark {');
        const audit = auditCssVariables(css, {
          autoPairs: false,
          pairs: SHADCN_TEXT_PAIRS.map(([fg, bg]) => [fg, bg] as const),
        });
        expect(audit.issues).toEqual([]);
        expect(audit.checked).toBe(SHADCN_TEXT_PAIRS.length * 2);
      }
    }
  );

  it('keeps the brand as --primary when preserveSeed is on', () => {
    const css = generateSystem('#7c3aed', { preserveSeed: true }).toShadcnCss({ format: 'hex' });
    expect(css).toMatch(/:root \{[\s\S]*--primary: #7c3aed;/);
  });

  it('honours selector and radius options', () => {
    const css = generateSystem('#7c3aed').toShadcnCss({ darkSelector: '[data-theme="dark"]', radius: false });
    expect(css).toContain('[data-theme="dark"] {');
    expect(css).not.toContain('--radius');
  });
});
