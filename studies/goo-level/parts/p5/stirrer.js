// The stirrer in the west lung. Its pads are solids of their own.

import { ringBolts } from '../../view/shapes/lids.js';
import { lathe } from '../../view/shapes/melted.js';

const { PI } = Math;

export const stirrer = (ctx, t) => {
  const { shape: K } = ctx;
  const id = t.partId;
  const b = new K.Board();
  const out = [];
  b.turned(
    [
      [0, -0.75],
      [1, -0.75, 0.8],
      [1.1, -0.6, 1],
      [1.1, -0.2, 1],
      [0.8, 0, 0.8],
      [0.6, 0.06],
      [0.52, 0.5, 1],
      [0.3, 0.62, 0.6],
      [0, 0.62],
    ],
    40,
    {},
  );
  for (let i = 0; i < 3; i++) {
    const m = K.at(0, 0, 0, 0, (i * 2 * PI) / 3, 0);
    b.box(0, -0.62, t.long / 2, 0.42, 0.26, t.long - 0.6, { bevel: 0.08, at: m });
    b.box(0, -0.86, t.long * 0.55, 0.12, 0.5, t.long * 0.7, { bevel: 0.03, at: m });
  }
  out.push(
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0, -12],
        [0.34, -12],
        [0.34, -0.7],
        [0, -0.7],
      ],
      24,
    ),
    ...ringBolts(K, 0.95, -0.18, 9, 0.07),
  );
  const g = ctx.moving(id, out);
  return {
    tick() {
      g.position.set(t.at.x, t.pool.y + 0.6, t.at.z);
      g.rotation.y = t.a;
    },
  };
};
