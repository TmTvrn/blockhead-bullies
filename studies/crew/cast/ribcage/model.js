// The ribcage: a cube head on a slim red wall, and in front of it a round cell of six steel bars that are his arms. 1
// unit = .43 m, he faces +z, his left is +x.
// Joints: all > body (the cell floor; the wall stands on it) > head (on its neck: y slides, y turns, x nods), key,
//     gateL/R (the post; the tool: hinge pin and three bars) > barL0..2, barR0..2 (their knuckles, y: 0 shut, + open
//       for L, - for R) ; bolt (in barL1, slides along y)
//     legL/R (ball hip, +y runs to the ankle);  all > bootL/R (origin = ankle);  kid0, kid1: small guests for later,
//       scale 0 until then.
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, seat, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { rubber } from '../../kit/stuff.js';
import { beam } from '../../kit/shapes.js';
import { strap, stump, torn } from '../../kit/broken.js';
const { PI, sin, cos } = Math;
export const STAND = 1.42,
  ANKLE = 0.52,
  HIP = [0.86, -0.22, -0.3],
  FOOT = [0.98, -0.18];
const CELL = -0.3;
export const POST = [1.58, 0, CELL];
const R = 1.58;
export const BARS = [0.42, 1.12, 1.82],
  NECK = [0, 2.42, -0.28];
const HEAD = [1.36, 1.2, 1.1],
  CHIN = 0.14;
export const BOLT = { up: 0.52, down: 0.02 };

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
  const slab = (w, z0, z1, y0, y1, c, o) =>
    b.block(
      [
        [-w + c, z0],
        [w - c, z0],
        [w, z0 + c],
        [w, z1 - c],
        [w - c, z1],
        [-w + c, z1],
        [-w, z1 - c],
        [-w, z0 + c],
      ].flatMap(([x, z]) => [
        [x, y0, z],
        [x, y1, z],
      ]),
      o,
    );
  // ---- the wall and the floor of the cell
  node('body', 'all', [0, STAND, 0]);
  slab(1.34, -1.42, -0.5, -0.12, 2.3, 0.14, { bevel: 0.08 });
  add('body', 'red', 'wall');
  for (const x of [-0.5, 0, 0.5]) b.box(x, 1.05, -0.49, 0.2, 1.5, 0.1, { bevel: 0.035 });
  add('body', 'red', 'ribs of the wall');
  b.turned(
    [
      [0, -0.3],
      [1.3, -0.3, 1],
      [1.4, -0.22, 1],
      [1.4, -0.04, 1],
      [1.34, 0.02, 1],
      [1.12, 0.02, 1],
      [1.08, -0.03],
      [0, -0.03],
    ],
    32,
    { at: at(0, 0, CELL) },
  );
  add('body', 'blue', 'floor');
  b.plate(
    [
      [-0.82, 0.4],
      [0.82, 0.4],
      [0.82, 1.98],
      [-0.82, 1.98],
    ],
    1.38,
    1.5,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045 },
  );
  add('body', 'blue', 'back plate');
  for (const [x, v] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ])
    stud('body', [x * 0.67, 1.19 + v * 0.64, -1.5], [0, 0, -1], 0.085);
  {
    const k = key('walker', { parent: 'body', at: [0, 1.19, -1.5], out: [0, 0, -1], size: 1.25, n: 16 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }
  b.turned(
    [
      [0, 2.24],
      [0.72, 2.24],
      [0.72, 2.36, 1],
      [0.66, 2.42, 1],
      [0.46, 2.42],
    ],
    20,
    { at: at(0, 0, NECK[2]) },
  );
  add('body', 'blue', 'collar');
  for (const s of [1, -1]) {
    for (const y of [-0.02, 2.14]) {
      b.box(s * 1.36, y, CELL, 0.62, 0.24, 0.5, { bevel: 0.05 });
    }
    add('body', 'blue', 'post arm');
  }
  // ---- the head: a plain cube with a flat blue lid that comes a little forward, like the cap of a guard
  b.turned(
    [
      [0, 2.04],
      [0.86, 2.04, 1],
      [0.94, 2.1, 1],
      [0.94, 2.24, 1],
      [0.86, 2.31, 1],
      [0, 2.31],
    ],
    28,
    { at: at(0, 0, NECK[2] - 0.12) },
  );
  add('body', 'red', 'roof');
  {
    const l = [];
    for (let i = 0; i <= 12; i++) l.push([i % 2 ? 0.52 : 0.36, i / 12]);
    b.turned(
      l.map(([r, y]) => [r, y, 0]),
      20,
    );
    const g = b.take('body', 'blue').geometry,
      m = rubber(g);
    node('neck', 'body', [NECK[0], NECK[1] - 0.06, NECK[2]], 'neck');
    parts.push({ node: 'neck', mesh: m, name: 'neck' });
  } // blue rubber: it grows with his curiosity
  node('head', 'body', NECK, 'head');
  {
    const [W, H, D] = HEAD,
      y0 = CHIN,
      y1 = CHIN + 2 * H;
    b.turned(
      [
        [0, 0.02],
        [0.56, 0.02, 1],
        [0.6, 0.06, 1],
        [0.6, CHIN + 0.02],
        [0, CHIN + 0.02],
      ],
      20,
    );
    add('head', 'blue', 'neck');
    slab(W, -D, D, y0, y1 - 0.24, 0.17, { bevel: 0.08 });
    add('head', 'red', 'box');
    slab(W - 0.07, -D + 0.07, D - 0.07, y1 - 0.3, y1 - 0.18, 0.15, { bevel: 0.02 });
    add('head', 'black', 'seam');
    slab(W, -D, D + 0.24, y1 - 0.22, y1 + 0.08, 0.17, { bevel: 0.08 });
    add('head', 'blue', 'lid');
    const yf = CHIN + 1.08;
    b.plate(
      [
        [-1.06, yf - 1.0],
        [1.06, yf - 1.0],
        [1.06, yf + 1.0],
        [-1.06, yf + 1.0],
      ],
      D - 0.05,
      D + 0.13,
      { bevel: 0.05 },
    );
    add('head', 'yellow', 'plate');
    for (const [i, [x, v]] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ].entries())
      parts.push(...screw('head', { at: [x * 0.92, yf + v * 0.86, D + 0.13], r: 0.095, spin: i * 1.3 + 0.3, n: 14 }));
  }
  const face = makeFace('saw', { node: 'head', size: 2.04, z: HEAD[2] + 0.13, y: CHIN + 1.06, inside: 0.4 });
  parts.push(...face.parts);
  // ---- the gates
  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const G = 'gate' + k;
    node(G, 'body', [s * POST[0], 0, POST[2]], G);
    // The long brass pin with its knob: draw it, and three bars fall.
    b.turned(
      [
        [0, -0.2],
        [0.16, -0.2, 1],
        [0.18, -0.16, 1],
        [0.18, 2.34],
        [0.26, 2.36, 1],
        [0.26, 2.44, 1],
        [0.17, 2.48],
        [0.17, 2.56],
        [0.29, 2.62, 0.5],
        [0.35, 2.76, 0.5],
        [0.29, 2.92, 0.5],
        [0.14, 2.99, 0.5],
        [0, 3.0],
      ],
      18,
    );
    add(G, 'brass', 'hinge pin', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    BARS.forEach((y, i) => {
      const B = 'bar' + k + i,
        mid = i === 1,
        last = 86,
        l = [];
      node(B, G, [0, y, 0], B);
      b.turned(
        [
          [0.17, -0.25],
          [0.33, -0.25, 1],
          [0.37, -0.21, 1],
          [0.37, 0.21, 1],
          [0.33, 0.25, 1],
          [0.17, 0.25],
        ],
        18,
      );
      add(B, 'blue', 'knuckle');
      for (let j = 0; j <= 10; j++) {
        const a = ((8 + ((last - 8) * j) / 10) * PI) / 180;
        l.push([s * R * (cos(a) - 1), R * sin(a)]);
      }
      beam(b, l, { w: 0.44, d: 0.44, c: 0.1, z: 0, at: at(0, 0, 0, PI / 2, 0, 0) });
      add(B, 'steel', 'bar');
      if (mid) {
        const x = -s * R,
          z = R,
          h = s * 0.13;
        b.box(x, h, z, 0.56, 0.24, 0.52, { bevel: 0.05 });
        add(B, 'blue', 'bolt eye');
      }
    });
  }
  node('bolt', 'barL1', [-R, BOLT.up, R], 'bolt');
  b.turned(
    [
      [0, -0.32],
      [0.15, -0.32, 1],
      [0.19, -0.26, 1],
      [0.19, 0.14],
      [0.27, 0.16, 1],
      [0.27, 0.28, 1],
      [0.2, 0.33, 1],
      [0, 0.34],
    ],
    14,
  );
  add('bolt', 'brass', 'bolt', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  // ---- legs
  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const L = 'leg' + k,
      B = 'boot' + k;
    node(L, 'body', [s * HIP[0], HIP[1], HIP[2]], L);
    b.turned(
      [
        [0, -0.2],
        [0.36, -0.14, 0.3],
        [0.41, 0.0, 1],
        [0.41, 0.36, 1],
        [0.44, 0.38, 1],
        [0.44, 0.52, 1],
        [0.41, 0.55, 1],
        [0.24, 0.55],
      ],
      18,
    );
    add(L, 'blue', 'leg');
    node(B, 'all', [s * FOOT[0], ANKLE, FOOT[1]], B);
    const sole = (w, z0, z1) => [
      [-w, z0 + 0.1],
      [-w + 0.1, z0],
      [w - 0.1, z0],
      [w, z0 + 0.1],
      [w, z1 - 0.14],
      [w - 0.14, z1],
      [-w + 0.14, z1],
      [-w, z1 - 0.14],
    ];
    b.block(
      [[0], [0.13]].flatMap(([y]) => sole(0.56, -0.56, 1.02).map(([x, z]) => [x, y - ANKLE, z])),
      { bevel: 0.025 },
    );
    add(B, 'black', 'sole');
    b.block(
      [
        ...sole(0.53, -0.53, 0.98).map(([x, z]) => [x, 0.12 - ANKLE, z]),
        ...sole(0.51, -0.51, 0.94).map(([x, z]) => [x, 0.4 - ANKLE, z]),
        ...sole(0.42, -0.46, 0.36).map(([x, z]) => [x, 0.68 - ANKLE, z]),
      ],
      { bevel: 0.05 },
    );
    add(B, 'blue', 'boot');
    b.turned(
      [
        [0, 0],
        [0.27, 0],
        [0.33, 0.12],
        [0.33, 0.22, 1],
        [0.26, 0.25, 1],
        [0.26, 0.5, 1],
        [0, 0.52],
      ],
      14,
    );
    add(B, 'steel', 'shin');
  }
  // ---- small ones, for later
  for (const [i, c] of [
    [0, 'red'],
    [1, 'steel'],
  ]) {
    const K = 'kid' + i;
    node(K, 'all', [i * 2 - 1, 0, 14]);
    for (const s of [1, -1]) b.box(s * 0.13, 0.1, 0.02, 0.18, 0.2, 0.26, { bevel: 0.03 });
    add(K, 'blue', 'kid feet');
    b.box(0, 0.38, 0, 0.44, 0.38, 0.36, { bevel: 0.05 });
    b.box(0, 0.79, 0, 0.54, 0.44, 0.46, { bevel: 0.06 });
    add(K, c, 'kid');
    for (const s of [1, -1]) b.box(s * 0.12, 0.82, 0.235, 0.08, 0.14, 0.02, { bevel: 0.004 });
    add(K, 'black', 'kid eyes');
  }

  // ---- his history
  const m = (kind, n, ...a) => mark(kind, nodes, n, ...a),
    [W, H, D] = HEAD,
    top = CHIN + 2 * H - 0.3,
    mine = [
      m('knock', 'head', [W, top - 0.4, D - 0.05], null, 0.17, 0.9),
      m('knock', 'head', [-W, CHIN + 0.06, D - 0.05], null, 0.16, 0.9),
      m('dent', 'head', [-W, 1.4, -0.2], null, 0.24, 0.9),
      m('scrape', 'head', [W, 0.6, -0.5], [W, 1.1, 0.4], 0.1, 0.8),
      m('scuff', 'head', [0.2, 2.1, D + 0.13], [0.75, 2.14, D + 0.13], 0.06, 0.5),
      m('scrape', 'body', [-1.34, 0.4, -1.0], [-1.34, 1.5, -0.8], 0.12, 0.9),
      m('dent', 'body', [1.34, 1.2, -1.0], null, 0.2, 0.8),
      ...['L', 'R'].flatMap((k, i) =>
        [0, 1, 2].map((j) =>
          m('scrape', 'bar' + k + j, [(i ? 1 : -1) * 0.8, 0.1, 1.45], [(i ? 1 : -1) * 0.3, -0.1, 1.05], 0.1, 0.9),
        ),
      ),
      ...['L', 'R'].map((k) => m('knock', 'boot' + k, [0.12, 0.3 - ANKLE, 0.96], null, 0.13, 0.9)),
    ];
  const marks = [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => ['box', 'plate', 'wall', 'lid', 'floor', 'boot', 'bar'].includes(p.name)),
      { room: 85 - mine.length, amount: 0.25, bleeds: false },
    ),
  ];
  for (const p of parts)
    if (p.geometry && ['red', 'blue'].includes(p.kind)) {
      const e = p.geometry.attributes.edge;
      for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * 0.55);
    }
  // Each gate broke at its hinge pin: a stub below, a stub above, and one rib that would not let go.
  for (const [k, s] of [
    ['L', 1],
    ['R', -1],
  ])
    stump({ nodes, parts }, { after: 'gate' + k, parent: 'body', at: [s * 1.58, 0, -0.3] }, (b, take) => {
      b.turned(
        [
          [0, -0.16],
          [0.28, -0.16, 1],
          [0.28, 0.06, 1],
          [0.17, 0.08],
          [0.17, 0.34],
        ],
        16,
      );
      torn(b, 0.17, { y: 0.32, high: 0.26, n: 6, wide: 0.4, thick: 0.07, seed: s + 2 });
      b.turned(
        [
          [0.17, 1.78],
          [0.17, 2.3],
          [0.28, 2.32, 1],
          [0.28, 2.5, 1],
          [0, 2.52],
        ],
        16,
      );
      take('brass', 'hinge stubs');
      strap(
        b,
        s > 0
          ? [
              [1.98, 0.1],
              [1.92, 0.5],
              [1.62, 0.86],
              [1.16, 0.92],
            ]
          : [
              [1.98, 0.1],
              [2.06, 0.48],
              [1.9, 0.86],
            ],
        0.3,
        0.13,
        { tear: 0.12 },
      );
      take('steel', 'bent rib');
    });
  return {
    nodes,
    parts,
    marks,
    face,
    core: { node: 'head', at: [0, CHIN + 1.06, D + 0.13], r: 1.2 },
    mounts: ['L', 'R'].map((k) => ({ node: 'gate' + k, at: [0, 2.76, 0], r: 0.45 })),
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 2.95, 0], r: 1.3, size: 0.34 } }],
  };
}
