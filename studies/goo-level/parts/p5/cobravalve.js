// Cobra's valve. The wheel lies under him; beaten, it hops onto the spindle, spins, and a pipe swings out over the west lung.

import { handwheel } from '../../view/shapes/fittings.js';
import { bolts, brass, lathe, smooth, spray } from '../../view/shapes/melted.js';

const { hypot, atan2, sin, PI, cos, min, exp, max } = Math;

function valvePillar(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const { x, y, z } = t.at;
  const id = t.partId;
  b.turned(
    [
      [0, 0],
      [0.95, 0, 0.7],
      [0.95, 0.14, 1],
      [0.6, 0.3, 0.8],
      [0.44, 0.42],
      [0.4, 1.3],
      [0.5, 1.36, 1],
      [0.5, 1.6, 1],
      [0.36, 1.66],
      [0, 1.66],
    ],
    32,
    { at: K.at(x, y, z) },
  );
  ctx.still(id, [
    b.take('violet'),
    ...bolts(
      K,
      Array.from({ length: 8 }, (_, i) => K.at(x + 0.78 * sin((i * PI) / 4), y + 0.15, z + 0.78 * cos((i * PI) / 4))),
      0.08,
    ),
  ]);
}

function swingPipe(ctx, t) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const H = 3.1;
  const { x, z, y } = t.at;
  const dx = t.hub.x - x;
  const dz = t.hub.z - z;
  const long = hypot(dx, dz);
  const id = t.partId;
  b.hose(
    [
      [0, 1.5, 0],
      [0, H - 0.5, 0],
      [0, H, 0.6],
      [0, H, long - 0.6],
      [0, H - 0.15, long - 0.1],
      [0, H - 0.7, long],
    ],
    0.3,
    18,
    { steps: 40 },
  );
  for (const q of [1.4, long * 0.55])
    b.turned(
      [
        [0.3, -0.12],
        [0.44, -0.1, 1],
        [0.44, 0.1, 1],
        [0.3, 0.12],
      ],
      24,
      { at: K.at(0, H, q, PI / 2, 0, 0) },
    );
  b.turned(
    [
      [0.3, -0.3],
      [0.42, -0.34, 1],
      [0.44, 0.1, 1],
      [0.3, 0.14],
    ],
    24,
    { at: K.at(0, H - 0.75, long) },
  );
  const pipe = ctx.moving(id, [
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0.3, 1.74],
        [0.4, 1.76, 1],
        [0.4, 1.95, 1],
        [0.3, 1.97],
      ],
      28,
    ),
  ]);
  pipe.position.set(x, y, z);
  return pipe;
}

// Cobra's valve. The wheel lies under him; beaten, it hops onto the spindle, spins, and the pipe swings out over the sponge on the hub and pours.
export const cobravalve = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx;
  const id = t.partId;
  const { x, y, z } = t.at;
  const S = spray(ctx);
  const dx = t.hub.x - x;
  const dz = t.hub.z - z;
  const yaw = atan2(dx, dz);
  const H = 3.1;
  valvePillar(ctx, t);
  const pipe = swingPipe(ctx, t);
  const wheel = ctx.moving(id, handwheel(K));
  const pour = ctx.slime.stream(id, {
    from: [t.hub.x, y + H - 0.9, t.hub.z],
    to: [t.hub.x, 60, t.hub.z],
    r: 0.2,
    on: false,
  });
  const l = ctx.light(id, '#ffc15a', 12, [x, y + 2.6, z], 9);
  let spin = 0;
  return {
    tick(dt, time) {
      const u = t.t < 0 ? 0 : min(1, t.t / 0.7);
      const e = smooth(u);
      wheel.position.set(
        t.from.x + (x - t.from.x) * e,
        y + 0.14 + 1.45 * e + 2.6 * 4 * u * (1 - u) * 0.6,
        t.from.z + (z - t.from.z) * e,
      );
      wheel.rotation.set(u < 1 ? u * 2 * PI : 0, (spin += dt * (t.t > 0.7 ? 9 * exp(-(t.t - 0.7) * 1.1) : 0)), 0);
      pipe.rotation.y =
        yaw - 1.45 * (1 - t.turn) + 0.05 * exp(-max(0, t.t - 1.7) * 3) * (t.t > 1.7 ? sin(t.t * 22) : 0);
      if (t.t > 0.7 && t.t < 0.85 && dt) S(x, y + 1.6, z, 5, { vy: 4, spread: 2, size: 0.1 });
      pour.on = t.on;
      pour.at(t.hub.x, t.sponge.solid.top, t.hub.z);
      l.on = t.t < 0 ? 0.3 : 0.8 + 0.2 * sin(time * 3);
    },
  };
};
