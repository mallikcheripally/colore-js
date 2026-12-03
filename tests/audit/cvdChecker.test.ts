import { Color } from '../../src/core/Color';
import { checkColorBlindness } from '../../src/audit/cvdChecker';
import * as contrastChecker from '../../src/audit/contrastChecker';
import * as distinctionChecker from '../../src/audit/distinctionChecker';

let checkContrastUnderCVDSpy: jest.SpyInstance;
let checkRoleDistinctionUnderCVDSpy: jest.SpyInstance;

describe('audit/cvdChecker', () => {
  const colors = new Map([
    ['text', new Color('#222222')],
    ['background', new Color('#ffffff')],
  ]);
  const pairs = [{ fg: 'text', bg: 'background' }];

  beforeEach(() => {
    checkContrastUnderCVDSpy = jest.spyOn(contrastChecker, 'checkContrastUnderCVD');
    checkRoleDistinctionUnderCVDSpy = jest.spyOn(distinctionChecker, 'checkRoleDistinctionUnderCVD');
    checkContrastUnderCVDSpy.mockReset();
    checkRoleDistinctionUnderCVDSpy.mockReset();
  });

  it('returns no issues when colorblind checking is disabled', () => {
    const issues = checkColorBlindness(colors, pairs, { checkColorBlind: false });

    expect(issues).toEqual([]);
    expect(checkContrastUnderCVDSpy).not.toHaveBeenCalled();
    expect(checkRoleDistinctionUnderCVDSpy).not.toHaveBeenCalled();
  });

  it('uses default CVD types when none are provided', () => {
    checkContrastUnderCVDSpy.mockImplementation((_colors, _pairs, cvdType) => [{
      type: 'colorblind',
      severity: 'warning',
      message: `contrast ${cvdType}`,
      colors: ['text', 'background'],
      details: { cvdType },
    }] as any);
    checkRoleDistinctionUnderCVDSpy.mockReturnValue([]);

    const issues = checkColorBlindness(colors, pairs, {});

    expect(checkContrastUnderCVDSpy).toHaveBeenCalledTimes(3);
    expect(checkRoleDistinctionUnderCVDSpy).toHaveBeenCalledTimes(3);
    expect(checkContrastUnderCVDSpy.mock.calls.map(call => call[2])).toEqual([
      'protanopia',
      'deuteranopia',
      'tritanopia',
    ]);
    expect(issues).toHaveLength(3);
  });

  it('uses custom CVD types and merges contrast + distinction issues', () => {
    checkContrastUnderCVDSpy.mockReturnValue([]);
    checkRoleDistinctionUnderCVDSpy.mockReturnValue([{
      type: 'colorblind',
      severity: 'warning',
      message: 'distinction fail',
      colors: ['text', 'background'],
      details: { cvdType: 'deuteranopia', simulatedDeltaE: 4 },
    }] as any);

    const issues = checkColorBlindness(colors, pairs, {
      cvdTypes: ['deuteranopia'],
    });

    expect(checkContrastUnderCVDSpy).toHaveBeenCalledTimes(1);
    expect(checkRoleDistinctionUnderCVDSpy).toHaveBeenCalledTimes(1);
    expect(checkContrastUnderCVDSpy.mock.calls[0][2]).toBe('deuteranopia');
    expect(issues).toEqual([
      expect.objectContaining({
        type: 'colorblind',
        message: 'distinction fail',
      }),
    ]);
  });
});
