// Pictures of the things of parts 5, 6 and the way home. Owner: helper 4. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// skins: { <skin>: (shape, solid, ctx) => parts around the solid's middle, y 0 = its top }. Tools: p56-kit.js.

import { bolts, brass, lathe, many, smooth, spray } from '../../view/shapes/melted.js';
import { wheel } from './lungs.js';
import { handwheel } from '../../view/shapes/fittings.js';

const { hypot, atan2, sin, PI, cos, min, exp, max } = Math;

// Cobra's valve. The wheel lies under him; beaten, it hops onto the spindle, spins, and the pipe swings out over the sponge on the hub and pours.
export const cobravalve = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    S = spray(ctx),
    dx = t.hub.x - x,
    dz = t.hub.z - z,
    long = hypot(dx, dz),
    yaw = atan2(dx, dz),
    H = 3.1;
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
  const wheel = ctx.moving(id, handwheel(K));
  const pour = ctx.slime.stream(id, {
      from: [t.hub.x, y + H - 0.9, t.hub.z],
      to: [t.hub.x, 60, t.hub.z],
      r: 0.2,
      on: false,
    }),
    l = ctx.light(id, '#ffc15a', 12, [x, y + 2.6, z], 9);
  let spin = 0;
  return {
    tick(dt, time) {
      const u = t.t < 0 ? 0 : min(1, t.t / 0.7),
        e = smooth(u);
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

// The gutter: acid signs, the pipe it comes from, and the lamp that goes from sick green to amber when it is dry.
export const gutter = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    { x, z } = t.at,
    y = 57.2,
    b = new K.Board();
  b.hose(
    [
      [x + 6.1, y + 0.9, z - 0.2],
      [x + 6.1, y + 2.1, z - 0.4],
      [x + 6.6, y + 2.7, z - 1.2],
      [x + 8, y + 2.8, z - 2.6],
    ],
    0.42,
    18,
    { steps: 22 },
  );
  b.turned(
    [
      [0.42, -0.25],
      [0.6, -0.2, 1],
      [0.6, 0.1, 1],
      [0.42, 0.14],
    ],
    28,
    { at: K.at(x + 6.1, y + 1.15, z - 0.2) },
  );
  ctx.still(id, [b.take('violet')]);
  for (const q of [-3.6, 2.6]) ctx.props?.mark?.(id, { at: [x + q, y + 0.36, z + 1.5], size: 0.86 });
  const pour = ctx.slime.stream(id, {
      from: [x + 6.1, y + 0.9, z - 0.2],
      to: [x + 5.7, y + 0.9, z],
      r: 0.24,
      on: true,
    }),
    l = ctx.light(id, '#b6ff2a', 10, [x, y + 1.6, z], 9),
    wet = l.color.clone(),
    dry = wet.clone().set('#ffb256');
  return {
    tick() {
      pour.on = !t.dry;
      pour.at(x + 6.1, max(y, t.pool.y), z - 0.1);
      l.color.copy(t.dry ? dry : wet);
    },
  };
};

// Five overflow tubes over the gutter, cut to five lengths: they swing and ring.
export const tubes = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    n = t.tubes.length,
    b = new K.Board(),
    top = t.at.y + 4.1,
    z = t.at.z;
  b.box(t.at.x, top + 0.12, z, 8.4, 0.22, 0.26, { bevel: 0.05 });
  for (const s of [-4, 4]) b.box(t.at.x + s, top - 1.9, z - 0.1, 0.22, 4.2, 0.22, { bevel: 0.05 });
  ctx.still(id, [b.take('violet')]);
  b.turned(
    [
      [0.17, -1],
      [0.22, -0.985, 1],
      [0.22, -0.9, 1],
      [0.19, -0.88],
      [0.19, -0.1],
      [0.22, -0.08, 1],
      [0.22, 0, 1],
      [0, 0.02],
    ],
    20,
    {},
  );
  b.turned(
    [
      [0.17, -1],
      [0.17, -0.1],
      [0, -0.1],
    ].reverse(),
    14,
    {},
  );
  const all = many(ctx, id, [b.take('brass')], n);
  return {
    tick(dt) {
      t.tubes.forEach((o, i) => {
        const k = o.t < 3 ? 0.3 * exp(-o.t * 1.6) * sin(o.t * 11) : 0;
        all.set(i, o.x, top, o.z, 1, 1.9 + i * 0.36, 1, 0, -k);
      });
      all.show(n);
      all.done();
    },
  };
};
