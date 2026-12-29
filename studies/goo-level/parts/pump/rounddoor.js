// The round door: a heavy lid with six arms and a wheel in a ring of bolts, a lamp on each side.

import { TAU, disc, lathe } from '../../view/shapes/rooms.js';

const { PI, sin, cos, max } = Math;

// A thick violet ring with bolts, a black rubber lip.
function frameOf(ctx, side) {
  const id = 'pumpout';
  const K = ctx.shape;
  const ring = (r0, r1, w, kind) =>
    lathe(
      K,
      kind,
      [
        [r0, 0],
        [r1, 0, 0.3],
        [r1, w * 0.7, 1],
        [r1 - 0.08, w, 1],
        [r0 + 0.08, w, 1],
        [r0, w * 0.7, 0.6],
      ],
      64,
      K.at(0, 0, 0, PI / 2, 0, 0),
    );
  ctx.still(id, [ring(1.86, 2.5, 0.5, 'violet'), ring(1.74, 1.9, 0.62, 'black')], side);
  const nuts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    K.screw(nuts, sin(a) * 2.2, cos(a) * 2.2, 0.5, 0.12, PI / 2, 0, 0);
  }
  ctx.still(id, nuts, side);
}

// The door itself: a round lid with six arms and a wheel, hung on the north side.
function lidParts(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  const lid = [];
  b.plate(disc(1.82, 56), -0.16, 0.12, { bevel: 0.05 });
  lid.push(b.take('violet'));
  b.plate(disc(1.2, 40), 0.1, 0.2, { bevel: 0.05 });
  lid.push(b.take('lilac'));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    b.box(0, 1.35, 0.2, 0.2, 0.75, 0.12, { bevel: 0.04, at: K.at(0, 0, 0, 0, 0, a) });
  }
  lid.push(b.take('steel'));
  lid.push(
    lathe(
      K,
      'amber',
      [
        [0.42, 0],
        [0.56, 0.06, 1],
        [0.6, 0.12, 1],
        [0.56, 0.18, 1],
        [0.42, 0.2, 0.6],
        [0.36, 0.12],
      ],
      40,
      K.at(0, 0, 0.3, PI / 2, 0, 0),
    ),
  );
  b.box(0, 0, 0.34, 0.9, 0.1, 0.08, { bevel: 0.03 });
  b.box(0, 0, 0.34, 0.1, 0.9, 0.08, { bevel: 0.03 });
  lid.push(b.take('steel'));
  for (const p of lid) p.geometry.translate(1.95, 0, 0);
  return lid;
}

function eyeLamp(ctx, t) {
  const id = 'pumpout';
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const eye = [-1, 1].map((s) => {
    const m = ctx.moving(id, [
      lathe(
        K,
        'lamp',
        [
          [0.2, 0],
          [0.19, 0.14, 0.4],
          [0.1, 0.24],
          [0, 0.26],
        ],
        24,
        K.at(0, 0, 0, 0, 0, PI / 2),
      ),
    ]);
    m.position.set(x - 0.6, y + 3.9, z + s * 2.2);
    return m;
  });
  return eye;
}

export const rounddoor = (ctx, t) => {
  const K = ctx.shape;
  const id = 'pumpout';
  const { x, y, z } = t.at;
  const side = K.at(x - 0.25, y + 1.75, z, 0, -PI / 2, 0);
  frameOf(ctx, side);
  const lid = lidParts(ctx);
  const door = ctx.moving(id, lid);
  door.position.set(x - 0.35, y + 1.75, z - 1.95);
  door.rotation.y = -PI / 2;
  const lamp = ctx.light(id, '#ffb24a', 0, [x - 1.6, y + 3.6, z], 9);
  const eye = eyeLamp(ctx, t);
  return {
    tick(_, time) {
      const o = t.open;
      door.rotation.y = -PI / 2 - o * 1.95;
      const blink = t.want ? 1 : 0.25 + 0.75 * max(0, sin(time * 2.4));
      lamp.power = 10 + 26 * o;
      for (const m of eye) m.scale.setScalar(0.85 + 0.15 * blink);
    },
  };
};
