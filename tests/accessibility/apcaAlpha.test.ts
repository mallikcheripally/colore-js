import { contrastApca } from '../../src/accessibility/contrastApca';
import { compositeOver } from '../../src/utils/composite';
import type { InternalColor } from '../../src/core/types';

describe('APCA alpha compositing parity', () => {
  it('matches explicit pre-compositing in encoded sRGB', () => {
    const base: InternalColor = { r: 0.08, g: 0.08, b: 0.08, alpha: 1 };
    const text: InternalColor = { r: 1, g: 1, b: 1, alpha: 0.82 };
    const bg: InternalColor = { r: 0.2, g: 0.45, b: 0.65, alpha: 0.55 };

    const explicitBg = compositeOver(bg, base);
    const explicitText = compositeOver(text, explicitBg);

    const implicit = contrastApca(text, bg, base);
    const explicit = contrastApca(explicitText, explicitBg, base);

    expect(implicit).toBeCloseTo(explicit, 8);
  });
});
