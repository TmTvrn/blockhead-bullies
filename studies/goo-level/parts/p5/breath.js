// The lamp over the room that says when it draws breath.

import { lathe, spray } from '../../view/shapes/melted.js';

const { sin, PI, abs, cos } = Math;

function lampHousing(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  b.turned(
    [
      [0, 0.9],
      [1.5, 0.9, 0.6],
      [1.7, 0.7, 1],
      [1.7, 0.1, 1],
      [1.45, 0, 0.6],
      [1.35, 0.1],
      [1.2, 0.5],
      [0, 0.55],
    ],
    48,
    {},
  );
  b.turned(
    [
      [0, 0.8],
      [0.5, 0.8],
      [0.4, 1.5, 0.7],
      [0.18, 1.7],
      [0.18, 14],
      [0, 14],
    ],
    24,
    {},
  );
  ctx.still(id, [b.take('violet')], K.at(t.at.x, 73, t.at.z));
}

// The lamp over the room that says when it draws breath: a big round eyelid of a lamp, green slime light when it comes, plain when it goes.
export const breath = (ctx, t) => {
  const { L, shape: K } = ctx;
  const id = t.partId;
  const S = spray(ctx);
  lampHousing(ctx, t);
  const bulb = ctx.moving(id, [
    lathe(
      K,
      'amber',
      [
        [0, -0.3],
        [0.5, -0.24],
        [0.9, -0.05],
        [1.15, 0.25],
        [1.2, 0.5],
        [0, 0.5],
      ],
      40,
    ),
  ]);
  bulb.position.set(t.at.x, 73, t.at.z);
  const l = ctx.light(id, '#ffb14a', 0, [t.at.x, 71.5, t.at.z], 34);
  let bub = 0;
  return {
    tick(dt, time) {
      const p = L.breath.p;
      bulb.scale.set(1, 0.4 + 1.6 * p, 1);
      l.power = 40 * p * (0.7 + 0.3 * sin(time * 16));
      if (p > 0 && L.breath.up && (bub -= dt) < 0) {
        bub = 0.09;
        const a = Math.random() * 2 * PI;
        const r = 4 + Math.random() * 15;
        const x = t.at.x + abs(r * sin(a)) + 1;
        const z = t.at.z + r * cos(a);
        if (t.east.inside(x, z)) S(x, t.east.y, z, 5, { vy: 3.4, spread: 1.1, size: 0.16, life: 0.8 });
      }
    },
  };
};
