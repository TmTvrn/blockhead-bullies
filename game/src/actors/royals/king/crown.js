// The stolen crown.
import * as T from 'three';
import { blue, gold, red } from '../../../core/palette.js';
import { ink, shape, sharedPaint } from '../../kit/builder.js';
import { PI, half } from '../../kit/curves.js';

// The one every child draws: a band, tall points and a stone in front. Two
// sizes too big for him. The origin sits at the brim, the ink line keeps gold
// off his gold head and the wine floor fills the ring from above.
export const crownShape = () =>
  shape('king/crown', ({ box, poly }) => {
    box(ink, 0, 0.02, 0, 1, 0.1, 1);
    box(gold, 0, 0.19, 0, 1.08, 0.26, 1.08);
    box(0xa21831, 0, 0.325, 0, 0.86, 0.02, 0.86);
    const points = [-0.54, 0.3, -0.63, 0.78, -0.27, 0.5, 0, 0.95, 0.27, 0.5, 0.63, 0.78, 0.54, 0.3];
    for (const d of [-1, 1]) {
      poly(gold, points, d * 0.49 - 0.05, 0.1);
      poly(gold, points, 0, 0.1, d * 0.49 - 0.05, 0, 0, half);
      // Red leads, blue is what a follower sees.
      box(ink, 0, 0.22, d * 0.55, 0.37, 0.37, 0.05, 0, 0, PI / 4);
      box(d > 0 ? red : blue, 0, 0.22, d * 0.58, 0.25, 0.25, 0.08, 0, 0, PI / 4);
      for (const s of [-1, 1]) box(d > 0 ? blue : red, s * 0.38, 0.18, d * 0.55, 0.15, 0.15, 0.05);
      box(blue, d * 0.55, 0.18, 0, 0.05, 0.2, 0.2);
    }
  });

export function makeCrown() {
  const crown = new T.Mesh(crownShape(), sharedPaint);
  crown.name = 'crown';
  return crown;
}
