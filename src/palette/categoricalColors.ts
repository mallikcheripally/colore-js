import { Color } from '../core/Color';
import { categoricalInternal, type CategoricalColorOptions } from './categorical';

/**
 * `count` distinct colors for chart series, legends or tags.
 *
 * Every color reaches 3:1 (WCAG non-text contrast) against `background`,
 * sits in one lightness band so no series looks heavier, and is picked to be
 * as far as possible from the others for normal, protanopic and deuteranopic
 * vision. The first k colors of a result are always the best k, so a chart
 * keeps its colors when series are added.
 *
 * @param count - 1 to 12
 * @param options - `background` (default white), `seed` (kept exactly as the first color), `algorithm`/`level`/`target`
 */
export function categoricalColors(count: number, options?: CategoricalColorOptions): Color[] {
  return categoricalInternal(count, options).map(color => new Color({ space: 'srgb-linear', ...color }));
}

