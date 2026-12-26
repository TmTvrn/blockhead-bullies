// Pictures of the two hidden rooms: grate, bubble and loose sponges of the drain; door, shields, locks, press, spray, cage and hatch of the pump
// room; Cobra's puddles, Guzzler's burps and his suction. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
//   acidSign(ctx, partId, matrix, size)     THE sign for acid, the same on machine, channel and tank: a fat drop over a wave, on a round amber plate, looking to +z
//   inner(ctx, id)                          a room nobody sees from outside: { show(on) } hides everything of that part, however near he is

import { TAU, disc, lathe } from '../../view/shapes/rooms.js';

const { PI, sin, cos, max } = Math;

// ---------------------------------------------------------------- the pump room
export const rounddoor = (ctx, t) => {
  const K = ctx.shape,
    id = 'pumpout',
    { x, y, z } = t.at,
    side = K.at(x - 0.25, y + 1.75, z, 0, -PI / 2, 0),
    b = new K.Board();
  // frame: a thick violet ring with bolts, a black rubber lip, lamps left and right of it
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
  // the door itself: a round lid with six arms and a wheel, hung on the north side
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
  const door = ctx.moving(id, lid),
    hinge = K.at(0, 0, 0);
  void hinge;
  door.position.set(x - 0.35, y + 1.75, z - 1.95);
  door.rotation.y = -PI / 2;
  const lamp = ctx.light(id, '#ffb24a', 0, [x - 1.6, y + 3.6, z], 9),
    eye = [-1, 1].map((s) => {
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

export const hatch = (ctx, t) => {
  const K = ctx.shape,
    b = new K.Board(),
    id = 'pumpout',
    { x, y, z } = t.at,
    out = [];
  b.box(0, 1.6, 0, 0.3, 3.2, 3.6, { bevel: 0.07 });
  out.push(b.take('violet'));
  b.box(-0.16, 1.6, 0, 0.1, 2.4, 2.8, { bevel: 0.04 });
  out.push(b.take('lilac'));
  for (const s of [-1, 1]) b.box(-0.24, 0.8 + (s > 0 ? 1.6 : 0), 0, 0.1, 0.16, 3.2, { bevel: 0.03 });
  out.push(b.take('steel'));
  const g = ctx.moving(id, out);
  const c = new K.Board();
  for (const s of [-1, 1]) c.box(x - 0.15, y + 1.7, z + s * 2.05, 0.7, 3.9, 0.4, { bevel: 0.08 });
  c.box(x - 0.15, y + 3.65, z, 0.8, 0.5, 4.5, { bevel: 0.1 });
  ctx.still(id, [c.take('violet')]);
  return {
    tick() {
      const u = t.open * t.open * (3 - 2 * t.open);
      g.position.set(x - 0.15, y + 3.15 * u, z);
    },
  };
};

export const cage = (ctx, t) => {
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    b = new K.Board(),
    m = K.at(x, y, z);
  b.box(0, 0.06, 0, 1.7, 0.12, 1.6, { bevel: 0.04 });
  b.box(0, 1.9, 0, 1.7, 0.14, 1.6, { bevel: 0.05 });
  ctx.still(id, [b.take('violet')], m);
  for (const [a, c, n, dx, dz] of [
    [-0.78, -0.72, 6, 0.31, 0],
    [-0.78, -0.72, 5, 0, 0.36],
    [-0.78, 0.72, 6, 0.31, 0],
  ])
    for (let i = 0; i < n; i++)
      b.turned(
        [
          [0.045, 0.1],
          [0.045, 1.86],
        ],
        10,
        { at: K.at(a + i * dx, 0, c + i * dz) },
      );
  ctx.still(id, [b.take('steel')], m);
  // no lock: the door leans open a hand's breadth all the time
  for (let i = 0; i < 5; i++)
    b.turned(
      [
        [0.045, -0.86],
        [0.045, 0.86],
      ],
      10,
      { at: K.at(0, 0, 0.1 + i * 0.32) },
    );
  for (const s of [-1, 1]) b.box(0, s * 0.84, 0.74, 0.09, 0.09, 1.46, { bevel: 0.02 });
  const door = ctx.moving(id, [b.take('steel')]);
  door.position.set(x + 0.8, y + 0.98, z - 0.72);
  return {
    tick(_, time) {
      door.rotation.y = 0.16 + 0.02 * sin(time * 1.3) + t.open * 1.5;
    },
  };
};
