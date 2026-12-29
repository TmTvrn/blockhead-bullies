// Pictures of the things of part 6: the tank, its jets, the bursting seam, the exam on the lid with the great valve. Owner: D. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).

import * as T from 'three';
import { bolts, brass, face, lathe, many, smooth, spray, tube } from '../../view/shapes/melted.js';
import { ringBolts } from './tank.js';

const { PI, cos, sin, max, min, abs, hypot, atan2 } = Math;

const V = (x, y, z) => new T.Vector3(x, y, z);

export const greatvalve = (ctx, t) => {
  brass(ctx);
  const { shape: K, L } = ctx,
    id = t.partId,
    b = new K.Board(),
    at = K.at(t.at.x, 87, t.at.z),
    S = spray(ctx);
  b.turned(
    [
      [0, 0],
      [1.9, 0, 0.5],
      [1.95, 0.08, 1],
      [1.95, 0.2, 1],
      [1.8, 0.28, 0.8],
      [1.45, 0.32],
      [1.3, 0.5],
      [0.95, 0.75, 0.6],
      [0.62, 0.84],
      [0.56, 0.95, 1],
      [0.56, 1.06, 1],
      [0.3, 1.1],
      [0, 1.1],
    ],
    56,
    {},
  );
  ctx.still(
    id,
    [
      b.take('violet'),
      ...ringBolts(K, 1.66, 0.26, 12, 0.11),
      lathe(
        K,
        'brass',
        [
          [0.95, 0.72],
          [1.02, 0.7, 1],
          [1.02, 0.82, 1],
          [0.9, 0.86, 1],
          [0.8, 0.84],
        ],
        48,
      ),
    ],
    at,
  );
  const rim = 1.5,
    out = [
      face(
        K.skin(
          'brass',
          'rim',
          (u, v) => {
            const a = u * 2 * PI,
              p = v * 2 * PI,
              w = 0.15 + 0.012 * cos(a * 16);
            return [(rim + w * cos(p)) * sin(a), 0.17 * sin(p), (rim + w * cos(p)) * cos(a)];
          },
          96,
          16,
          true,
        ),
        0,
        [0, 0, 1],
      ),
    ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI;
    b.hose(
      [
        [0, -0.02, 0.3],
        [0.1, 0.05, 0.8],
        [0, 0, rim - 0.06],
      ],
      0.095,
      14,
      { at: K.at(0, 0, 0, 0, a, 0) },
    );
    b.turned(
      [
        [0, -0.2],
        [0.2, -0.17, 0.6],
        [0.24, 0, 0.4],
        [0.2, 0.17, 0.6],
        [0, 0.2],
      ],
      18,
      { at: K.at(rim * sin(a), 0, rim * cos(a)) },
    );
  }
  b.turned(
    [
      [0, -0.16],
      [0.4, -0.16, 0.7],
      [0.44, 0, 1],
      [0.36, 0.16, 1],
      [0.2, 0.24, 0.7],
      [0, 0.25],
    ],
    36,
    {},
  );
  out.push(
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0, -0.7],
        [0.18, -0.7],
        [0.18, 0.3, 1],
        [0.12, 0.36, 1],
        [0, 0.36],
      ],
      20,
    ),
    lathe(
      K,
      'amber',
      [
        [0, 0.24],
        [0.13, 0.24],
        [0.1, 0.42],
        [0, 0.46],
      ],
      18,
    ),
  );
  // Scoops on the rim: here the squirts push.
  for (let i = 0; i < 6; i++) {
    const m = K.at(0, 0, 0, 0, (i / 6) * 2 * PI + 0.3, 0);
    b.turned(
      [
        [0, 0.34, 0.5],
        [0.2, 0.3],
        [0.36, 0.1, 0.8],
        [0.4, 0, 1],
        [0.35, 0, 1],
        [0.3, 0.1],
        [0.16, 0.25],
        [0, 0.28],
      ],
      20,
      { at: m.clone().multiply(K.at(0, 0, rim + 0.34, 0, 0, PI / 2)) },
    );
  }
  out.push(b.take('brass'));
  const g = ctx.moving(id, out);
  g.position.set(t.at.x, 88.35, t.at.z);
  // Four pipes over the lid to four whistles: they blow at every third.
  const W = [];
  for (const deg of [87, 158, -112, -18]) {
    const m = at.clone().multiply(K.at(0, 0, 0, 0, (deg * PI) / 180, 0));
    b.hose(
      [
        [0, 0.12, 1.7],
        [0, 0.12, 3],
        [0, 0.12, 8.3],
        [0, 0.3, 8.9],
        [0, 0.9, 9.05],
        [0, 1.4, 9.05],
      ],
      0.15,
      12,
      { at: m, steps: 22 },
    );
    b.turned(
      [
        [0.1, 1.35],
        [0.3, 1.35, 0.8],
        [0.34, 1.5, 1],
        [0.34, 1.7, 1],
        [0.2, 1.8, 0.7],
        [0.12, 1.76],
      ],
      20,
      { at: m.clone().multiply(K.at(0, 0, 9.05)) },
    );
    W.push(V(0, 1.8, 9.05).applyMatrix4(m));
    ctx.still(id, [b.take('brass')]);
    for (const z of [3.2, 6.6]) b.box(0, 0.08, z, 0.6, 0.16, 0.26, { bevel: 0.05, at: m });
    ctx.still(id, [b.take('violet')]);
  }
  // Three lamps on the dome, one for every third that is done.
  const lamps = many(
    ctx,
    id,
    [
      lathe(
        K,
        'amber',
        [
          [0, 0],
          [0.24, 0],
          [0.24, 0.1],
          [0.16, 0.24],
          [0, 0.29],
        ],
        18,
      ),
    ],
    3,
  );
  for (let i = 0; i < 3; i++) {
    const a = PI + (i - 1) * 0.42,
      m = K.at(t.at.x + 1.62 * sin(a), 87.24, t.at.z + 1.62 * cos(a), 0.12 * cos(a), 0, 0);
    lamps.put(i, m);
    ctx.still(
      id,
      [
        lathe(
          K,
          'violet',
          [
            [0.2, 0],
            [0.36, 0, 0.6],
            [0.36, 0.12, 1],
            [0.27, 0.16, 1],
            [0.24, 0.05],
          ],
          20,
        ),
      ],
      m,
    );
  }
  let jerk = 0,
    blow = 0;
  ctx.on('valve', (e) => {
    jerk = 1;
    blow = e.n > 3 ? 2 : 1.1;
  });
  const l = ctx.light(id, '#ffd27a', 14, [t.at.x, 90.4, t.at.z], 12);
  return {
    tick(dt, time) {
      jerk = max(0, jerk - dt * 1.6);
      lamps.show(min(3, t.thirds));
      const f = t.free;
      g.rotation.y = -t.turn * 2 * PI + 0.16 * jerk * sin(jerk * 24) + 0.07 * t.wob * sin(t.wob * 30);
      g.position.y =
        88.35 + 0.1 * jerk * abs(sin(time * 30)) + 0.42 * f + 0.05 * f * sin(time * 5) + (L.flags.drained ? 0.42 : 0);
      l.on = 0.75 + 0.25 * sin(time * (f > 0.5 ? 7 : 2.6)) + 1.4 * f;
      if ((blow -= dt) > 0) for (const p of W) S(p.x, p.y, p.z, 1, { vy: 9, spread: 0.8, size: 0.16, life: 1.1 });
    },
  };
};

// ---- the exam. A turntable under every sponge, with a spout that shows where it squirts; its arrow burns while it is worth a punch. Each has its own field of the lid, framed in brass; the frame lights up when its third of the wheel is done.
export const stand = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    out = [],
    { x, y, z } = t.at;
  ctx.still(
    id,
    [
      lathe(
        K,
        'violet',
        [
          [1.3, 0],
          [1.72, 0, 0.5],
          [1.74, 0.08, 1],
          [1.66, 0.13, 1],
          [1.4, 0.13, 0.8],
          [1.34, 0.02],
        ],
        48,
      ),
    ],
    K.at(x, y, z),
  );
  b.turned(
    [
      [0, 0.02],
      [1.36, 0.02],
      [1.36, 0.06, 1],
      [0, 0.07],
    ],
    44,
    {},
  );
  for (const s of [-1, 1])
    b.hose(
      [
        [s * 0.5, 0.04, 1.42],
        [s * 0.5, 0.5, 1.5],
        [s * 0.42, 0.72, 1.6],
      ],
      0.075,
      10,
      { steps: 10 },
    );
  out.push(b.take('violet'));
  // the spout: an open trough that narrows, inside and outside
  for (const [r0, y0, d] of [
    [0.52, 0.62, 1],
    [0.58, 0.56, -1],
  ])
    out.push(
      face(
        K.skin(
          'brass',
          'spout',
          (u, v) => {
            const r = r0 - 0.2 * v,
              th = (u - 0.5) * 3.5;
            return [r * sin(th), y0 + r * (1 - cos(th)) + 0.1 * v, 1.22 + 1.15 * v];
          },
          18,
          6,
        ),
        3 * 19 + 9,
        [0, d, 0],
      ),
    );
  const S0 = t.sponge.deg,
    [f0, f1] = S0 < 0 ? [-104, -26] : S0 < 1 ? [-10, 79] : [95, 150],
    frame = (kind, w, h) => {
      const D = PI / 180,
        r0 = 2.95,
        r1 = 8.72,
        line = [];
      for (let i = 0; i <= 14; i++) line.push([r1, f0 + ((f1 - f0) * i) / 14]);
      for (let i = 0; i <= 8; i++) line.push([r0, f1 - 6 - ((f1 - f0 - 12) * i) / 8]);
      line.push(line[0]);
      const c = new K.Board();
      for (let i = 1; i < line.length; i++) {
        const [p, a] = line[i - 1],
          [q_, e] = line[i],
          x0 = p * sin(a * D),
          z0 = p * cos(a * D),
          x1 = q_ * sin(e * D),
          z1 = q_ * cos(e * D);
        c.box(0, 0, 0, w, h, hypot(x1 - x0, z1 - z0) + w * 0.9, {
          bevel: 0.008,
          at: K.at((x0 + x1) / 2, h / 2, (z0 + z1) / 2, 0, atan2(x1 - x0, z1 - z0), 0),
        });
      }
      return c.take(kind);
    };
  ctx.still(id, [frame('brass', 0.15, 0.022)], K.at(0, y, -130));
  const done = ctx.moving(id, [frame('amber', 0.1, 0.034)]);
  done.position.set(0, y, -130);
  const g = ctx.moving(id, out),
    arrows = (kind, h) => {
      const c = new K.Board();
      for (let i = 0; i < 3; i++)
        for (const s of [-1, 1])
          c.box(0, 0, 0, 0.56, 0.03, 0.17, { bevel: 0.01, at: K.at(s * 0.19, h, 2.1 + i * 0.5, 0, s * 0.75, 0) });
      return ctx.moving(id, [c.take(kind)]);
    },
    off = arrows('dark', 0.018),
    on = arrows('amber', 0.024);
  for (const o of [g, off, on]) o.position.set(x, y, z);
  return {
    tick(dt, time) {
      g.rotation.y = off.rotation.y = on.rotation.y = t.yaw;
      off.visible = !ctx.L.flags.drained;
      done.visible = t.sponge.task.done;
      on.visible = off.visible && t.lit > 0.5 && (time * 2.4) % 1 < 0.72;
    },
  };
};

// The tap over the second sponge: a bent pipe that stands right behind it, fed through a glass pipe along the floor from the yellow wheel. Hammer the dry sponge and it rattles and lets one drop go.
export const lidtap = (ctx, t) => {
  const { shape: K, L } = ctx,
    id = t.partId,
    b = new K.Board(),
    S = spray(ctx),
    { x, y, z } = t.at,
    [fx, fy, fz] = t.foot,
    X = 0,
    Z = -130,
    a0 = atan2(x - X, z - Z),
    a1 = atan2(fx - X, fz - Z),
    R = 8.35,
    px = X + R * sin(a0),
    pz = Z + R * cos(a0),
    l = hypot(x - px, z - pz),
    ux = (x - px) / l,
    uz = (z - pz) / l;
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
  const run = Array.from({ length: 9 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / 8;
    return [X + R * sin(a), fy + 0.16, Z + R * cos(a)];
  });
  ctx.still(id, [tube(K, 'clear', run, 0.17, 12)]);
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
  const juice = ctx.moving(id, [tube(K, 'slime', run, 0.12, 8)]),
    s = ctx.slime.stream(id, { from: [x, y, z], to: [x, t.onto.solid.top, z], r: 0.17, on: false }),
    drop = ctx.moving(id, [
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
  let k = 0;
  return {
    tick(dt, time) {
      const top = t.onto.solid.top;
      s.on = t.on;
      s.at(x, top + 0.05, z);
      juice.visible = t.on;
      const r = t.rattle,
        f = r > 0 ? 1 - r : 1;
      pipe.position.set(0.05 * r * sin(time * 47), 0, 0.05 * r * sin(time * 39));
      drop.visible = r > 0 && !L.flags.drained;
      const fall = max(0, f - 0.12) * 0.72,
        yy = y - 0.1 - 18 * fall * fall;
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

// The wheel that opens it: a yellow hand wheel on a stout post, turned at whoever comes from the middle. While it is wanted its rim glows and it wags a little. A glass pipe over the floor leads to the tap.
export const handwheel = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    at = K.at(x, y, z, 0, t.yaw, 0),
    q = PI / 2;
  b.turned(
    [
      [0, 0],
      [0.66, 0, 0.6],
      [0.66, 0.12, 1],
      [0.4, 0.26, 0.6],
      [0.3, 0.5],
      [0.3, 0.86],
      [0.42, 0.95, 0.8],
      [0.44, 1.35, 0.8],
      [0.3, 1.5, 0.6],
      [0, 1.54],
    ],
    32,
    {},
  );
  b.turned(
    [
      [0, 0.3],
      [0.3, 0.3],
      [0.34, 0.42, 1],
      [0.34, 0.52, 1],
      [0.16, 0.56],
      [0, 0.56],
    ],
    26,
    { at: K.at(0, 1.14, 0, q, 0, 0) },
  );
  ctx.still(
    id,
    [
      b.take('violet'),
      ...bolts(
        K,
        Array.from({ length: 6 }, (_, i) => K.at(0.52 * sin((i * PI) / 3), 0.13, 0.52 * cos((i * PI) / 3))),
        0.07,
      ),
    ],
    at,
  );
  const ring = (kind, R, r, h) =>
      face(
        K.skin(
          kind,
          'rim',
          (u, v) => {
            const a = u * 2 * PI,
              p = v * 2 * PI,
              w = r * (1 + 0.08 * cos(a * 14));
            return [(R + w * cos(p)) * sin(a), (R + w * cos(p)) * cos(a), h * sin(p)];
          },
          56,
          10,
          true,
        ),
        0,
        [0, 1, 0],
      ),
    out = [ring('brass', 0.62, 0.12, 0.13)];
  for (let i = 0; i < 4; i++)
    b.hose(
      [
        [0, 0.1, 0],
        [0, 0.34, 0.03],
        [0, 0.6, 0],
      ],
      0.07,
      10,
      { at: K.at(0, 0, 0, 0, 0, (i * PI) / 2), steps: 6 },
    );
  b.turned(
    [
      [0, -0.12],
      [0.2, -0.1, 0.8],
      [0.2, 0.1, 0.9],
      [0.1, 0.18, 0.7],
      [0, 0.19],
    ],
    20,
    { at: K.at(0, 0, 0, q, 0, 0) },
  );
  out.push(b.take('brass'));
  const g = ctx.moving(id, out),
    lit = ctx.moving(id, [ring('amber', 0.62, 0.135, 0.145)]);
  for (const o of [g, lit]) {
    at.decompose(o.position, o.quaternion, o.scale);
    o.translateY(1.14);
    o.translateZ(0.68);
    o.userData.rest = o.quaternion.clone();
  }
  const Q = new T.Quaternion(),
    ax = V(0, 0, 1),
    l = ctx.light(id, '#ffc021', 14, [x + sin(t.yaw) * 1.1, y + 1.5, z + cos(t.yaw) * 1.1], 7);
  return {
    tick(dt, time) {
      const wag = 0.16 * t.call * max(0, sin(time * 2.6)) * sin(time * 21),
        a = t.a + wag;
      for (const o of [g, lit]) o.quaternion.copy(o.userData.rest).multiply(Q.setFromAxisAngle(ax, -a));
      const p = 0.5 + 0.5 * sin(time * 5.2);
      lit.visible = t.call > 0.1 && p > 0.35;
      const s = 1 + 0.09 * t.call * p;
      g.scale.setScalar(s);
      lit.scale.setScalar(s);
      l.on = 0.2 + t.call * (0.4 + p);
    },
  };
};

// The railing round the lid, open where one comes up: two brass rails on violet posts. Drops into the lid when the valve is off.
export const lidrail = (ctx, t) => {
  brass(ctx);
  const { shape: K, L } = ctx,
    id = t.partId,
    b = new K.Board(),
    p = (d, y) => [t.r * sin((d * PI) / 180), y, t.r * cos((d * PI) / 180)],
    line = (y) => Array.from({ length: 55 }, (_, i) => p(t.from + ((t.to - t.from) * i) / 54, y)),
    out = [tube(K, 'brass', line(1.38), 0.09, 9), tube(K, 'brass', line(0.72), 0.05, 7)];
  for (let i = 0; i < 28; i++) {
    const [x, , z] = p(t.from + ((t.to - t.from) * i) / 27, 0);
    b.turned(
      [
        [0, 0],
        [0.2, 0, 0.6],
        [0.2, 0.08, 1],
        [0.08, 0.16],
        [0.08, 1.3],
        [0.15, 1.36, 1],
        [0.15, 1.48, 1],
        [0, 1.54],
      ],
      14,
      { at: K.at(x, 0, z) },
    );
  }
  out.push(b.take('violet'));
  const g = ctx.moving(id, out);
  return {
    tick() {
      const u = L.flags.drained ? smooth((L.time - L.flags.drainedAt) * 1.6) : 0;
      g.visible = u < 1;
      g.position.set(t.at.x, t.at.y - 1.9 * u, t.at.z);
    },
  };
};
