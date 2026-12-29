// Pounder: a red barrel on short blue legs, one colossal piston arm on his right, one ridiculously small arm on his left that does all the work.
// Every part is drawn in the space of its own joint. Limbs: the origin is the upper hinge, the bone runs along +y, the hinge line is x,
// +z is the back of the hand. acting.js puts every joint where it belongs, so all of them hang on `all`, except what really sits on another part:
//   all > pelvis, chest (> key), head, thigh/shin/foot L R, upper (big shoulder), fore (> crank, rod > fist > finger 0..3 > tip 0..3, thumb0 > thumb1),
//   arm, wrist (small arm), hand (> digits), glove (> mitt), bench, peg (only when he helps), hole (broken floor, only while the fist is stuck)
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt, key, pin, bearing } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks } from './marks.js';
const { PI, sin, cos, abs } = Math;
// Measures acting.js needs too.
export const HIP = 0.86,
  THIGH = 0.95,
  SHIN = 0.92,
  ANKLE = 0.46,
  WAIST = 0.4,
  NECK = [0, 2.1, 1.16],
  BIG = [-2.46, 2.12, 0],
  SMALL = [2.08, 2.1, 0.12];
export const MITT = 1.25,
  BARE = 1.35; // glove and bare hand are this much bigger than their numbers below
export const K = 1.14,
  HEAD = 1.22; // the colossal arm and the head are this much bigger than they are drawn
export const UPPER = 1.32,
  SLEEVE = 1.85,
  FIST = 1.72,
  THIN = [1.98, 1.95],
  OUT = [0.16, 1.45],
  PINION = 0.13,
  CRANK = [-1.16, 1.42, 0.5],
  GRIP = [-0.4, 0.62, 0];
export const FINGERS = [
    [-0.93, [0]],
    [0, [-0.31, 0.31]],
    [0.93, [0]],
  ],
  KNUCKLE = [0.72, 0.42],
  TIP = 0.72;
export const THUMB = {
  at: [-1.27, 0.5, -0.36],
  shut: [
    [-0.04, 0.62, -0.78],
    [0.97, 0.22, -0.1],
  ],
  up: [
    [-0.98, 0.18, -0.1],
    [-0.98, 0.18, 0.1],
  ],
  long: 0.62,
};
export const SOLE = { back: -0.7, front: 1.08, wide: 0.56 };
export const PEG = [-2.75, 0, 2.9]; // where the bench stands and the peg goes in

const oct = (a, b, y, c = 0.5, z = 0) =>
  [
    [a - c, b],
    [a, b - c],
    [a, -b + c],
    [a - c, -b],
    [-a + c, -b],
    [-a, -b + c],
    [-a, b - c],
    [-a + c, b],
  ].map(([x, q]) => [x, y, q + z]);
const half = (l, s, gap) => {
  const o = [];
  l.forEach((p, i) => {
    const q = l[(i + 1) % l.length],
      a = p[0] * s,
      b = q[0] * s;
    if (a >= gap) o.push(p);
    if ((a - gap) * (b - gap) < 0) {
      const k = (gap - a) / (b - a);
      o.push(p.map((v, j) => v + (q[j] - v) * k));
    }
  });
  return o;
};
const reg = (a, y) => oct(a, a, y, a * 0.5858),
  eight = (a) => reg(a, 0).map(([x, , z]) => [x, -z]); // a regular octagon, flat side to the front
// Turns a lathe drawn along y so that it runs along x.
const X = (x, y, z, s = 1) => at(x, y, z, 0, 0, (-s * PI) / 2);

const CALM = {
  red: 0.9,
  blue: 0.87,
  yellow: 0.8,
  bellows: 0.4,
  // The fist is his tool: broad bare edges there and at the elbow, where the arm goes on and off.
  hand: 1.1,
  finger: 1.1,
  'finger tip': 1.1,
  'thumb tip': 1.04,
  sleeve: (x, y) => (y < 0 ? 1 : 0.88),
  kneecap: 1.02,
  boot: (x, y, z) => (z > 0.6 ? 0.98 : 0.82),
};

// Broken floor round the fist when it is stuck: slabs tilted up, their low side towards the hole, and the dark hole itself. One mesh of plain stone, like the piledriver's.
const RIM = [1.7, 1.38];
function rubble() {
  const l = [],
    tint = (g, c) => {
      g.computeVertexNormals();
      const n = g.attributes.position.count,
        a = new Float32Array(n * 3),
        k = new T.Color(c);
      for (let i = 0; i < n; i++) k.toArray(a, i * 3);
      g.setAttribute('color', new T.BufferAttribute(a, 3));
      g.deleteAttribute('uv');
      l.push(g);
    };
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * 2 * PI + 0.12 * sin(i * 5.1),
      e = 0.62,
      c = cos(a),
      q = sin(a),
      s = 0.36 + 0.09 * sin(i * 2.3),
      g = new T.CylinderGeometry(s * 0.84, s, 0.26, 5, 1).toNonIndexed();
    g.rotateY(i * 1.7);
    g.applyMatrix4(
      at(
        Math.sign(q) * abs(q) ** e * RIM[0],
        0.16 + 0.05 * sin(i * 4),
        Math.sign(c) * abs(c) ** e * RIM[1],
        0,
        a,
        0,
      ).multiply(at(0, 0, 0, -0.55 - 0.2 * sin(i * 2.9), 0, 0)),
    );
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) p.setY(j, Math.max(-0.02, p.getY(j)));
    tint(g, i % 3 ? '#8d8984' : '#77736f');
  }
  const d = new T.CircleGeometry(1, 13).toNonIndexed();
  d.rotateX(-PI / 2);
  d.scale(RIM[0] * 1.08, 1, RIM[1] * 1.08);
  d.translate(0, 0.02, 0);
  tint(d, '#26231f');
  const m = new T.Mesh(mergeGeometries(l), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  m.castShadow = m.receiveShadow = true;
  m.name = 'broken floor';
  return m;
}

export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    node = (name, parent, p = [0, 0, 0], o = {}) => nodes.push({ name, parent, at: p, shade: name, ...o });
  const add = (n, kind, label, axis) => {
      const p = b.take(n, kind, label, axis ? { axis } : {});
      parts.push(p);
      return p;
    },
    Y = [
      [0, 0, 0],
      [0, 1, 0],
    ],
    AX = (y, z = 0) => [
      [0, y, z],
      [1, 0, 0],
    ];
  node('all');
  node('pelvis', 'all', [0, 1.75, -0.6]);
  node('chest', 'all', [0, 2.15, -0.6]);
  node('head', 'all', [0, 4.1, 0.6]);

  // ---- pelvis: a blue saddle with a black ball in it that carries the barrel
  b.block([...oct(0.6, 0.6, -0.42, 0.2), ...oct(0.74, 0.7, -0.02, 0.22), ...oct(0.66, 0.62, 0.26, 0.2)], {
    bevel: 0.05,
  });
  add('pelvis', 'blue', 'saddle');
  b.turned(
    [
      [0.62, 0.2],
      [0.66, 0.26, 0.6],
      [0.66, 0.34, 0.6],
      [0.5, 0.5],
      [0, 0.6],
    ],
    16,
  );
  b.block([...oct(0.4, 0.4, -0.52, 0.16), ...oct(0.5, 0.5, -0.4, 0.18)], { bevel: 0.03 });
  for (const s of [-1, 1])
    b.turned(
      [
        [0.4, 0],
        [0.4, 0.1, 1],
        [0.3, 0.14, 1],
      ],
      14,
      { at: X(s * 0.72, -0.08, 0, s) },
    );
  add('pelvis', 'black', 'waist ball');

  // ---- the barrel: belly, two halves of the drum, two halves of the yoke, over a black core
  b.block([...oct(0.95, 0.8, -0.12, 0.34), ...oct(1.5, 1.2, 0.5, 0.5)], { bevel: 0.05, band: 0.1 });
  add('chest', 'red', 'belly');
  const D0 = oct(1.53, 1.22, 0.72, 0.52),
    D1 = oct(1.74, 1.34, 1.68, 0.58),
    Y0 = oct(1.74, 1.34, 1.72, 0.58),
    Y1 = oct(1.62, 1.24, 2.2, 0.56),
    Y2 = oct(1.0, 0.8, 2.78, 0.36);
  for (const s of [-1, 1]) {
    b.block([...half(D0, s, 0.014), ...half(D1, s, 0.014)], { bevel: 0.045, band: 0.09 });
    b.block([...half(Y0, s, 0.014), ...half(Y1, s, 0.014), ...half(Y2, s, 0.014)], { bevel: 0.05, band: 0.09 });
  }
  add('chest', 'red', 'drum');
  b.block([...oct(1.4, 1.05, 0.4, 0.42), ...oct(1.58, 1.2, 1.74, 0.5), ...oct(0.86, 0.66, 2.8, 0.3)], { bevel: 0.03 });
  add('chest', 'black', 'core');
  // A brass belt that holds the staves, eight bolts.
  b.plate(
    oct(1.6, 1.29, 0, 0.53).map(([x, , z]) => [x, -z]),
    0.53,
    0.7,
    { at: at(0, 0, 0, -PI / 2), bevel: 0.03 },
    [oct(1.3, 1, 0, 0.42).map(([x, , z]) => [x, -z])],
  );
  add('chest', 'brass', 'belt');
  for (const [x, z, ox, oz] of [
    [0.6, 1.29, 0, 1],
    [-0.6, 1.29, 0, 1],
    [1.6, 0, 1, 0],
    [0.75, -1.29, 0, -1],
    [-0.75, -1.29, 0, -1],
  ])
    parts.push(...rivet('chest', { at: [x, 0.615, z], out: [ox, 0, oz], r: 0.07, n: 6, gap: false }));
  // The collar the head turns in: a black throat, open to the front.
  b.block([...oct(0.86, 0.36, 1.36, 0.2, 1.18), ...oct(0.92, 0.36, 2.56, 0.2, 0.92)], { bevel: 0.05 });
  add('chest', 'black', 'throat');
  // Big shoulder: a red flange, a steel race and a black cup for the ball. Small shoulder: the same, a third of the size.
  b.turned(
    [
      [1.08, 1.3],
      [1.08, 1.52, 1],
      [1.02, 1.58, 1],
      [0.7, 1.6],
    ],
    24,
    { at: X(0, BIG[1], BIG[2], -1) },
  );
  add('chest', 'red', 'big flange');
  b.turned(
    [
      [0.96, 1.5],
      [0.96, 1.72, 1],
      [0.92, 1.77, 1],
      [0.66, 1.8],
    ],
    24,
    { at: X(0, BIG[1], BIG[2], -1) },
  );
  add('chest', 'black', 'big cup');
  b.turned(
    [
      [0.56, 1.5],
      [0.56, 1.7, 1],
      [0.52, 1.74, 1],
      [0.38, 1.76],
    ],
    20,
    { at: X(0, SMALL[1], SMALL[2], 1) },
  );
  add('chest', 'black', 'small cup');
  b.turned(
    [
      [0.67, 1.5],
      [0.67, 1.63, 1],
      [0.63, 1.67, 1],
      [0.54, 1.67],
    ],
    20,
    { at: X(0, SMALL[1], SMALL[2], 1) },
  );
  add('chest', 'brass', 'small flange', [
    [1.6, SMALL[1], SMALL[2]],
    [1, 0, 0],
  ]);
  for (let i = 0; i < 4; i++) {
    const q = (i * PI) / 2 + 0.6;
    parts.push(
      ...rivet('chest', {
        at: [-1.585, BIG[1] + cos(q) * 1.0, sin(q) * 1.0],
        out: [-1, 0, 0],
        r: 0.055,
        n: 6,
        gap: false,
      }),
    );
  }
  // His back: the key on its round plate, eight rivets round it, like the bomb's.
  const KY = 1.5,
    kp = at(0, KY, -1.2, -PI / 2 - 0.05);
  b.turned(
    [
      [0.86, 0],
      [0.86, 0.12],
    ],
    24,
    { at: kp },
  );
  add('chest', 'black', 'key bed');
  b.turned(
    [
      [0.92, 0.1],
      [0.95, 0.13, 1],
      [0.95, 0.23, 1],
      [0.9, 0.27, 1],
      [0.8, 0.275],
      [0, 0.275],
    ],
    28,
    { at: kp },
  );
  add('chest', 'red', 'key plate');
  for (let i = 0; i < 6; i++) {
    const q = (i * PI) / 3;
    parts.push(
      ...rivet('chest', {
        at: [sin(q) * 0.74, KY + cos(q) * 0.74, -1.478 - cos(q) * 0.037],
        out: [0, 0.05, -1],
        r: 0.075,
        n: 7,
        gap: false,
      }),
    );
  }
  const k = key('bomb', { parent: 'chest', at: [0, KY, -1.475], out: [0, 0, -1], size: 1.75, n: 9 });
  k.node.shade = 'key';
  nodes.push(k.node);
  parts.push(...k.parts);
  for (const [x, y] of [
    [-1.05, 1.5],
    [1.05, 1.5],
  ])
    parts.push(...screw('chest', { at: [x, y, 1.325], out: [0, -0.12, 1], r: 0.085, spin: x, n: 12, gap: false }));

  // ---- the head: a red block with a heavy brow and a jaw, two brass head axles, the yellow plate between them
  const FY = 0.2,
    FZ = 0.86;
  b.block(
    [
      [-0.72, -0.3],
      [-0.72, 0.62],
    ]
      .flatMap(([y, z]) => [-1, 1].map((s) => [s * 0.8, y, z]))
      .concat(
        [
          [1.08, -0.3],
          [1.08, 0.66],
        ].flatMap(([y, z]) => [-1, 1].map((s) => [s * 0.92, y, z])),
        [
          [0.2, -0.38],
          [0.2, 0.66],
        ].flatMap(([y, z]) => [-1, 1].map((s) => [s * 1.0, y, z])),
      ),
    { bevel: 0.055, band: 0.09 },
  );
  b.block(
    [
      ...[-1, 1].flatMap((s) => [
        [s * 1.1, 1.1, 0.2],
        [s * 1.1, 1.1, 0.98],
        [s * 1.05, 1.36, 0.92],
        [s * 1.0, 1.38, 0.1],
        [s * 1.02, 1.1, -0.24],
        [s * 0.96, 1.36, -0.24],
      ]),
    ],
    { bevel: 0.05, band: 0.08 },
  );
  b.block(
    [-1, 1].flatMap((s) => [
      [s * 0.7, -1.0, 0.1],
      [s * 0.72, -1.0, 0.8],
      [s * 0.86, -0.76, 0.98],
      [s * 0.86, -0.76, 0.0],
    ]),
    { bevel: 0.05, band: 0.08 },
  );
  b.block([...oct(0.82, 0.5, 1.4, 0.2, 0.32), ...oct(0.7, 0.4, 1.6, 0.18, 0.32)], { bevel: 0.045, band: 0.08 });
  add('head', 'red', 'skull');
  b.plate(
    [
      [-0.7, -0.7],
      [0.7, -0.7],
      [0.95, -0.45],
      [0.95, 1.1],
      [-0.95, 1.1],
      [-0.95, -0.45],
    ],
    0.5,
    0.74,
    { bevel: 0.03 },
  );
  b.block([...oct(0.88, 0.56, 1.3, 0.2, 0.32), ...oct(0.88, 0.56, 1.42, 0.2, 0.32)], { bevel: 0.025 });
  add('head', 'black', 'face bed');
  const w = 0.99,
    h = 0.95,
    c = 0.27;
  b.plate(
    [
      [-w + c, -h],
      [w - c, -h],
      [w, -h + c],
      [w, h - c],
      [w - c, h],
      [-w + c, h],
      [-w, h - c],
      [-w, -h + c],
    ].map(([x, y]) => [x, y + FY]),
    0.68,
    FZ,
    { bevel: 0.05, band: 0.08 },
  );
  add('head', 'yellow', 'face plate');
  [
    [-0.8, 0.77],
    [0.8, 0.77],
    [-0.8, -0.77],
    [0.8, -0.77],
  ].forEach(([x, y], i) => parts.push(...screw('head', { at: [x, y + FY, FZ], r: 0.075, spin: 0.4 + i * 1.3, n: 9 })));
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.34, 0],
        [0.34, 0.1, 1],
        [0.29, 0.14, 1],
        [0.17, 0.15],
        [0.16, 0.22, 1],
        [0.12, 0.25, 1],
        [0, 0.25],
      ],
      12,
      { at: X(s * 0.98, 0.3, 0.12, s) },
    );
  }
  add('head', 'brass', 'head axle', AX(0.3, 0.12));
  b.turned(
    [
      [0, -0.62],
      [0.36, -0.52],
      [0.52, -0.34],
      [0.5, 0],
    ],
    20,
    { at: at(0, 0.1, -0.1, PI / 2) },
  );
  add('head', 'black', 'neck ball');
  const face = makeFace('saw', { node: 'head', size: 1.86, y: FY, z: FZ });
  parts.push(...face.parts);

  // ---- legs: short and bent, a red kneecap with a real bolt, a cast boot with a flat black sole
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const A = 'thigh' + n,
      B = 'shin' + n,
      C = 'foot' + n;
    node(A, 'all', [s * HIP, 1.7, -0.6], { turn: [PI, 0, 0] });
    node(B, 'all', [s * HIP, 1.1, 0], { turn: [PI, 0, 0] });
    node(C, 'all', [s * HIP, 0, -0.5]);
    b.turned(
      [
        [0, -0.36],
        [0.2, -0.33],
        [0.34, -0.2],
        [0.37, 0],
        [0.33, 0.2],
      ],
      12,
    );
    add(A, 'black', 'hip ball');
    b.block([...oct(0.33, 0.36, 0.06, 0.12), ...oct(0.37, 0.42, 0.4, 0.14), ...oct(0.33, 0.35, 0.74, 0.12)], {
      bevel: 0.045,
    });
    for (const q of [-1, 1])
      b.plate(
        [
          [-0.24, 0.5],
          [0.24, 0.5],
          [0.27, 0.95],
          [0.16, 1.17],
          [-0.16, 1.17],
          [-0.27, 0.95],
        ],
        0.24,
        0.36,
        { at: at(0, 0, 0, 0, (q * PI) / 2), bevel: 0.03 },
      );
    add(A, 'blue', 'thigh');
    b.turned(
      [
        [0.27, -0.23],
        [0.27, 0.23],
      ],
      16,
      { at: X(0, 0, 0) },
    );
    add(B, 'black', 'knee');
    b.block(
      [
        [-1, 1].flatMap((d) => [
          [d * 0.22, -0.26, -0.18],
          [d * 0.22, 0.3, -0.24],
          [d * 0.24, 0.32, -0.42],
          [d * 0.24, -0.16, -0.42],
          [d * 0.18, -0.34, -0.28],
        ]),
      ].flat(),
      { bevel: 0.04 },
    );
    add(B, 'red', 'kneecap');
    b.block([...oct(0.22, 0.24, 0.1, 0.08), ...oct(0.41, 0.42, 0.56, 0.15), ...oct(0.35, 0.35, 0.76, 0.13)], {
      bevel: 0.045,
    });
    add(B, 'blue', 'shin');
    parts.push(...pin(B, { from: [-0.37, 0, 0], to: [0.37, 0, 0], r: 0.09, caps: 0.17, bare: true, n: 9 }));
    b.turned(
      [
        [0.3, 0.72],
        [0.33, 0.9],
        [0.22, 1.06],
      ],
      10,
    );
    add(B, 'black', 'ankle ball');
    const { back, front, wide } = SOLE,
      f = (x, y, z0, z1, nose = 0.8) => [
        [-x, y, z0],
        [x, y, z0],
        [x, y, z1 - 0.28],
        [x * nose, y, z1],
        [-x * nose, y, z1],
        [-x, y, z1 - 0.28],
      ];
    b.plate(
      f(wide, 0, back, front).map(([x, , z]) => [x, -z]),
      0.035,
      0.12,
      { at: at(0, 0, 0, -PI / 2), bevel: 0.02 },
    );
    for (const z of [-0.35, 0.45]) b.box(0, 0.03, z, 0.94, 0.06, 0.56, { bevel: 0.015 });
    add(C, 'black', 'sole');
    b.block(
      [
        ...f(0.55, 0.11, back + 0.01, front - 0.01),
        ...f(0.545, 0.42, back + 0.015, front - 0.04),
        ...f(0.43, 0.68, back + 0.1, 0.42, 0.86),
      ],
      { bevel: 0.05, band: 0.08 },
    );
    add(C, 'blue', 'boot');
    b.turned(
      [
        [0.4, 0.6],
        [0.4, 0.66, 1],
        [0.35, 0.69, 1],
        [0.3, 0.66],
      ],
      18,
    );
    add(C, 'black', 'cuff');
  }

  // ---- the big arm. Upper part: a red ball of a shoulder, a black neck, a fork
  node('upper', 'all', [-2.3, 4.2, 0], { turn: [PI, 0, 0] });
  b.block([...reg(0.52, -0.9), ...reg(0.96, -0.36), ...reg(0.98, -0.03)], { bevel: 0.05, band: 0.09 });
  b.block([...reg(0.98, 0.0), ...reg(0.98, 0.18), ...reg(0.78, 0.54)], { bevel: 0.05, band: 0.09 });
  add('upper', 'red', 'pauldron');
  b.turned(
    [
      [0.66, 0.5],
      [0.66, 0.64, 1],
      [0.62, 0.68, 1],
      [0.44, 0.69],
    ],
    16,
  );
  add('upper', 'brass', 'shoulder ring', Y);
  // What stays on him when the arm is gone: a short blunt stump of steel with an empty hole in it.
  b.plate(
    [
      [-0.42, 0.6],
      [0.42, 0.6],
      [0.42, UPPER + 0.12],
      [0.2, UPPER + 0.4],
      [-0.2, UPPER + 0.4],
      [-0.42, UPPER + 0.12],
    ],
    -0.34,
    0.34,
    { at: at(0, 0, 0, 0, PI / 2), bevel: 0.05 },
  );
  add('upper', 'steel', 'stump');
  for (const q of [-1, 1])
    b.turned(
      [
        [0.17, 0.3],
        [0.17, 0.39, 1],
        [0.27, 0.39, 1],
        [0.29, 0.36, 1],
        [0.29, 0.3],
      ],
      14,
      { at: X(0, UPPER, 0, q) },
    );
  add('upper', 'brass', 'pin eye', AX(UPPER));
  b.turned(
    [
      [0, 0.355],
      [0.18, 0.355],
    ].reverse(),
    12,
    { at: X(0, UPPER, 0, 1) },
  );
  b.turned(
    [
      [0.18, 0.355],
      [0, 0.355],
    ],
    12,
    { at: X(0, UPPER, 0, -1) },
  );
  add('upper', 'black', 'pin hole');

  // ---- forearm: blue cheeks that take the stump between them, a big brass latch on either side, one plain sleeve, the nut the rod comes out of
  node('fore', 'all', [-2.9, 3.6, -0.5], { turn: [PI, 0, 0] });
  node('crank', 'fore', CRANK);
  node('rod', 'fore', [0, SLEEVE + OUT[0], 0]);
  node('fist', 'rod');
  // One plain sleeve, narrow at the elbow and wide at the fist, so that arm and fist are one big wedge from far away. Nothing round it.
  for (const s of [-1, 1])
    b.plate(
      [
        [-0.3, -0.36],
        [0.3, -0.36],
        [0.44, -0.18],
        [0.5, 0.62],
        [-0.5, 0.62],
        [-0.44, -0.18],
      ],
      0.41,
      0.62,
      { at: at(0, 0, 0, 0, (s * PI) / 2), bevel: 0.04 },
    );
  b.block([...reg(0.66, 0.42), ...reg(1.1, 1.74), ...reg(0.92, 1.97)], { bevel: 0.055, band: 0.09 });
  add('fore', 'blue', 'sleeve');
  b.turned(
    [
      [0.62, 1.9],
      [0.62, 2.0, 1],
      [0.57, 2.04, 1],
      [0.43, 2.04],
    ],
    16,
  );
  add('fore', 'brass', 'rod nut', Y);
  for (const s of [-1, 1]) {
    b.plate(
      [
        [-0.3, -0.2],
        [-0.12, -0.32],
        [0.12, -0.32],
        [0.3, -0.2],
        [0.3, 0.2],
        [0.2, 0.62],
        [-0.2, 0.62],
        [-0.3, 0.2],
      ],
      0.6,
      0.72,
      { at: at(0, 0, 0, 0, (s * PI) / 2), bevel: 0.03 },
    );
  }
  add('fore', 'brass', 'latch');
  for (const s of [-1, 1]) {
    b.box(s * 0.8, 0.5, 0, 0.2, 0.15, 0.56, { bevel: 0.035 });
  }
  add('fore', 'red', 'latch grip');
  for (const s of [-1, 1]) parts.push(...bolt('fore', { at: [s * 0.72, 0, 0], out: [s, 0, 0], r: 0.2, gap: false }));
  // The crank: a gear box on the thumb side; its pinion runs on the rack of the piston rod.
  b.box(CRANK[0] + 0.12, CRANK[1], CRANK[2] - 0.08, 0.3, 0.44, 0.56, { bevel: 0.045 });
  add('fore', 'red', 'gear box');
  b.turned(
    [
      [0.15, -0.05],
      [0.15, 0.08],
      [0.24, 0.09, 1],
      [0.24, 0.16, 1],
      [0.16, 0.2, 1],
      [0, 0.2],
    ],
    14,
    { at: X(0, 0, 0, -1) },
  );
  b.plate(
    [
      [-0.12, -0.14],
      [0.12, -0.14],
      [0.1, 0.72],
      [-0.1, 0.72],
    ],
    0.1,
    0.21,
    { at: at(0, 0, 0, 0, -PI / 2), bevel: 0.03 },
  );
  b.turned(
    [
      [0.13, 0.18],
      [0.13, 0.22, 1],
      [0.18, 0.27, 0.6],
      [0.2, 0.42],
      [0.16, 0.6, 0.6],
      [0, 0.63],
    ],
    12,
    { at: X(0, GRIP[1], 0, -1) },
  );
  add('crank', 'brass', 'crank', AX(0));
  // The rod: chrome, the rack on the side of the gear box.
  b.turned(
    [
      [0.41, -1.5],
      [0.41, 0.05],
    ],
    18,
  );
  add('rod', 'chrome', 'rod', Y);
  b.box(-0.4, -0.66, 0, 0.16, 1.06, 0.2, { bevel: 0.02 });
  for (let i = 0; i < 3; i++) b.box(-0.49, -0.24 - i * 0.38, 0, 0.1, 0.2, 0.2, { bevel: 0.02 });
  add('rod', 'steel', 'rack');

  // ---- the fist: wrist bell, hand, four fingers on one pin, a thumb
  b.turned(
    [
      [0.4, -0.04],
      [0.66, -0.03, 0.2],
      [0.78, 0.03, 0.3],
      [0.78, 0.07, 0.3],
      [0.66, 0.12],
      [0.78, 0.17, 0.3],
      [0.78, 0.21, 0.3],
      [0.68, 0.27],
    ],
    16,
  );
  add('fist', 'blue', 'bellows');
  b.block(
    [-1, 1].flatMap((s) => [
      [s * 0.84, 0.2, 0.5],
      [s * 0.84, 0.2, -0.36],
      [s * 1.25, 0.4, 0.68],
      [s * 1.25, 0.4, -0.52],
      [s * 1.25, 0.54, 0.68],
      [s * 1.2, 1.12, 0.1],
      [s * 1.2, 1.12, -0.54],
    ]),
    { bevel: 0.055, band: 0.09 },
  );
  add('fist', 'blue', 'hand');
  b.box(0, 0.68, 0.16, 2.38, 0.32, 0.3, { bevel: 0.02 });
  add('fist', 'black', 'knuckle bed');
  parts.push(
    ...pin('fist', {
      from: [-1.25, KNUCKLE[0], KNUCKLE[1]],
      to: [1.25, KNUCKLE[0], KNUCKLE[1]],
      r: 0.1,
      caps: 0.2,
      n: 10,
    }),
  );
  // Four fingers; the two in the middle always work together, so they share a joint.
  FINGERS.forEach(([x, two], i) => {
    const F = 'finger' + i,
      G = 'tip' + i,
      long = i === 1 ? 1.02 : 0.94;
    node(F, 'fist', [x, ...KNUCKLE], {});
    node(G, F, [0, TIP, 0], { turn: [-PI / 2, 0, 0] });
    for (const u of two) {
      b.turned(
        [
          [0.1, -0.26],
          [0.27, -0.27, 0.6],
          [0.27, 0.27, 0.6],
          [0.1, 0.26],
        ],
        8,
        { at: X(u, 0, 0) },
      );
      b.box(u, 0.37, 0.02, 0.58, 0.56, 0.58, { bevel: 0.05, band: 0.08 });
    }
    add(F, 'blue', 'finger');
    for (const u of two)
      b.plate(
        [
          [u - 0.21, 0.13],
          [u + 0.21, 0.13],
          [u + 0.21, 0.5],
          [u + 0.13, 0.6],
          [u - 0.13, 0.6],
          [u - 0.21, 0.5],
        ],
        0.3,
        0.38,
        { bevel: 0.03 },
      );
    add(F, 'steel', 'knuckle plate');
    for (const u of two)
      b.turned(
        [
          [0.12, -0.26],
          [0.215, -0.25],
          [0.215, 0.25],
          [0.12, 0.26],
        ],
        8,
        { at: X(u, TIP, 0) },
      );
    add(F, 'black', 'finger pin');
    for (const u of two) {
      b.turned(
        [
          [0.1, -0.265],
          [0.275, -0.25, 0.6],
          [0.275, 0.25, 0.6],
          [0.1, 0.265],
        ],
        8,
        { at: X(u, 0, 0) },
      );
      b.block(
        [-1, 1].flatMap((s) => [
          [u + s * 0.28, 0.12, 0.28],
          [u + s * 0.28, 0.12, -0.26],
          [u + s * 0.265, long, 0.24],
          [u + s * 0.265, long, -0.22],
        ]),
        { bevel: 0.05, band: 0.08 },
      );
    }
    add(G, 'blue', 'finger tip');
  });
  node('thumb0', 'fist', THUMB.at);
  node('thumb1', 'thumb0', [0, THUMB.long, 0]);
  b.turned(
    [
      [0, -0.24],
      [0.18, -0.2],
      [0.24, -0.06],
      [0.24, 0.06],
      [0.18, 0.18],
    ],
    14,
  );
  add('thumb0', 'blue', 'thumb ball');
  b.box(0, 0.36, 0, 0.42, 0.52, 0.42, { bevel: 0.045 });
  add('thumb0', 'blue', 'thumb');
  b.turned(
    [
      [0, -0.2],
      [0.15, -0.17],
      [0.2, -0.05],
      [0.2, 0.05],
      [0.14, 0.16],
    ],
    14,
  );
  add('thumb1', 'blue', 'thumb ball');
  b.block(
    [-1, 1].flatMap((s) => [
      [s * 0.21, 0.08, 0.21],
      [s * 0.21, 0.08, -0.21],
      [s * 0.17, 0.72, 0.17],
      [s * 0.17, 0.72, -0.17],
    ]),
    { bevel: 0.045 },
  );
  add('thumb1', 'blue', 'thumb tip');

  // ---- the small arm: two stout bars, a forked elbow with a real pin, a glove that is mostly padding. Chunky like the rest of him, but beside the big one a joke.
  const [T1, T2] = THIN;
  node('arm', 'all', [2.0, 4.2, 0], { turn: [PI, 0, 0] });
  node('wrist', 'all', [2.3, 2.6, -0.4], { turn: [PI, 0, 0] });
  b.block([...reg(0.26, -0.42), ...reg(0.47, -0.04), ...reg(0.31, 0.32)], { bevel: 0.04 });
  add('arm', 'blue', 'little shoulder');
  b.block([...oct(0.2, 0.22, 0.24, 0.06), ...oct(0.25, 0.27, T1 - 0.36, 0.07)], { bevel: 0.035 });
  for (const s of [-1, 1]) b.box(s * 0.265, T1 - 0.12, 0, 0.14, 0.68, 0.42, { bevel: 0.035 });
  add('arm', 'blue', 'little upper arm');
  b.turned(
    [
      [0.29, -0.19],
      [0.29, 0.19],
    ],
    14,
    { at: X(0, 0, 0) },
  );
  add('wrist', 'black', 'little eye');
  b.block(
    [-1, 1].flatMap((s) => [
      [s * 0.165, -0.22, -0.22],
      [s * 0.165, 0.24, -0.25],
      [s * 0.165, 0.2, -0.42],
      [s * 0.165, -0.17, -0.42],
    ]),
    { bevel: 0.04 },
  );
  add('wrist', 'red', 'elbow cap');
  parts.push(...pin('wrist', { from: [-0.34, 0, 0], to: [0.34, 0, 0], r: 0.09, caps: 0.16, bare: true, n: 10 }));
  b.block([...oct(0.165, 0.22, 0.12, 0.05), ...oct(0.28, 0.28, 0.78, 0.08), ...oct(0.24, 0.24, T2 - 0.22, 0.07)], {
    bevel: 0.035,
  });
  add('wrist', 'blue', 'little forearm');
  b.turned(
    [
      [0.23, T2 - 0.32],
      [0.33, T2 - 0.29, 1],
      [0.33, T2 - 0.12, 1],
      [0.2, T2 - 0.06],
      [0.2, T2],
    ],
    12,
  );
  add('wrist', 'brass', 'little cuff', Y);
  const M = MITT,
    H = BARE,
    big = (l) => l.map((p) => p.map((v) => v * M)),
    lathe = (l, k) => l.map(([r, y, c]) => (c === undefined ? [r * k, y * k] : [r * k, y * k, c]));
  node('hand', 'all', [2.3, 1.0, 0], { turn: [PI, 0, 0] });
  node('digits', 'hand', [0, 0.32 * H, 0]);
  node('glove', 'all', [2.3, 1.0, 0], { turn: [PI, 0, 0] });
  node('mitt', 'glove', [0, 0.5 * M, 0.06 * M]);
  b.turned(
    lathe(
      [
        [0, -0.1],
        [0.12, -0.06],
        [0.14, 0.02],
        [0.1, 0.08],
      ],
      H,
    ),
    10,
  );
  b.box(0, 0.19 * H, 0, 0.3 * H, 0.24 * H, 0.15 * H, { bevel: 0.03 });
  b.box(0.2 * H, 0.26 * H, 0.02 * H, 0.1 * H, 0.22 * H, 0.1 * H, { at: at(0, 0, 0, 0, 0, -0.18), bevel: 0.025 });
  add('hand', 'steel', 'bare hand');
  for (const x of [-0.1, 0, 0.1]) {
    b.box(x * H, 0.12 * H, 0, 0.085 * H, 0.24 * H, 0.1 * H, { bevel: 0.02 });
  }
  add('digits', 'steel', 'bare fingers');
  b.turned(
    lathe(
      [
        [0.2, -0.1],
        [0.27, -0.08, 1],
        [0.27, 0.04, 1],
        [0.22, 0.08],
      ],
      M,
    ),
    12,
  );
  add('glove', 'black', 'glove cuff');
  b.block(big([...oct(0.25, 0.21, 0.08, 0.07), ...oct(0.35, 0.27, 0.28, 0.09), ...oct(0.34, 0.25, 0.5, 0.09)]), {
    bevel: 0.05,
  });
  b.block(
    big([
      [0.3, 0.2, -0.1],
      [0.3, 0.2, 0.12],
      [0.34, 0.42, -0.1],
      [0.34, 0.42, 0.12],
      [0.52, 0.34, -0.1],
      [0.52, 0.34, 0.12],
      [0.55, 0.66, -0.08],
      [0.55, 0.66, 0.1],
      [0.42, 0.68, -0.08],
      [0.42, 0.68, 0.1],
    ]),
    { bevel: 0.045 },
  );
  add('glove', 'blue', 'glove');
  b.block(
    big(
      [...oct(0.335, 0.24, 0.02, 0.09), ...oct(0.345, 0.24, 0.24, 0.09), ...oct(0.25, 0.17, 0.42, 0.08)].map(
        ([x, y, z]) => [x, y, z - 0.06],
      ),
    ),
    { bevel: 0.05 },
  );
  add('mitt', 'blue', 'mitt');

  // ---- the step he builds for the little ones: two feet, a plank, one peg in, one to go
  node('bench', 'all', PEG);
  node('peg', 'all', [PEG[0], 0.9, PEG[2]]);
  for (const x of [0, 1.6])
    b.block(
      [...oct(0.36, 0.42, 0, 0.1), ...oct(0.3, 0.36, 0.42, 0.1)]
        .filter((_, i) => i % 8 < 8)
        .map(([a, y, z]) => [a + x, y, z]),
      { bevel: 0.04 },
    );
  add('bench', 'blue', 'step feet');
  b.plate(
    [
      [-0.5, -0.46],
      [2.1, -0.46],
      [2.1, 0.46],
      [-0.5, 0.46],
    ],
    0.42,
    0.6,
    { at: at(0, 0, 0, -PI / 2), bevel: 0.035 },
    [circle(0.15, 12)],
  );
  add('bench', 'red', 'step');
  b.turned(
    [
      [0.32, 0.6],
      [0.32, 0.7, 1],
      [0.27, 0.74, 1],
      [0, 0.75],
    ],
    10,
    { at: at(1.6, 0, 0) },
  );
  add('bench', 'red', 'peg in');
  b.turned(
    [
      [0, -0.56],
      [0.08, -0.54, 0.6],
      [0.135, -0.44],
      [0.135, 0],
      [0.32, 0.005, 1],
      [0.32, 0.1, 1],
      [0.27, 0.14, 1],
      [0, 0.15],
    ],
    14,
  );
  add('peg', 'brass', 'peg');

  node('hole', 'all', [0, 0, 0]);
  parts.push({ node: 'hole', mesh: rubble(), name: 'broken floor' });

  // Worn at the corners, not along every seam: the marks find their corners first, then the edges are calmed.
  const scars = marks(nodes, parts);
  for (const p of parts) {
    const k = CALM[p.name] ?? CALM[p.kind];
    if (k && !p.mesh) {
      const E = p.geometry.attributes.edge,
        A = p.geometry.attributes.position;
      for (let i = 0; i < E.count; i++)
        E.setX(i, E.getX(i) * (typeof k === 'function' ? k(A.getX(i), A.getY(i), A.getZ(i)) : k));
    }
  }
  return {
    nodes,
    parts,
    face,
    marks: scars,
    mounts: [
      { node: 'fore', at: [0, 0.1, 0], r: 0.75 },
      { node: 'glove', at: [0, 0.35 * MITT, 0], r: 0.6 },
    ],
    core: { node: 'head', at: [0, FY, FZ], r: 1.2 },
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 1.9, 0.2], r: 1.3, size: 0.34 } }],
  };
}
