// The boxer: a red box of a champion on a tall steel coil over a blue tray. He is about 7.6 units tall, soles on y = 0, facing +z.
// Joints: tray (floor) > seat (rides on the sponge); tray > body (middle of the flange on top of the coil) > hips (belt and lower shell),
//   plate (the face), wheel (turns on y), upperL/R (shoulder ball) > foreL/R (elbow pin, turns on x) > fistL/R (wrist).
// The coil is no spring picture: acting.js bends it as an arc of true length and twists its wire with him. A cable runs through its
// middle from an eye in the seat to the winch in his head; the handwheel winds it up and that is what loads him.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { Tube, sponge, steelSkin } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
const { sin, cos, PI, abs, hypot, max, exp } = Math;
export const FLOOR = 0.455,
  PAD = 0.66,
  SEAT = 0.12,
  REST = 2.3,
  COIL = { r: 0.92, wire: 0.145, turns: 4 }; // tray floor, height of the sponge, of the seat on it, length of the coil at rest
export const SHOULDER = [1.78, 1.78, 0.2],
  UPPER = 1.3,
  FORE = 1.12,
  FIST = 0.68,
  WHEEL = { y: 4.02, r: 1.12, peg: 1.36 },
  PLATE = [0, 1.72, 1.47];
const chamfered = (w, h, d, c, y) =>
  [-1, 1].flatMap((i) =>
    [-1, 1].flatMap((j) =>
      [-1, 1].flatMap((k) => [
        [i * (w - c), y + j * h, k * d],
        [i * w, y + j * h, k * (d - c)],
      ]),
    ),
  );
const rounded = (w, h, c) => [
  [-w + c, -h],
  [w - c, -h],
  [w, -h + c],
  [w, h - c],
  [w - c, h],
  [-w + c, h],
  [-w, h - c],
  [-w, -h + c],
];

// How much the edges of each painted part have suffered. Restraint: only what hits things is worn to the crest.

export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    node = (name, parent, p, shade = name) => nodes.push({ name, parent, at: p, shade });
  const flat = (x, y, z, ry = 0) => at(x, y, z, -PI / 2, 0, ry),
    Y = [
      [0, 0, 0],
      [0, 1, 0],
    ],
    take = (n, kind, name, o) => parts.push(b.take(n, kind, name, o));
  node('tray', undefined, [0, 0, 0]);
  for (const i of [0, 1]) node('little' + i, undefined, [0, 0, 4.7], 'tray');
  node('seat', 'tray', [0, FLOOR + PAD, 0], 'tray');
  node('body', 'tray', [0, FLOOR + PAD + SEAT + REST, 0]);
  node('hips', 'body', [0, 0, 0], 'body');
  node('plate', 'body', PLATE, 'body');
  node('wheel', 'body', [0, WHEEL.y, 0]);

  // ---- the tray: a cast blue pan on four rubber feet, brass studs round its wall
  b.plate(rounded(1.78, 1.7, 0.42), 0.1, 0.44, { at: flat(0, 0, 0), bevel: 0.05, band: 0.1 });
  b.plate(rounded(1.7, 1.62, 0.4), 0.42, 0.66, { at: flat(0, 0, 0), bevel: 0.045, band: 0.05 }, [
    rounded(1.46, 1.38, 0.32),
  ]);
  take('tray', 'blue', 'tray');
  b.plate(rounded(1.48, 1.4, 0.32), 0.43, 0.46, { at: flat(0, 0, 0), bevel: 0.005 });
  take('tray', 'black', 'gasket');
  for (const i of [-1, 1])
    for (const k of [-1, 1])
      b.turned(
        [
          [0, 0],
          [0.3, 0],
          [0.34, 0.03, 0.4],
          [0.34, 0.12, 0.4],
        ],
        18,
        { at: at(i * 1.25, 0, k * 1.17) },
      );
  take('tray', 'black', 'sole');
  for (const s of [-1, 1])
    for (const x of [-1.05, -0.35, 0.35, 1.05])
      parts.push(
        ...rivet('tray', { at: [x, 0.27, s * 1.7], out: [0, 0, s], r: 0.09, kind: 'brass', n: 10, gap: false }),
        ...rivet('tray', { at: [s * 1.78, 0.27, x], out: [s, 0, 0], r: 0.09, kind: 'brass', n: 10, gap: false }),
      );
  // The sponge: a torn slab, wider at the bottom, its origin on the floor of the pan. acting.js squashes it.
  const slab = new T.BoxGeometry(2, 1, 2, 18, 6, 18),
    P = slab.attributes.position,
    n3 = (x, y, z) =>
      sin(x * 5.1 + sin(z * 4.3) * 1.4) * sin(z * 4.7 + y * 3) * 0.5 + 0.5 * sin(x * 9 + 2 + y * 5) * sin(z * 8.3 + 1);
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i),
      z = P.getZ(i);
    const y = P.getY(i),
      m = max(abs(x), abs(z)),
      l = (abs(x) ** 6 + abs(z) ** 6) ** (1 / 6) || 1,
      side = max(0, m - 0.75) * 4,
      top = max(0, y) * 2;
    x *= m / l;
    z *= m / l;
    const w = 1 + 0.05 * n3(x, y, z) - 0.1 * top * side * side,
      rim = 0.16 * exp(-(((hypot(x, z) - 1.02) / 0.14) ** 2)) * top;
    P.setXYZ(
      i,
      x * 1.37 * w,
      (y + 0.5) * PAD * (1 - 0.12 * side * top * top) + rim * (1 + 0.8 * n3(x, 0, z)),
      z * 1.3 * w,
    );
  }
  slab.computeVertexNormals();
  const pad = sponge(slab, { color: '#f39a16' });
  pad.position.y = FLOOR;
  parts.push({ node: 'tray', mesh: pad, name: 'sponge' });

  // ---- the seat of the coil, an eye for the cable in the middle
  b.turned(
    [
      [0.4, -0.05],
      [1.12, -0.05],
      [1.17, 0, 1],
      [1.17, 0.06, 1],
      [1.12, 0.1, 1],
      [1.06, 0.1, 1],
      [1.05, 0.02],
      [0.78, 0.02],
      [0.77, 0.1, 1],
      [0.72, 0.13, 1],
      [0.24, 0.13, 1],
      [0.2, 0.24, 1],
      [0.12, 0.26, 1],
      [0.1, 0.12],
    ],
    36,
  );
  take('seat', 'brass', 'seat', { axis: Y });

  // ---- the box: two red shells with a dark seam between them
  b.turned(
    [
      [0.74, -0.02],
      [0.74, 0.06, 1],
      [1.06, 0.06],
      [1.07, -0.06, 1],
      [1.11, -0.08, 1],
      [1.16, -0.04, 1],
      [1.16, 0.12],
    ],
    36,
  );
  b.turned(
    [
      [0.12, 0.2],
      [0.13, -0.02, 1],
      [0.24, 0, 1],
      [0.27, 0.06, 1],
      [0.76, 0.06],
    ],
    24,
  );
  take('hips', 'brass', 'coil cup', { axis: Y });
  // The belt he will never give back: brass, with a blank star on the buckle.
  b.plate(rounded(1.46, 1.16, 0.4), 0.06, 0.42, { at: flat(0, 0, 0), bevel: 0.045, band: 0.06 });
  take('hips', 'brass', 'belt');
  for (const s of [-1, 1]) {
    for (const x of [-0.8, 0.8])
      parts.push(...rivet('hips', { at: [x, 0.24, s * 1.16], out: [0, 0, s], r: 0.085, n: 10, gap: false }));
    for (const z of [-0.45, 0.45])
      parts.push(...rivet('hips', { at: [s * 1.46, 0.24, z], out: [s, 0, 0], r: 0.085, n: 10, gap: false }));
  }
  b.block(chamfered(1.52, 0.3, 1.17, 0.3, 0.75), { bevel: 0.03 });
  take('hips', 'black', 'gasket');
  b.block(chamfered(1.65, 0.235, 1.3, 0.34, 0.655), { bevel: 0.05, band: 0.09 });
  take('hips', 'red', 'lower shell');
  b.block(
    chamfered(1.65, 0, 1.3, 0.34, 0)
      .slice()
      .flatMap(([x, , z]) => [
        [x, 0.915, z],
        [x, 2.92, z],
        [x * 0.88, 3.15, z * 0.85],
      ])
      .filter((p, i, l) => l.findIndex((q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6) === i),
    { bevel: 0.05, band: 0.09 },
  );
  take('body', 'red', 'box');
  // Raised cheeks for the shoulders, a steel plaster over an old split.
  for (const s of [-1, 1]) {
    b.plate(rounded(0.84, 0.84, 0.26), 0, 0.09, {
      at: at(s * 1.64, SHOULDER[1], 0.08, 0, (s * PI) / 2, 0),
      bevel: 0.035,
    });
    for (const [x, y] of [
      [-0.68, -0.68],
      [0.68, -0.68],
      [0.68, 0.68],
      [-0.68, 0.68],
    ])
      parts.push(
        ...rivet('body', { at: [s * 1.73, SHOULDER[1] + y, 0.08 + x], out: [s, 0, 0], r: 0.065, n: 9, gap: false }),
      );
  }
  take('body', 'red', 'cheeks');
  {
    const M = at(0.98, 3.15, 0.45, -PI / 2, 0, 0.5);
    b.plate(rounded(0.36, 0.13, 0.05), -0.01, 0.045, { at: M, bevel: 0.014 });
    b.plate(rounded(0.36, 0.13, 0.05), 0.0, 0.085, { at: M.clone().multiply(at(0, 0, 0, 0, 0, 1.45)), bevel: 0.014 });
    take('body', 'steel', 'plaster');
    for (const x of [-0.27, 0.27])
      parts.push(
        ...rivet('body', {
          at: new T.Vector3(x, 0, 0.045).applyMatrix4(M).toArray(),
          out: [0, 1, 0],
          r: 0.045,
          n: 8,
          gap: false,
        }),
      );
  }
  // ---- the face, on a plate of its own
  b.plate(
    rounded(1.13, 1.13, 0.2).map(([x, y]) => [x, y + PLATE[1]]),
    1.2,
    1.36,
    { bevel: 0.03 },
  );
  take('body', 'black', 'face mount');
  b.plate(rounded(1.1, 1.1, 0.16), -0.14, 0, { bevel: 0.05, band: 0.09 });
  take('plate', 'yellow', 'face plate');
  [
    [-0.92, 0.92],
    [0.92, 0.92],
    [-0.92, -0.92],
    [0.92, -0.92],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, 0], r: 0.095, spin: 0.4 + i * 1.7 })));
  const face = makeFace('walker', { node: 'plate', size: 2.2, x: 0, y: 0.02, z: 0 });
  parts.push(...face.parts);
  // The buckle.
  b.turned(
    [
      [0.46, 0],
      [0.46, 0.09, 1],
      [0.41, 0.13, 1],
      [0.36, 0.09, 0.6],
      [0, 0.09],
    ],
    28,
    { at: at(0, 0.24, 1.14, PI / 2, 0, 0) },
  );
  take('hips', 'brass', 'buckle', {
    axis: [
      [0, 0.24, 0],
      [0, 0, 1],
    ],
  });
  b.plate(
    Array.from({ length: 10 }, (_, i) => {
      const a = PI / 2 + (i * PI) / 5,
        r = i % 2 ? 0.14 : 0.3;
      return [cos(a) * r, 0.24 + sin(a) * r];
    }),
    1.21,
    1.31,
    { bevel: 0.02 },
  );
  take('hips', 'red', 'star');
  // ---- behind: the winch housing, its drum axle and cooling slots
  b.plate(
    rounded(1.0, 0.86, 0.3).map(([x, y]) => [x, y + 1.95]),
    -0.02,
    0.12,
    { at: at(0, 0, -1.3, 0, PI, 0), bevel: 0.035 },
  );
  take('body', 'red', 'winch lid');
  b.turned(
    [
      [0.56, 0],
      [0.56, 0.1, 1],
      [0.5, 0.15, 1],
      [0.32, 0.15],
      [0.3, 0.24, 1],
      [0.24, 0.28, 1],
      [0, 0.29],
    ],
    28,
    { at: at(0, 2.1, -1.42, -PI / 2, 0, 0) },
  );
  take('body', 'brass', 'winch cap', {
    axis: [
      [0, 2.1, 0],
      [0, 0, 1],
    ],
  });
  for (const [x, y] of [
    [-0.82, 1.27],
    [0.82, 1.27],
    [-0.82, 2.63],
    [0.82, 2.63],
  ])
    parts.push(...screw('body', { at: [x, y, -1.42], out: [0, 0, -1], r: 0.075, spin: x * 3 + y, n: 12, gap: false }));
  for (const x of [-0.42, -0.14, 0.14, 0.42]) b.box(x, 1.32, -1.42, 0.1, 0.24, 0.03, { bevel: 0.01 });
  take('body', 'ink', 'slots');

  // ---- the neck of the winch and the handwheel on it
  b.turned(
    [
      [0.72, 3.13],
      [0.72, 3.26, 1],
      [0.66, 3.32, 1],
      [0.46, 3.32],
      [0.44, 3.46, 1],
      [0.38, 3.52, 1],
      [0.1, 3.52],
    ],
    30,
  );
  take('body', 'blue', 'collar');
  for (let i = 0; i < 6; i++) {
    const q = (i * PI) / 3 + 0.3;
    parts.push(
      ...rivet('body', {
        at: [sin(q) * 0.57, 3.32, cos(q) * 0.57],
        out: [0, 1, 0],
        r: 0.055,
        n: 8,
        kind: 'brass',
        gap: false,
      }),
    );
  }
  b.turned(
    [
      [0.2, 3.4],
      [0.2, 3.95, 0.3],
      [0.13, 3.97, 1],
      ...[4.06, 4.14, 4.22].flatMap((y) => [
        [0.13, y, 1],
        [0.105, y + 0.04],
      ]),
      [0.12, 4.3, 1],
      [0, 4.33],
    ],
    16,
  );
  take('body', 'steel', 'neck', { axis: Y });
  b.hose(
    Array.from({ length: 41 }, (_, i) => [sin((i * PI) / 20) * WHEEL.r, 0.05, cos((i * PI) / 20) * WHEEL.r]),
    0.135,
    10,
    { steps: 44 },
  );
  take('wheel', 'brass', 'rim', { axis: Y });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2,
      M = at(0, 0, 0, 0, a, 0);
    b.block(
      [
        [0.11, 0, 0.2],
        [-0.11, 0, 0.2],
        [0.11, 0.11, 0.2],
        [-0.11, 0.11, 0.2],
        [0.075, 0.005, 1.06],
        [-0.075, 0.005, 1.06],
        [0.075, 0.095, 1.06],
        [-0.075, 0.095, 1.06],
      ],
      { at: M, bevel: 0.025 },
    );
    b.turned(
      [
        [0.09, 1.16],
        [0.1, 1.3],
        [0.16, 1.33, 1],
        [0.17, 1.46, 0.6],
        [0.1, 1.54],
        [0, 1.55],
      ],
      14,
      { at: M.clone().multiply(at(0, 0.05, 0, PI / 2, 0, 0)) },
    );
  }
  take('wheel', 'brass', 'spokes and pegs');
  // The big nut that holds it: the spot to hit.
  b.turned(
    [
      [0.15, -0.06],
      [0.32, -0.05, 1],
      [0.34, 0.0, 1],
      [0.34, 0.12, 1],
      [0.28, 0.16, 1],
      [0.15, 0.17],
    ],
    22,
  );
  take('wheel', 'brass', 'hub', { axis: Y });
  b.plate(circle(0.25, 6), 0.16, 0.34, { at: flat(0, 0, 0), bevel: 0.025 }, [circle(0.135, 12)]);
  take('wheel', 'steel', 'nut');

  // ---- arms: ball in a socket, pin at the elbow, brass cuff at the wrist
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const U = 'upper' + n,
      F = 'fore' + n,
      H = 'fist' + n,
      side = at(s * 1.7, SHOULDER[1], SHOULDER[2], 0, 0, (-s * PI) / 2);
    node(U, 'body', [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]]);
    node(F, U, [0, UPPER, 0]);
    node(H, F, [0, FORE, 0]);
    b.turned(
      [
        [0.66, 0],
        [0.66, 0.1, 1],
        [0.6, 0.16, 1],
        [0.52, 0.17, 1],
        [0.44, 0.08],
      ],
      28,
      { at: side },
    );
    take('body', 'blue', 'socket');
    b.turned(
      [
        [0.5, 0.07],
        [0, 0.07],
      ],
      20,
      { at: side },
    );
    take('body', 'dark', 'pit');
    b.turned(
      [
        [0, -0.4],
        [0.17, -0.36],
        [0.31, -0.25],
        [0.39, -0.08],
        [0.39, 0.08],
        [0.33, 0.23],
        [0.27, 0.3],
      ],
      20,
    );
    take(U, 'steel', 'ball', { axis: Y });
    b.turned(
      [
        [0.27, 0.24],
        [0.33, 0.27, 1],
        [0.35, 0.33, 1],
        [0.3, 0.8, 0.4],
        [0.27, 0.86, 1],
        [0, 0.86],
      ],
      20,
    );
    for (const x of [-1, 1])
      b.plate(
        [
          [-0.24, 0.72],
          [0.24, 0.72],
          ...Array.from({ length: 9 }, (_, i) => {
            const a = (i * PI) / 8;
            return [cos(a) * 0.27, UPPER + sin(a) * 0.27];
          }),
        ],
        x * 0.27 - 0.075,
        x * 0.27 + 0.075,
        { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.025 },
      );
    take(U, 'blue', 'upper arm');
    parts.push(...pin(U, { from: [-0.345, UPPER, 0], to: [0.345, UPPER, 0], r: 0.09, caps: 0.15, n: 14 }));
    b.turned(
      [
        [0, -0.186],
        [0.25, -0.185, 1],
        [0.27, -0.165, 1],
        [0.27, 0.165, 1],
        [0.25, 0.185, 1],
        [0, 0.186],
      ],
      20,
      { at: at(0, 0, 0, 0, 0, PI / 2) },
    );
    b.turned(
      [
        [0.18, 0.05],
        [0.18, 0.34],
        [0.28, 0.36, 1],
        [0.31, 0.4, 1],
        [0.37, 0.82, 0.4],
      ],
      20,
    );
    take(F, 'blue', 'forearm');
    b.turned(
      [
        [0.36, 0.76],
        [0.5, 0.77, 1],
        [0.53, 0.8, 1],
        [0.53, 1.08, 1],
        [0.5, 1.12, 1],
        [0, 1.13],
      ],
      28,
    );
    take(F, 'brass', 'cuff', { axis: Y });
    for (let i = 0; i < 6; i++) {
      const q = (i * PI) / 3;
      parts.push(
        ...rivet(F, {
          at: [sin(q) * 0.525, 0.94, cos(q) * 0.525],
          out: [sin(q), 0, cos(q)],
          r: 0.06,
          n: 8,
          gap: false,
        }),
      );
    }
    // The fist, cast in one piece with four big fingers rolled in: y towards the knuckles, +z the back of the hand, thumb on the inside.
    b.turned(
      [
        [0, -0.05],
        [0.36, 0.02],
        [0.4, 0.2],
      ],
      18,
    );
    b.block(chamfered(0.6, 0.36, 0.44, 0.16, 0.5), { bevel: 0.05 });
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.335,
        l = [0.0, 0.07, 0.055, -0.04][s > 0 ? i : 3 - i],
        line = [
          [0.5, 0.3],
          [0.56, 0.62],
          [0.55, 0.98 + l],
          [0.4, 1.2 + l],
          [0.14, 1.29 + l],
          [-0.2, 1.26 + l],
          [-0.46, 1.1 + l],
          [-0.58, 0.84],
          [-0.55, 0.58],
          [-0.4, 0.42],
          [-0.1, 0.3],
        ];
      b.plate(
        line.map(([z, y]) => [-z, y]),
        x - 0.163,
        x + 0.163,
        { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.062, band: 0.05 },
      );
    }
    b.plate(
      [
        [-0.18, -0.42],
        [0.18, -0.42],
        [0.2, 0.2],
        [0.12, 0.42],
        [-0.08, 0.46],
        [-0.19, 0.3],
      ],
      -0.16,
      0.17,
      { at: at(-s * 0.32, 0.5, -0.6, 0, 0, s * 1.28), bevel: 0.065 },
    );
    b.block(chamfered(0.17, 0.26, 0.3, 0.08, 0), { at: at(-s * 0.62, 0.42, -0.3, 0.3, 0, 0), bevel: 0.05 });
    take(H, 'red', 'fist');
  }
  // ---- the coil and the cable, both in the tray's space; and two small sparring partners for the "Helps" clip only
  const coil = new Tube(COIL.turns * 18, COIL.wire, steelSkin(), 8),
    cable = new Tube(20, 0.055, new T.MeshPhysicalMaterial({ color: '#8d8a86', metalness: 1, roughness: 0.42 }), 6);
  parts.push({ node: 'tray', mesh: coil.mesh, name: 'coil' }, { node: 'tray', mesh: cable.mesh, name: 'cable' });
  const small = new T.BoxGeometry(2, 2, 2, 5, 5, 5),
    Q = small.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < Q.count; i++) {
    v.fromBufferAttribute(Q, i);
    v.multiplyScalar(1 / (abs(v.x) ** 5 + abs(v.y) ** 5 + abs(v.z) ** 5) ** 0.2);
    Q.setXYZ(i, v.x * 0.5, v.y * 0.42 + 0.42, v.z * 0.45);
  }
  small.computeVertexNormals(); // Two sponges with two eyes and two red gloves each.
  const black = new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
    red = new T.MeshPhysicalMaterial({ color: '#b3161a', roughness: 0.4, clearcoat: 0.5 }),
    guests = [0, 1].map((i) => {
      const m = sponge(small, { color: i ? '#f0a02c' : '#f7c23a' }),
        e = new T.InstancedMesh(new T.SphereGeometry(0.085, 10, 8), black, 2),
        g = new T.InstancedMesh(new T.SphereGeometry(0.2, 12, 9), red, 2);
      [-1, 1].forEach((s, k) => {
        e.setMatrixAt(k, new T.Matrix4().setPosition(s * 0.17, 0.56, 0.43));
        g.setMatrixAt(k, new T.Matrix4().setPosition(s * 0.46, 0.45, 0.42));
      });
      m.add(e, g);
      m.userData.gloves = g;
      m.visible = false;
      parts.push({ node: 'little' + i, mesh: m, name: 'guest' });
      return m;
    });
  const scars = marks(nodes, parts);
  rub(parts);
  return {
    nodes,
    parts,
    face,
    coil,
    cable,
    pad,
    guests,
    marks: scars,
    mounts: [{ node: 'wheel', at: [0, 0.15, 0], r: 0.9 }],
    core: { node: 'plate', at: [0, 0, 0], r: 1.15 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 4.7, 0], r: 1.5, size: 0.36 } }],
  };
}
