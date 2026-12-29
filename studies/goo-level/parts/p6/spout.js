// The jet from below that a cork dances on.

import { ringBolts } from '../../view/shapes/lids.js';
import { face, spray } from '../../view/shapes/melted.js';

const { PI, sin, cos, max, atan2 } = Math;

function spoutFoot(ctx, t) {
  const { x, z } = t.at;
  const { shape: K } = ctx;
  const b = new K.Board();
  const id = t.partId;
  const f = t.foot;
  const a = atan2(x, z + 130);
  b.turned(
    [
      [0.5, -0.9],
      [0.8, -0.9],
      [0.8, -0.5],
      [1.05, -0.42, 1],
      [1.05, -0.1, 1],
      [0.9, 0, 0.8],
      [0.62, 0.02, 0.8],
      [0.58, -0.6],
    ],
    36,
    {},
  );
  b.hose(
    [
      [0, -0.8, 0],
      [0, -1.7, 0],
      [-sin(a) * 0.6, -2.5, -cos(a) * 0.6],
      [-sin(a) * 1.6, -2.8, -cos(a) * 1.6],
      [-sin(a) * 3.2, -2.8, -cos(a) * 3.2],
    ],
    0.62,
    24,
    { steps: 24 },
  );
  ctx.still(id, [b.take('violet'), ...ringBolts(K, 0.93, -0.02, 8, 0.07)], K.at(x, f, z));
}

function column(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const col = ctx.moving(id, [
    face(
      K.skin(
        'slime',
        'spout',
        (u, v) => {
          const g = u * 2 * PI;
          const w = 0.5 + 0.05 * cos(4 * g + v * 9) + 0.04 * cos(7 * g - v * 14);
          return [w * sin(g), v, w * cos(g)];
        },
        30,
        20,
        true,
      ),
      10 * 31 + 7,
      [1, 0, 0],
    ),
  ]);
  return col;
}

function capOf(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const cap = ctx.moving(id, [
    face(
      K.skin(
        'slime',
        'cap',
        (u, v) => {
          const g = u * 2 * PI;
          const l = 1 + 0.16 * cos(5 * g) + 0.1 * cos(8 * g + 1);
          const r = v < 0.55 ? 0.42 + (v / 0.55) ** 2 * 0.95 * l : 0.42 + 0.95 * l + 0.12 * sin((v - 0.55) * 7);
          const y = v < 0.55 ? 0.8 * (v / 0.55) : 0.8 - (v - 0.55) * 1.6;
          return [r * sin(g), y - 0.8, r * cos(g)];
        },
        44,
        16,
        true,
      ),
      3 * 45 + 11,
      [1, 0, 0],
    ),
  ]);
  return cap;
}

export const spout = (ctx, t) => {
  const { x, z } = t.at;
  const f = t.foot;
  const S = spray(ctx);
  spoutFoot(ctx, t);
  const col = column(ctx, t);
  const cap = capOf(ctx, t);
  col.position.set(x, f - 0.3, z);
  let n = 0;
  return {
    tick(dt, time) {
      const top = t.solid.top - 0.95;
      const go = !ctx.L.flags.drained;
      col.visible = cap.visible = go;
      col.scale.set(1, max(0.1, top - f + 0.3 - 0.5), 1);
      col.rotation.y = time * 1.4;
      cap.position.set(x, top, z);
      cap.rotation.y = -time * 0.8;
      if (go && (n -= dt) < 0) {
        n = 0.07;
        const q = Math.random() * 2 * PI;
        S(x + sin(q), top - 0.1, z + cos(q), 2, {
          vx: 2.4 * sin(q),
          vz: 2.4 * cos(q),
          vy: 0.5,
          spread: 0.6,
          size: 0.12,
          life: 0.7,
        });
      }
    },
  };
};
