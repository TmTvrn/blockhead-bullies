// The valve of the lift: a wall behind the shaft, on it a housing turned to whoever arrives, and a glass pipe from there up to the tap over the sponge.
// Slap it and green runs up the pipe: one sees where it goes.

import { handwheel, lampAt } from '../../view/shapes/fittings.js';
import { brass } from '../../view/shapes/melted.js';

const { cos, sin, PI, min, max, floor } = Math;

function valveBody(ctx, t) {
  const K = ctx.shape;
  const { x, y, z } = t.at;
  const b = new K.Board();
  const c = 77.6;
  const q = -87.56;
  const id = t.partId;
  const face = K.at(x, y, z, 0, t.yaw, 0);
  b.box(c + 0.7, y - 2.3, q, 4.2, 8, 0.5, { bevel: 0.1 });
  b.box(c + 2.6, y - 2.2, q + 0.1, 0.5, 8.3, 0.7, { bevel: 0.1 });
  b.box(c + 0.7, y + 1.72, q + 0.1, 4.5, 0.42, 0.8, { bevel: 0.1 });
  b.turned(
    [
      [0, -1.5],
      [0.92, -1.5],
      [0.92, -0.45, 0.7],
      [1.12, -0.36, 1],
      [1.12, -0.16, 1],
      [1, -0.08, 0.7],
      [0, -0.08],
    ],
    44,
    { at: face.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
  );
  ctx.still(id, [b.take('violet')]);
  b.turned(
    [
      [0, -0.1],
      [0.94, -0.1],
      [0.94, -0.05, 0.6],
      [0, -0.05],
    ],
    40,
    { at: face.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
  );
  ctx.still(id, [b.take('cream')]);
  b.turned(
    [
      [0, -0.1],
      [0.16, -0.1],
      [0.16, 0.3, 1],
      [0, 0.3],
    ],
    18,
    { at: face.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
  );
  for (const s of [-0.45, 1])
    for (const u of [1, -0.2, -1.4, -2.6])
      b.turned(
        [
          [0, 0],
          [0.1, 0],
          [0.1, 0.05, 1],
          [0.05, 0.09, 0.7],
          [0, 0.09],
        ],
        12,
        { at: K.at(c + s * 2.6, y + u, q + 0.45, PI / 2, 0, 0) },
      );
  ctx.still(id, [b.take('steel')]);
  lampAt(ctx, id, c + 2.6, y + 2, q + 0.1);
  lampAt(ctx, id, c - 1.2, y + 1.93, q + 0.1);
  const g = ctx.moving(id, handwheel(K));
  g.position.set(x + sin(t.yaw) * 0.2, y, z + cos(t.yaw) * 0.2);
  g.rotation.set(PI / 2, 0, 0, 'YXZ');
  g.scale.setScalar(0.74);
  return g;
}

// The glass pipe, and in it the slime that will run up.
function pipe(ctx, t) {
  const c = 77.6;
  const { y } = t.at;
  const q = -87.56;
  const K = ctx.shape;
  const b = new K.Board();
  const id = t.partId;
  const T0 = t.tap.at;
  const way = [
    [c + 2.1, y + 1.9, q + 0.1],
    [c + 2.2, y + 2.6, q + 0.15],
    [c + 4, y + 3.1, q + 0.7],
    [c + 6.2, y + 3.7, q + 1.4],
    [c + 6.5, y + 5, q + 1.5],
    [c + 6.5, y + 13.6, q + 1.5],
    [c + 6.2, y + 15.1, q + 2],
    [T0.x + 0.3, T0.y + 1.1, T0.z - 0.2],
    [T0.x, T0.y + 0.4, T0.z],
  ];
  b.hose(way, 0.24, 16, { steps: 44 });
  ctx.still(id, [b.take('clear')]);
  b.hose(way, 0.17, 10, { steps: 44 });
  const juice = ctx.moving(id, [b.take('slime')]);
  const jm = juice.children[0];
  jm.castShadow = false;
  // Its own middle: view/engine/kit.js measures from there.
  jm.geometry.translate(-c - 4, -y - 8, -q);
  juice.position.set(c + 4, y + 8, q);
  const all = jm.geometry.index.count;
  jm.geometry.setDrawRange(0, 0);
  for (const [px, py, pz] of [way[0], way[4], way[5]])
    b.turned(
      [
        [0.24, -0.16],
        [0.36, -0.14, 1],
        [0.36, 0.14, 1],
        [0.24, 0.16],
      ],
      22,
      { at: K.at(px, py, pz) },
    );
  ctx.still(id, [b.take('brass')]);
  return { all, jm };
}

// Slap it and green runs up the pipe: one sees where it goes.
export const valve = (ctx, t) => {
  brass(ctx);
  const id = t.partId;
  const { x, y, z } = t.at;
  const g = valveBody(ctx, t);
  const { all, jm } = pipe(ctx, t);
  const l = ctx.light(id, '#ff9a3c', 16, [x - 0.9, y + 1.3, z + 1.4], 7);
  let up = 0;
  let down = 1;
  return {
    tick(dt, time) {
      g.rotation.y = t.yaw;
      g.rotation.z = -(t.a ?? 0) - (t.tap.on || ctx.calm ? 0 : 0.12 * max(0, sin(time * 2.2)) * sin(time * 17));
      const on = t.tap.on;
      if (on) {
        up = min(1, up + dt * 2.6);
        down = 0;
      } else if ((down = min(1, down + dt * 1.6)) >= 1) up = 0;
      const n = all / 3;
      jm.visible = up > 0;
      const from = floor((down * n) / 20) * 60;
      const to = floor((up * n) / 20) * 60;
      jm.geometry.setDrawRange(from, max(0, to - from));
      l.on = on ? 0.4 : 0.8 + 0.2 * sin(time * 3);
    },
  };
};
