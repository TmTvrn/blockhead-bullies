import * as T from 'three';
import { blue, gold } from '../../core/palette.js';
import { drawFace, registerMask } from '../faces.js';
import { ink, shape, sharedPaint } from '../kit/builder.js';

registerMask('cube', {
  eyes: ['cross', 'cross'],
  side: 1,
  gasp: 3,
  teeth: [-24, -16, -10, -22, 4, -15, 20, -22, 22, -28, 5, -23, -9, -31, -25, -24],
});

// The block Achoo fires and Timber kicks. Origin in the middle, 0.8 m on a side. One of its
// faces did not enjoy the trip.
export function makeCube() {
  const g = shape('achoo/cube', ({ box, poly }) => {
    box(ink, 0, 0, 0, 0.76, 0.76, 0.76);
    for (const [x, y, z] of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ])
      box(blue, 0, 0, 0, x ? 0.8 : 0.6, y ? 0.8 : 0.6, z ? 0.8 : 0.6);
    poly(gold, [-0.26, -0.26, 0.26, -0.26, 0.26, 0.26, -0.26, 0.26], 0.404);
    drawFace(
      (color, pts, z = 0) =>
        poly(
          color,
          pts.map((n) => n * 0.62),
          z + 0.409,
        ),
      'cube',
      'idle',
      ink,
      gold,
    );
  });
  const m = new T.Mesh(g, sharedPaint);
  m.name = 'cube';
  return m;
}
