// The roller: a compact steam roller who wants the whole world flat and green. A red cab with the face high above a sponge drum, blue rubber wheels behind,
// a blue fork whose rams push the drum out and whose two flat steam cylinders swing it up over his head. The cab roof is his cap: it folds down over the face.
// Drawn standing at rest in his own space (tires on y = 0, facing +z, left = +x); `add` moves it to its joint. Fork, cylinders and rods are drawn pointing at +z and turned by acting.js.
//
// Joints: all > car (on the floor under the rear axle: he turns round it) > wheelL/R, drum > discs, body > cap (hinge C), stack, tray, armL/R (S) > ramL/R > pinL/R (the mount), cylL/R, rodL/R.
//   all > road, drops (what he spills), kid (Helps).
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { rubber, tire, liquid } from '../../kit/stuff.js';
import { road, drops, GREEN } from './slime.js';
import { sponge, DRUM } from './sponge.js';
import { little } from '../../kit/little.js';
import { path } from './path.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { sin, cos, PI, hypot, abs } = Math;
export { DRUM };
export const SIDE = [
    ['L', 1],
    ['R', -1],
  ],
  RW = 1.46,
  AXLE = [0, RW, -1.5],
  WHEELX = 2.06;
export const S = [1.93, 2.5, 0.45],
  HUB = [0, DRUM.r, 2.5],
  ARM = hypot(HUB[1] - S[1], HUB[2] - S[2]),
  STROKE = 1.3; // shoulder, drum axle, length of the fork, how far its rams go out
export const LEVER = 0.62,
  LEAN = 1.92,
  PEG = [1.93, 3.55, -2.05],
  ROD = 1.55; // the crank on the shoulder, its angle to the arm, tail end of the steam cylinder
export const CAP = [0, 3.75, -0.1],
  CAPR = 1.76,
  SHUT = 1.43; // hinge of the cap, inner radius, how far it folds down
export const STUD = { a: 1.7, r: 1.9 }; // steel stud on each end of the cap, angle and radius about its hinge: the fork eye fits over it (Surrender)
export const STACK = [0.62, 3.55, -2.08],
  TRAY = [0, 0.5, 0.61],
  FACE = [0, 3.66, 1.0];
const side = at(0, 0, 0, 0, -PI / 2, 0); // plates in [x, -z]; plates in [z, y] with x = -depth
const lift = (l, a, c) =>
  l.flatMap(([x, z]) => [
    [x, a, z],
    [x, c, z],
  ]);

export function makeModel() {
  const W = {
      all: [0, 0, 0],
      car: [0, 0, AXLE[2]],
      body: AXLE,
      drum: HUB,
      discs: HUB,
      cap: CAP,
      stack: STACK,
      tray: TRAY,
      road: [0, 0, 0],
      drops: [0, 0, 0],
      kid: [0, 0, 0],
    },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]);
  const add = (name, kind, label = kind, o = {}) => {
    const p = b.take(name, kind, label, o.axis ? { ...o, axis: [local(name, o.axis[0]), o.axis[1]] } : o);
    p.geometry.translate(...W[name].map((v) => -v));
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label) => {
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const fix = (make, name, p, o) => parts.push(...make(name, { at: local(name, p), ...o }));
  const X = (x, y, z, s) => at(x * s, y, z, 0, 0, (-s * PI) / 2); // lathe along x, pointing outwards on side s
  node('all');
  node('car', 'all');
  node('body', 'car');
  node('drum', 'car');
  node('discs', 'drum');
  node('cap', 'body');
  node('stack', 'body');
  node('tray', 'body');
  node('road', 'all');
  node('drops', 'all');
  node('kid', 'all');
  for (const [n, s] of SIDE) {
    const f = (p) => [p[0] * s, p[1], p[2]];
    W['wheel' + n] = [WHEELX * s, AXLE[1], AXLE[2]];
    W['arm' + n] = W['ram' + n] = f(S);
    W['pin' + n] = [S[0] * s, S[1], S[2] + ARM];
    W['cyl' + n] = f(PEG);
    W['rod' + n] = f(PEG);
    node('wheel' + n, 'car');
    node('arm' + n, 'body');
    node('ram' + n, 'arm' + n);
    node('pin' + n, 'ram' + n);
    node('cyl' + n, 'body');
    node('rod' + n, 'body');
  }

  // ---- chassis: one blue frame that carries axle, tray and cab
  b.block(
    lift(
      [
        [-1.3, -2.35],
        [1.3, -2.35],
        [1.3, 0.8],
        [1.02, 1.1],
        [-1.02, 1.1],
        [-1.3, 0.8],
      ],
      1.18,
      1.94,
    ),
    { bevel: 0.055, band: 0.09 },
  );
  add('body', 'blue', 'chassis');
  for (const s of [-1, 1]) {
    b.block(
      lift(
        [
          [1.24, -1.95],
          [1.5, -1.95],
          [1.5, -1.05],
          [1.24, -1.05],
        ].map(([x, z]) => [x * s, z]),
        1.0,
        1.9,
      ),
      { bevel: 0.05 },
    );
    add('body', 'black', 'axle box');
    b.turned(
      [
        [0.36, 0],
        [0.36, 0.1, 1],
        [0.3, 0.13, 1],
        [0.18, 0.13],
        [0.18, 0.6],
      ],
      18,
      { at: X(1.48, AXLE[1], AXLE[2], s) },
    );
    add('body', 'steel', 'axle', { axis: [AXLE, [1, 0, 0]] });
  }
  // ---- cab and tail
  const prof = [
    [1.0, 1.88],
    [1.0, 4.66],
    [0.72, 4.96],
    [-0.92, 4.96],
    [-1.28, 4.6],
    [-1.28, 1.88],
  ];
  b.plate(prof, -1.42, 1.42, { at: side, bevel: 0.055, band: 0.11 });
  add('body', 'red', 'cab');
  b.block(
    lift(
      [
        [-1.25, -1.2],
        [1.25, -1.2],
        [1.25, -2.32],
        [1.02, -2.56],
        [-1.02, -2.56],
        [-1.25, -2.32],
      ],
      1.9,
      3.52,
    ),
    { bevel: 0.055, band: 0.1 },
  );
  add('body', 'red', 'tail');
  for (const y of [2.12]) {
    b.block(
      lift(
        [
          [-1.33, -1.32],
          [1.33, -1.32],
          [1.33, -2.36],
          [1.06, -2.64],
          [-1.06, -2.64],
          [-1.33, -2.36],
        ],
        y - 0.09,
        y + 0.09,
      ),
      { bevel: 0.03, band: 0.04 },
    );
  }
  add('body', 'brass', 'tail band');
  // Fire door at the back: a real door with hinges and a latch.
  b.plate(
    [
      [-0.62, 2.38],
      [0.62, 2.38],
      [0.62, 3.05],
      [0.44, 3.24],
      [-0.44, 3.24],
      [-0.62, 3.05],
    ],
    2.5,
    2.64,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.035 },
  );
  add('body', 'black', 'back door');
  for (const y of [2.6, 3.0]) b.box(0.55, y, -2.65, 0.4, 0.13, 0.1, { bevel: 0.025 });
  b.box(-0.45, 2.8, -2.67, 0.14, 0.42, 0.12, { bevel: 0.03 });
  add('body', 'steel', 'hinges');
  for (const x of [-0.85, 0.85])
    for (const y of [2.5, 3.2]) fix(rivet, 'body', [x, y, -2.56], { out: [0, 0, -1], r: 0.08, gap: false, n: 8 });
  // Shoulders: a plate on the cab and a brass bearing the fork turns on. Pegs for the steam cylinders on the tail.
  for (const [, s] of SIDE) {
    b.plate(
      circle(0.58, 8, S[2], S[1]).map(([z, y]) => [z, y]),
      s > 0 ? -1.52 : 1.4,
      s > 0 ? -1.4 : 1.52,
      { at: side, bevel: 0.03 },
    );
    add('body', 'black', 'shoulder plate');
    b.turned(
      [
        [0.4, 0],
        [0.42, 0.03, 1],
        [0.42, 0.12, 1],
        [0.36, 0.17, 1],
        [0.24, 0.18],
        [0.24, 0.62],
      ],
      20,
      { at: X(1.5, S[1], S[2], s) },
    );
    add('body', 'brass', 'shoulder', { axis: [S, [1, 0, 0]] });
    b.block(
      lift(
        [
          [1.2, PEG[2] + 0.28],
          [1.44, PEG[2] + 0.2],
          [1.44, PEG[2] - 0.2],
          [1.2, PEG[2] - 0.28],
        ].map(([x, z]) => [x * s, z]),
        3.12,
        3.72,
      ),
      { bevel: 0.04 },
    );
    add('body', 'black', 'peg plate');
    b.turned(
      [
        [0.15, 0],
        [0.15, 0.62],
      ],
      14,
      { at: X(1.4, PEG[1], PEG[2], s) },
    );
    add('body', 'steel', 'peg', { axis: [PEG, [1, 0, 0]] });
    // The hinge the cap turns on.
    b.turned(
      [
        [0.3, -0.02],
        [0.3, 0.05],
      ],
      18,
      { at: X(1.42, CAP[1], CAP[2], s) },
    );
    add('body', 'black', 'collar');
    for (const [y, z] of [
      [2.16, -0.85],
      [2.16, 0.78],
    ])
      fix(rivet, 'body', [1.42 * s, y, z], { out: [s, 0, 0], r: 0.085, gap: false, n: 8 });
  }
  // ---- the face, upright on the front of the cab
  const F = at(...FACE),
    H = 1.22,
    c = 0.27,
    plate = (k) => [
      [-k + c, -k],
      [k - c, -k],
      [k, -k + c],
      [k, k - c],
      [k - c, k],
      [-k + c, k],
      [-k, k - c],
      [-k, -k + c],
    ],
    on = (x, y, z) => [x, y + FACE[1], z + FACE[2]];
  b.plate(plate(H * 1.06), -0.04, 0.07, { at: F, bevel: 0.03 });
  add('body', 'black', 'mount');
  b.plate(plate(H), 0.04, 0.22, { at: F, bevel: 0.06, band: 0.09 });
  add('body', 'yellow', 'face plate');
  [
    [-0.96, 0.96],
    [0.96, 0.96],
    [-0.96, -0.94],
    [0.96, -0.94],
  ].forEach(([x, y], i) => fix(screw, 'body', on(x, y, 0.22), { out: [0, 0, 1], r: 0.1, spin: 0.4 + i * 1.3, n: 14 }));
  W.face = FACE;
  nodes.push({ name: 'face', parent: 'body', at: local('body', FACE), shade: 'body' });
  const f0 = nodes.at(-1).at,
    face = makeFace('saw', { node: 'body', size: 2.32, x: f0[0], y: f0[1], z: f0[2] + 0.22 });
  parts.push(...face.parts); // in the space of the plate's own joint: burst.js throws one piece per joint, and eyes and mouth must stay in their plate. The joint 'face' only marks the core.

  // ---- the cap: two thick plates bent over the hinge line, cheeks down to the hinge, a brass boss each side
  {
    const dir = (a, r) => [CAP[2] + cos(a) * r, CAP[1] + sin(a) * r],
      a0 = 0.77,
      a1 = 1.535,
      a2 = 2.3,
      k = 1 / cos((a1 - a0) / 2);
    const seg = (x0, x1, u, v, r0, r1) =>
      b.block(
        [u, v].flatMap((a) =>
          [r0, r1].flatMap((r) => {
            const [z, y] = dir(a, r * k);
            return [
              [x0, y, z],
              [x1, y, z],
            ];
          }),
        ),
        { bevel: 0.045, band: 0.09 },
      );
    seg(-1.68, 1.68, a0 - 0.05, a1, CAPR, CAPR + 0.2);
    seg(-1.68, 1.68, a1, a2, CAPR, CAPR + 0.2);
    // A thicker brim along the front edge.
    for (const s of [-1, 1]) {
      const T0 = (r, a) => dir(a, r);
      const rim = [
          T0(1.86, a0 + 0.06),
          T0(1.86, a1),
          T0(1.86, a2 - 0.14),
          T0(0.36, a2 + 0.35),
          T0(0.36, PI + 0.5),
          T0(0.36, -PI / 2),
          T0(0.36, -0.4),
          T0(0.36, 0.2),
        ],
        mid = [0, 1].map((k) => rim.reduce((n, p) => n + p[k], 0) / rim.length);
      b.block(
        rim.flatMap(([z, y]) => [
          [s * 1.475, y, z],
          [s * 1.56, y, z],
          [s * 1.665, mid[1] + (y - mid[1]) * 0.93, mid[0] + (z - mid[0]) * 0.93],
        ]),
        { bevel: 0.03, band: 0.04 },
      );
    }
    add('cap', 'red', 'cap');
    {
      const [z, y] = dir(a0 - 0.06, CAPR * k + 0.1);
      b.box(0, 0, 0, 3.5, 0.3, 0.2, { at: at(0, y, z, -(a0 - 0.06) - 0.0), bevel: 0.05 });
    }
    add('cap', 'blue', 'brim');
    for (const s of [-1, 1]) {
      b.turned(
        [
          [0.26, 0],
          [0.28, 0.03, 1],
          [0.28, 0.08, 1],
          [0.2, 0.13, 1],
          [0.12, 0.14],
          [0, 0.14],
        ],
        18,
        { at: X(1.63, CAP[1], CAP[2], s) },
      );
      for (const a of [1.1, 1.95]) {
        const [z, y] = dir(a, 1.45);
        fix(rivet, 'cap', [1.665 * s, y, z], { out: [s, 0, 0], r: 0.08, gap: false, n: 8 });
      }
    }
    add('cap', 'brass', 'cap hinge', { axis: [CAP, [1, 0, 0]] });
    for (const s of [-1, 1]) {
      const [z, y] = dir(STUD.a, STUD.r);
      b.turned(
        [
          [0.17, 0],
          [0.17, 0.3],
          [0.13, 0.36, 1],
          [0, 0.36],
        ],
        14,
        { at: X(1.64, y, z, s) },
      );
    }
    add('cap', 'steel', 'cap stud');
  }

  // ---- one chimney
  {
    const [x, y, z] = STACK,
      o = { at: at(x, y, z) },
      ax = { axis: [STACK, [0, 1, 0]] };
    b.block(
      lift(
        [
          [-0.5, -0.4],
          [0.5, -0.4],
          [0.5, 0.4],
          [-0.5, 0.4],
        ].map(([a, d]) => [x + a, z + d]),
        y - 0.08,
        y + 0.08,
      ),
      { bevel: 0.03 },
    );
    add('body', 'black', 'chimney foot');
    b.turned(
      [
        [0.2, 0.0],
        [0.42, 0.06],
        [0.44, 0.1, 1],
        [0.44, 0.24, 1],
        [0.36, 0.32, 1],
        [0.32, 0.36],
        [0.29, 1.7],
        [0.29, 2.1],
        [0.35, 2.14, 1],
        [0.35, 2.26, 1],
        [0.31, 2.3],
        [0.36, 2.5],
        [0.52, 2.74, 1],
        [0.54, 2.8, 1],
        [0.54, 2.92, 1],
        [0.49, 2.97, 1],
        [0.41, 2.97, 1],
        [0.38, 2.9],
        [0.3, 2.55],
      ],
      20,
      o,
    );
    add('stack', 'brass', 'chimney', ax);
    b.turned(
      [
        [0.32, 2.62],
        [0, 2.62],
      ],
      16,
      o,
    );
    add('stack', 'dark', 'smoke hole');
  }

  // ---- the paint tray: a drawer on two rails, hung under the cab
  {
    const z = TRAY[2],
      y = TRAY[1],
      w = 1.7,
      d = 0.61,
      wall = (x0, x1, z0, z1, out = 0) =>
        b.block(
          [
            [x0, y + 0.02, z0],
            [x1, y + 0.02, z0],
            [x1, y + 0.02, z1],
            [x0, y + 0.02, z1],
            [x0 - (x1 - x0 < 1 ? 0 : 0), y + 0.5, z0 + out],
            [x1, y + 0.5, z0 + out],
            [x1, y + 0.5, z1 + out],
            [x0, y + 0.5, z1 + out],
          ],
          { bevel: 0.03, band: 0.05 },
        );
    b.block(
      lift(
        [
          [-w, z - d],
          [w, z - d],
          [w, z + d],
          [-w, z + d],
        ],
        y - 0.02,
        y + 0.1,
      ),
      { bevel: 0.03 },
    );
    wall(-w, w, z - d, z - d + 0.1);
    wall(-w, w, z + d - 0.1, z + d);
    wall(-w, -w + 0.1, z - d + 0.08, z + d - 0.08);
    wall(w - 0.1, w, z - d + 0.08, z + d - 0.08);
    add('tray', 'blue', 'tray');
    for (const s of [-1, 1]) {
      b.box(s * 0.75, 1.1, -0.92, 0.2, 0.14, 2.9, { bevel: 0.025 });
      b.box(s * 0.75, 0.86, 0.06, 0.2, 0.5, 0.16, { bevel: 0.025 });
    }
    add('tray', 'black', 'rails');
    const g = new T.BoxGeometry(2 * w - 0.2, 0.36, 2 * d - 0.2),
      l = liquid(g, { color: GREEN, deep: '#2f7d08', level: 0.72 });
    l.position.set(0, 0.27, 0);
    W.slop = l;
    own('tray', l, 'paint');
  }

  // ---- fork: blue sleeve with a crank, steel ram with a brass eye, and the pin that holds the drum
  for (const [n, s] of SIDE) {
    const A = 'arm' + n,
      B = 'ram' + n,
      x = S[0] * s,
      [, y, z] = S,
      e = z + ARM,
      ly = Math.sin(LEAN) * LEVER,
      lz = Math.cos(LEAN) * LEVER;
    b.block(
      [
        [-0.2, -0.3, 0.1],
        [0.2, -0.3, 0.1],
        [0.2, 0.3, 0.1],
        [-0.2, 0.3, 0.1],
        [-0.2, -0.24, 1.72],
        [0.2, -0.24, 1.72],
        [0.2, 0.24, 1.72],
        [-0.2, 0.24, 1.72],
      ].map(([a, c, d]) => [x + a, y + c, z + d]),
      { bevel: 0.05, band: 0.08 },
    );
    b.turned(
      [
        [0.35, -0.2],
        [0.42, -0.12],
        [0.42, 0.0],
        [0.33, 0.2],
      ],
      18,
      { at: X(S[0], y, z, s) },
    );
    b.block(
      [-0.13, 0.13].flatMap((d) =>
        [
          [-0.3, 0.06],
          [0.3, 0.16],
          [lz - 0.16, ly + 0.02],
          [lz + 0.16, ly + 0.02],
          [lz - 0.08, ly + 0.16],
          [lz + 0.08, ly + 0.16],
        ].map(([a, c]) => [x + d, y + c, z + a]),
      ),
      { bevel: 0.04, band: 0.06 },
    );
    add(A, 'blue', 'fork arm');
    b.block(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].flatMap(([i, j]) => [1.6, 1.82].map((d) => [x + i * 0.25, y + j * 0.29, z + d])),
      { bevel: 0.035 },
    );
    add(A, 'black', 'collar');
    b.turned(
      [
        [0, 0],
        [0.24, 0, 1],
        [0.26, 0.03, 1],
        [0.26, 0.1, 1],
        [0.2, 0.15, 1],
        [0, 0.16],
      ],
      16,
      { at: X(S[0] + 0.19, y, z, s) },
    );
    b.turned(
      [
        [0, -0.22],
        [0.11, -0.22, 1],
        [0.12, -0.19, 1],
        [0.12, 0.19, 1],
        [0.11, 0.22, 1],
        [0, 0.22],
      ],
      14,
      { at: X(S[0], y + ly, z + lz, s) },
    );
    add(A, 'brass', 'fork cap', {
      axis: [
        [x, y, z],
        [1, 0, 0],
      ],
    });
    b.box(x, y, z + 1.22, 0.24, 0.3, 1.86, { bevel: 0.03 });
    add(B, 'chrome', 'ram');
    b.turned(
      [
        [0.2, -0.22],
        [0.4, -0.22, 1],
        [0.44, -0.18, 1],
        [0.44, 0.14, 1],
        [0.38, 0.2, 1],
        [0.2, 0.2],
      ],
      20,
      { at: X(S[0], y, e, s) },
    );
    b.block(
      [
        [-0.17, -0.2, -0.62],
        [0.17, -0.2, -0.62],
        [0.17, 0.2, -0.62],
        [-0.17, 0.2, -0.62],
        [-0.17, -0.26, -0.24],
        [0.17, -0.26, -0.24],
        [0.17, 0.26, -0.24],
        [-0.17, 0.26, -0.24],
      ].map(([a, c, d]) => [x + a, y + c, e + d]),
      { bevel: 0.03 },
    );
    add(B, 'brass', 'fork eye', {
      axis: [
        [x, y, e],
        [1, 0, 0],
      ],
    });
    b.turned(
      [
        [0, -0.6],
        [0.17, -0.6, 1],
        [0.19, -0.56],
        [0.19, 0.2],
      ],
      14,
      { at: X(S[0], y, e, s) },
    );
    b.block(
      [...circle(0.31, 6), ...circle(0.28, 6)].map(([a, c], i) => [x + s * (i < 6 ? 0.2 : 0.4), y + a, e + c]),
      { bevel: 0.035, band: 0.05 },
    );
    add('pin' + n, 'steel', 'drum pin', {
      axis: [
        [x, y, e],
        [1, 0, 0],
      ],
    });
    // Steam cylinder and its rod, both pointing forward from the peg on the tail.
    const o = { at: at(PEG[0] * s, PEG[1], PEG[2], PI / 2) },
      ax = {
        axis: [
          [PEG[0] * s, PEG[1], PEG[2]],
          [0, 0, 1],
        ],
      };
    b.turned(
      [
        [0, -0.3],
        [0.17, -0.3, 1],
        [0.22, -0.25, 1],
        [0.22, -0.1],
        [0.22, 1.1],
        [0.22, 1.24],
      ],
      16,
      o,
    );
    add('cyl' + n, 'blue', 'cylinder');
    b.turned(
      [
        [0.11, 1.4],
        [0.22, 1.4, 1],
        [0.26, 1.36, 1],
        [0.26, 1.2, 1],
        [0.22, 1.16, 1],
      ].reverse(),
      16,
      o,
    );
    b.turned(
      [
        [0.21, 0.26],
        [0.25, 0.28, 1],
        [0.25, 0.42, 1],
        [0.21, 0.44],
      ],
      16,
      o,
    );
    b.turned(
      [
        [0.2, 0],
        [0.2, 0.05, 1],
        [0.12, 0.09, 1],
        [0, 0.1],
      ],
      14,
      { at: X(PEG[0] + 0.21, PEG[1], PEG[2], s) },
    );
    add('cyl' + n, 'brass', 'cylinder rings', ax);
    b.turned(
      [
        [0, -ROD],
        [0.1, -ROD, 1],
        [0.1, -0.1],
      ],
      12,
      o,
    );
    b.turned(
      [
        [0.1, -0.16],
        [0.18, -0.15, 1],
        [0.2, -0.12, 1],
        [0.2, 0.12, 1],
        [0.18, 0.15, 1],
        [0.1, 0.16],
      ],
      14,
      { at: X(PEG[0], PEG[1], PEG[2], s) },
    );
    add('rod' + n, 'chrome', 'rod', ax);
    // ---- wheels
    const w = 'wheel' + n,
      wx = WHEELX * s;
    own(w, rubber(tire({ r: 1.42, width: 0.9, lugs: 14 })), 'tire');
    b.plate(
      circle(0.93, 20),
      0.2,
      0.32,
      { at: at(wx, AXLE[1], AXLE[2], 0, (s * PI) / 2, 0), bevel: 0.03 },
      Array.from({ length: 5 }, (_, i) => circle(0.2, 10, sin((i * 2 * PI) / 5) * 0.6, cos((i * 2 * PI) / 5) * 0.6)),
    );
    b.turned(
      [
        [0.8, 0.31],
        [0.92, 0.32, 1],
        [0.95, 0.36, 1],
        [0.95, 0.42, 1],
        [0.89, 0.45, 1],
        [0.82, 0.42, 1],
        [0.8, 0.31],
      ],
      28,
      { at: at(wx, AXLE[1], AXLE[2], 0, 0, (-s * PI) / 2) },
    );
    b.turned(
      [
        [0.4, 0.3],
        [0.38, 0.4, 1],
        [0.3, 0.46, 1],
        [0.24, 0.47],
        [0.22, 0.6, 1],
        [0.15, 0.66, 1],
        [0, 0.67],
      ],
      20,
      { at: at(wx, AXLE[1], AXLE[2], 0, 0, (-s * PI) / 2) },
    );
    add(w, 'red', 'wheel').covered = (x) => abs(x) < 0.235; // the back of the spokes lies against the dark hub
    b.turned(
      [
        [0.95, -0.3],
        [0.95, 0.16],
        [0, 0.16],
      ],
      24,
      { at: at(wx, AXLE[1], AXLE[2], 0, 0, (-s * PI) / 2) },
    );
    b.turned(
      [
        [0, -0.26],
        [0.95, -0.26],
      ],
      24,
      { at: at(wx, AXLE[1], AXLE[2], 0, 0, (-s * PI) / 2) },
    );
    add(w, 'dark', 'dark hub');
    // ---- end of the drum: a steel plate with a brass boss
    b.turned(
      [
        [0.62, -0.1],
        [0.8, -0.1],
        [0.82, -0.06, 1],
        [0.82, 0.02, 1],
        [0.76, 0.07, 1],
        [0.4, 0.07],
      ],
      26,
      { at: X(DRUM.half + 0.02, HUB[1], HUB[2], s) },
    );
    add('discs', 'steel', 'drum plate', { axis: [HUB, [1, 0, 0]] }).covered = (x) => abs(x) < DRUM.half - 0.05; // inside the sponge
    b.turned(
      [
        [0.4, 0.05],
        [0.42, 0.08, 1],
        [0.38, 0.12, 1],
        [0.28, 0.12, 1],
        [0.26, 0.14],
        [0.26, 0.18],
      ],
      20,
      { at: X(DRUM.half + 0.02, HUB[1], HUB[2], s) },
    );
    add('discs', 'brass', 'drum boss', { axis: [HUB, [1, 0, 0]] });
    b.turned(
      [
        [0.26, 0.18],
        [0, 0.18],
      ],
      12,
      { at: X(DRUM.half + 0.02, HUB[1], HUB[2], s) },
    );
    add('discs', 'steel', 'drum end');
    for (let i = 0; i < 5; i++) {
      // hex bolts with a plain low dome: the kit's dome costs 80 triangles, this one 30
      const p = [(DRUM.half + 0.085) * s, HUB[1] + cos((i * 2 * PI) / 5) * 0.6, HUB[2] + sin((i * 2 * PI) / 5) * 0.6],
        r = 0.095;
      parts.push(
        ...bolt('discs', { at: local('discs', p), out: [s, 0, 0], r, kind: 'steel', gap: false })
          .filter((q) => q.name === 'bolt')
          .map((q) => Object.assign(q, { covered: (x) => abs(x) < DRUM.half + 0.095 })),
      );
      b.turned(
        [
          [r * 0.76, r * 0.618],
          [r * 0.68, r * 0.69, 1],
          [0, r * 0.71],
        ],
        10,
        { at: X(...p.map((v, k) => (k ? v : abs(v))), s) },
      );
    }
    add('discs', 'steel', 'bolt face', { axis: [HUB, [1, 0, 0]] });
  }
  const drum = sponge();
  own('drum', drum.mesh, 'sponge');
  const way = road(),
    wet = drops();
  way.mesh.position.y = 0.03;
  own('road', way.mesh, 'road');
  const lane = path();
  own('road', lane.mesh, 'path');
  const kids = little(1);
  own('all', kids, 'little ones');
  own('drops', wet.mesh, 'drops');
  own('drops', wet.flat, 'drops on the floor');

  // ---- somebody small who likes a green road: the first one, which nobody shows any more (kit/little.js). It stays, because its paint has a place on his sheet and all other paint would move without it.
  {
    const o = { bevel: 0.05 },
      soft = () => {
        for (let i = 0; i < b.kind.length; i += 4) b.kind[i] *= 0.2;
      };
    b.block(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].flatMap(([i, j]) => [
        [i * 0.36, 0.24, j * 0.32],
        [i * 0.44, 0.46, j * 0.38],
        [i * 0.42, 1.02, j * 0.36],
        [i * 0.28, 1.2, j * 0.24],
      ]),
      o,
    );
    soft();
    add('kid', 'red', 'kid');
    for (const s of [-1, 1]) {
      b.box(s * 0.23, 0.13, 0.05, 0.32, 0.26, 0.6, { bevel: 0.05 });
      b.block(
        [
          [0.38, 0.86],
          [0.54, 0.74],
          [0.8, 1.3],
          [0.62, 1.38],
        ].flatMap(([x, y]) => [-0.1, 0.1].map((z) => [x * s, y, z])),
        { bevel: 0.03 },
      );
    }
    soft();
    add('kid', 'blue', 'kid feet');
    b.plate(
      [
        [-0.3, 0.5],
        [0.3, 0.5],
        [0.34, 0.56],
        [0.33, 0.94],
        [0.28, 0.99],
        [-0.28, 0.99],
        [-0.33, 0.94],
        [-0.34, 0.56],
      ],
      0.34,
      0.42,
      { bevel: 0.02 },
    );
    soft();
    add('kid', 'yellow', 'kid face');
    for (const s of [-1, 1]) b.box(s * 0.15, 0.82, 0.42, 0.13, 0.15, 0.02, { bevel: 0 });
    b.block(
      [
        [-0.17, 0.68],
        [0.17, 0.68],
        [0.09, 0.58],
        [-0.09, 0.58],
      ].flatMap(([x, y]) => [0.41, 0.43].map((z) => [x, y, z])),
      { bevel: 0 },
    );
    add('kid', 'black', 'kid eyes');
    for (const p of parts) if (p.node === 'kid') p.geometry.scale(1.2, 1.2, 1.2);
  }

  const cracks = crackLight(local);
  own('body', cracks, 'cracks');
  const worn = marks(nodes, parts, { local, on });
  rub(parts);
  for (const p of parts)
    if (['paint', 'road', 'path', 'drops', 'drops on the floor'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // A drum pin is gone: the clip that kept it in is bent wide open.
  for (const s of [-1, 1])
    broke.stump(
      { nodes, parts },
      {
        after: s > 0 ? 'pinL' : 'pinR',
        parent: s > 0 ? 'ramL' : 'ramR',
        at: [s * 0.2, 0.05, 2.45],
        turn: broke.facing([s, 0, 0.2]),
      },
      (b, take) => {
        broke.strap(
          b,
          [
            [-0.05, -0.05],
            [0.42, -0.02],
            [0.66, -0.4],
          ],
          0.34,
          0.1,
          { tear: 0.1 },
        );
        take('steel', 'bent clip');
      },
    );
  return {
    nodes,
    parts,
    face,
    W,
    drum,
    way,
    lane,
    kids,
    wet,
    slop: W.slop,
    cracks,
    marks: worn,
    mounts: [
      { node: 'pinL', at: [0.3, 0, 0], r: 0.5 },
      { node: 'pinR', at: [-0.3, 0, 0], r: 0.5 },
    ],
    core: { node: 'face', at: [0, 0, 0.22], r: 1.2 },
    sockets: [
      { fx: 'steam', node: 'stack', live: 'smoke', o: { at: [0, 3.0, 0], dir: [0, 1, -0.3], r: 0.3 } },
      ...[1, -1].map((s) => ({
        fx: 'steam',
        node: 'body',
        live: 'side',
        o: { at: local('body', [s * 1.5, 2.2, -2.4]), dir: [s, 0.1, -0.5], r: 0.24 },
      })),
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: local('body', [0, 6.3, 0]), r: 1.6, size: 0.36 } },
      ...[-1.2, 0, 1.2].map((x) => ({
        fx: 'swish',
        node: 'drum',
        live: 'whirl',
        o: { at: [x, 0, 0], r: x ? 1.42 : 1.6, r0: x ? 1.12 : 1.3, teeth: 7, thick: 0.1, color: '#a6ee2a' },
      })),
    ],
  };
}
// Light breaking out of the cab just before he bursts. The pieces lie in the order in which they break open, so that drawRange lets them grow; `set(k)`, 0..1.
function crackLight(local) {
  const L = [],
    run = (l, place, first, w = 0.075) => {
      for (let i = 0; i < l.length - 1; i++) {
        const [a, b] = [l[i], l[i + 1]],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          len = hypot(dx, dy),
          wa = i ? w : 0.006,
          wb = i < l.length - 2 ? w : 0.006,
          n = [-dy / len, dx / len],
          c = [
            [a[0] + n[0] * wa, a[1] + n[1] * wa],
            [a[0] - n[0] * wa, a[1] - n[1] * wa],
            [b[0] - n[0] * wb, b[1] - n[1] * wb],
            [b[0] + n[0] * wb, b[1] + n[1] * wb],
          ].map(place);
        L.push({ at: first + i, p: [0, 1, 2, 0, 2, 3].flatMap((k) => local('body', c[k])) });
      }
    };
  for (const s of [-1, 1]) {
    const cheek = ([z, y]) => [s * 1.432, y, z],
      tail = ([z, y]) => [s * 1.262, y, z];
    run(
      [
        [0.95, 3.4],
        [0.6, 3.2],
        [0.5, 3.5],
        [0.1, 3.35],
        [-0.2, 3.1],
      ],
      cheek,
      0,
    );
    run(
      [
        [0.6, 3.2],
        [0.7, 2.9],
        [0.98, 2.75],
      ],
      cheek,
      2,
    );
    run(
      [
        [-0.4, 4.3],
        [-0.6, 3.9],
        [-0.45, 3.5],
        [-0.9, 3.0],
        [-0.8, 2.4],
      ],
      cheek,
      3,
    );
    run(
      [
        [-1.3, 3.0],
        [-1.6, 2.8],
        [-1.75, 3.1],
        [-2.2, 2.9],
      ],
      tail,
      6,
    );
  }
  run(
    [
      [1.17, 4.06],
      [0.93, 3.95],
      [0.84, 3.66],
    ],
    ([x, y]) => [x, y, 1.226],
    2,
  );
  run(
    [
      [-1.18, 2.97],
      [-0.92, 2.91],
      [-0.8, 2.57],
    ],
    ([x, y]) => [x, y, 1.226],
    5,
  );
  run(
    [
      [0.34, 2.49],
      [0.48, 2.8],
      [0.23, 2.97],
    ],
    ([x, y]) => [x, y, 1.226],
    6,
  );
  L.sort((a, b) => a.at - b.at);
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      L.flatMap((l) => l.p),
      3,
    ),
  );
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide }));
  m.castShadow = false;
  m.visible = false;
  m.set = (k) => g.setDrawRange(0, 6 * Math.round(L.length * Math.min(1, k)));
  return m;
}
