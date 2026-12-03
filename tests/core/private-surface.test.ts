import { Color } from '../../src/core/Color';
import * as root from '../../src/index';
import * as direct from '../../src/fn/index';

describe('v2 removed public surfaces', () => {
  it('does not expose internal Color construction at runtime', () => {
    expect('_fromInternal' in Color).toBe(false);
    expect(Object.getOwnPropertyNames(Color)).not.toContain('_fromInternal');
  });

  it('does not expose a root fn namespace while retaining direct named APIs', () => {
    expect('fn' in root).toBe(false);
    expect(typeof direct.mix).toBe('function');
    expect(typeof direct.parse).toBe('function');
    expect(typeof direct.generateSystem).toBe('function');
  });
});
