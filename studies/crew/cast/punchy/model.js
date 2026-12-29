// Punchy: a squat red box on two blue boots, and one blue fist that is bigger than he is, on a brass scissor lattice at his left side.
// He is 4.3 units tall, soles on y = 0, facing +z.
// Joints: all > body (middle of the box) > grip (carrying handle, hinge along x), key (right side), turret (drum on his left, turns on x)
//   > arm (king-pin with a latch, turns on y; this is where it comes off) > bar0a..bar4b (ten bars of the lattice), wrist (end frame)
//   > glove (ball joint). all > bootL/R, legL/R (rods that slide up into him).
// The lattice is solved: one angle opens all five crosses at once, and its outer pins slide in the slots of both end frames.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { sponge } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
const { sin, cos, PI, abs, max, min, hypot, sqrt } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
export const STAND = 2.32,
  HALF = [1.65, 1.25, 1.12],
  HIP = [0.84, -1.12, 0],
  ANKLE = 0.8,
  ROD = 1.75;
export const SHOULDER = [2.42, 0.0, -0.55],
  RAIL = 0.42,
  CELLS = 5,
  BAR = 1.3,
  BALL = 0.36,
  SHUT = 1.4,
  OPEN = 0.47,
  LONG = CELLS * BAR * cos(OPEN); // lattice angle folded and stretched
export const PLATE = [0, 0.02, 1.27];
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

// ---- the glove, as a formula: mitt, rolled-in fingers and thumb are blobs that touch in a sharp crease. +z is where he hits.
const ball3 = (x, y, z, [a, b, c, r, s, t]) => {
  const u = (x - a) / r,
    v = (y - b) / s,
    w = (z - c) / t,
    k = hypot(u, v, w),
    g = hypot(u / r, v / s, w / t);
  return g < 1e-6 ? -min(r, s, t) : (k * (k - 1)) / g;
};
const cap = (x, y, z, a, b, ra, rb) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    q = [x - a[0], y - a[1], z - a[2]],
    h = max(0, min(1, (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
  return hypot(q[0] - d[0] * h, q[1] - d[1] * h, q[2] - d[2] * h) - (ra + (rb - ra) * h);
};
const melt = (a, b, k) => {
  const h = max(0, min(1, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
};
export const LOW = 1.17; // from the wrist's height down to the lowest spot of a glove that lies level
function mitt(x, y, z) {
  const wrist = cap(x, y, z, [0, 0, 0.45], [0, 0.02, 1.0], 0.66, 0.78);
  let d = melt(ball3(x, y, z, [0.02, 0.26, 1.58, 1.2, 0.96, 1.2]), wrist, 0.3);
  d = melt(d, ball3(x, y, z, [0.12, -0.5, 1.9, 1.02, 0.67, 1.04]), 0.13); // the fingers, rolled in under the knuckles
  const thumb = melt(
    cap(x, y, z, [-0.82, -0.28, 0.98], [-1.02, -0.18, 1.6], 0.4, 0.45),
    cap(x, y, z, [-1.02, -0.18, 1.6], [-0.62, -0.42, 2.42], 0.47, 0.38),
    0.12,
  );
  d = melt(d, thumb, 0.11);
  return Math.max(d, 0.42 - z, -1.17 - y);
}
// Turns a formula into a mesh: one corner per cell that the surface crosses, pulled onto it (surface nets).
function skinOf(f, lo, hi, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1),
    id = (i, j, k) => (i * n[1] + j) * n[2] + k,
    F = new Float32Array(n[0] * n[1] * n[2]),
    at3 = (i, j, k) => [lo[0] + i * step, lo[1] + j * step, lo[2] + k * step];
  for (let i = 0; i < n[0]; i++)
    for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) F[id(i, j, k)] = f(...at3(i, j, k));
  const cell = new Map(),
    P = [],
    N = [],
    I = [],
    E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ],
    e = 0.004,
    grad = (p) =>
      V(
        f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z),
        f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z),
        f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e),
      );
  for (let i = 0; i < n[0] - 1; i++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let k = 0; k < n[2] - 1; k++) {
        const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => F[id(i + ((q >> 2) & 1), j + ((q >> 1) & 1), k + (q & 1))]);
        if (c.every((v) => v > 0) || c.every((v) => v <= 0)) continue;
        const m = V(0, 0, 0);
        let s = 0;
        for (const [a, b] of E)
          if (c[a] > 0 !== c[b] > 0) {
            const t = c[a] / (c[a] - c[b]);
            m.x += ((a >> 2) & 1) * (1 - t) + ((b >> 2) & 1) * t;
            m.y += ((a >> 1) & 1) * (1 - t) + ((b >> 1) & 1) * t;
            m.z += (a & 1) * (1 - t) + (b & 1) * t;
            s++;
          }
        m.divideScalar(s);
        const p = V(...at3(i + m.x, j + m.y, k + m.z));
        for (let q = 0; q < 2; q++) {
          const g = grad(p).multiplyScalar(1 / (2 * e));
          p.addScaledVector(g, -f(p.x, p.y, p.z) / max(0.3, g.lengthSq()));
        }
        cell.set(id(i, j, k), P.length);
        P.push(p);
        N.push(grad(p).normalize());
      }
  const quad = (a, b, c, d, flip) => {
    const q = [a, b, c, d].map((x) => cell.get(x));
    if (q.some((x) => x === undefined)) return;
    flip ? I.push(q[0], q[2], q[1], q[0], q[3], q[2]) : I.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  for (let i = 0; i < n[0] - 1; i++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let k = 0; k < n[2] - 1; k++) {
        const a = F[id(i, j, k)] <= 0;
        if (j && k && a !== F[id(i + 1, j, k)] <= 0)
          quad(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), !a);
        if (i && k && a !== F[id(i, j + 1, k)] <= 0)
          quad(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), !a);
        if (i && j && a !== F[id(i, j, k + 1)] <= 0)
          quad(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), !a);
      }
  return { P, N, I };
}

export const LEDGE = 9.6;
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    node = (name, parent, p, shade = name) => nodes.push({ name, parent, at: p, shade }),
    take = (n, kind, name, o) => parts.push(b.take(n, kind, name, o)),
    X = [
      [0, 0, 0],
      [1, 0, 0],
    ],
    Zx = [
      [0, 0, 0],
      [0, 0, 1],
    ];
  const side = (s, x = 0, y = 0, z = 0) => at(x, y, z, 0, 0, (-s * PI) / 2),
    [W, H, D] = HALF;
  node('all', undefined, [0, 0, 0]);
  node('body', 'all', [0, STAND, 0]);
  node('back', 'body', [0, 0, 0], 'body');
  node('plate', 'body', PLATE, 'body');
  node('grip', 'body', [0, H + 0.2, -0.1]);

  // ---- the box: a front and a back shell, screwed together over a dark gasket
  const oct = (k, z, c = 0.46) =>
    rounded(W * k, H * (k * 0.98 + 0.02) - (1 - k) * 0.2, c * (0.6 + 0.4 * k)).map(([x, y]) => [x, y, z]);
  b.block([...oct(1, 0.035), ...oct(1, D - 0.3), ...oct(0.86, D)], { bevel: 0.05, band: 0.09 });
  take('body', 'red', 'shell');
  b.block([...oct(1, -0.035), ...oct(1, -D + 0.3), ...oct(0.86, -D)], { bevel: 0.05, band: 0.09 });
  take('back', 'red', 'back shell');
  b.block([...oct(0.965, -0.2), ...oct(0.965, 0.2)], { bevel: 0.02 });
  take('body', 'black', 'gasket');
  // Ears with bolts hold the two shells together.
  for (const [x, y, nx, ny] of [
    [-0.95, H, 0, 1],
    [0.95, H, 0, 1],
    [-W, -0.62, -1, 0],
    [-W, 0.62, -1, 0],
  ]) {
    const w = nx ? 0.1 : 0.24,
      h = nx ? 0.24 : 0.1;
    for (const s of [1, -1])
      b.box(x + nx * 0.04, y + ny * 0.04, s * 0.17, w * 2 * (nx ? 0.7 : 1), h * 2 * (nx ? 1 : 0.7), 0.24, {
        bevel: 0.03,
      });
    parts.push(
      ...screw('body', { at: [x + nx * 0.03, y + ny * 0.03, 0.29], out: [0, 0, 1], r: 0.055, n: 10, gap: false }),
    );
  }
  take('body', 'red', 'ears');
  // The face, on a black step.
  b.plate(
    rounded(1.0, 1.0, 0.2).map(([x, y]) => [x, y + PLATE[1]]),
    D - 0.06,
    D + 0.05,
    { bevel: 0.02 },
  );
  take('body', 'black', 'face mount');
  b.plate(rounded(0.98, 0.98, 0.15), -0.12, 0, { bevel: 0.045, band: 0.08 });
  take('plate', 'yellow', 'face plate');
  [
    [-0.81, 0.81],
    [0.81, 0.81],
    [-0.81, -0.81],
    [0.81, -0.81],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, 0], r: 0.085, spin: 0.9 + i * 1.1 })));
  const face = makeFace('saw', { node: 'plate', size: 1.96, x: 0, y: 0.02, z: 0 });
  parts.push(...face.parts);
  // On top a lid with a carrying handle: somebody used to carry him about.
  b.plate(rounded(0.86, 0.62, 0.22), H - 0.02, H + 0.13, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.04 });
  take('body', 'red', 'lid');
  for (const s of [-1, 1]) {
    b.box(s * 0.6, H + 0.2, -0.1, 0.16, 0.2, 0.3, { bevel: 0.03 });
  }
  take('body', 'black', 'gasket');
  parts.push(...pin('grip', { from: [-0.7, 0, 0], to: [0.7, 0, 0], r: 0.05, caps: 0.085, n: 12, bare: true }));
  b.hose(
    [
      [-0.45, 0, 0],
      [-0.45, 0.05, 0.26],
      [-0.38, 0.07, 0.48],
      [-0.2, 0.08, 0.55],
      [0.2, 0.08, 0.55],
      [0.38, 0.07, 0.48],
      [0.45, 0.05, 0.26],
      [0.45, 0, 0],
    ],
    0.095,
    8,
    { steps: 22 },
  );
  for (const s of [-1, 1])
    b.turned(
      [
        [0, -0.1],
        [0.12, -0.09, 1],
        [0.12, 0.09, 1],
        [0, 0.1],
      ],
      12,
      { at: side(1, s * 0.45) },
    );
  take('grip', 'red', 'grip');
  // Behind: a brass cap over the works, slots under it.
  b.turned(
    [
      [0.62, 0],
      [0.62, 0.08, 1],
      [0.56, 0.13, 1],
      [0.3, 0.14],
      [0.28, 0.2, 1],
      [0, 0.21],
    ],
    26,
    { at: at(0, 0.18, -D, -PI / 2, 0, 0) },
  );
  take('back', 'brass', 'cap', {
    axis: [
      [0, 0.18, 0],
      [0, 0, 1],
    ],
  });
  for (const x of [-0.45, -0.15, 0.15, 0.45]) b.box(x, -0.72, -D, 0.12, 0.26, 0.03, { bevel: 0.01 });
  take('back', 'ink', 'slots');
  for (const [x, y] of [
    [-1.05, 0.72],
    [1.05, 0.72],
    [-1.05, -0.72],
    [1.05, -0.72],
  ])
    parts.push(...screw('back', { at: [x, y, -D], out: [0, 0, -1], r: 0.075, spin: x + 2 * y, n: 12 }));
  // The key on his right side feeds the lattice: it runs down as the arm goes out.
  b.turned(
    [
      [0.6, 0],
      [0.6, 0.06, 1],
      [0.54, 0.1, 1],
      [0, 0.1],
    ],
    28,
    { at: side(-1, -W, 0.0, -0.45) },
  );
  take('body', 'blue', 'key mount');
  const k = key('saw', { parent: 'body', at: [-W - 0.1, 0, -0.45], out: [-1, 0, 0], size: 1.5, n: 18 });
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- the drum on his left, a king-pin with a latch, and the first frame of the lattice
  const S = SHOULDER;
  b.turned(
    [
      [0.86, 0],
      [0.86, 0.1, 1],
      [0.8, 0.15, 1],
      [0.7, 0.15],
    ],
    32,
    { at: side(1, W, S[1], S[2]) },
  );
  take('body', 'blue', 'drum');
  for (let i = 0; i < 8; i++) {
    const q = (i * PI) / 4 + 0.2;
    parts.push(
      ...rivet('body', {
        at: [W + 0.15, S[1] + sin(q) * 0.75, S[2] + cos(q) * 0.75],
        out: [1, 0, 0],
        r: 0.06,
        n: 8,
        kind: 'brass',
        gap: false,
      }),
    );
  }
  node('turret', 'body', [W, S[1], S[2]]);
  b.turned(
    [
      [0.66, 0.02],
      [0.66, 0.2, 1],
      [0.6, 0.26, 1],
      [0.34, 0.28],
      [0.3, 0.36],
    ],
    28,
    { at: side(1) },
  );
  take('turret', 'brass', 'turret', { axis: X });
  const kx = S[0] - W;
  for (const s of [-1, 1]) b.box(kx - 0.2, s * 0.34, 0, 0.78, 0.17, 0.52, { bevel: 0.04 });
  b.box(0.34, 0, 0, 0.14, 0.7, 0.52, { bevel: 0.03 });
  take('turret', 'steel', 'yoke');
  node('arm', 'turret', [kx, 0, 0]);
  b.turned(
    [
      [0.13, -0.5],
      [0.13, 0.5],
    ],
    14,
  );
  b.turned(
    [
      [0.2, -0.56],
      [0.21, -0.44, 1],
      [0.1, -0.44],
    ],
    14,
  );
  take('arm', 'steel', 'king-pin', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  // The latch: a fat steel loop on the pin. Hit it and the arm is off.
  b.turned(
    [
      [0.1, 0.42],
      [0.24, 0.43, 1],
      [0.25, 0.5, 1],
      [0.2, 0.55, 1],
      [0.1, 0.56],
    ],
    16,
  );
  b.hose(
    [
      [-0.19, 0.52, 0],
      [-0.2, 0.74, 0],
      [-0.1, 0.88, 0],
      [0.1, 0.88, 0],
      [0.2, 0.74, 0],
      [0.19, 0.52, 0],
    ],
    0.065,
    8,
    { steps: 14 },
  );
  take('arm', 'chrome', 'latch');
  const slot = (z) => [
    ...Array.from({ length: 7 }, (_, i) => [z + 0.1 * cos((i * PI) / 6), 0.68 + 0.1 * sin((i * PI) / 6)]),
    ...Array.from({ length: 7 }, (_, i) => [z - 0.1 * cos((i * PI) / 6), -0.68 - 0.1 * sin((i * PI) / 6)]),
  ];
  const frame = (z0, z1, z, back) => {
    for (const s of [-1, 1])
      b.plate(
        [
          [z0, -0.76],
          [z0 + 0.1, -0.88],
          [z1 - 0.1, -0.88],
          [z1, -0.76],
          [z1, 0.76],
          [z1 - 0.1, 0.88],
          [z0 + 0.1, 0.88],
          [z0, 0.76],
        ].map(([q, y]) => [-q, y]),
        s * 0.52 - 0.055,
        s * 0.52 + 0.055,
        { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.025 },
        [slot(-z)],
      );
    for (const y of [-0.8, 0.8]) b.box(0, y, back, 0.98, 0.14, 0.14, { bevel: 0.025 });
  };
  frame(RAIL - 0.2, RAIL + 0.2, RAIL, RAIL - 0.12);
  b.box(0, 0, 0.12, 0.3, 0.44, 0.3, { bevel: 0.04 });
  b.box(0, 0, RAIL - 0.13, 0.98, 0.3, 0.1, { bevel: 0.025 });
  take('arm', 'steel', 'first frame');

  // ---- ten bars. `a` rises to the front, `b` falls. Each is a pair of brass plates; the pins sit where two bars meet.
  const bar = (() => {
    const l = BAR / 2,
      r = 0.155,
      p = [];
    for (let i = 0; i <= 6; i++) {
      const q = -PI / 2 + (i * PI) / 6;
      p.push([l + r * cos(q), r * sin(q)]);
    }
    for (let i = 0; i <= 6; i++) {
      const q = PI / 2 + (i * PI) / 6;
      p.push([-l + r * cos(q), r * sin(q)]);
    }
    return p;
  })();
  for (let c = 0; c < CELLS; c++)
    for (const t of ['a', 'b']) {
      const n = `bar${c}${t}`,
        x = t === 'a' ? 0.355 : 0.2;
      nodes.push({
        name: n,
        parent: 'arm',
        at: [0, 0, RAIL + BAR * cos(OPEN) * (c + 0.5)],
        turn: [t === 'a' ? -OPEN : OPEN, 0, 0],
        shade: 'lattice',
      }); // open while the paint is made: no false shadow in the gaps
      for (const s of [-1, 1])
        b.plate(
          bar.map(([z, y]) => [-z, y]),
          s * x - 0.065,
          s * x + 0.065,
          { at: at(0, 0, 0, 0, PI / 2, 0), bevel: 0.022 },
        );
      take(n, 'blue', 'bar');
      const pins = t === 'a' ? [-BAR / 2, 0, BAR / 2] : c === 0 ? [-BAR / 2] : c === CELLS - 1 ? [BAR / 2] : [];
      for (const z of pins) {
        const w = z === 0 ? 0.43 : 0.43 + ((c === 0 && z < 0) || (c === CELLS - 1 && z > 0) ? 0.16 : 0.0);
        b.turned(
          [
            [0, -w - 0.055],
            [0.085, -w - 0.045, 1],
            [0.1, -w - 0.01, 1],
            [0.1, -w + 0.005],
            [0.06, -w + 0.005],
            [0.06, w - 0.005],
            [0.1, w - 0.005],
            [0.1, w + 0.01, 1],
            [0.085, w + 0.045, 1],
            [0, w + 0.055],
          ],
          8,
          { at: at(0, 0, z, 0, 0, PI / 2) },
        );
      }
      if (pins.length) take(n, 'brass', 'pins');
    }
  // ---- the last frame, a steel ball, and on it the fist
  node('wrist', 'arm', [0, 0, RAIL + LONG]);
  frame(-0.2, 0.2, 0, 0.13);
  b.box(0, 0, 0.14, 0.98, 0.34, 0.1, { bevel: 0.025 });
  take('wrist', 'steel', 'last frame');
  b.turned(
    [
      [0.14, 0.15],
      [0.14, BALL - 0.12],
      ...[-0.9, -0.5, 0, 0.5, 1, 1.57].map((q) => [0.24 * cos(q), BALL + 0.24 * sin(q)]),
    ],
    16,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take('wrist', 'steel', 'ball', { axis: Zx });
  node('glove', 'wrist', [0, 0, BALL]);
  b.turned(
    [
      [0.27, -0.08],
      [0.6, -0.06, 1],
      [0.66, 0, 1],
      [0.7, 0.05],
      [0.86, 0.08, 1],
      [0.92, 0.14, 1],
      [0.92, 0.52, 1],
      [0.86, 0.58, 1],
      [0.6, 0.6],
    ],
    36,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take('glove', 'brass', 'cuff', { axis: Zx });
  b.turned(
    [
      [0.27, -0.07],
      [0.2, 0.1],
      [0, 0.12],
    ].reverse(),
    18,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take('glove', 'dark', 'socket');
  for (let i = 0; i < 8; i++) {
    const q = ((i + 0.5) * PI) / 4;
    parts.push(
      ...rivet('glove', {
        at: [sin(q) * 0.92, cos(q) * 0.92, 0.33],
        out: [sin(q), cos(q), 0],
        r: 0.085,
        n: 9,
        gap: false,
      }),
    );
  }
  {
    const { P, N, I } = skinOf(mitt, [-1.6, -1.35, 0.4], [1.4, 1.4, 3.1], 0.15),
      o = {};
    P.forEach((p, i) => {
      const n = N[i],
        knuckle = max(0, 1 - hypot((p.y - 0.35) / 0.55, (p.z - 2.72) / 0.35)),
        low = max(0, (-p.y - 1.0) / 0.17);
      b.put(p, n, o, min(0.86, 0.35 * abs(n.z) * knuckle * 2.4 + 0.72 * low));
    });
    for (let i = 0; i < I.length; i += 3) b.tri(I[i], I[i + 1], I[i + 2]);
    take('glove', 'blue', 'glove');
  }

  // ---- boots: round toes, brass welts. A chrome rod stands on a ball in each boot and slides up into him.
  const toe = (w, z0, z1, y, k = 1) => [
    [-w * 0.72, y, z0],
    [w * 0.72, y, z0],
    [w, y, z0 + 0.24],
    [w, y, z1 - 0.62],
    [w * 0.86, y, z1 - 0.26],
    [w * 0.5 * k, y, z1],
    [-w * 0.5 * k, y, z1],
    [-w * 0.86, y, z1 - 0.26],
    [-w, y, z1 - 0.62],
    [-w, y, z0 + 0.24],
  ];
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const B = 'boot' + n,
      L = 'leg' + n;
    node(B, 'all', [s * HIP[0], 0, 0]);
    node(L, 'all', [s * HIP[0], ANKLE, 0], B);
    b.plate(
      toe(0.6, -0.68, 1.02, 0).map(([x, , z]) => [x, -z]),
      0,
      0.07,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.02 },
    );
    take(B, 'black', 'sole');
    b.plate(
      toe(0.66, -0.74, 1.08, 0).map(([x, , z]) => [x, -z]),
      0.06,
      0.21,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.035 },
    );
    take(B, 'brass', 'welt');
    b.block(
      [
        ...toe(0.59, -0.67, 1.0, 0.18),
        ...toe(0.585, -0.66, 0.96, 0.42),
        ...toe(0.5, -0.6, 0.62, 0.68, 0.9),
        ...toe(0.42, -0.52, 0.3, 0.76, 0.9),
      ],
      { bevel: 0.05, band: 0.08 },
    );
    take(B, 'blue', 'boot');
    b.turned(
      [
        [0.44, 0.7],
        [0.5, 0.71, 1],
        [0.52, 0.75, 1],
        [0.52, 0.86, 1],
        [0.47, 0.91, 1],
        [0.26, 0.92],
        [0.24, 0.8],
      ],
      24,
      { at: at(0, 0, -0.1) },
    );
    take(B, 'brass', 'cuff', {
      axis: [
        [0, 0, -0.1],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.24, 0.76],
        [0.25, 0.86],
        [0.2, 0.98],
        [0, 1.03],
      ],
      16,
      { at: at(0, 0, -0.1) },
    );
    take(B, 'steel', 'ankle ball', {
      axis: [
        [0, 0, -0.1],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.16, 0],
        [0.16, ROD - 0.03, 1],
        [0.13, ROD, 1],
        [0, ROD],
      ],
      14,
    );
    take(L, 'chrome', 'leg', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.18, -0.2],
        [0.36, -0.2, 1],
        [0.42, -0.14, 1],
        [0.42, 0.1],
      ],
      22,
      { at: at(s * HIP[0], HIP[1], 0) },
    );
    take('body', 'black', 'hip ring');
    b.turned(
      [
        [0.36, 0],
        [0, 0.02],
      ],
      16,
      { at: at(s * HIP[0], HIP[1] - 0.16, 0, PI, 0, 0) },
    );
    take('body', 'dark', 'hip hole');
  }
  // A small guest, for "Helps" only.
  const g = new T.BoxGeometry(2, 2, 2, 7, 7, 7),
    Q = g.attributes.position,
    v = V(0, 0, 0);
  for (let i = 0; i < Q.count; i++) {
    v.fromBufferAttribute(Q, i);
    v.multiplyScalar(1 / (abs(v.x) ** 5 + abs(v.y) ** 5 + abs(v.z) ** 5) ** 0.2);
    Q.setXYZ(i, v.x * 0.5, v.y * 0.42 + 0.42, v.z * 0.45);
  }
  g.computeVertexNormals();
  const guest = sponge(g, { color: '#f7c23a' });
  guest.visible = false;
  parts.push({ node: 'glove', mesh: guest, name: 'guest' });
  // A ledge with soot under it, for "Helps" only: a wall, a slab that sticks out of it, and what the little one wipes off.
  const stone = new T.MeshStandardMaterial({ color: '#8f8b84', roughness: 0.9 }),
    prop = (geo, mat, name) => {
      const m = new T.Mesh(geo, mat);
      m.name = name;
      m.visible = false;
      m.castShadow = m.receiveShadow = true;
      parts.push({ node: 'all', mesh: m, name });
      return m;
    },
    bx = (x, y, z, a, b, c) => new T.BoxGeometry(a, b, c).translate(x, y, z),
    join = (l) => {
      const o = new T.BufferGeometry();
      for (const k of ['position', 'normal'])
        o.setAttribute(
          k,
          new T.BufferAttribute(Float32Array.from(l.flatMap((g) => [...g.toNonIndexed().attributes[k].array])), 3),
        );
      return o;
    };
  const ledge = prop(
      join([bx(2.6, LEDGE / 2, -2.5, 4.4, LEDGE, 0.5), bx(2.6, LEDGE + 0.25, -1.0, 4.9, 0.5, 3.6)]),
      stone,
      'ledge',
    ),
    soot = prop(
      join([bx(0, 0, 0, 2.9, 0.1, 1.5), bx(0.3, 0, 0.2, 2.2, 0.12, 1.9), bx(-0.6, 0, -0.1, 1.1, 0.14, 1.75)]),
      new T.MeshStandardMaterial({ color: '#2a2320', roughness: 1 }),
      'soot',
    );
  soot.position.set(2.75, LEDGE - 0.04, -0.15);
  void sqrt;
  const scars = marks(nodes, parts);
  rub(parts);
  return {
    nodes,
    parts,
    face,
    guest,
    ledge,
    soot,
    marks: scars,
    mounts: [{ node: 'arm', at: [0, 0.6, 0], r: 0.6 }],
    core: { node: 'plate', at: [0, 0, 0], r: 1.05 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 2.0, 0], r: 1.25, size: 0.32 } }],
  };
}
