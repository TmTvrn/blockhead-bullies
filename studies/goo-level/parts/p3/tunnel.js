// The low tunnel of the return belt, with rubber flaps at both mouths.

import { stripes } from '../../view/shapes/fittings.js';
import { many, pose } from '../../view/shapes/instanced.js';

const { PI, sin } = Math;

function tunnelFrame(ctx, t) {
  const K = ctx.shape;
  const board = new K.Board();
  const { x, y, z } = t.at;
  const id = t.partId;
  const arch = [
    [-2.95, -1.8],
    [-2.95, 4.6],
    [-2.4, 5.1],
    [2.4, 5.1],
    [2.95, 4.6],
    [2.95, -1.8],
    [2.35, -1.8],
    [2.35, 1.05],
    [2, 1.62],
    [-2, 1.62],
    [-2.35, 1.05],
    [-2.35, -1.8],
  ].reverse();
  board.plate(arch, -1.2, 1.2, { bevel: 0.09, at: K.at(x, y, z, 0, PI / 2, 0) });
  ctx.still(id, [board.take('violet')]);
  for (const s of [-1, 1]) {
    ctx.still(id, stripes(K, 4.3, 0.36, K.at(x + s * 1.24, y + 1.98, z, 0, (s * PI) / 2, 0)));
    ctx.set(id, 'lever-hatch', { at: [x + s * 1.24, y + 2.5, z - 1], yaw: (s * PI) / 2, size: 1.15 });
    ctx.set(id, 'gauge', { at: [x + s * 1.24, y + 2.6, z + 1], yaw: (s * PI) / 2, size: 1.25 });
  }
}

// Rubber flaps at both mouths.
function flaps(ctx, t) {
  const id = t.partId;
  const K = ctx.shape;
  const board = new K.Board();
  const flap = many(
    ctx,
    id,
    (() => {
      board.box(0, -0.62, 0, 0.05, 1.24, 0.5, { bevel: 0.02 });
      return [board.take('black')];
    })(),
    16,
  );
  return flap;
}

export const tunnel = (ctx, t) => {
  const { x, y, z } = t.at;
  tunnelFrame(ctx, t);
  const flap = flaps(ctx, t);
  return {
    tick(dt, time) {
      for (let i = 0; i < 16; i++) {
        const s = i < 8 ? -1 : 1;
        const q = i % 8;
        flap.put(i, pose(x + s * 1.02, y + 1.6, z + (q - 3.5) * 0.53, 0, 0, -0.75 + 0.16 * sin(time * 7 + i * 1.9)));
      }
      flap.done();
    },
  };
};
