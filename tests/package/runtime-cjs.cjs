const assert = require('node:assert/strict');
const root = require('colore-js');
const fn = require('colore-js/fn');

const { Color } = root;

assert.equal(typeof Color, 'function');
assert.equal(typeof fn.lighten, 'function');
assert.equal(root.fn, undefined);
assert.equal(root.findAccessible, undefined);
assert.equal(Color._fromInternal, undefined);

const parsed = fn.parse('color(display-p3 1 0.2 0.1 / 0.4)');
const fromPlain = new Color(parsed);
assert.equal(fromPlain.alpha(), 0.4);
assert.equal(fn.toHex(fromPlain), fromPlain.hex());
assert.equal(root.colore(fromPlain).hex(), fromPlain.hex());
assert.equal(new Color('rgb(300 -20 0 / 150%)').hex(), '#ff0000');

assert.equal(new Color('#000').contrastRatio('#fff'), 21);
assert.equal(fn.contrastRatio('#000', '#fff'), 21);
assert.equal(new Color('rgb(10 20 30 / 50%)').hex(), '#0a141e80');

assert.equal(root.resolve, undefined, 'the constraint solver is internal in v2');
assert.equal(fn.resolve, undefined);
assert.equal(fn.mixSpec, undefined);
assert.equal(fn.findAccessible, undefined);
assert.equal(Color.prototype.findAccessible, undefined);
assert.equal(root.colorStateSet, undefined);
assert.equal(fn.monochromatic, undefined);
assert.equal(Color.prototype.toTailwindCss, undefined);
assert.equal(fn.deltaE2000, undefined);
assert.equal(Color.prototype.complementary, undefined);
assert.equal(fn.deltaE('#ff0000', '#0000ff'), new Color('#ff0000').deltaE('#0000ff'));
assert.ok(fn.deltaEOK('#ff0000', '#0000ff') < 1);
for (const removed of ['systemToShadcnCss', 'systemToShadcnTheme', 'SHADCN_VARIABLES', 'SHADCN_TEXT_PAIRS', 'parseCssVariables']) {
  assert.equal(root[removed], undefined, `${removed} should not be exported`);
}
assert.match(root.generateSystem('#2563eb').toShadcnCss(), /^:root \{/);
assert.equal(Color.prototype.monochromatic, undefined);
assert.ok(new Color('#2563eb').palette().map((shade) => shade.hex()).includes('#2563eb'));
assert.deepEqual(Object.keys(root.generateStates('#2563eb')).sort(), ['active', 'base', 'disabled', 'focusRing', 'hover']);

const audit = root.audit(
  { text: '#000000', background: '#ffffff' },
  {
    autoPairs: false,
    checkColorBlind: false,
    level: 'aaa',
    pairs: [['text', 'background']],
  },
);
assert.equal(audit.passed, true);
assert.equal(audit.checked, 1);

assert.equal(root.Theme, undefined, 'Theme was removed; use generateSystem');
assert.equal(root.createTheme, undefined);

const systemConfig = {
  roles: ['primary', 'neutral'],
  modes: ['light'],
  level: 'aaa',
  neutralHue: 230,
  roleSeeds: { primary: '#2563eb' },
};
const rootSystem = root.generateSystem('#3b82f6', systemConfig);
const fnSystem = fn.generateSystem(new Color('#3b82f6'), systemConfig);
assert.deepEqual(fnSystem.config, rootSystem.config);
assert.deepEqual(fnSystem.toJSON(), rootSystem.toJSON());
assert.equal(rootSystem.dark, undefined);
assert.deepEqual(rootSystem.config.roles, ['primary', 'neutral']);

assert.throws(() => require('colore-js/tokens'), 'the /tokens entry point was removed');
assert.equal(root.parseDTCG, undefined);
assert.equal(rootSystem.toDTCG().colors.light.primary.base.$type, 'color');

console.log('Packaged CommonJS runtime contract passed');
