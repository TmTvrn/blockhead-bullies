// Queen Bully, a PROPOSAL. Her outline is the game's (game/src/actors/royals/queen/queen.js): a plain trapezoid of a dress, the same shape upside down and in three storeys for hair, a square
// yellow head on a square plate of a collar, a small crooked crown, and a fan that does the smiling. Here she is cast, bolted and painted like saw, bomb and walker. 14.7 units tall, soles on y = 0, facing +z.
// Joints: all > shoeL, shoeR; all > skirt > key, tailL, tailR; skirt > waist > upper > fore > hand (L, R); handR > fan > blade0..8; waist > neck > head > ringL, ringR; head > tier0 > tier1 > tier2 > crown.
// Her tool is the fan (it comes off at its brass pin). Its front is the grin. Its back is the plan of the next machine: a drawing that only fits together when the fan is wide open.
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeQueenFace } from './face.js';
import { marks } from './marks.js';
const { cos, sin, tan, PI, min, max, hypot, atan2 } = Math;
export const SKIRT = 0.4,
  WAIST = 4.55,
  SHOULDER = [1.72, 0.98, 0],
  UPPER = 1.55,
  FORE = 1.5,
  NECK = 1.86,
  HEAD = 3.2,
  BLADES = 9,
  STEP = 0.29,
  STACK = 0.085,
  FAN = 3.05,
  SHOE = [0.85, 0, 2.3];
export const TIERS = [
  [1.6, 1.9, 1.12],
  [1.84, 2.18, 1.18],
  [2.1, 2.58, 1.3],
]; // half width below, above, height
export const PLATE = [0, 1.55, 1.52],
  SIZE = 3.1;
const WORN = {
  dress: 0.62,
  hair: 0.6,
  'dress front': 0.62,
  piping: 0.62,
  hem: 0.95,
  head: 0.55,
  fringe: 0.6,
  glove: 0.7,
  shoe: 0.85,
  fan: 0.75,
  'fan tip': 0.85,
  sleeve: 0.62,
  plan: 0,
  grin: 0,
};
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    node = (name, parent, p) => nodes.push({ name, parent, at: p, shade: name });
  const take = (n, kind, name = kind, o) => {
    const p = b.take(n, kind, name, o),
      e = p.geometry.attributes.edge,
      k = WORN[name] ?? 0.8;
    for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * k);
    parts.push(p);
  };
  const add = (l) => parts.push(...l),
    slab = (rows, o) =>
      b.block(
        rows.flatMap(([y, w, d, z = 0]) => [
          [-w, y, z - d],
          [w, y, z - d],
          [w, y, z + d],
          [-w, y, z + d],
        ]),
        { bevel: 0.05, band: 0.08, ...o },
      );
  // A shape that is square from above and changes its width on the way up: rows of [y, half width, half depth].
  // sheet() lays one cast plate on side s of it (0 front, 1 her left, 2 back, 3), from u0 to u1 (-1..1 across it) and ya to yb. `fold` lifts its middle to a ridge, so that every plate has a bright and a dark half: pleats.
  const form = (rows) => (y) => {
    let i = 1;
    while (i < rows.length - 1 && y > rows[i][0]) i++;
    const [a, c] = [rows[i - 1], rows[i]],
      k = (y - a[0]) / (c[0] - a[0]);
    return [a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k];
  };
  const sheet = (F, s, u0, u1, ya, yb, { lift = 0, thick = 0.16, fold = 0, v0 = u0, v1 = u1, ...o } = {}) => {
    const c = cos((s * PI) / 2),
      n = sin((s * PI) / 2),
      p = [];
    for (const [y, a, e] of [
      [ya, u0, u1],
      [yb, v0, v1],
    ]) {
      const [w, d] = F(y),
        A = s % 2 ? d : w,
        D = s % 2 ? w : d;
      for (const l of [lift, lift - thick])
        for (const u of [a, e]) {
          const x = u * (A + l),
            z = D + l;
          p.push([x * c + z * n, y, -x * n + z * c]);
        }
      if (fold) {
        const x = ((a + e) / 2) * A,
          z = D + lift + fold;
        p.push([x * c + z * n, y, -x * n + z * c]);
      }
    }
    b.block(p, { bevel: 0.045, band: 0.08, ...o });
  };
  const spot = (F, s, u, y, lift = 0) => {
    const [w, d] = F(y),
      c = cos((s * PI) / 2),
      n = sin((s * PI) / 2),
      x = u * (s % 2 ? d : w),
      z = (s % 2 ? w : d) + lift;
    return { at: [x * c + z * n, y, -x * n + z * c], out: [n, 0.5, c] };
  };

  node('all', undefined, [0, 0, 0]);
  // ---- shoes: red, pointed, a heel. Only the tips look out, so she seems to glide.
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const S = 'shoe' + n;
    node(S, 'all', [s * SHOE[0], SHOE[1], SHOE[2]]);
    b.plate(
      [
        [-0.42, 0.55],
        [0.42, 0.55],
        [0.46, -0.45],
        [0.2, -1.12],
        [-0.2, -1.12],
        [-0.46, -0.45],
      ],
      0,
      0.1,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.02 },
    );
    b.box(0, 0.12, -0.95, 0.5, 0.24, 0.4, { bevel: 0.03 });
    take(S, 'black', 'sole');
    b.block(
      [
        [-0.43, 0.09, -0.6],
        [0.43, 0.09, -0.6],
        [0.47, 0.09, 0.45],
        [0.2, 0.09, 1.14],
        [-0.2, 0.09, 1.14],
        [-0.47, 0.09, 0.45],
        [-0.36, 0.72, -0.5],
        [0.36, 0.72, -0.5],
        [0.34, 0.66, 0.35],
        [0.13, 0.3, 1.08],
        [-0.13, 0.3, 1.08],
        [-0.34, 0.66, 0.35],
      ],
      { bevel: 0.05, band: 0.08 },
    );
    b.box(0, 0.42, -0.95, 0.56, 0.4, 0.46, { bevel: 0.05 });
    take(S, 'red', 'shoe');
    b.turned(
      [
        [0.21, 0.6],
        [0.21, 1.9],
      ],
      14,
      { at: at(0, 0, -0.35) },
    );
    take(S, 'chrome', 'post', {
      axis: [
        [0, 0, -0.35],
        [0, 1, 0],
      ],
    });
  }

  // ---- the dress: cast plates over a black frame, straight as a ruler, a little flare at the bottom
  node('skirt', 'all', [0, SKIRT, 0]);
  const D = form([
      [0, 3.02, 2.74],
      [0.72, 2.84, 2.56],
      [2.5, 1.72, 1.55],
      [WAIST, 0.74, 0.7],
    ]),
    g = 0.012;
  slab(
    [
      [0.12, 2.76, 2.48],
      [0.72, 2.66, 2.38],
      [2.5, 1.56, 1.39],
      [WAIST, 0.6, 0.56],
    ],
    { bevel: 0.02 },
  );
  take('skirt', 'black', 'core');
  for (let s = 0; s < 4; s++) {
    sheet(D, s, -1, 1, 0, 0.36, { lift: 0.02, thick: 0.34 });
  }
  take('skirt', 'black', 'hem rail');
  for (let s = 0; s < 4; s++) sheet(D, s, -1, 1, 0.38, 0.72, { lift: 0.06, thick: 0.3 });
  take('skirt', 'yellow', 'hem');
  const rows = [
    [0.75, 2.48],
    [2.52, WAIST - 0.02],
  ];
  for (const [ya, yb] of rows) {
    sheet(D, 0, -0.4, 0.4, ya, yb, { fold: ya < 1 ? 0.24 : 0.14 });
    take('skirt', 'red', 'dress front');
    for (const d of [-1, 1])
      sheet(D, 0, d > 0 ? 0.41 : -0.52, d > 0 ? 0.52 : -0.41, ya, yb, { lift: 0.12, thick: 0.24, bevel: 0.035 });
    take('skirt', 'yellow', 'piping');
    for (const d of [-1, 1]) sheet(D, 0, d > 0 ? 0.53 : -1, d > 0 ? 1 : -0.53, ya, yb, { fold: ya < 1 ? 0.16 : 0.1 });
    for (const s of [1, 2, 3])
      for (const d of [-1, 1]) sheet(D, s, d > 0 ? g : -1, d > 0 ? 1 : -g, ya, yb, { fold: ya < 1 ? 0.24 : 0.14 });
    take('skirt', 'blue', 'dress');
  }
  for (let s = 0; s < 4; s++)
    for (const u of [-0.93, 0.93]) add(screw('skirt', { ...spot(D, s, u, 0.55, 0.055), r: 0.085, n: 12, spin: s + u }));
  // Nothing goes to waste: a plate of something else, bolted over a hole nobody asks about.
  {
    sheet(D, 2, 0.24, 0.772, 1.1, 2.0, { lift: 0.17, fold: 0.13, thick: 0.12, bevel: 0.025 });
    take('skirt', 'red', 'patch');
    for (const [u, y] of [
      [0.3, 1.22],
      [0.71, 1.22],
      [0.31, 1.88],
      [0.7, 1.88],
    ])
      add(rivet('skirt', { ...spot(D, 2, u, y, 0.195), r: 0.055, n: 8, kind: 'brass' }));
  }
  // The bow at her back is the wind-up key, with two ribbon ends of plate.
  const KEY = [0, 3.72, -1.28];
  b.turned(
    [
      [0, 0],
      [0.62, 0, 1],
      [0.66, 0.06, 1],
      [0.6, 0.24, 1],
      [0, 0.26],
    ],
    26,
    { at: at(0, KEY[1], -0.98, -PI / 2 + 0.0, 0, 0) },
  );
  take('skirt', 'red', 'boss');
  {
    const k = key('walker', { parent: 'skirt', at: KEY, out: [0, 0, -1], size: 2.5, n: 18 });
    nodes.push(k.node);
    add(k.parts);
  }
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('tail' + n, 'skirt', [s * 0.3, 3.3, -1.38]);
    b.plate(
      [
        [-0.2, 0.12],
        [0.2, 0.12],
        [0.34, -1.75],
        [0, -1.42],
        [-0.34, -1.75],
      ],
      -0.07,
      0.07,
      { at: at(0, 0, 0, 0, 0, s * 0.2), bevel: 0.03 },
    );
    take('tail' + n, 'red', 'ribbon');
    add(rivet('tail' + n, { at: [0, 0, -0.07], out: [0, 0, -1], r: 0.1, n: 12, kind: 'brass' }));
  }

  // ---- bodice, sleeves, collar
  node('waist', 'skirt', [0, WAIST, 0]);
  slab(
    [
      [-0.14, 0.94, 0.88],
      [0.3, 0.94, 0.88],
    ],
    { bevel: 0.06 },
  );
  take('waist', 'black', 'belt');
  b.plate(
    [
      [-0.3, 0],
      [0, -0.3],
      [0.3, 0],
      [0, 0.3],
    ],
    0,
    0.1,
    { at: at(0, 0.08, 0.88), bevel: 0.03 },
  );
  take('waist', 'brass', 'buckle');
  const C = form([
    [0.3, 0.74, 0.7],
    [1.42, 1.3, 1.02],
  ]);
  slab(
    [
      [0.3, 0.62, 0.58],
      [1.42, 1.16, 0.88],
    ],
    { bevel: 0.02 },
  );
  take('waist', 'black', 'core');
  for (const d of [-1, 1]) sheet(C, 0, d > 0 ? 0.5 : -1, d > 0 ? 1 : -0.5, 0.31, 1.42);
  for (const s of [1, 2, 3]) sheet(C, s, -1, 1, 0.31, 1.42);
  take('waist', 'blue', 'dress');
  sheet(C, 0, -0.49, 0.49, 0.31, 1.42, { lift: 0.04 });
  take('waist', 'red', 'dress front');
  slab(
    [
      [1.4, 2.02, 1.72],
      [1.56, 2.02, 1.72],
    ],
    { bevel: 0.03 },
  );
  take('waist', 'black', 'collar');
  slab(
    [
      [1.57, 1.86, 1.56],
      [1.84, 1.8, 1.5],
    ],
    { bevel: 0.06, band: 0.1 },
  );
  take('waist', 'yellow', 'collar plate');
  for (const x of [-1.62, 1.62])
    for (const z of [-1.3, 1.3]) add(screw('waist', { at: [x, 1.84, z], out: [0, 1, 0], r: 0.08, n: 12, spin: x + z }));

  // ---- arms: a red sleeve like a lantern, blue arm, red glove that opens like a flower
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const U = 'upper' + n,
      R = 'fore' + n,
      H = 'hand' + n;
    node(U, 'waist', [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]]);
    node(R, U, [0, -UPPER, 0]);
    node(H, R, [0, -FORE, 0]);
    slab(
      [
        [-0.66, 0.42, 0.42],
        [-0.14, 0.74, 0.7],
        [0.32, 0.44, 0.42],
      ],
      { bevel: 0.05 },
    );
    take(U, 'red', 'sleeve');
    slab(
      [
        [-0.8, 0.38, 0.38],
        [-0.64, 0.38, 0.38],
      ],
      { bevel: 0.03 },
    );
    take(U, 'yellow', 'piping');
    b.box(0, -1.05, 0, 0.58, 0.8, 0.56, { bevel: 0.06 });
    b.turned(
      [
        [0, -0.34],
        [0.4, -0.34, 1],
        [0.43, -0.28, 1],
        [0.43, 0.28, 1],
        [0.4, 0.34, 1],
        [0, 0.34],
      ],
      22,
      { at: at(0, -UPPER, 0, 0, 0, PI / 2) },
    );
    take(U, 'blue', 'arm');
    for (const d of [-1, 1])
      add(screw(U, { at: [d * 0.34, -UPPER, 0], out: [d, 0, 0], r: 0.19, n: 14, spin: d, kind: 'brass' }));
    slab(
      [
        [-0.95, 0.28, 0.28],
        [-0.2, 0.26, 0.26],
      ],
      { bevel: 0.05 },
    );
    take(R, 'blue', 'arm');
    slab(
      [
        [-1.4, 0.32, 0.32],
        [-0.5, 0.58, 0.58],
      ],
      { bevel: 0.05 },
    );
    take(R, 'red', 'glove');
    slab(
      [
        [-1.56, 0.39, 0.39],
        [-1.38, 0.39, 0.39],
      ],
      { bevel: 0.03 },
    );
    take(R, 'black', 'cuff');
    const G = 1.28,
      finger = (x, y, z, w, l, d, rz = 0, rx = 0) =>
        b.box(0, (l * G) / 2, 0, w * G * 1.06, l * G, d * G, {
          at: at(x * G, y * G, z * G, rx, 0, rz),
          bevel: 0.045,
          band: 0.06,
        });
    // Local +y runs out along the fingers. The right hand holds the fan, the left one is a lady's: three together, the little one well out of it.
    if (s < 0) {
      b.box(0, 0.44, 0, 0.8, 0.76, 0.78, { bevel: 0.08 });
      for (let i = 0; i < 3; i++) finger(-0.12 + i * 0.0, 0.2 + i * 0.19, 0.3, 0.56, 0.17, 0.26);
      finger(0.3, 0.3, 0.18, 0.2, 0.52, 0.24, 0.35, 0.2);
      finger(-0.34, 0.12, 0.12, 0.16, 0.6, 0.2, 0.85);
    } else {
      b.block(
        [
          [-0.26, 0.08, -0.16],
          [0.26, 0.08, -0.16],
          [0.26, 0.08, 0.16],
          [-0.26, 0.08, 0.16],
          [-0.34, 0.66, -0.17],
          [0.34, 0.66, -0.17],
          [0.34, 0.66, 0.17],
          [-0.34, 0.66, 0.17],
        ].map((p) => p.map((c) => c * G)),
        { bevel: 0.05 },
      );
      finger(-0.21, 0.62, 0, 0.2, 0.78, 0.26, 0.05);
      finger(0.02, 0.64, 0.01, 0.2, 0.86, 0.27, 0);
      finger(0.24, 0.6, 0, 0.18, 0.72, 0.25, -0.06);
      finger(0.33, 0.46, -0.02, 0.16, 0.66, 0.2, -0.75);
      finger(-0.3, 0.22, 0.06, 0.19, 0.52, 0.22, 0.75);
    }
    take(H, 'red', 'glove');
    b.turned(
      [
        [0, -0.08],
        [0.26, -0.08, 1],
        [0.26, 0.1, 1],
        [0, 0.1],
      ],
      16,
    );
    take(H, 'steel', 'wrist');
  }

  // ---- the fan: nine blades on one pin. Every blade is a wedge of the circle, so they fit edge to edge when it is open and lie in one stack when it is shut.
  node('fan', 'handR', [0, 0.8, 0]);
  const HALF = STEP / 2 - 0.008,
    wide = (r) => r * tan(HALF),
    half = (BLADES - 1) / 2;
  b.turned(
    [
      [0, -0.5],
      [0.15, -0.5, 1],
      [0.2, -0.45, 1],
      [0.2, 0.47, 1],
      [0.15, 0.53, 1],
      [0, 0.55],
    ],
    20,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take('fan', 'brass', 'pin', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  // The two drawings, cut into the wedges by which they are carried.
  const clip = (P, a, c) => {
    const out = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        f = (r) => r[0] * a + r[1] * c,
        x = f(p),
        y = f(q);
      if (x >= 0) out.push(p);
      if (x * y < 0) {
        const k = x / (x - y);
        out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
      }
    });
    return out;
  };
  const wedge = (P, th) => {
    const T = P.map(([x, y]) => [x * cos(th) + y * sin(th), -x * sin(th) + y * cos(th)]),
      k = tan(HALF - 0.012);
    return clip(clip(T, 1, k), -1, k);
  }; // into the blade's own space
  const area = (P) =>
    P.reduce((s, p, i) => {
      const q = P[(i + 1) % P.length];
      return s + (p[0] * q[1] - q[0] * p[1]) / 2;
    }, 0);
  const K = FAN / 1.17,
    raw = [
      -41, -2, -26, -12, -17, -23, -9, -14, 9, -14, 18, -23, 26, -12, 41, -2, 31, -31, 13, -45, 0, -40, -13, -45, -31,
      -31,
    ],
    grin = [];
  for (let i = 0; i < raw.length; i += 2) grin.push([raw[i] * 0.0118 * K, (raw[i + 1] * 0.0108 + 0.885) * K]);
  // The plan on the back, seen from behind: a big square head on four legs, a lifting hook over it, and a measure.
  const L = [
    [-0.8, 1.42, 0.8, 1.42],
    [0.8, 1.42, 0.8, 2.36],
    [0.8, 2.36, -0.8, 2.36],
    [-0.8, 2.36, -0.8, 1.42],
    [-0.55, 2.12, -0.16, 1.94],
    [0.55, 2.12, 0.16, 1.94],
    [-0.5, 1.74, -0.25, 1.62],
    [-0.25, 1.62, 0, 1.76],
    [0, 1.76, 0.25, 1.62],
    [0.25, 1.62, 0.5, 1.74],
    [-0.8, 1.6, -1.55, 1.9],
    [-1.55, 1.9, -1.95, 1.05],
    [0.8, 1.6, 1.55, 1.9],
    [1.55, 1.9, 1.95, 1.05],
  ];
  for (let i = 0; i < BLADES; i++) {
    const N = 'blade' + i,
      z = (i - half) * STACK,
      th = -(i - half) * STEP,
      t = 0.034;
    node(N, 'fan', [0, 0, z]);
    b.plate(
      [
        [-0.09, -0.12],
        [0.09, -0.12],
        [wide(1.0) * 0.72, 1.0],
        [-wide(1.0) * 0.72, 1.0],
      ],
      -t * 0.8,
      t * 0.8,
      { bevel: 0.015 },
    );
    take(N, 'black', 'stick');
    b.plate(
      [
        [-wide(0.78), 0.78],
        [wide(0.78), 0.78],
        [wide(2.5), 2.5],
        [-wide(2.5), 2.5],
      ],
      -t * 0.4,
      t,
      { bevel: 0.015, band: 0.05 },
    );
    take(N, 'yellow', 'fan');
    b.plate(
      [
        [-wide(0.78), 0.78],
        [wide(0.78), 0.78],
        [wide(2.5), 2.5],
        [-wide(2.5), 2.5],
      ],
      -t,
      -t * 0.42,
      { bevel: 0.006 },
    );
    take(N, 'blue', 'plan sheet');
    b.plate(
      [
        [-wide(2.51), 2.51],
        [wide(2.51), 2.51],
        [wide(2.86), 2.86],
        [0, FAN],
        [-wide(2.86), 2.86],
      ],
      -t,
      t,
      { bevel: 0.015, band: 0.05 },
    );
    take(N, 'red', 'fan tip');
    let P = wedge(grin, th);
    if (P.length > 2 && Math.abs(area(P)) > 0.004) {
      P = P.filter((p, j) => {
        const q = P[(j + 1) % P.length];
        return hypot(p[0] - q[0], p[1] - q[1]) > 0.012;
      });
      if (area(P) < 0) P.reverse();
      b.plate(P, t - 0.004, t + 0.012, { bevel: 0.002 });
      take(N, 'black', 'grin');
    }
    let some = false;
    for (const [x0, y0, x1, y1] of L) {
      const s = clipLine([x0, y0], [x1, y1], th, HALF - 0.02);
      if (!s) continue;
      const [p, q] = s,
        l = hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.03) continue;
      some = true;
      b.box(0, 0, 0, l + 0.02, 0.085, 0.02, {
        at: at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -t - 0.004, 0, 0, atan2(q[1] - p[1], q[0] - p[0])),
        bevel: 0.003,
      });
    }
    if (some) take(N, 'yellow', 'plan');
  }

  // ---- the head: one yellow blockhead under red hair
  node('neck', 'waist', [0, NECK, 0]);
  b.turned(
    [
      [0, -0.1],
      [0.62, -0.1],
      [0.62, 0.1, 1],
      [0.56, 0.16, 1],
      [0, 0.16],
    ],
    24,
  );
  take('neck', 'black', 'collar');
  node('head', 'neck', [0, 0.14, 0]);
  slab(
    [
      [0, 1.56, 1.42, 0.1],
      [HEAD - 0.12, 1.56, 1.42, 0.1],
    ],
    { bevel: 0.07, band: 0.1 },
  );
  take('head', 'yellow', 'head');
  // Hair: a shell over the back and the top, side pieces cut on the slant, and the point in the forehead.
  slab(
    [
      [0.05, 1.6, 0.5, -0.92],
      [HEAD, 1.6, 0.5, -0.92],
    ],
    { bevel: 0.03 },
  );
  const B = form([
    [0.02, 1.62, 1.44],
    [HEAD, 1.62, 1.44],
  ]);
  for (const [u0, u1] of [
    [-1, -0.345],
    [-0.335, 0.335],
    [0.345, 1],
  ])
    sheet(B, 2, u0, u1, 0.03, HEAD - 0.18, { fold: 0.09, lift: u0 === -0.335 ? 0.05 : 0.02 });
  slab(
    [
      [HEAD - 0.16, 1.66, 1.5, 0.02],
      [HEAD + 0.04, 1.62, 1.46, 0.02],
    ],
    { bevel: 0.05 },
  );
  for (const s of [-1, 1]) {
    b.plate(
      [
        [0.5, 0.06],
        [-0.0, 0.06],
        [-1.52, 2.35],
        [-1.52, HEAD - 0.1],
        [0.5, HEAD - 0.1],
      ],
      0,
      0.16,
      { at: at(s * 1.53, 0, 0, 0, PI / 2, 0).multiply(at(0, 0, s > 0 ? 0 : -0.16)), bevel: 0.04 },
    );
    b.plate(
      s > 0
        ? [
            [0, 2.3],
            [0.95, 2.84],
            [1.66, 2.42],
            [1.66, HEAD - 0.1],
            [0, HEAD - 0.1],
          ]
        : [
            [-1.66, 2.42],
            [-0.95, 2.84],
            [0, 2.3],
            [0, HEAD - 0.1],
            [-1.66, HEAD - 0.1],
          ],
      1.5,
      1.66,
      { bevel: 0.035 },
    );
  }
  take('head', 'red', 'fringe');
  const face = makeQueenFace({ node: 'head', size: SIZE, x: PLATE[0], y: PLATE[1], z: PLATE[2] });
  parts.push(...face.parts);
  for (const s of [-1, 1]) add(screw('head', { at: [s * 1.36, 0.22, PLATE[2]], r: 0.09, spin: 0.4 + s }));
  add(rivet('head', { at: [1.21, 0.86, PLATE[2]], r: 0.075, n: 12, kind: 'black' })); // her mole
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('ring' + n, 'head', [s * 1.86, 1.0, 0.75]);
    b.hose(
      [
        [-s * 0.2, 0.16, 0],
        [-s * 0.02, 0.14, 0],
        [0, 0, 0],
        [0, -0.2, 0],
      ],
      0.05,
      8,
      { steps: 8 },
    );
    take('ring' + n, 'black', 'hook');
    b.block(
      [
        [0, -0.2, 0],
        [0.24, -0.5, 0],
        [0, -0.5, 0.24],
        [-0.24, -0.5, 0],
        [0, -0.5, -0.24],
        [0, -1.12, 0],
      ],
      { bevel: 0.025 },
    );
    take('ring' + n, 'red', 'earring');
    b.turned(
      [
        [0, -0.3],
        [0.11, -0.3, 1],
        [0.08, -0.16, 1],
        [0, -0.16],
      ],
      12,
    );
    take('ring' + n, 'brass', 'cap', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
  }

  // ---- three storeys of hair, each wider than the last: the dress upside down. Each sits on a steel post, so that a big laugh can lift it.
  let on = 'head',
    y = HEAD + 0.05;
  TIERS.forEach(([a, c, h], i) => {
    const N = 'tier' + i,
      F = form([
        [0.12, a, a * 0.93],
        [h, c, c * 0.93],
      ]);
    node(N, on, [0, y, i ? 0 : 0.0]);
    slab(
      [
        [0, a * 0.92, a * 0.85],
        [0.14, a * 0.92, a * 0.85],
      ],
      { bevel: 0.02 },
    );
    slab(
      [
        [0.12, a - 0.14, a * 0.93 - 0.14],
        [h - 0.06, c - 0.14, c * 0.93 - 0.14],
      ],
      { bevel: 0.02 },
    );
    take(N, 'black', 'core');
    for (let s = 0; s < 4; s++)
      for (const [u0, u1] of [
        [-1, -0.345],
        [-0.335, 0.335],
        [0.345, 1],
      ])
        sheet(F, s, u0, u1, 0.13, h - 0.02, { fold: 0.09, lift: u0 === -0.335 ? 0.03 : 0 });
    slab(
      [
        [h - 0.14, c - 0.2, c * 0.93 - 0.2],
        [h, c - 0.2, c * 0.93 - 0.2],
      ],
      { bevel: 0.03 },
    );
    take(N, 'red', 'hair');
    b.turned(
      [
        [0.34, -h * 0.85],
        [0.34, 0.02],
      ],
      18,
    );
    take(N, 'chrome', 'post', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    if (i === 1) {
      const zz = F(h * 0.52)[1] + 0.02;
      b.plate(
        [
          [-0.42, 0],
          [0, -0.42],
          [0.42, 0],
          [0, 0.42],
        ],
        -0.05,
        0.16,
        { at: at(0, h * 0.52, zz, 0.22, 0, 0), bevel: 0.05 },
      );
      take(N, 'yellow', 'jewel');
      add(screw(N, { at: [0, h * 0.52 + 0.035, zz + 0.155], out: [0, -0.22, 1], r: 0.1, n: 14, spin: 0.78 }));
    }
    on = N;
    y = h;
  });
  // ---- the crown: small, brass, never straight
  node('crown', 'tier2', [0.62, TIERS[2][2], 0.55]);
  slab(
    [
      [0, 0.95, 0.85],
      [0.34, 0.95, 0.85],
    ],
    { bevel: 0.05 },
  );
  const zig = (w) => [
    [-w, 0.2],
    [w, 0.2],
    [w * 1.16, 1.12],
    [w * 0.52, 0.62],
    [0, 1.36],
    [-w * 0.52, 0.62],
    [-w * 1.16, 1.12],
  ];
  for (const s of [-1, 1]) b.plate(zig(0.93), -0.075, 0.075, { at: at(0, 0, s * 0.76, s * 0.07, 0, 0), bevel: 0.03 });
  for (const s of [-1, 1])
    b.plate(zig(0.8), -0.075, 0.075, {
      at: at(s * 0.86, 0, 0, 0, PI / 2, 0).multiply(at(0, 0, 0, s * 0.07, 0, 0)),
      bevel: 0.03,
    });
  take('crown', 'brass', 'crown');
  b.plate(
    [
      [-0.24, 0],
      [0, -0.24],
      [0.24, 0],
      [0, 0.24],
    ],
    0,
    0.14,
    { at: at(0, 0.34, 0.83), bevel: 0.04 },
  );
  take('crown', 'red', 'jewel');

  return {
    nodes,
    parts,
    face,
    marks: marks(nodes, parts),
    mounts: [{ node: 'fan', at: [0, 0, 0], r: 0.7 }],
    core: { node: 'head', at: PLATE, r: 1.8, half: [1.56, 1.5] },
    sockets: [{ fx: 'stars', node: 'tier2', live: 'dizzy', o: { at: [0, 2.4, 0], r: 2.6, size: 0.4 } }],
  };
}
// The piece of a line that lies in blade `th`, in the blade's own space.
function clipLine(p, q, th, HALF) {
  const turn = ([x, y]) => [x * cos(th) + y * sin(th), -x * sin(th) + y * cos(th)],
    k = tan(HALF);
  let [a, b] = [turn(p), turn(q)];
  for (const s of [1, -1]) {
    const f = (r) => s * r[0] + k * r[1],
      x = f(a),
      y = f(b);
    if (x < 0 && y < 0) return null;
    if (x * y < 0) {
      const u = x / (x - y),
        m = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      x < 0 ? (a = m) : (b = m);
    }
  }
  return [a, b];
}
