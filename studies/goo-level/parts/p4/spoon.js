// The thrower's spare spoon: a cradle on the deck, a long red arm, and a bowl one can sit in. Its lamps are dark until he is beaten.
import * as T from 'three';
import { lampAt } from '../../view/shapes/fittings.js';

const { max, sin, PI, atan2, exp } = Math;

// The frame stands in front of the bowl, on the side he flies to.
function cradle(ctx, t, m) {
  const K = ctx.shape;
  const b = new K.Board();
  const long = 3.3;
  const id = t.partId;
  for (const s of [-1, 1]) {
    b.box(s * 0.75, 0.14, long * 0.62, 0.3, 0.28, long * 1.1, { bevel: 0.07 });
    b.plate(
      [
        [-0.7, 0.2],
        [0.7, 0.2],
        [0.24, 1.5],
        [-0.24, 1.5],
      ],
      -0.12,
      0.12,
      { bevel: 0.04, at: K.at(s * 0.75, 0, long, 0, PI / 2, 0) },
    );
  }
  b.box(0, 0.14, long + 0.5, 1.8, 0.28, 0.3, { bevel: 0.07 });
  ctx.still(id, [b.take('violet')], m);
  b.turned(
    [
      [0, -1.05],
      [0.14, -1.05, 1],
      [0.14, 1.05, 1],
      [0, 1.05],
    ],
    18,
    { at: K.at(0, 1.3, long, 0, 0, PI / 2) },
  );
  ctx.still(id, [b.take('steel')], m);
}

function makeArm(ctx, t) {
  const K = ctx.shape;
  const b = new K.Board();
  const long = 3.3;
  const id = t.partId;
  const arm = [];
  b.hose(
    [
      [0, 0, 0],
      [0, 0.1, -long * 0.5],
      [0, -0.55, -long + 0.9],
    ],
    0.17,
    12,
    { steps: 12 },
  );
  b.box(0, 0.02, 0.55, 0.5, 0.5, 1, { bevel: 0.1 });
  arm.push(b.take('steel'));
  b.turned(
    [
      [0, -1.13],
      [0.5, -1.12],
      [0.95, -1.0],
      [1.16, -0.82, 0.6],
      [1.22, -0.74, 1],
      [1.16, -0.7, 1],
      [1.02, -0.8],
      [0.8, -0.95],
      [0, -0.98],
    ],
    36,
    { at: K.at(0, 0, -long) },
  );
  arm.push(b.take('violet'));
  b.turned(
    [
      [1.1, -0.735],
      [1.13, -0.69, 1],
      [1.2, -0.69, 1],
      [1.22, -0.735],
    ],
    36,
    { at: K.at(0, 0, -long) },
  );
  arm.push(b.take('amber'));
  const g = ctx.moving(id, arm);
  return g;
}

export const spoon = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const yaw = atan2(t.to[0] - x, t.to[2] - z);
  const m = K.at(x, y, z, 0, yaw, 0);
  const long = 3.3;
  cradle(ctx, t, m);
  const g = makeArm(ctx, t);
  const o = K.at(0, 1.3, long).premultiply(m);
  g.position.setFromMatrixPosition(o);
  g.rotation.order = 'YXZ';
  const lamps = [-1, 1].map((s) => {
    const v = new T.Vector3(s * 0.75, 1.52, long).applyMatrix4(m);
    return lampAt(ctx, id, v.x, v.y, v.z);
  });
  const l = ctx.light(id, '#ffb45a', 0, [x, y + 2, z], 9);
  return {
    tick(dt, time) {
      const s = t.shot;
      const live = t.live && !ctx.L.flags.drained;
      const fling =
        s < 0.1 ? s / 0.1 : s < 0.5 ? 1 + 0.1 * sin(s * 40) * exp(-(s - 0.1) * 8) : max(0, 1 - (s - 0.5) / 1.1);
      g.rotation.set(1.75 * fling - 0.09 * t.load, yaw, 0);
      for (const q of lamps) q.set(live && (time * 2.4) % 1 < 0.62);
      l.power = live ? 18 : 0;
    },
  };
};
