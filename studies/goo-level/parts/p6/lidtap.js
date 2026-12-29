// The tap over the second sponge: a bent pipe that stands right behind it.

import { lathe, spray, tube } from '../../view/shapes/melted.js';

const { PI, cos, sin, max, hypot, atan2 } = Math;

function tapPost(ctx, t, a0, fy) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const X = 0;
  const R = 8.35;
  const px = X + R * sin(a0);
  const Z = -130;
  const pz = Z + R * cos(a0);
  const id = t.partId;
  b.turned(
    [
      [0, 0],
      [0.5, 0, 0.6],
      [0.5, 0.14, 1],
      [0.34, 0.26, 0.7],
      [0.24, 0.4],
    ],
    28,
    { at: K.at(px, fy, pz) },
  );
  ctx.still(id, [b.take('violet')]);
}

function bentPipe(ctx, t, a0, fy) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const X = 0;
  const R = 8.35;
  const px = X + R * sin(a0);
  const Z = -130;
  const pz = Z + R * cos(a0);
  const { y, x, z } = t.at;
  const l = hypot(x - px, z - pz);
  const ux = (x - px) / l;
  const uz = (z - pz) / l;
  const id = t.partId;
  b.hose(
    [
      [px, fy, pz],
      [px, fy + 2.6, pz],
      [px, y + 0.5, pz],
      [px + ux * 0.5, y + 1.05, pz + uz * 0.5],
      [x - ux * 0.5, y + 1.1, z - uz * 0.5],
      [x, y + 0.7, z],
      [x, y, z],
    ],
    0.24,
    18,
    { steps: 36 },
  );
  b.turned(
    [
      [0.24, -0.12],
      [0.4, -0.1, 1],
      [0.4, 0.1, 1],
      [0.24, 0.12],
    ],
    26,
    { at: K.at(px, fy + 2.4, pz) },
  );
  b.turned(
    [
      [0.18, 0],
      [0.4, -0.02, 1],
      [0.42, 0.16, 1],
      [0.3, 0.3],
      [0.2, 0.34],
    ],
    28,
    { at: K.at(x, y - 0.06, z) },
  );
  const pipe = ctx.moving(id, [
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0.41, 0.02],
        [0.44, 0.04, 1],
        [0.44, 0.1, 1],
        [0.41, 0.12],
      ],
      28,
      K.at(x, y - 0.04, z),
    ),
  ]);
  return pipe;
}

function clamps(ctx, t, run, a0, a1) {
  const id = t.partId;
  const { shape: K } = ctx;
  const b = new K.Board();
  for (const i of [2, 4, 6])
    b.turned(
      [
        [0.16, -0.08],
        [0.23, -0.06, 1],
        [0.23, 0.06, 1],
        [0.16, 0.08],
      ],
      20,
      { at: K.at(...run[i], 0, a0 + ((a1 - a0) * i) / 8 + PI / 2, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
    );
  ctx.still(id, [b.take('brass')]);
}

function dropOf(ctx, t) {
  const id = t.partId;
  const { shape: K } = ctx;
  const drop = ctx.moving(id, [
    lathe(
      K,
      'slime',
      Array.from({ length: 9 }, (_, i) => {
        const a = -PI / 2 + (i / 8) * PI;
        return [max(0, 0.15 * cos(a)), 0.15 * sin(a) + (i > 5 ? 0.05 * (i - 5) : 0)];
      }),
      12,
    ),
  ]);
  return drop;
}

// The tap over the second sponge: a bent pipe that stands right behind it, fed through a glass pipe along the floor from the yellow wheel. Hammer the dry sponge and it rattles and lets one drop go.
export const lidtap = (ctx, t) => {
  const { shape: K, L } = ctx;
  const id = t.partId;
  const S = spray(ctx);
  const { x, y, z } = t.at;
  const [fx, fy, fz] = t.foot;
  const X = 0;
  const Z = -130;
  const a0 = atan2(x - X, z - Z);
  const a1 = atan2(fx - X, fz - Z);
  const R = 8.35;
  tapPost(ctx, t, a0, fy);
  const pipe = bentPipe(ctx, t, a0, fy);
  const run = Array.from({ length: 9 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / 8;
    return [X + R * sin(a), fy + 0.16, Z + R * cos(a)];
  });
  ctx.still(id, [tube(K, 'clear', run, 0.17, 12)]);
  clamps(ctx, t, run, a0, a1);
  const juice = ctx.moving(id, [tube(K, 'slime', run, 0.12, 8)]);
  const s = ctx.slime.stream(id, { from: [x, y, z], to: [x, t.onto.solid.top, z], r: 0.17, on: false });
  const drop = dropOf(ctx, t);
  let k = 0;
  return {
    tick(dt, time) {
      const top = t.onto.solid.top;
      s.on = t.on;
      s.at(x, top + 0.05, z);
      juice.visible = t.on;
      const r = t.rattle;
      const f = r > 0 ? 1 - r : 1;
      pipe.position.set(0.05 * r * sin(time * 47), 0, 0.05 * r * sin(time * 39));
      drop.visible = r > 0 && !L.flags.drained;
      const fall = max(0, f - 0.12) * 0.72;
      const yy = y - 0.1 - 18 * fall * fall;
      drop.position.set(x, max(top, yy), z);
      if (yy <= top && !k && r > 0) {
        k = 1;
        S(x, top + 0.1, z, 5, { vy: 2, spread: 1.4, size: 0.08, life: 0.5 });
      }
      if (r <= 0 || yy > top) k = 0;
      if (yy <= top) drop.visible = false;
    },
  };
};
