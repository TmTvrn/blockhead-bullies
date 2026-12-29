// The swingball: a red block of a pilot with two round fans for ears, chained to a ball nearly as big as himself. 1
// unit = .43 m, he faces +z, his left is +x.
// Joints: all > body (its middle) > armL/R (the shoulder, y: + swings forward) > twistL/R (along the arm, x: 0 = the
// fan looks ahead like an ear, -90 degrees = it lifts)
//     > fanL/R (upright pin in the fork, y) > rotorL/R (its axle, z);   body > legL/R (ball hip, +y runs to the ankle),
//       shackle (+y runs along the chain), key
//   all > bootL/R (origin = ankle), weight (stays at the origin; the tool) > ball (+y = its eye), link0..4 (+y along
//     the chain);  basket: for later, scale 0 until then.
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, seat, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { beam } from '../../kit/shapes.js';
const { PI, sin, cos, sqrt } = Math;
const BOX = [1.4, 1.3, 1.2];
export const STAND = 3.1,
  ANKLE = 0.52,
  HIP = [0.72, -1.2, 0],
  FOOT = [0.8, 0.02];
const ARM = { at: [1.5, 0.42, 0.25], out: 1.5, fork: 1.16 };
export const HOOK = [0, -1.4, 0.1],
  RING = 0.3;
const LINK = 0.5;
export const LINKS = 5,
  CHAIN = LINK * LINKS,
  BALL = { r: 1.2, eye: 1.42, stud: 1.36 },
  TAUT = RING + CHAIN + BALL.eye;
export const STUDS = [0, 1, 2, 3].flatMap((i) =>
  [1, -1].map((s) => {
    const a = ((i + 0.5 + (s > 0 ? 0 : 0.5)) * PI) / 2,
      y = s > 0 ? 0.42 : -0.5,
      h = sqrt(1 - y * y);
    return [cos(a) * h, y, sin(a) * h];
  }),
);

// Dark cast steel with real dents, rubbed bright where it meets the floor: his own skin, because the kit's `dark` is a
// hole and its `steel` is bright.
function lump() {
  const g = new T.SphereGeometry(BALL.r, 56, 36),
    p = g.attributes.position,
    v = new T.Vector3(),
    c = new Float32Array(p.count * 3),
    rnd = (i) => {
      const x = sin(i * 127.1 + 3.7) * 43758.5453;
      return x - Math.floor(x);
    },
    hits = Array.from({ length: 26 }, (_, i) => {
      const y = 1.7 * rnd(i) - 0.95,
        a = 2 * PI * rnd(i + 40),
        h = sqrt(1 - y * y);
      return [new T.Vector3(cos(a) * h, y, sin(a) * h), 0.13 + 0.17 * rnd(i + 80) ** 2];
    });
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let deep = 0,
      lip = 0;
    for (const [d, r] of hits) {
      const k = v.distanceTo(d) / r;
      if (k < 1) deep = Math.max(deep, r * 0.2 * (1 - k * k));
      else if (k < 1.35) lip = Math.max(lip, 1 - (k - 1) / 0.35);
    }
    const rub = 0.5 + 0.5 * sin(v.x * 9 + 4 * sin(v.z * 5)) * sin(v.y * 7 + 3 * sin(v.x * 6)),
      low = Math.max(0, -v.y),
      k = 0.52 + 0.1 * rub + 0.14 * low * rub + 0.18 * lip - (deep > 0.004 ? 0.03 : 0);
    c.set([k * 0.72, k * 0.73, k * 0.77], i * 3);
    v.multiplyScalar(BALL.r - deep);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let r = 0; r <= 36; r++) {
    const a = r * 57,
      e = a + 56;
    v.fromBufferAttribute(n, a).add(new T.Vector3().fromBufferAttribute(n, e)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(e, v.x, v.y, v.z);
  }
  const m = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.46, envMapIntensity: 1.35 }),
  );
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board(),
    node = (name, parent, p, shade) => nodes.push({ name, parent, at: p, ...(shade ? { shade } : {}) }),
    add = (n, kind, label, o) => parts.push(b.take(n, kind, label, o));
  const stud = (n, p, out, r, kind = 'steel') => {
    b.turned(
      [
        [r, 0],
        [r * 0.78, r * 0.42, 1],
        [0, r * 0.6],
      ],
      8,
      { at: seat(p, out) },
    );
    add(n, kind, 'stud');
  };
  // ---- the block
  const [W, H, D] = BOX,
    slab = (w, d, y0, y1, c, o) =>
      b.block(
        [
          [-w + c, -d],
          [w - c, -d],
          [w, -d + c],
          [w, d - c],
          [w - c, d],
          [-w + c, d],
          [-w, d - c],
          [-w, -d + c],
        ].flatMap(([x, z]) => [
          [x, y0, z],
          [x, y1, z],
        ]),
        o,
      );
  node('body', 'all', [0, STAND, 0]);
  slab(W, D, -H + 0.3, H, 0.17, { bevel: 0.08 });
  add('body', 'red', 'box');
  slab(W - 0.07, D - 0.07, -H + 0.2, -H + 0.36, 0.15, { bevel: 0.02 });
  add('body', 'black', 'seam');
  slab(W - 0.02, D - 0.02, -H, -H + 0.26, 0.2, { bevel: 0.07 });
  add('body', 'blue', 'belly');
  b.plate(
    [
      [-1.08, -0.92],
      [1.08, -0.92],
      [1.08, 1.13],
      [-1.08, 1.13],
    ],
    D - 0.05,
    D + 0.13,
    { bevel: 0.05 },
  );
  add('body', 'yellow', 'plate');
  for (const [i, [x, v]] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].entries())
    parts.push(...screw('body', { at: [x * 0.93, 0.105 + v * 0.87, D + 0.13], r: 0.095, spin: i * 1.3 + 0.3, n: 14 }));
  const face = makeFace('bomb', { node: 'body', size: 2.1, z: D + 0.13, y: 0.1, inside: 0.4 });
  parts.push(...face.parts);
  b.plate(
    [
      [-0.85, -0.7],
      [0.85, -0.7],
      [0.85, 0.95],
      [-0.85, 0.95],
    ],
    D - 0.05,
    D + 0.09,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045 },
  );
  add('body', 'blue', 'back plate');
  for (const [x, v] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ])
    stud('body', [x * 0.7, 0.125 + v * 0.67, -D - 0.09], [0, 0, -1], 0.085);
  {
    const k = key('saw', { parent: 'body', at: [0, 0.12, -D - 0.09], out: [0, 0, -1], size: 1.25, n: 16 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }
  // Under him: the swivel and the shackle with its one thick pin. Here he can be taken apart.
  b.turned(
    [
      [0, 0.12],
      [0.34, 0.12],
      [0.36, 0.06, 1],
      [0.36, -0.06, 1],
      [0.3, -0.12, 1],
      [0, -0.12],
    ].reverse(),
    18,
    { at: at(0, HOOK[1] + 0.06, HOOK[2]) },
  );
  add('body', 'brass', 'swivel');
  node('shackle', 'body', HOOK, 'shackle');
  beam(
    b,
    [
      [-0.23, 0.32],
      [-0.23, 0.1],
      [-0.14, -0.02],
      [0, -0.05],
      [0.14, -0.02],
      [0.23, 0.1],
      [0.23, 0.32],
    ],
    { w: 0.15, d: 0.24, c: 0.04, z: 0 },
  );
  add('shackle', 'steel', 'shackle');
  b.turned(
    [
      [0, -0.44],
      [0.17, -0.44, 1],
      [0.19, -0.41, 1],
      [0.19, -0.33, 1],
      [0.1, -0.32],
      [0.1, 0.32],
      [0.16, 0.33, 1],
      [0.16, 0.4, 1],
      [0, 0.42],
    ],
    12,
    { at: at(0, RING, 0, 0, 0, -PI / 2) },
  );
  add('shackle', 'brass', 'cross pin');

  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    // ---- an arm: hinge block on his side, a fork, a fan in it
    const [ax, ay, az] = ARM.at,
      A = 'arm' + k,
      Tw = 'twist' + k,
      F = 'fan' + k,
      R = 'rotor' + k,
      O = s * ARM.out;
    b.box(s * (W + 0.03), ay, az - 0.02, 0.16, 1.3, 1.0, { bevel: 0.045 });
    add('body', 'blue', 'cheek');
    for (const [v, z] of [
      [0.5, 0.32],
      [-0.5, 0.32],
      [0.5, -0.36],
      [-0.5, -0.36],
    ])
      stud('body', [s * (W + 0.11), ay + v, az + z], [s, 0, 0], 0.075);
    node(A, 'body', [s * ax, ay, az], 'body');
    b.turned(
      [
        [0, -0.4],
        [0.3, -0.4, 1],
        [0.33, -0.36, 1],
        [0.33, 0.36, 1],
        [0.3, 0.4, 1],
        [0, 0.4],
      ],
      16,
    );
    add(A, 'blue', 'shoulder');
    b.turned(
      [
        [0, 0.38],
        [0.15, 0.38],
        [0.15, 0.46, 1],
        [0.12, 0.5, 1],
        [0, 0.5],
      ],
      12,
    );
    b.turned(
      [
        [0, -0.5],
        [0.12, -0.5, 1],
        [0.15, -0.46, 1],
        [0.15, -0.38],
        [0, -0.38],
      ],
      12,
    );
    add(A, 'brass', 'hinge pin');
    node(Tw, A, [0, 0, 0], k);
    {
      const f = ARM.fork,
        a = [];
      for (let i = 0; i <= 10; i++) {
        const t = PI / 2 + (i * PI) / 10;
        a.push([s * (ARM.out + cos(t) * f), sin(t) * f]);
      }
      a.unshift([s * (ARM.out + 0.16), f]);
      a.push([s * (ARM.out + 0.16), -f]);
      beam(b, a, { w: 0.24, d: (u) => 0.42 + 0.3 * sin(PI * u), c: 0.05, z: 0 });
    }
    add(Tw, 'blue', 'fork');
    b.turned(
      [
        [0, 0.2],
        [0.27, 0.2],
        [0.27, 0.42, 1],
        [0.24, 0.45, 1],
        [0, 0.45],
      ],
      14,
      { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
    );
    add(Tw, 'blue', 'wrist');
    for (const v of [1, -1]) {
      b.turned(
        [
          [0, 0],
          [0.15, 0, 1],
          [0.17, 0.03, 1],
          [0.17, 0.09, 1],
          [0.13, 0.12, 1],
          [0, 0.12],
        ],
        6,
        { at: seat([O, v * (ARM.fork + 0.11), 0], [0, v, 0]) },
      );
    }
    add(Tw, 'brass', 'fork pin');
    node(F, Tw, [O, 0, 0], k);
    b.turned(
      [
        [0.86, -0.3],
        [0.9, -0.35, 1],
        [0.97, -0.35, 1],
        [1.02, -0.3, 1],
        [1.02, 0.3, 1],
        [0.97, 0.35, 1],
        [0.9, 0.35, 1],
        [0.86, 0.3, 1],
        [0.86, -0.3, 1],
      ],
      32,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    add(F, 'red', 'ring');
    b.box(0, 0, -0.24, 0.24, 1.78, 0.12, { bevel: 0.035 });
    b.turned(
      [
        [0, -0.32],
        [0.2, -0.32, 1],
        [0.23, -0.28, 1],
        [0.23, -0.12],
        [0, -0.12],
      ],
      14,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    add(F, 'blue', 'spar');
    node(R, F, [0, 0, 0.03], R);
    b.turned(
      [
        [0, -0.14],
        [0.22, -0.14, 1],
        [0.25, -0.1, 1],
        [0.25, 0.1, 1],
        [0.18, 0.2, 1],
        [0.07, 0.25],
        [0, 0.26],
      ],
      16,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    add(R, 'brass', 'hub');
    for (let i = 0; i < 4; i++) {
      const t = 0.42 * s,
        m = at(0, 0, 0, 0, 0, (i * PI) / 2 + PI / 4),
        P = (x, y, z) => {
          const a = t * (1.25 - 0.5 * (x / 0.8));
          return new T.Vector3(x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a));
        };
      b.block(
        [
          [0.18, 0.13],
          [0.8, 0.31],
        ].flatMap(([x, w]) =>
          [
            [w, 0.035],
            [-w, 0.035],
            [w, -0.035],
            [-w, -0.035],
          ].map(([y, z]) => P(x, y, z).toArray()),
        ),
        { at: m, bevel: 0.015 },
      );
    }
    add(R, 'blue', 'blades');
    // ---- a leg: a fat sleeve on a ball hip, over the steel shin of the boot
    const L = 'leg' + k,
      B = 'boot' + k;
    node(L, 'body', [s * HIP[0], HIP[1], HIP[2]], L);
    b.turned(
      [
        [0, -0.2],
        [0.34, -0.14, 0.3],
        [0.37, 0.0, 1],
        [0.37, 0.5, 1],
        [0.4, 0.52, 1],
        [0.4, 0.66, 1],
        [0.37, 0.69, 1],
        [0.22, 0.69],
      ],
      18,
    );
    add(L, 'blue', 'leg');
    node(B, 'all', [s * FOOT[0], ANKLE, FOOT[1]], B);
    const sole = (w, z0, z1) => [
      [-w, z0 + 0.12],
      [-w + 0.12, z0],
      [w - 0.12, z0],
      [w, z0 + 0.12],
      [w, z1 - 0.2],
      [w - 0.2, z1],
      [-w + 0.2, z1],
      [-w, z1 - 0.2],
    ];
    b.block(
      [
        [0, 1],
        [0.13, 1],
      ].flatMap(([y]) => sole(0.5, -0.52, 0.98).map(([x, z]) => [x, y - ANKLE, z])),
      { bevel: 0.025 },
    );
    add(B, 'black', 'sole');
    b.block(
      [
        ...sole(0.47, -0.49, 0.94).map(([x, z]) => [x, 0.12 - ANKLE, z]),
        ...sole(0.45, -0.47, 0.9).map(([x, z]) => [x, 0.36 - ANKLE, z]),
        ...sole(0.37, -0.43, 0.32).map(([x, z]) => [x, 0.68 - ANKLE, z]),
      ],
      { bevel: 0.05 },
    );
    add(B, 'blue', 'boot');
    b.turned(
      [
        [0, 0],
        [0.25, 0],
        [0.31, 0.12],
        [0.31, 0.22, 1],
        [0.24, 0.25, 1],
        [0.24, 0.62, 1],
        [0, 0.64],
      ],
      14,
    );
    add(B, 'steel', 'shin');
  }

  // ---- the ball: one plain lump, blunt studs, a brass eye, a chain. The most worn thing he has.
  node('weight', 'all', [0, 0, 0]);
  node('ball', 'weight', [-9, 1.2, 0], 'ball');
  parts.push({ node: 'ball', mesh: lump(), name: 'ball' });
  for (const d of STUDS) {
    b.turned(
      [
        [0.36, BALL.r - 0.1],
        [0.36, BALL.r + 0.06, 1],
        [0.27, BALL.stud - 0.03, 1],
        [0.22, BALL.stud, 1],
        [0, BALL.stud + 0.01],
      ],
      10,
      { at: seat([0, 0, 0], d) },
    );
  }
  add('ball', 'steel', 'studs');
  b.turned(
    [
      [0.36, BALL.r - 0.08],
      [0.36, BALL.r + 0.05, 1],
      [0.32, BALL.r + 0.09, 1],
      [0, BALL.r + 0.1],
    ],
    16,
  );
  beam(
    b,
    [
      [-0.21, BALL.r],
      [-0.21, BALL.eye],
      [-0.12, BALL.eye + 0.17],
      [0.12, BALL.eye + 0.17],
      [0.21, BALL.eye],
      [0.21, BALL.r],
    ],
    { w: 0.15, d: 0.22, c: 0.04, z: 0 },
  );
  add('ball', 'brass', 'eye');
  for (let i = 0; i < LINKS; i++) {
    const n = 'link' + i,
      o = i % 2 ? [0, PI / 2] : [0, 0];
    node(n, 'weight', [-12 - i, 1, 0], n);
    const r = 0.21,
      h = LINK / 2 - 0.11,
      p = [];
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * 2 * PI + PI / 14;
      p.push([cos(a) * r, sin(a) * r + (sin(a) > 0 ? h : -h)]);
    }
    beam(
      b,
      [...p, p[0]].map(([x, y]) => [x, y]),
      { w: 0.19, d: 0.19, c: 0.055, z: 0 },
    );
    const part = b.take(n, 'steel', 'link');
    if (o[1]) part.geometry.rotateY(o[1]);
    parts.push(part);
  }

  // ---- a basket for later, with two small guests
  node('basket', 'all', [0, 0.1, 12]);
  b.turned(
    [
      [0, 0],
      [0.7, 0],
      [0.76, 0.05, 1],
      [0.95, 0.75, 1],
      [1.03, 0.78, 1],
      [1.03, 0.92, 1],
      [0.92, 0.94, 1],
      [0.86, 0.8],
      [0.68, 0.12],
      [0, 0.12],
    ],
    20,
  );
  add('basket', 'blue', 'basket');
  for (const s of [1, -1])
    b.hose(
      [
        [s * 0.97, 0.85, 0],
        [s * 0.75, 2.3, 0],
        [s * 0.1, 3.6, 0],
      ].map((p) => new T.Vector3(...p)),
      0.05,
      8,
    );
  add('basket', 'steel', 'handle');
  b.turned(
    [
      [0, 3.46],
      [0.17, 3.46, 1],
      [0.17, 3.7, 1],
      [0, 3.7],
    ],
    10,
  );
  add('basket', 'brass', 'knot');
  for (const [x, z, h, c] of [
    [-0.33, 0.12, 0.62, 'red'],
    [0.32, 0.16, 0.46, 'steel'],
  ]) {
    b.box(x, 0.3 + h / 2, z, 0.44, h + 0.3, 0.44, { bevel: 0.05 });
    b.box(x, 0.62 + h, z, 0.5, 0.42, 0.46, { bevel: 0.05 });
    add('basket', c, 'guest');
    for (const e of [-0.11, 0.11]) b.box(x + e, 0.66 + h, z + 0.235, 0.07, 0.13, 0.02, { bevel: 0.004 });
    add('basket', 'black', 'guest eyes');
  }

  // ---- his history
  const m = (kind, n, ...a) => mark(kind, nodes, n, ...a),
    mine = [
      m('knock', 'body', [1.36, 1.26, 1.16], [1.0, 1.28, 1.18], 0.18, 0.9),
      m('knock', 'body', [-1.38, -0.92, 1.1], null, 0.16, 0.9),
      m('dent', 'body', [-0.5, 1.3, -0.3], null, 0.25, 0.9),
      m('scrape', 'body', [0.2, 1.3, 0.5], [0.9, 1.3, 0.3], 0.1, 0.8),
      m('scrape', 'body', [-0.6, -0.4, -1.2], [-0.95, 0.5, -1.2], 0.1, 0.8),
      m('scuff', 'body', [0.3, -0.75, 1.33], [0.8, -0.7, 1.33], 0.06, 0.5),
      ...['L', 'R'].flatMap((k) => [
        m('knock', 'boot' + k, [0.1, 0.3 - ANKLE, 0.9], null, 0.13, 0.9),
        m('scrape', 'fan' + k, [0.7, 0.72, 0.1], [0.3, 0.96, 0.1], 0.12, 0.9),
      ]),
    ];
  const marks = [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => ['box', 'plate', 'ring', 'fork', 'boot', 'belly'].includes(p.name)),
      { room: 85 - mine.length, amount: 0.25, bleeds: false },
    ),
  ];
  for (const p of parts)
    if (p.geometry && ['red', 'blue'].includes(p.kind)) {
      const e = p.geometry.attributes.edge;
      for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * 0.55);
    }
  return {
    nodes,
    parts,
    marks,
    face,
    core: { node: 'body', at: [0, 0.1, D + 0.13], r: 1.2 },
    mounts: [{ node: 'body', at: [0, HOOK[1] - 0.25, HOOK[2]], r: 0.5, tool: 'weight' }],
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 2.0, 0], r: 1.3, size: 0.34 } }],
  };
}
