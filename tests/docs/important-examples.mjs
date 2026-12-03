import assert from 'node:assert/strict';

import DefaultColor, {
  Color,
  audit,
  auditCssVariables,
  colore,
  ensureContrast,
  fixCssVariables,
  generateStates,
  generateSystem,
} from 'colore-js';
import { categoricalColors, complement, setOklch, deltaE, deltaEOK, lighten, palette, toHex } from 'colore-js/fn';

assert.equal(DefaultColor, Color);
assert.equal(colore('#2563eb').lighten(8).hex(), '#306ff8');
assert.match(lighten('#2563eb', 8), /^#[0-9a-f]{6}$/);

const repaired = ensureContrast('#7a7a7a', '#ffffff', { intent: 'text', algorithm: 'wcag2' });
assert.equal(repaired.satisfied, true);
assert.ok(repaired.color.contrastRatio('#ffffff') >= 4.5);
assert.equal(ensureContrast('#7a7a7a', '#ffffff').color.hex(), '#767676');
assert.equal(ensureContrast('#3b82f6', '#ffffff', { target: 7 }).color.hex(), '#0452c2');
assert.equal(ensureContrast('#ff006e', '#ffffff', { preserve: 'chroma', direction: 'darken' }).color.hex(), '#df00a3');
const strict = ensureContrast('#bbbbbb', '#ffffff', { direction: 'lighten' });
assert.equal(strict.satisfied, false);
assert.deepEqual(strict.unsatisfied, ['contrast']);
assert.throws(() => ensureContrast('#777', '#fff', { size: 'large' }), /Unknown ensureContrast option: size/);

const report = audit(
  { text: '#777777', background: '#ffffff', error: '#ef4444' },
  {
    level: 'aa',
    pairs: [{ fg: 'text', bg: 'background' }],
    autoPairs: true,
  },
);
assert.equal(report.passed, false);
assert.equal(report.checked, 1);
assert.deepEqual(Object.keys(report).sort(), ['checked', 'issues', 'passed']);
assert.deepEqual(report.issues.map((issue) => issue.type), ['contrast']);
assert.deepEqual(report.issues[0].suggestion, {
  color: 'text',
  value: '#767676',
  reason: 'Adjusted to achieve 4.5:1 contrast',
});

const cssAudit = auditCssVariables(':root { --background: #ffffff; --foreground: #999999; }');
assert.equal(cssAudit.passed, false);
assert.deepEqual(cssAudit.issues[0].colors, ['--foreground', '--background']);
assert.equal(cssAudit.issues[0].severity, 'error');
const cssFix = fixCssVariables(':root { --background: #ffffff; --foreground: #999999; }');
assert.equal(cssFix.passed, true);
assert.deepEqual(cssFix.issues, []);
assert.equal(cssFix.changes[0].to, cssAudit.issues[0].suggestion.value);

const states = generateStates('#2563eb', { background: '#ffffff' });
assert.equal(states.base.hex(), '#2563eb');
assert.ok(states.hover instanceof Color);
assert.equal(states.hover.hex(), '#0b48cf');
assert.equal(states.focusRing.hex(), '#00298f80');


const system = generateSystem('#2563eb', { modes: ['light'], roles: ['primary', 'neutral'] });
assert.equal(system.dark, undefined);
assert.ok(system.theme('light').primary?.base instanceof Color);


const indigo = palette('#6366f1').map(toHex);
assert.equal(indigo[5], '#6366f1');
assert.deepEqual(palette('#6366f1', { steps: 5 }).map(toHex), ['#f3f5fe', '#b8c2f9', '#6366f1', '#271389', '#040123']);
assert.equal(generateSystem('#2563eb').theme('light').primary[500].hex(), '#2563eb');
assert.equal(generateSystem('#ef4444').theme('light').primary[400].hex(), '#ef4444');

assert.deepEqual(categoricalColors(5), ['#1781d4', '#4ba81b', '#ad1a6b', '#1ea3a3', '#b71c0e']);
assert.deepEqual(categoricalColors(5, { background: '#0a0a0a' }), ['#70b2fb', '#bcdb29', '#ec5480', '#2feac3', '#f86927']);
assert.deepEqual(categoricalColors(4, { seed: '#7c3aed' }), ['#7c3aed', '#aa8c19', '#ab1c70', '#1d9dc5']);
assert.deepEqual(categoricalColors(8).slice(0, 3), categoricalColors(3));

assert.equal(setOklch('#64748b', { l: 0.7 }), '#8fa0b8');
assert.equal(setOklch('#808080', { c: 0.1, h: 250 }), '#4f84ba');
assert.equal(setOklch('#2563eb', { l: 0.7 }), 'oklch(0.70000 0.21521 262.88)');
assert.equal(toHex(setOklch('#2563eb', { l: 0.7 })), '#5295ff');
assert.equal(new DefaultColor('#2563eb').setOklch({ l: 0.7 }).toGamut('srgb').hex(), '#6199ff');

assert.equal(complement('#22c55e'), '#e572de');
assert.equal(colore('#22c55e').complement().hex(), '#e572de');
assert.equal(Number(deltaE('#7c3aed', '#7b3ae8').toFixed(3)), 0.647);
assert.equal(Number(deltaE('#7c3aed', '#2563eb').toFixed(3)), 18.267);
assert.equal(Number(colore('#7c3aed').deltaE('#7b3ae8', 2, 1, 1).toFixed(3)), 0.518);
assert.equal(Number(deltaEOK('#7c3aed', '#7b3ae8').toFixed(4)), 0.0078);
assert.throws(() => colore('#7c3aed').deltaE('#7b3ae8', 'ok'), /use deltaEOK/);

console.log('Important documentation examples passed.');
