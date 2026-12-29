// A lock in the wall that his spray has to hit: a cup, an amber wheel, as many bars as its number, and a lamp for hot and for done.

import { TAU, lathe } from '../../view/shapes/rooms.js';

const { PI, sin, cos, min } = Math;

// A dark cup in a ring of nuts, it looks into the room. On top as many bars as its number.
function mount(ctx, t, m) {
  const K = ctx.shape;
  const id = t.partId;
  const l = t.lock;
  const foot = lathe(
    K,
    'violet',
    [
      [1.0, 0],
      [1.0, 0.16, 1],
      [0.84, 0.3, 1],
      [0.74, 0.3, 0.6],
      [0.7, 0.12],
    ],
    48,
    K.at(0, 0, -0.4, PI / 2, 0, 0),
  );
  const cup = lathe(
    K,
    'dark',
    [
      [0.72, 0],
      [0.3, 0.05],
      [0, 0.06],
    ],
    32,
    K.at(0, 0, -0.32, PI / 2, 0, 0),
  );
  ctx.still(id, [foot, cup], m);
  const nuts = [];
  for (let i = 0; i < 6; i++)
    K.screw(nuts, sin((i * TAU) / 6 + 0.5) * 0.92, cos((i * TAU) / 6 + 0.5) * 0.92, -0.16, 0.09, PI / 2, 0, 0);
  ctx.still(id, nuts, m);
  const n = new K.Board();
  for (let i = 0; i <= l.i; i++) n.box((i - l.i / 2) * 0.42, 1.42, -0.3, 0.24, 0.5, 0.14, { bevel: 0.05 });
  ctx.still(id, [n.take('amber')], m);
}

// The amber wheel that turns while it takes the spray.
function star(ctx, t) {
  const K = ctx.shape;
  const id = t.partId;
  const b = new K.Board();
  const outline = Array.from({ length: 16 }, (_, i) => {
    const a = -(i / 16) * TAU;
    const r = i % 2 ? 0.34 : 0.52;
    return [sin(a) * r, cos(a) * r];
  });
  b.plate(outline, -0.1, 0.12, { bevel: 0.04 });
  return ctx.moving(id, [b.take('amber')]);
}

export const lock = (ctx, t) => {
  const K = ctx.shape;
  const l = t.lock;
  const id = t.partId;
  const m = K.at(l.x, l.y, l.z, 0, l.yaw, 0); // looks to +z, towards the room
  mount(ctx, t, m);
  const wheel = star(ctx, t);
  const hot = ctx.moving(id, [
    lathe(
      K,
      'lamp',
      [
        [0.24, 0.1],
        [0.24, 0.17],
        [0.12, 0.22],
        [0, 0.23],
      ],
      28,
      K.at(0, 0, 0, PI / 2, 0, 0),
    ),
  ]);
  const ok = ctx.moving(id, [
    lathe(
      K,
      'slime',
      [
        [0.24, 0.1],
        [0.24, 0.17],
        [0.12, 0.22],
        [0, 0.23],
      ],
      28,
      K.at(0, 0, 0, PI / 2, 0, 0),
    ),
  ]);
  for (const g of [wheel, hot, ok]) {
    g.position.set(l.x, l.y, l.z);
    g.rotation.y = l.yaw;
  }
  let open = 0;
  const next = () => t.boss.awake && !t.boss.over && t.boss.stage === l.i;
  return {
    tick(dt, time) {
      open += ((l.done ? 1 : 0) - open) * min(1, dt * 7);
      wheel.rotation.z = open * 2.4 + l.heat * time * 9 + l.knock * 0.2 * sin(time * 50);
      wheel.position.y = l.y - open * 0.1;
      const s = next() ? 1 + 0.18 * sin(time * 7) + l.heat * 0.7 : 0.7;
      hot.visible = !l.done;
      hot.scale.setScalar(s);
      ok.visible = l.done;
    },
  };
};
