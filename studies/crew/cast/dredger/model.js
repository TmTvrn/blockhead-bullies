// The dredger: a big red box with a face on three short, strong legs, and on his lid a crane that works. The turntable
// slews, a ram lifts the boom, a thick rope runs from the drum over the wheel at its tip to the hook, and on the hook
// hangs a pail of slime.
// The boom rests over his left shoulder, so the pail hangs beside him and the face is free.
// Mount: the eye where the pail hangs on the hook; it comes down to the height of a fist whenever he scoops.
// Joints: body > slew > jib > pulley, rod; slew > drum, ram; body > thigh0..2 > shin > foot (0 right front, 1 left
// front, 2 back); all: hook, pail > tub, blob, splat.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin, key, many } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { goo, liquid, rope, Tube } from '../../kit/stuff.js';
import { Winch } from '../../kit/acting/limbs.js';
import { splash, run, join } from '../../kit/acting/drips.js';
import { marks, rub } from './marks.js';
import { cable, strands, stump } from '../../kit/broken.js';
const { PI, cos, sin } = Math,
  both = [-1, 1];
export const MID = 3.85;
const HALF = [1.95, 1.5, 1.55];
export const HIPS = [
    [-1.15, -1.56, 0.72],
    [1.15, -1.56, 0.72],
    [0, -1.56, -0.95],
  ],
  THIGH = 1.3,
  SHIN = 1.3,
  ANKLE = 0.68,
  FEET = [
    [-1.75, 1.1],
    [1.75, 1.1],
    [0, -1.95],
  ];
export const SLEW = 1.5,
  PIVOT = [0, 0.56, 0.34],
  JIB = 3.0,
  WHEEL = 0.36,
  WIRE = 0.09,
  DRUM = [0, 0.6, -0.66],
  LUFF = 0.2,
  SIDE = 1.15,
  RAM = [0, 0.12, 0.98],
  LUG = [0, -0.5, 1.5]; // in the turntable; LUG on the boom; SIDE: where the boom rests
export const HANG = 0.9,
  EYE = 1.36,
  DEEP = 1.16,
  TUB = 1.2; // end of the rope to the eye of the pail, from there to its hinge, to its bottom; its radius
const X = at(0, 0, 0, 0, PI / 2, 0),
  side = (b, l, x0, x1, o = {}, holes = []) =>
    b.plate(
      l.map(([z, y]) => [-z, y]),
      x0,
      x1,
      { bevel: 0.045, ...o, at: X },
      holes.map((h) => h.map(([z, y]) => [-z, y])),
    );
const across = (b, l, y, z, n = 20, x = 0) => b.turned(l, n, { at: at(x, y, z, 0, 0, -PI / 2) }),
  mirror = (l) =>
    l.flatMap(([x, y, z]) => [
      [x, y, z],
      [-x, y, z],
    ]);
const arc = (z, y, r, a0, a1, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [z + r * cos(a), y + r * sin(a)];
  });
const cutBox = (w, h, d, c) =>
  both.flatMap((i) =>
    both.flatMap((j) =>
      both.flatMap((k) =>
        [
          [w - c, h, d - c],
          [w, h - c, d - c],
          [w - c, h - c, d],
        ].map(([x, y, z]) => [i * x, j * y, k * z]),
      ),
    ),
  );
const bowl = (r, h, n = 7) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = -PI / 2 + (i / n) * (PI / 2) * 0.86;
    return [
      (r * cos(a)) / cos(-PI / 2 + (PI / 2) * 0.86),
      (h * (sin(a) + 1)) / (1 + sin(-PI / 2 + (PI / 2) * 0.86)) - h,
    ];
  });

export function makeModel() {
  const b = new Board(),
    parts = [],
    nodes = [],
    take = (...a) => parts.push(b.take(...a)),
    node = (name, parent, p, shade = name, turn) =>
      nodes.push({ name, parent, at: p, shade, ...(turn ? { turn } : {}) });
  node('all', undefined, [0, 0, 0]);
  node('body', undefined, [0, MID, 0]);
  const [W, H, D] = HALF,
    F = D + 0.2;
  // ---- the box
  b.block(cutBox(W, H, D, 0.32), { bevel: 0.07 });
  take('body', 'red', 'box', { covered: (x, y, z) => z > D - 0.02 && Math.abs(x) < 1.3 && Math.abs(y) < 1.12 });
  b.turned(
    [
      [1.3, SLEW - 0.06],
      [1.3, SLEW, 1],
      [1.24, SLEW + 0.03, 1],
      [0, SLEW + 0.03],
    ],
    26,
  );
  b.box(0, -H - 0.04, 0, 2.9, 0.24, 2.3, { bevel: 0.05 });
  for (const [x, y, z] of HIPS)
    b.turned(
      [
        [0.36, y - 0.02],
        [0.52, y + 0.05, 1],
        [0.52, y + 0.2],
      ],
      18,
      { at: at(x, 0, z) },
    );
  take('body', 'black', 'ring and hip cups');
  b.plate(
    [
      [-1.4, -1.06],
      [-1.24, -1.22],
      [1.24, -1.22],
      [1.4, -1.06],
      [1.4, 1.06],
      [1.24, 1.22],
      [-1.24, 1.22],
      [-1.4, 1.06],
    ],
    D - 0.03,
    F,
    { bevel: 0.055 },
  );
  take('body', 'yellow', 'face plate');
  parts.push(
    ...many(
      [
        [-1.16, -1.0],
        [1.16, -1.0],
        [-1.16, 1.0],
        [1.16, 1.0],
      ],
      (p, i) => screw('body', { at: [...p, F], r: 0.105, spin: 0.7 + i * 1.3, n: 14 }),
    ),
  );
  for (const s of both)
    for (const [y, z] of [
      [1.0, 1.05],
      [-1.0, 1.05],
      [1.0, -1.05],
      [-1.0, -1.05],
    ])
      parts.push(...rivet('body', { at: [s * W, y, z], out: [s, 0, 0], r: 0.11, n: 8, gap: false }));
  const face = makeFace('walker', { node: 'body', size: 2.62, z: F, y: 0 });
  parts.push(...face.parts);
  const k = key('walker', { parent: 'body', at: [0, 0.05, -D], out: [0, 0, -1], size: 1.9 });
  nodes.push(k.node);
  parts.push(...k.parts);
  // ---- turntable: two thick cheeks carry boom and drum
  node('slew', 'body', [0, SLEW, 0]);
  b.turned(
    [
      [1.12, 0.02],
      [1.12, 0.17, 1],
      [1.05, 0.23, 1],
      [0, 0.23],
    ],
    26,
  );
  take('slew', 'steel', 'turntable', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  for (const s of both)
    side(
      b,
      [
        [-1.0, 0.16],
        [0.92, 0.16],
        [0.86, 0.46],
        ...arc(PIVOT[2], PIVOT[1] + 0.02, 0.36, 0.3, PI - 0.5, 6),
        ...arc(DRUM[2], DRUM[1], 0.3, 1.2, PI, 5),
        [-1.06, 0.34],
      ],
      s > 0 ? 0.56 : -0.84,
      s > 0 ? 0.84 : -0.56,
      { bevel: 0.05 },
    );
  b.box(0, 0.24, RAM[2] - 0.1, 0.5, 0.24, 0.4, { bevel: 0.04 });
  take('slew', 'blue', 'cheeks');
  parts.push(
    ...pin('slew', {
      from: [-0.84, PIVOT[1], PIVOT[2]],
      to: [0.84, PIVOT[1], PIVOT[2]],
      r: 0.13,
      caps: 0.24,
      kind: 'brass',
      n: 14,
    }),
    ...pin('slew', {
      from: [-0.84, DRUM[1], DRUM[2]],
      to: [0.84, DRUM[1], DRUM[2]],
      r: 0.08,
      caps: 0.16,
      kind: 'brass',
      n: 12,
    }),
  );
  node('drum', 'slew', DRUM, 'slew');
  across(
    b,
    [
      [0.09, -0.53],
      [0.5, -0.53, 1],
      [0.5, -0.43, 1],
      [0.3, -0.41],
      [0.3, 0.41],
      [0.5, 0.43, 1],
      [0.5, 0.53, 1],
      [0.09, 0.53],
    ],
    0,
    0,
    20,
  );
  take('drum', 'steel', 'drum', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  // ---- the boom: one thick red girder between a blue hub and a blue head
  node('jib', 'slew', PIVOT, 'jib', [-LUFF, 0, 0]);
  across(
    b,
    [
      [0.12, -0.52],
      [0.4, -0.52, 1],
      [0.44, -0.48, 1],
      [0.44, 0.48, 1],
      [0.4, 0.52, 1],
      [0.12, 0.52],
    ],
    0,
    0,
    20,
  );
  take('jib', 'blue', 'boom hub');
  b.block(
    mirror([
      [0.42, 0.36, 0.1],
      [0.42, -0.36, 0.1],
      [0.42, 0.38, 0.75],
      [0.42, -0.42, 0.75],
      [0.42, -0.42, 1.6],
      [0.33, 0.27, JIB - 0.42],
      [0.33, -0.25, JIB - 0.42],
    ]),
    { bevel: 0.055 },
  );
  take('jib', 'red', 'boom', { covered: (x, y, z) => z < 0.25 });
  for (const s of both)
    side(
      b,
      [
        [JIB - 0.85, 0.33],
        [JIB - 0.3, 0.33],
        ...arc(JIB, 0, 0.29, 1.1, -1.1, 7),
        [JIB - 0.3, -0.31],
        [JIB - 0.85, -0.31],
      ],
      s > 0 ? 0.18 : -0.38,
      s > 0 ? 0.38 : -0.18,
      { bevel: 0.04 },
    );
  b.box(0, 0.01, JIB - 0.68, 0.5, 0.62, 0.34, { bevel: 0.03 });
  for (const s of both)
    side(
      b,
      [[LUG[2] - 0.24, -0.3], [LUG[2] + 0.24, -0.3], ...arc(LUG[2], LUG[1], 0.17, 0, -PI, 6)],
      s > 0 ? 0.13 : -0.25,
      s > 0 ? 0.25 : -0.13,
      { bevel: 0.03 },
    );
  take('jib', 'blue', 'boom head');
  parts.push(
    ...pin('jib', { from: [-0.38, 0, JIB], to: [0.38, 0, JIB], r: 0.09, caps: 0.18, kind: 'brass', n: 14 }),
    ...pin('jib', {
      from: [-0.25, LUG[1], LUG[2]],
      to: [0.25, LUG[1], LUG[2]],
      r: 0.06,
      caps: 0.1,
      kind: 'brass',
      n: 10,
    }),
  );
  for (const s of both)
    parts.push(
      ...many(
        [
          [0.16, JIB - 0.7],
          [-0.14, JIB - 0.7],
        ],
        ([y, z]) => rivet('jib', { at: [s * 0.38, y, z], out: [s, 0, 0], r: 0.06, n: 7, gap: false }),
      ),
    );
  node('pulley', 'jib', [0, 0, JIB]);
  across(
    b,
    [
      [0.07, -0.15],
      [WHEEL + 0.12, -0.15, 1],
      [WHEEL + 0.12, -0.1, 1],
      [WHEEL - 0.01, -0.05],
      [WHEEL - 0.01, 0.05],
      [WHEEL + 0.12, 0.1, 1],
      [WHEEL + 0.12, 0.15, 1],
      [0.07, 0.15],
    ],
    0,
    0,
    20,
  );
  take('pulley', 'steel', 'pulley', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });
  // The ram under it: a cylinder on the turntable, a rod on the boom. Both lie along their own z.
  node('ram', 'slew', RAM);
  b.turned(
    [
      [0.0001, -0.1],
      [0.15, -0.07],
      [0.19, 0.05, 1],
      [0.19, 0.52, 1],
      [0.15, 0.56, 1],
      [0.1, 0.56],
    ],
    14,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take('ram', 'black', 'cylinder');
  node('rod', 'jib', [0, LUG[1], LUG[2]]);
  b.turned(
    [
      [0.095, 0],
      [0.095, 0.85],
      [0, 0.85],
    ],
    10,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  across(
    b,
    [
      [0.14, -0.12, 1],
      [0.14, 0.12, 1],
      [0, 0.12],
    ],
    0,
    0,
    12,
  );
  take('rod', 'chrome', 'rod');
  // ---- three legs: blue blocks, red knees, blue boots
  HIPS.forEach((h, i) => {
    const [Hn, S, A] = ['thigh', 'shin', 'foot'].map((x) => x + i);
    node(Hn, 'body', h);
    node(S, Hn, [0, -THIGH, 0]);
    node(A, S, [0, -SHIN, 0]);
    b.turned(
      [
        [0.0001, -0.42],
        [0.24, -0.35],
        [0.37, -0.2],
        [0.42, 0],
        [0.38, 0.18],
        [0.2, 0.36],
        [0.0001, 0.4],
      ],
      14,
    );
    take(Hn, 'steel', 'hip ball', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.block(
      mirror([
        [0.32, -0.26, 0.32],
        [0.32, -0.26, -0.32],
        [0.44, -0.46, 0.42],
        [0.44, -0.46, -0.42],
        [0.44, -0.86, 0.42],
        [0.44, -0.86, -0.42],
        [0.34, -0.95, 0.3],
        [0.34, -0.95, -0.3],
      ]),
      { bevel: 0.05 },
    );
    for (const e of both)
      side(
        b,
        [[0.36, -0.7], ...arc(0, -THIGH, 0.35, 0, -PI, 7), [-0.36, -0.7]],
        e > 0 ? 0.3 : -0.46,
        e > 0 ? 0.46 : -0.3,
        { bevel: 0.04 },
      );
    take(Hn, 'blue', 'thigh');
    for (const e of both)
      b.turned(
        [
          [0.2, 0],
          [0.2, 0.06, 1],
          [0.13, 0.1, 1],
          [0, 0.1],
        ],
        12,
        { at: at(e * 0.46, -THIGH, 0, 0, 0, (-e * PI) / 2) },
      );
    take(Hn, 'brass', 'knee pin', {
      axis: [
        [0, -THIGH, 0],
        [1, 0, 0],
      ],
    });
    // The knee: a red six-sided block that belongs to the shin.
    b.plate(
      circle(0.5, 6).map(([x, y]) => [x * 0.96, y]),
      -0.28,
      0.28,
      { bevel: 0.05, at: X },
    );
    take(S, 'red', 'knee');
    b.block(
      mirror([
        [0.24, -0.3, 0.26],
        [0.24, -0.3, -0.26],
        [0.38, -0.56, 0.38],
        [0.38, -0.56, -0.38],
        [0.42, -0.98, 0.42],
        [0.42, -0.98, -0.42],
        [0.3, -1.08, 0.3],
        [0.3, -1.08, -0.3],
      ]),
      { bevel: 0.05 },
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
        [0.2, 0.3],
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
    const Y = -ANKLE;
    b.block(
      mirror([
        [0.62, Y + 0.12, 0.6],
        [0.44, Y + 0.12, 0.82],
        [0.62, Y + 0.12, -0.6],
        [0.44, Y + 0.12, -0.74],
        [0.62, Y + 0.34, 0.56],
        [0.44, Y + 0.32, 0.78],
        [0.62, Y + 0.36, -0.58],
        [0.44, Y + 0.36, -0.7],
        [0.4, Y + 0.62, 0.34],
        [0.4, Y + 0.62, -0.42],
      ]),
      { bevel: 0.055 },
    );
    b.turned(
      [
        [0.4, Y + 0.56],
        [0.38, Y + 0.68, 1],
        [0.33, Y + 0.7, 1],
        [0.27, Y + 0.66, 0.6],
      ],
      16,
    );
    take(A, 'blue', 'boot');
    b.plate(
      [
        [-0.62, -0.62],
        [-0.44, -0.76],
        [0.44, -0.76],
        [0.62, -0.62],
        [0.62, 0.62],
        [0.44, 0.84],
        [-0.44, 0.84],
        [-0.62, 0.62],
      ].map(([x, z]) => [x * 0.98, -z * 0.98]),
      0,
      0.13,
      { bevel: 0.03, at: at(0, Y, 0, -PI / 2, 0, 0) },
    );
    take(A, 'black', 'sole');
  });
  // ---- the hook on the rope: a red block with a swivel, a steel hook under it. Its origin is the end of the rope.
  node('hook', undefined, [0, 5, 3.4], 'hook');
  b.turned(
    [
      [0.0001, -0.52],
      [0.16, -0.5, 1],
      [0.29, -0.38, 1],
      [0.29, -0.12, 1],
      [0.17, 0.03, 1],
      [0.1, 0.08],
    ],
    14,
  );
  take('hook', 'red', 'hook block');
  b.hose(
    [
      [0, -0.46, 0],
      [0, -0.62, 0.02],
      [0, -0.75, 0.18],
      [0, -0.92, 0.18],
      [0, -1.03, 0],
      [0, -0.93, -0.18],
      [0, -0.78, -0.19],
    ],
    0.075,
    8,
    { steps: 14 },
  );
  take('hook', 'steel', 'hook');
  // ---- the pail: two straps from one eye to the ends of its rim, the tub turns between them. Origin = the eye, where
  // it hangs on the hook.
  node('pail', undefined, [0, 4.3, 3.4], 'pail');
  b.plate(circle(0.27, 14), -0.08, 0.08, { bevel: 0.03 }, [circle(0.125, 10)]);
  const R = TUB + 0.07;
  for (const s of both) {
    b.block(
      [
        [0.08, -0.12, 0.13],
        [0.26, -0.16, 0.13],
        [R - 0.04, -EYE + 0.42, 0.13],
        [R + 0.16, -EYE + 0.42, 0.13],
      ].flatMap(([x, y, z]) => [
        [s * x, y, z],
        [s * x, y, -z],
      ]),
      { bevel: 0.03 },
    );
    b.block(
      [
        [R - 0.02, -EYE + 0.48, 0.18],
        [R + 0.16, -EYE + 0.48, 0.18],
        [R - 0.02, -EYE - 0.2, 0.18],
        [R + 0.16, -EYE - 0.2, 0.18],
      ].flatMap(([x, y, z]) => [
        [s * x, y, z],
        [s * x, y, -z],
      ]),
      { bevel: 0.035 },
    );
  }
  take('pail', 'red', 'straps');
  for (const s of both)
    b.turned(
      [
        [0.16, 0],
        [0.16, 0.07, 1],
        [0.08, 0.11],
        [0, 0.11],
      ],
      12,
      { at: at(s * (R + 0.16), -EYE, 0, 0, 0, (-s * PI) / 2) },
    );
  take('pail', 'brass', 'pail pin', {
    axis: [
      [0, -EYE, 0],
      [1, 0, 0],
    ],
  });
  node('tub', 'pail', [0, -EYE, 0], 'pail');
  {
    const out = bowl(TUB, DEEP).map(([r, y]) => [Math.max(r, 0.0001), y + 0.12]),
      inn = bowl(TUB - 0.12, DEEP - 0.12).map(([r, y]) => [Math.max(r, 0.0001), y + 0.12]);
    b.turned(
      [...out, [TUB + 0.05, 0.12, 1], [TUB + 0.05, 0.25, 1], [TUB, 0.29, 1], [TUB - 0.12, 0.25, 1], ...inn.reverse()],
      26,
    );
    for (const s of both)
      b.turned(
        [
          [0.2, 0],
          [0.2, 0.1, 1],
          [0.1, 0.1],
        ],
        12,
        { at: at(s * (TUB - 0.05), 0, 0, 0, 0, (-s * PI) / 2) },
      );
  }
  take('tub', 'blue', 'tub');
  // ---- slime: what is in the tub, what ran over its rim, one flying blob, the splash, the ribbon behind the swing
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
    slime = goo({});
  const juice = own(
    'tub',
    liquid(
      new T.LatheGeometry(
        bowl(TUB - 0.13, DEEP - 0.13)
          .map(([r, y]) => new T.Vector2(Math.max(r, 0.0001), y + 0.125))
          .concat([new T.Vector2(TUB - 0.13, 0.22)]),
        26,
      ),
      {},
    ),
    'juice',
  );
  const runs = own(
    'tub',
    cast(
      new T.Mesh(
        join(
          [
            [0.35, 0.6, 0.1],
            [0.8, 0.95, 0.13],
            [2.3, 0.7, 0.11],
            [3.5, 0.9, 0.12],
            [4.4, 0.5, 0.09],
            [5.6, 0.8, 0.12],
          ].map(([a, l, r]) => run(sin(a) * (TUB + 0.05), 0.28, cos(a) * (TUB + 0.05), l, r)),
        ),
        slime,
      ),
    ),
    'slime runs',
  );
  node('blob', undefined, [0, 0, 0]);
  own('blob', cast(new T.Mesh(new T.SphereGeometry(0.42, 14, 10), slime)), 'blob');
  node('splat', undefined, [0, 0, 0]);
  own('splat', cast(new T.Mesh(splash(8, 5), slime)), 'splat');
  const ribbon = new Tube(24, 0.27, slime, 7);
  own('all', ribbon.mesh, 'stream');
  // ---- ropes: one from the drum to the tip, one over the wheel down to the hook
  const hemp = rope({ color: '#c99e58' }),
    winch = new Winch({ c: DRUM, r: 0.3, wire: WIRE, long: 6, x: -0.05, pitch: 0.19, n: 48, sides: 7, material: hemp });
  own('slew', winch.mesh, 'rope to the tip');
  const line = new Tube(56, WIRE, hemp, 7);
  own('all', line.mesh, 'rope to the hook');
  // ---- what he waters once he is a friend: three tired flowers, and the water
  const tint = (g, c) => {
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g = g.index ? g.toNonIndexed() : g;
      const n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set(c, i * 3);
      g.setAttribute('color', new T.BufferAttribute(a, 3));
      return g;
    },
    leafy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const leaf = (s) =>
      new T.SphereGeometry(0.3, 8, 6).scale(1, 0.16, 0.5).applyMatrix4(at(s * 0.3, 0.6 + 0.12 * s, 0, 0, 0, s * 0.5)),
    stems = own(
      'all',
      cast(
        new T.InstancedMesh(
          mergeGeometries(
            [new T.CylinderGeometry(0.075, 0.1, 1.25, 8).translate(0, 0.625, 0), leaf(1), leaf(-1)].map((g) =>
              tint(g, [0.04, 0.27, 0.07]),
            ),
          ),
          leafy,
          3,
        ),
      ),
      'flower stems',
    );
  const heads = own(
    'all',
    cast(
      new T.InstancedMesh(
        mergeGeometries([
          ...Array.from({ length: 7 }, (_, i) =>
            tint(
              new T.SphereGeometry(0.27, 9, 6)
                .scale(1, 0.32, 0.62)
                .translate(0.4, 0.06, 0)
                .rotateY((i / 7) * 2 * PI),
              [0.95, 0.9, 0.78],
            ),
          ),
          tint(new T.SphereGeometry(0.26, 12, 8).scale(1, 0.7, 1).translate(0, 0.08, 0), [0.95, 0.48, 0.02]),
        ]),
        leafy,
        3,
      ),
    ),
    'flower heads',
  );
  const water = own(
    'all',
    new T.InstancedMesh(
      new T.SphereGeometry(1, 7, 5),
      new T.MeshPhysicalMaterial({ color: '#9fd4ff', roughness: 0.08, clearcoat: 1 }),
      30,
    ),
    'water',
  );
  water.frustumCulled = false;
  const garden = { stems, heads, water };
  for (const m of [stems, heads, water]) m.visible = false;
  const scars = marks(nodes, parts);
  rub(parts);
  for (const p of parts)
    if (
      ['juice', 'slime runs', 'blob', 'splat', 'stream', 'rope to the tip', 'rope to the hook', 'water'].includes(
        p.name,
      )
    )
      p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // Rope without a hook: it frayed right behind the wheel.
  stump({ nodes, parts }, { after: 'hook', parent: 'jib', at: [0, 0, JIB] }, (b, take) => {
    const r = WHEEL + 0.05,
      l = [
        [0, r * 0.7, r * 0.72],
        [0, 0.1, r + 0.02],
        [0, -0.3, r + 0.03],
        [0, -0.66, r - 0.05],
      ];
    cable(b, l, 0.085);
    strands(b, l, 0.1, { n: 6, long: 0.42 });
    take('yellow', 'rope end');
  });
  return {
    nodes,
    parts,
    face,
    winch,
    line,
    juice,
    runs,
    ribbon,
    garden,
    marks: scars,
    mounts: [
      { node: 'pail', at: [0, 0, 0], r: 0.6 },
      { node: 'hook', tool: ['hook', 'pail'], at: [0, -0.25, 0], r: 0.45 },
    ],
    core: { node: 'body', at: [0, 0, F], r: 1.4 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 1.9, 0.2], r: 2.3, size: 0.45 } }],
  };
}
