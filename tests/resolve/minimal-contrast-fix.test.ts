import { Color } from '../../src/core/Color';
import { ensureContrast } from '../../src/resolve/ensureContrast';
import { audit } from '../../src/audit/auditor';

const WHITE = '#ffffff';
const NEAR_BLACK = '#0f172a';

function deltaOk(a: string, b: string): number {
  return new Color(a).deltaEOK(b);
}

describe('minimal-change contrast remediation', () => {
  it.each([
    ['#777777', '#767676'],
    ['#3b82f6', '#2c72e5'],
    ['#22c55e', '#00893c'],
  ])('ensureContrast(%s, white) lands just past 4.5:1 (%s)', (input, expected) => {
    const result = ensureContrast(input, WHITE);
    expect(result.satisfied).toBe(true);
    expect(result.color.hex()).toBe(expected);
    const ratio = result.color.contrastRatio(WHITE);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeLessThan(4.8);
  });

  it('keeps achromatic inputs achromatic', () => {
    const hex = ensureContrast('#999999', WHITE).color.hex();
    expect(hex[1] + hex[2]).toBe(hex[3] + hex[4]);
    expect(hex[3] + hex[4]).toBe(hex[5] + hex[6]);
  });

  it('lightens on dark backgrounds instead of jumping to white', () => {
    const result = ensureContrast('#475569', NEAR_BLACK);
    const ratio = result.color.contrastRatio(NEAR_BLACK);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    expect(ratio).toBeLessThan(5);
  });

  it('returns already-passing colors unchanged', () => {
    expect(ensureContrast('#1e293b', WHITE).color.hex()).toBe('#1e293b');
  });

  it('honours intent thresholds', () => {
    const ui = ensureContrast('#cbd5e1', WHITE, { intent: 'ui' }).color;
    const ratio = ui.contrastRatio(WHITE);
    expect(ratio).toBeGreaterThanOrEqual(3);
    expect(ratio).toBeLessThan(3.3);
  });

  it('supports APCA targets', () => {
    const result = ensureContrast('#888888', WHITE, { algorithm: 'apca' });
    const lc = Math.abs(result.color.contrastAPCA(WHITE));
    expect(lc).toBeGreaterThanOrEqual(60);
    expect(lc).toBeLessThan(66);
  });

  it('audit suggestions are the nearest passing color, not near-black', () => {
    const result = audit(
      { text: '#3b82f6', background: WHITE },
      { level: 'aa', autoPairs: false, pairs: [['text', 'background']] }
    );
    const suggestion = result.issues.filter(i => i.severity === 'error')[0].suggestion!;
    expect(suggestion.value).toBe('#2c72e5');
    expect(new Color(suggestion.value).contrastRatio(WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(deltaOk('#3b82f6', suggestion.value)).toBeLessThan(0.08);
  });
});

import { generateSystem } from '../../src/system/generator';

describe('generateSystem preserveSeed', () => {
  it('keeps the brand color exactly when it already passes', () => {
    const system = generateSystem('#7c3aed', { preserveSeed: true });
    expect(system.light!.primary!.base.hex()).toBe('#7c3aed');
    expect(system.dark!.primary!.base.hex()).toBe('#7c3aed');
    expect(system.light!.primary!.onBase.hex()).toBe('#ffffff');
    expect(system.config.preserveSeed).toBe(true);
    expect(system.audit().passed).toBe(true);
  });

  it('picks black text for a light brand that only passes with black', () => {
    const system = generateSystem('#0ea5e9', { preserveSeed: true });
    expect(system.light!.primary!.base.hex()).toBe('#0ea5e9');
    expect(system.light!.primary!.onBase.hex()).toBe('#000000');
    expect(system.audit().passed).toBe(true);
  });

  it('falls back to the accessible shade when the seed cannot pass', () => {
    const system = generateSystem('#c2410c', { preserveSeed: true, level: 'aaa' });
    expect(system.light!.primary!.base.hex()).not.toBe('#c2410c');
    expect(system.audit().passed).toBe(true);
  });

  it('preserves explicit role seeds too', () => {
    const system = generateSystem('#7c3aed', { preserveSeed: true, roleSeeds: { error: '#dc2626' } });
    expect(system.light!.error!.base.hex()).toBe('#dc2626');
  });

  it('is on by default, and can be turned off', () => {
    expect(generateSystem('#0ea5e9').light!.primary!.base.hex()).toBe('#0ea5e9');
    expect(generateSystem('#0ea5e9', { preserveSeed: false }).light!.primary!.base.hex()).not.toBe('#0ea5e9');
  });

  it('rejects non-boolean values', () => {
    expect(() => generateSystem('#7c3aed', { preserveSeed: 'yes' as never })).toThrow(/preserveSeed/);
  });
});

describe('ensureContrast explicit targets and strict rules', () => {
  test('target overrides intent, so AAA text is target: 7', () => {
    const aaa = ensureContrast('#777777', WHITE, { target: 7 });
    expect(aaa.satisfied).toBe(true);
    expect(aaa.color.contrastRatio(WHITE)).toBeGreaterThanOrEqual(7);
    expect(aaa.color.contrastRatio(WHITE)).toBeLessThan(7.2);
  });

  test('an APCA target is an absolute Lc', () => {
    const result = ensureContrast('#888888', WHITE, { algorithm: 'apca', target: 75 });
    expect(result.satisfied).toBe(true);
    expect(Math.abs(result.color.contrastAPCA(WHITE))).toBeGreaterThanOrEqual(75);
  });

  test('an explicit direction is never relaxed by the fallback', () => {
    const result = ensureContrast('#bbbbbb', WHITE, { direction: 'lighten' });
    expect(result).toMatchObject({ satisfied: false, unsatisfied: ['contrast'] });
    expect(result.color.hex()).toBe('#bbbbbb');
  });

  test('rejects unknown option keys, including the removed findAccessible vocabulary', () => {
    expect(() => ensureContrast('#777', WHITE, { level: 'aaa', target: 7 })).toThrow(/either target or level/);
    expect(() => ensureContrast('#777', WHITE, { algorithm: 'wcag21' } as never)).toThrow(/"wcag2" or "apca"/);
  });
});
