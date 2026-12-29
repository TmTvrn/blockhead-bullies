// The room half way: walls and a shutter. The lever of the grate lifts it, too.

import { lampAt, stripes } from '../../view/shapes/fittings.js';

const { sin, PI } = Math;

export const liftdoor = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const b = new K.Board();
  const fz = t.solid.z;
  b.box(x, y + 1.6, z + 1.98, 5.2, 4.1, 0.24, { bevel: 0.05 });
  b.box(x + 2.55, y + 1.6, z + 0.1, 0.24, 4.1, 3.9, { bevel: 0.05 });
  b.box(x, y + 3.5, z + 0.1, 5.3, 0.4, 4.1, { bevel: 0.08 });
  for (const s of [-1, 1]) b.box(x + s * 2.42, y + 1.6, fz + 0.1, 0.36, 4.2, 0.5, { bevel: 0.06 });
  b.box(x, y + 3.3, fz, 5.2, 0.5, 0.6, { bevel: 0.07 });
  ctx.still(id, [b.take('violet')]);
  ctx.still(id, stripes(K, 4.3, 0.3, K.at(x, y + 3.3, fz - 0.33, 0, PI, 0)));
  const slats = [];
  for (let i = 0; i < 8; i++) b.box(0, 0.22 + i * 0.385, 0, 4.36, 0.34, 0.16, { bevel: 0.05 });
  slats.push(b.take('cream'));
  b.box(0, 0.07, 0, 4.44, 0.16, 0.26, { bevel: 0.05 });
  for (const s of [-1, 1]) b.box(s * 2.16, 1.55, 0, 0.12, 3.05, 0.24, { bevel: 0.04 });
  slats.push(b.take('violet'));
  const door = ctx.moving(id, slats);
  const l = ctx.light(id, '#ffb45a', 20, [x - 0.4, y + 2.6, z], 8);
  for (const s of [-1, 1]) lampAt(ctx, id, x + s * 1.5, y + 3.78, z + 0.4);
  return {
    tick(dt, time) {
      door.position.set(x, t.solid.top - 3.1, fz);
      l.on = 0.75 + 0.1 * sin(time * 2.1);
    },
  };
};
