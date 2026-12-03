import { Color } from '../../src/core/Color';
import { generateStates } from '../../src/system/states';

describe('C6 state contracts', () => {
  it('accepts every declared ColorInput form', () => {
    const direct = generateStates('#2563eb');
    const generated = generateStates({ r: 37, g: 99, b: 235 });
    const numericBlack = generateStates(0, { background: 0 });
    const blackFocus = generateStates('#2563eb', { focusColor: 0 });

    expect(direct.base.hex()).toBe('#2563eb');
    expect(generated.base.hex()).toBe('#2563eb');
    expect(numericBlack.base.hex()).toBe('#000000');
    expect(numericBlack.hover.toOklch().l).toBeGreaterThan(numericBlack.base.toOklch().l);
    expect(blackFocus.focusRing.hex()).toBe('#00000080');
  });

  it('honors AA and AAA as distinct rendered contrast targets', () => {
    const aa = generateStates('#666666', {
      background: '#ffffff',
      intent: 'text',
      disabledOpacity: 1,
      focusOpacity: 1,
    });
    const aaa = generateStates('#666666', {
      background: '#ffffff',
      intent: 'text', level: 'aaa',
      disabledOpacity: 1,
      focusOpacity: 1,
    });

    expect(aa.disabled.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(aa.focusRing.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(aaa.disabled.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(7);
    expect(aaa.focusRing.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(7);
    expect(aaa.focusRing.hex()).not.toBe(aa.focusRing.hex());

    const defaultBackground = generateStates('#666666', {
      intent: 'text', level: 'aaa',
      disabledOpacity: 1,
      focusOpacity: 1,
    });
    expect(defaultBackground.focusRing.contrastRatio('#fafafa')).toBeGreaterThanOrEqual(7);
  });

  it('preserves requested alpha through repair and verifies displayed contrast', () => {
    const repaired = generateStates('#cccccc', {
      background: '#ffffff',
      disabledOpacity: 0.7,
      focusOpacity: 0.7,
    });

    expect(repaired.disabled.toRgb().alpha).toBeCloseTo(0.7, 12);
    expect(repaired.focusRing.toRgb().alpha).toBeCloseTo(0.7, 12);
    expect(repaired.disabled.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(3);
    expect(repaired.focusRing.contrastRatio('#ffffff')).toBeGreaterThanOrEqual(3);
  });

  it('preserves requested alpha when no repair is needed', () => {
    const states = generateStates('#000000', {
      background: '#ffffff',
      disabledOpacity: 0.8,
      focusOpacity: 0.8,
    });

    expect(states.disabled.toRgb().alpha).toBeCloseTo(0.8, 12);
    expect(states.focusRing.toRgb().alpha).toBeCloseTo(0.8, 12);
    expect(states.focusRing.hex()).toBe(new Color('#000000').setAlpha(0.8).hex());
  });

  it('rejects an impossible contrast and alpha combination truthfully', () => {
    expect(() => generateStates('#cccccc', {
      background: '#ffffff',
      intent: 'text', level: 'aaa',
      disabledOpacity: 0.2,
      focusOpacity: 0.2,
    })).toThrow(/Cannot generate disabled state with alpha 0\.2 at 7:1 contrast/);
  });

  it.each([
    { hoverFactor: -0.01 },
    { hoverFactor: 1.01 },
    { activeFactor: Number.NaN },
    { activeFactor: Number.POSITIVE_INFINITY },
    { disabledOpacity: -0.01 },
    { disabledOpacity: 1.01 },
    { focusOpacity: Number.NaN },
    { contrast: 'apca60' },
  ])('rejects invalid runtime state options: %p', options => {
    expect(() => generateStates('#2563eb', options as any)).toThrow();
  });
});
