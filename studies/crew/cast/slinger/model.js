// The slinger: a red box on two strong legs, and on his back a catapult that works. A lattice arm turns on a pin
// between two A-frames, two torsion springs drive it, a rope from its belly to the winch pulls it down, a pawl in the
// ratchet holds it. The wind-up key turns the winch through a pair of gears. The blue bowl rolls over on a bearing at
// the tip of the arm, like a hand.
// Mounts: the hub of the key (without it the winch lets go), and the pin the ammunition tray hangs on.
// Joints: body > arm > bowl, drum (with ratchet and pinion), pawl, key (with its gear), tray, thighL/R > shin > foot >
// toes; all: load (the block in play).
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin, key, many } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { sponge, goo, steelSkin, rope, Tube } from '../../kit/stuff.js';
import { Winch } from '../../kit/acting/limbs.js';
import { soak, splash, block, join } from '../../kit/acting/drips.js';
import { marks, rub } from './marks.js';
const { PI, cos, sin } = Math,
  both = [-1, 1];
// Places in his own space, standing at rest.
export const MID = 3.75;
const HALF = [1.8, 1.2, 1.42];
export const HIP = [1.32, 2.72, 0],
  THIGH = 1.24,
  SHIN = 1.24,
  ANKLE = 0.66,
  STAND = [1.62, 0.1],
  PIVOT = 6.5;
const DRUM = 5.5,
  TIP = 2.2,
  BOWL = 0.9;
export const TRAY = [0, 3.86, -1.5],
  CUBE = 0.98,
  LOAD = [0, 1.4, -1.3],
  SEAT = [0, 0.22, -BOWL],
  HOOK = [0, -0.2, -1.36]; // LOAD in the space of the tray, SEAT in the bowl, HOOK on the arm
export const GEARS = [0.92, 0.58],
  KEY = [HALF[0] + 0.02, DRUM - MID - GEARS[0] - GEARS[1], 0];
const X = at(0, 0, 0, 0, PI / 2, 0),
  side = (b, l, x0, x1, o = {}, holes = []) =>
    b.plate(
      l.map(([z, y]) => [-z, y]),
      x0,
      x1,
      { bevel: 0.04, ...o, at: o.at ? o.at.clone().multiply(X) : X },
      holes.map((h) => h.map(([z, y]) => [-z, y])),
    );
// turned about x: [r, x, edge]
const across = (b, l, y, z, n = 20, x = 0) => b.turned(l, n, { at: at(x, y, z, 0, 0, -PI / 2) });
const arc = (z, y, r, a0, a1, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [z + r * cos(a), y + r * sin(a)];
  });
const cutBox = (w, h, d, c, o = [0, 0, 0]) =>
  both.flatMap((i) =>
    both.flatMap((j) =>
      both.flatMap((k) =>
        [
          [w - c, h, d - c],
          [w, h - c, d - c],
          [w - c, h - c, d],
        ].map(([x, y, z]) => [o[0] + i * x, o[1] + j * y, o[2] + k * z]),
      ),
    ),
  );

export function makeModel() {
  const b = new Board(),
    parts = [],
    nodes = [],
    take = (...a) => parts.push(b.take(...a)),
    node = (name, parent, p, shade = name, turn) =>
      nodes.push({ name, parent, at: p, shade, ...(turn ? { turn } : {}) });
  node('all', undefined, [0, 0, 0]);
  node('body', undefined, [0, MID, 0]);
  const B = (y) => y - MID;
  // ---- the box: a red block with cut corners, a black tray underneath for the hips
  b.block(cutBox(HALF[0], HALF[1], HALF[2], 0.3), { bevel: 0.06 });
  take('body', 'red', 'box', { covered: (x, y, z) => z > 1.41 && Math.abs(x) < 1.25 && Math.abs(y) < 0.85 });
  b.box(0, -1.24, 0, 2.5, 0.3, 1.7, { bevel: 0.05 });
  for (const s of both)
    b.turned(
      [
        [0.4, -0.02],
        [0.55, 0.04, 1],
        [0.55, 0.3, 1],
        [0.5, 0.36],
      ],
      16,
      { at: at(s * HIP[0], B(HIP[1]), 0) },
    );
  take('body', 'black', 'hip cups');
  b.plate(
    [
      [-1.34, -0.96],
      [-1.2, -1.1],
      [1.2, -1.1],
      [1.34, -0.96],
      [1.34, 0.96],
      [1.2, 1.1],
      [-1.2, 1.1],
      [-1.34, 0.96],
    ],
    1.38,
    1.6,
    { bevel: 0.05 },
  );
  take('body', 'yellow', 'face plate');
  parts.push(
    ...many(
      [
        [-1.13, -0.91],
        [1.13, -0.91],
        [-1.13, 0.91],
        [1.13, 0.91],
      ],
      (p, i) => screw('body', { at: [...p, 1.6], r: 0.09, spin: 0.4 + i * 1.7, n: 14 }),
    ),
  );
  for (const s of both)
    for (const [y, z] of [
      [0.78, 1.0],
      [-0.78, 1.0],
      [0.78, -1.0],
      [-0.78, -1.0],
    ])
      parts.push(
        ...rivet('body', { at: [s * HALF[0], y, z], out: [s, 0, 0], r: 0.1, kind: 'brass', n: 8, gap: false }),
      );
  const face = makeFace('walker', { node: 'body', size: 2.38, z: 1.6, y: 0.0 });
  parts.push(...face.parts);
  // ---- two A-frames on the lid
  const P = B(PIVOT),
    D = B(DRUM),
    F0 = HALF[1] - 0.02;
  for (const s of both) {
    const l = [[-1.16, F0], [1.16, F0], [1.16, F0 + 0.2], ...arc(0, P, 0.36, 0.42, PI - 0.42, 8), [-1.16, F0 + 0.2]],
      upper = [
        [-0.36, D + 0.22],
        [0.36, D + 0.22],
        [0.14, P - 0.52],
        [-0.14, P - 0.52],
      ];
    side(b, l, s > 0 ? 0.92 : -1.26, s > 0 ? 1.26 : -0.92, { bevel: 0.045 }, [upper]);
  }
  for (const z of both) b.box(0, F0 + 0.1, z * 1.0, 1.9, 0.2, 0.24, { bevel: 0.035 });
  take('body', 'red', 'A-frame');
  parts.push(...pin('body', { from: [-1.26, P, 0], to: [1.26, P, 0], r: 0.15, caps: 0.27, kind: 'brass', n: 18 }));
  for (const s of both)
    parts.push(
      ...many([-1.0, 1.0], (z) =>
        rivet('body', { at: [s * 1.26, F0 + 0.1, z], out: [s, 0, 0], r: 0.075, n: 8, gap: false }),
      ),
    );
  // The pinion hangs on a long shaft; one bearing holds it at the edge of the lid.
  side(b, [[-0.26, F0], [0.26, F0], ...arc(0, D, 0.25, 0, PI, 8)], 1.36, 1.56, { bevel: 0.03 });
  across(
    b,
    [
      [0, 2.2],
      [0.56, 2.2, 1],
      [0.66, 2.1, 1],
      [0.66, 2.08],
      [0, 2.08],
    ].reverse(),
    D,
    0,
    20,
  );
  side(b, [...arc(0, D, 0.68, -0.35, PI + 0.35, 14), ...arc(0, D, 0.6, PI + 0.35, -0.35, 14)], 1.5, 2.12, {
    bevel: 0.02,
  });
  take('body', 'red', 'gear case');
  // ---- winch: a brass drum between two cheeks, a ratchet at the right, the shaft to the pinion at the left
  node('drum', 'body', [0, D, 0], 'winch');
  across(
    b,
    [
      [0.12, -0.74],
      [0.48, -0.74, 1],
      [0.48, -0.66, 1],
      [0.3, -0.64],
      [0.3, 0.52],
      [0.48, 0.54, 1],
      [0.48, 0.62, 1],
      [0.12, 0.63],
    ],
    0,
    0,
    14,
  );
  take('drum', 'blue', 'drum', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  across(
    b,
    [
      [0.12, -1.0],
      [0.12, 2.0],
    ],
    0,
    0,
    12,
  );
  {
    const l = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI;
      l.push([0.4 * cos(a), 0.4 * sin(a)], [0.53 * cos(a + 0.06), 0.53 * sin(a + 0.06)]);
    }
    side(b, l, -0.9, -0.77, { bevel: 0.012 });
  }
  take('drum', 'steel', 'ratchet and shaft', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  side(
    b,
    cog(12, GEARS[1] - 0.09, GEARS[1] + 0.08, 0.62, 0.34),
    1.9,
    2.06,
    { bevel: 0.02 },
    [0, 1, 2].map((i) => circle(0.12, 8, 0.29 * cos(i * 2.094), 0.29 * sin(i * 2.094))),
  );
  across(
    b,
    [
      [0.2, 1.86],
      [0.2, 2.06, 1],
      [0, 2.07],
    ],
    0,
    0,
    12,
  );
  take('drum', 'steel', 'pinion', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  // The pawl swings on a pin in front of the ratchet, on the right frame.
  node('pawl', 'body', [-0.835, D + 0.1, 0.8], 'winch');
  side(b, [...arc(0, 0, 0.12, -PI / 2, PI / 2, 6), [-0.2, 0.1], [-0.335, 0.03], [-0.3, -0.07]], -0.07, 0.07, {
    bevel: 0.018,
  });
  across(
    b,
    [
      [0.06, -0.12],
      [0.06, 0.12, 1],
      [0, 0.12],
    ],
    0,
    0,
    10,
  );
  take('pawl', 'steel', 'pawl');
  // ---- the arm: red hub, red lattice, blue collar for the bearing
  node('arm', 'body', [0, P, 0]);
  across(
    b,
    [
      [0.16, -0.36],
      [0.34, -0.36, 1],
      [0.38, -0.32, 1],
      [0.38, 0.32, 1],
      [0.34, 0.36, 1],
      [0.16, 0.36],
    ],
    0,
    0,
    20,
  );
  side(
    b,
    [
      [0.1, 0.35],
      [-0.74, 0.37],
      [-0.74, -0.37],
      [0.1, -0.35],
    ],
    -0.27,
    0.27,
    { bevel: 0.045 },
  );
  take('arm', 'red', 'arm hub', { covered: (x, y, z) => Math.hypot(y, z) < 0.3 && Math.abs(x) < 0.26 });
  {
    const a = 0.66,
      c = TIP + 0.02,
      h = (z) => 0.35 - (z - a) * 0.055,
      N = 3,
      w = (c - 0.1 - a) / N,
      bar = (p, q, t, x) => {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]),
          u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d],
          n = [-u[1] * t, u[0] * t];
        b.block(
          [p, q].flatMap(([z, y]) => both.flatMap((s) => both.map((e) => [e * x, y + s * n[1], -(z + s * n[0])]))),
          { bevel: 0.018 },
        );
      };
    for (const s of both) bar([a, s * (h(a) - 0.055)], [c, s * (h(c) - 0.055)], 0.09, 0.24);
    for (let i = 0; i < N; i++) {
      const s = i % 2 ? 1 : -1,
        z0 = a + 0.06 + i * w,
        z1 = z0 + w;
      bar([z0, s * (h(z0) - 0.06)], [z1, -s * (h(z1) - 0.06)], 0.075, 0.19);
    }
  }
  take('arm', 'red', 'lattice');
  b.turned(
    [
      [0.25, 0],
      [0.32, 0.02, 1],
      [0.32, 0.18, 1],
      [0.27, 0.22],
    ],
    18,
    { at: at(0, 0, -TIP + 0.14, -PI / 2, 0, 0) },
  );
  b.box(0, -0.28, HOOK[2], 0.2, 0.18, 0.2, { bevel: 0.03 });
  take('arm', 'blue', 'tip collar');
  for (const s of both)
    parts.push(
      ...many([0.2, -0.2], (y) =>
        rivet('arm', { at: [s * 0.27, y, -0.54], out: [s, 0, 0], r: 0.055, n: 8, gap: false }),
      ),
    );
  // ---- the bowl, a hand's breadth beyond its bearing
  node('bowl', 'arm', [0, 0, -TIP]);
  const N = at(0, 0, 0, -PI / 2, 0, 0),
    M = at(0, 0.12, -BOWL);
  b.turned(
    [
      [0.18, -0.14],
      [0.18, 0.02],
      [0.27, 0.03, 1],
      [0.27, 0.1, 1],
      [0.2, 0.13],
    ],
    16,
    { at: N },
  );
  take('bowl', 'brass', 'swivel', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  {
    const l = [],
      n = 9;
    for (let i = 0; i <= n; i++) {
      const a = -PI / 2 + (i / n) * (PI / 2 + 0.02);
      l.push([0.95 * cos(a) + (i ? 0 : 0.0001), 0.84 * sin(a)]);
    }
    l.push([0.99, 0.02, 1], [0.99, 0.12, 1], [0.95, 0.16, 1], [0.86, 0.16, 1], [0.83, 0.12, 0.6]);
    for (let i = n; i >= 0; i--) {
      const a = -PI / 2 + (i / n) * (PI / 2);
      l.push([0.82 * cos(a) + (i ? 0 : 0.0001), 0.73 * sin(a)]);
    }
    b.turned(l, 24, { at: M });
  }
  b.block(
    [
      [-0.2, -0.18, 0],
      [0.2, -0.18, 0],
      [-0.2, 0.18, 0],
      [0.2, 0.18, 0],
      [-0.16, -0.18, -0.12],
      [0.16, -0.18, -0.12],
      [-0.16, 0.1, -0.05],
      [0.16, 0.1, -0.05],
    ],
    { bevel: 0.03 },
  );
  take('bowl', 'blue', 'bowl');
  // ---- the key with its big gear, outside the left wall: knock it off its hub and nothing holds the arm
  const k = key('saw', { parent: 'body', at: KEY, out: [1, 0, 0], size: 2.5 });
  k.node.shade = 'winch';
  nodes.push(k.node);
  parts.push(...k.parts);
  b.plate(cog(19, GEARS[0] - 0.09, GEARS[0] + 0.08, 0.62, 0.34), 0.09, 0.24, { bevel: 0.03 });
  take('key', 'blue', 'key gear');
  b.turned(
    [
      [0.62, 0.23],
      [0.62, 0.27, 1],
      [0.56, 0.3, 1],
      [0.2, 0.3],
    ],
    24,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take('key', 'blue', 'key plate', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  // ---- the tray on a pin with two big brass heads, with a lip
  node('tray', 'body', [TRAY[0], B(TRAY[1]), TRAY[2]], 'tray', [-0.1, 0, 0]);
  for (const s of both)
    side(
      b,
      [
        [0.3, 0.14],
        [-0.3, 0.14],
        [-0.42, -0.02],
        [-0.3, -0.42],
        [0.3, -0.42],
      ].map(([z, y]) => [z + HALF[2] * -1 - 0.0, y + B(TRAY[1]) + 0.05]),
      s > 0 ? 1.22 : -1.42,
      s > 0 ? 1.42 : -1.22,
      { bevel: 0.035 },
    );
  take('body', 'red', 'tray lugs');
  b.box(0, 0.0, -1.16, 2.36, 0.2, 2.06, { bevel: 0.045 });
  for (const s of both)
    side(
      b,
      [
        [0.06, 0.02],
        [-1.7, -0.05],
        [-0.1, -0.7],
      ],
      s > 0 ? 0.88 : -1.1,
      s > 0 ? 1.1 : -0.88,
      { bevel: 0.035 },
    );
  take('tray', 'red', 'tray');
  parts.push(
    ...pin('tray', { from: [-1.5, -0.1, -0.06], to: [1.5, -0.1, -0.06], r: 0.1, caps: 0.22, kind: 'brass', n: 14 }),
  );
  // It is a bin: only the one he throws next looks out of it.
  for (const s of both) b.box(s * 1.12, 0.46, -1.16, 0.16, 0.86, 2.06, { bevel: 0.035 });
  b.box(0, 0.46, -2.13, 2.2, 0.86, 0.16, { bevel: 0.035 });
  take('tray', 'red', 'tray lip');
  // ---- legs
  for (const s of both) {
    const n = s > 0 ? 'L' : 'R',
      [H, S, A, O] = ['thigh', 'shin', 'foot', 'toes'].map((x) => x + n);
    node(H, 'body', [s * HIP[0], B(HIP[1]), 0]);
    node(S, H, [0, -THIGH, 0]);
    node(A, S, [0, -SHIN, 0]);
    node(O, A, [0, 0.2 - ANKLE, 0.62], A);
    b.turned(
      [
        [0.0001, -0.44],
        [0.25, -0.36],
        [0.39, -0.2],
        [0.44, 0],
        [0.4, 0.18],
        [0.3, 0.32],
        [0.0001, 0.36],
      ],
      13,
    );
    take(H, 'steel', 'hip ball', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.block(
      [
        [0.36, -0.3, 0.33],
        [0.36, -0.3, -0.33],
        [0.47, -0.52, 0.43],
        [0.47, -0.52, -0.43],
        [0.47, -0.78, 0.43],
        [0.47, -0.78, -0.43],
        [0.4, -0.85, 0.3],
        [0.4, -0.85, -0.3],
      ].flatMap((p) => [p, [-p[0], p[1], p[2]]]),
      { bevel: 0.05 },
    );
    for (const e of both)
      side(
        b,
        [[0.41, -0.7], ...arc(0, -THIGH, 0.41, 0, -PI, 10), [-0.41, -0.7]],
        e > 0 ? 0.29 : -0.47,
        e > 0 ? 0.47 : -0.29,
        { bevel: 0.04 },
      );
    take(H, 'blue', 'thigh');
    for (const e of both)
      b.turned(
        [
          [0.25, 0],
          [0.25, 0.05, 1],
          [0.2, 0.09, 1],
          [0.112, 0.09],
          [0.1, 0.13, 1],
          [0, 0.14],
        ],
        12,
        { at: at(e * 0.47, -THIGH, 0, 0, 0, (-e * PI) / 2) },
      );
    take(H, 'brass', 'knee caps', {
      axis: [
        [0, -THIGH, 0],
        [1, 0, 0],
      ],
    });
    across(
      b,
      [
        [0.12, -0.27],
        [0.36, -0.27, 1],
        [0.38, -0.25, 1],
        [0.38, 0.25, 1],
        [0.36, 0.27, 1],
        [0.12, 0.27],
      ],
      0,
      0,
      14,
    );
    b.block(
      [
        [0.25, -0.22, 0.27],
        [0.25, -0.22, -0.27],
        [0.36, -0.52, 0.38],
        [0.36, -0.52, -0.38],
        [0.36, -0.82, 0.38],
        [0.36, -0.82, -0.38],
        [0.27, -0.95, 0.28],
        [0.27, -0.95, -0.28],
      ].flatMap((p) => [p, [-p[0], p[1], p[2]]]),
      { bevel: 0.045 },
    );
    take(S, 'blue', 'shin');
    b.turned(
      [
        [0.0001, -0.3],
        [0.17, -0.25],
        [0.27, -0.12],
        [0.3, 0],
        [0.26, 0.15],
        [0.2, 0.22],
        [0.2, 0.32],
      ],
      12,
      { at: at(0, -SHIN, 0) },
    );
    take(S, 'steel', 'ankle ball', {
      axis: [
        [0, -SHIN, 0],
        [0, 1, 0],
      ],
    });
    // The foot: a blue block that carries the cup, three steel toes on one pin.
    const Y = (y) => y - ANKLE;
    b.block(
      [
        [0.66, 0.07, 0.6],
        [0.66, 0.07, -0.62],
        [0.5, 0.07, -0.84],
        [0.66, 0.36, 0.56],
        [0.66, 0.36, -0.6],
        [0.5, 0.36, -0.8],
        [0.42, 0.6, 0.3],
        [0.42, 0.6, -0.42],
      ].flatMap(([x, y, z]) => [
        [x, Y(y), z],
        [-x, Y(y), z],
      ]),
      { bevel: 0.05 },
    );
    b.turned(
      [
        [0.42, Y(0.56)],
        [0.4, Y(0.68), 1],
        [0.35, Y(0.7), 1],
        [0.29, Y(0.66), 0.6],
      ],
      14,
    );
    take(A, 'blue', 'foot');
    b.box(0, Y(0.045), -0.1, 1.12, 0.09, 1.24, { bevel: 0.02 });
    take(A, 'black', 'sole');
    across(
      b,
      [
        [0.09, -0.68],
        [0.12, -0.66, 1],
        [0.12, 0.66, 1],
        [0.09, 0.68],
      ],
      Y(0.2),
      0.62,
      12,
    );
    take(A, 'brass', 'toe pin', {
      axis: [
        [0, Y(0.2), 0.62],
        [1, 0, 0],
      ],
    });
    for (const [x, long, w] of [
      [-0.45, 0.7, 0.2],
      [0, 0.82, 0.21],
      [0.45, 0.7, 0.2],
    ])
      b.block(
        [
          [-0.02, -0.2, 0.05],
          [0, 0.2, 0.12],
          [0, 0.24, 0.3],
          [-0.02, 0.11, long - 0.1],
          [-0.03, -0.02, long],
          [-0.03, -0.2, long],
        ].flatMap(([d, y, z]) => [
          [x - w - d, y, z],
          [x + w + d, y, z],
        ]),
        { bevel: 0.05 },
      );
    take(O, 'steel', 'toes');
  }
  // ---- sponges soaked in slime. The pile lies still, `load` is in play, `next` waits under it.
  const cast = (m) => {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      return m;
    },
    own = (nd, mesh, name) => {
      mesh.name = name;
      parts.push({ node: nd, mesh, name });
      return mesh;
    },
    pile = [],
    wet = [],
    C = 0.82;
  const lay = (x, y, z, turn, seed, slime, w = C, d = C) => {
    const m = at(x, y, z, 0, turn, 0);
    pile.push(block(w, C - 0.02, d, 0.1, 1).applyMatrix4(m));
    if (slime) wet.push(soak(w, C - 0.02, d, seed, 3, 0.8).applyMatrix4(m));
  };
  for (const x of [-0.5, 0.5])
    for (const z of [-0.66, -1.58])
      lay(x, 0.1 + C / 2, z, 0.04 * sin(x * 7 + z * 3), Math.abs(x * 5) + 1, false, 0.94, 0.86);
  const slime = goo({}),
    pileMeshes = [own('tray', sponge(join(pile)), 'pile')];
  node('load', undefined, [0, 0, 0]);
  const cube = block(CUBE, CUBE, CUBE, 0.12, 2),
    coat = join([soak(CUBE, CUBE, CUBE, 2, 5, 0.65), soak(CUBE, CUBE, CUBE, 11, 2, 0.45).rotateZ(PI)]),
    spongy = sponge(cube).material;
  node('next', 'tray', LOAD);
  const load = [
      own('load', cast(new T.Mesh(cube, spongy)), 'load'),
      own('load', cast(new T.Mesh(coat, slime)), 'load slime'),
    ],
    next = [
      own('next', cast(new T.Mesh(block(CUBE, CUBE, CUBE, 0.1, 1), spongy)), 'next'),
      own('next', cast(new T.Mesh(soak(CUBE, CUBE, CUBE, 2, 3, 0.65), slime)), 'next slime'),
    ];
  node('splat', undefined, [0, 0, 0]);
  own('splat', cast(new T.Mesh(splash(), slime)), 'splat');
  // ---- what he throws once he is a friend: parcels in cream cloth with a blue strap
  const parcel = () => {
    const bag = block(0.92, 0.72, 0.8, 0.2, 1),
      strap = [
        new T.BoxGeometry(0.16, 0.76, 0.84),
        new T.BoxGeometry(0.96, 0.76, 0.16),
        new T.BoxGeometry(0.3, 0.12, 0.2).translate(0, 0.4, 0),
      ],
      paint = (g, c) => {
        const k = clean3(g),
          n = k.attributes.position.count,
          a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) a.set(c, i * 3);
        k.setAttribute('color', new T.BufferAttribute(a, 3));
        return k;
      };
    return [paint(bag, [0.78, 0.62, 0.4]), ...strap.map((g) => paint(g, [0.02, 0.07, 0.36]))];
  };
  const cloth = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.8, sheen: 0.4 }),
    gift = own('load', cast(new T.Mesh(joinC(parcel()), cloth)), 'parcel'),
    gifts = own(
      'tray',
      cast(
        new T.Mesh(
          joinC(
            [
              [-0.5, 0.47, -0.7, 0.05],
              [0.5, 0.47, -0.7, -0.05],
              [-0.5, 0.47, -1.6, 0],
              [0.5, 0.47, -1.6, 0.04],
            ].flatMap(([x, y, z, r]) => parcel().map((g) => g.applyMatrix4(at(x, y, z, 0, r, 0)))),
          ),
          cloth,
        ),
      ),
      'parcels',
    );
  gift.visible = gifts.visible = false;
  // ---- rope and springs
  const winch = new Winch({
    c: [0, D, 0],
    r: 0.3,
    wire: 0.05,
    long: 4.6,
    x: -0.16,
    n: 52,
    sides: 5,
    material: rope({ color: '#c99e58' }),
  });
  own('body', winch.mesh, 'rope');
  const string = new Tube(10, 0.07, slime, 6);
  own('all', string.mesh, 'string');
  // Torsion springs: one leg rests on the frame, the other on the arm. Their turns count with the arm.
  const steel = steelSkin(),
    springs = both.map((s) => {
      const t = new Tube(38, 0.062, steel, 5);
      own('body', t.mesh, 'torsion spring');
      return { s, t };
    });
  // Paint suffers less on limbs than on the box: he looks used, not ruined.
  const scars = marks(nodes, parts);
  rub(parts);
  for (const p of parts)
    // goes out instead of flying when he bursts, see kit/burst.js
    if (['pile slime', 'load slime', 'next slime', 'splat', 'string'].includes(p.name)) p.mesh.userData.stays = true;
  // The tray tore off its pin: two stubs of brass, and on each a steel hook the blocks have pulled straight, nearly.
  stump({ nodes, parts }, { after: 'tray', parent: 'body', at: [0, B(TRAY[1]) - 0.1, TRAY[2] - 0.06] }, (b, take) => {
    for (const s of both) {
      b.turned(
        [
          [0.1, 0.86],
          [0.13, 1.0],
          [0.1, 1.06, 1],
          [0.1, 1.5],
          [0.2, 1.5, 1],
          [0.22, 1.54, 1],
          [0.2, 1.6, 1],
          [0, 1.62],
        ].map(([r, y, e]) => [r, y, e]),
        14,
        { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
      );
    }
    take('brass', 'pin stubs');
    strap(
      b,
      [
        [0.12, -0.1],
        [-0.08, -0.2],
        [-0.42, -0.34],
        [-0.78, -0.72],
        [-0.7, -1.02],
      ],
      0.34,
      0.09,
      { x: 1.02 },
    );
    strap(
      b,
      [
        [0.12, -0.1],
        [-0.02, -0.24],
        [-0.12, -0.7],
        [0.12, -1.06],
      ],
      0.34,
      0.09,
      { x: -1.02 },
    );
    take('steel', 'bent hooks');
  });
  return {
    nodes,
    parts,
    face,
    winch,
    string,
    springs,
    load,
    next,
    pile: pileMeshes,
    gift,
    gifts,
    marks: scars,
    mounts: [
      { node: 'key', at: [0, 0, 0.3], r: 0.95 },
      { node: 'tray', at: [1.55, -0.1, -0.06], r: 0.5 },
      { node: 'tray', at: [-1.55, -0.1, -0.06], r: 0.5 },
    ],
    core: { node: 'body', at: [0, 0, 1.6], r: 1.15 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 3.5, 0.2], r: 1.9, size: 0.5 } }],
  };
}
const clean3 = (g) => {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  return g.index ? g.toNonIndexed() : g;
};
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { strap, stump } from '../../kit/broken.js';
const joinC = (l) => mergeGeometries(l);
