// The log pile: three drums between two stepped cheeks, their gears mesh.

import { gearParts, gearShadow, lampAt } from '../../view/shapes/fittings.js';
import { TAU, pose, share } from '../../view/shapes/instanced.js';
import { LEN, R, roll } from './roller.js';

const { PI } = Math;

// a drum: its radius, and how high its middle is over the belt
const R1 = Math.sqrt(1.25 ** 2 + 1.45 ** 2) / 2;

// The stepped cheeks, built once with the lowest drum.
function pileFrame(ctx, t) {
  const K = ctx.shape;
  const { y, x, z } = t.at;
  const id = t.partId;
  const half = t.wide / 2;
  if (t.i === 0) {
    const board = new K.Board();
    const dz = 1.25;
    const dy = 1.45;
    const y0 = y - 1.45;
    for (const s of [-1, 1]) {
      const e = x + s * (half + 0.3);
      const step = [
        [-0.75, 0],
        [dz * 2 + 1.5, 0],
        [dz * 2 + 1.5, dy * 2 + 1.25],
        [dz * 2 - 0.45, dy * 2 + 1.25],
        [dz * 2 - 0.75, dy + 1.2],
        [dz - 0.45, dy + 1.2],
        [dz - 0.75, 1.2],
        [-0.45, 1.2],
      ];
      board.plate(step.reverse(), -0.14, 0.14, {
        bevel: 0.05,
        at: K.at(e, y0, z, 0, -PI / 2, 0),
      });
      board.box(e, y0 + 0.12, z + dz, 0.5, 0.24, 4.3, { bevel: 0.05 });
    }
    ctx.still(id, [board.take('violet')]);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        board.turned(
          [
            [0, 0],
            [0.26, 0],
            [0.26, 0.28, 1],
            [0.2, 0.34, 0.7],
            [0, 0.34],
          ],
          24,
          { at: K.at(x + s * (half + 0.42), y0 + 1.45 - R + dy * i, z + dz * i, 0, 0, (-s * PI) / 2) },
        );
    ctx.still(id, [board.take('steel')]);
    for (const s of [-1, 1]) lampAt(ctx, id, x + s * (half + 0.3), y0 + dy * 2 + 1.34, z + dz * 2.6);
    ctx.light(id, '#ffa040', 22, [x, y0 + 5.6, z + 1], 11);
  }
}

export const log = (ctx, t) => {
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const D = roll(ctx, id);
  const d = D.take();
  const W = share(ctx, id, 'wheel', gearParts(18, R1, 0.2, 'violet'), 6, {
    shadow: gearShadow(18, R1, 0.2)(ctx.shape),
  });
  const w = W.take(2);
  const cy = y - R;
  pileFrame(ctx, t);
  // Phases so that tooth meets gap up the pile, for one direction of turning after the other.
  const N = 18;
  const up = Math.atan2(1.45, 1.25);
  const phase = [0, 0.5, 0][t.i] * (TAU / N);
  return {
    tick(dt, time) {
      const a = (t.v * time) / R;
      D.m.put(d, pose(x, cy, z, 0, PI / 2, a, 1, 1, t.wide / LEN - 0.02, 'YXZ'));
      for (const s of [-1, 1])
        W.m.put(w + (s > 0 ? 1 : 0), pose(x + s * (half + 0.66), cy, z, 0, PI / 2, a + up + phase, 1, 1, 1, 'YXZ'));
    },
  };
};
