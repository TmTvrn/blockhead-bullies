// The bridge: a square red gatehouse on two blue treads, a plank upright at each shoulder. 1 unit = .43 m, he faces +z, his left is +x.
// Joints: all > treadL/R (wheels: wheelL0, L1, R0, R1 along x), body (turntable, y 1.6) > gate (the red apron, slides along y), key,
//   yokeL/R (blue hinge block, y) > plankL/R (the pin, x: 0 upright, + forward, then z: leaning outward; the weapon), ramL/R, midL/R (barrel and middle stage; y along the ram; solved)
//   cart: a small guest for later, scale 0 until then.
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, seat, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { Tread } from '../../kit/stuff.js';
const { PI, sin, cos, sqrt } = Math;
export const TRACK = { x: 1.72, w: 1.08, z: 1.22, r: 0.6, y: 0.735, thick: 0.13 },
  FLOOR = 1.62,
  YOKE = [1.86, 2.6 - FLOOR, 0],
  PIN = 0.72; // PIN: from the yoke's upright axis out to the middle of the plank
export const PLANK = { long: 5.3, wide: 1.5, thick: 0.5, lip: 0.32 },
  RAM = { base: [-1.0, 0.62], lug: [2.2, 0.42], barrel: 1.22, mid: 1.16 }; // [y, z] in the yoke, in the plank
export const SHUT = 2.3,
  LEAN = 0.35; // LEAN: how far his planks lean outward while they stand; lying down they are straight. SHUT: how far the gate goes up
const OUT = [PLANK.long + PLANK.lip, 0.17]; // the corner that touches the floor first
export const DOWN = (() => {
  let a = 1.6,
    b = 2.3;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (2.6 + OUT[0] * cos(m) - OUT[1] * sin(m) > 0.02) a = m;
    else b = m;
  }
  return a;
})();

export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board(),
    node = (name, parent, p, shade) => nodes.push({ name, parent, at: p, ...(shade ? { shade } : {}) }),
    add = (n, kind, label, o) => parts.push(b.take(n, kind, label, o));
  const X = at(0, 0, 0, 0, 0, -PI / 2),
    stud = (n, p, out, r, kind = 'steel') => {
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
  // ---- under him: a blue chassis, two treads on brass wheels
  b.box(0, 1.0, 0, 2.2, 0.8, 2.9, { bevel: 0.08 });
  add('all', 'blue', 'chassis');
  b.turned(
    [
      [1.05, 1.36],
      [1.05, 1.5, 1],
      [1.0, 1.55, 1],
      [0.8, 1.56],
    ],
    28,
  );
  add('all', 'black', 'turntable');
  const treads = [];
  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const x = s * TRACK.x;
    b.block(
      [
        [-1.22, 0.62],
        [1.22, 0.62],
        [1.22, 1.0],
        [-1.22, 1.0],
      ].flatMap(([z, y]) => [
        [x - 0.4, y, z],
        [x + 0.4, y, z],
      ]),
      { bevel: 0.05 },
    );
    add('all', 'blue', 'side beam');
    for (const [i, z] of [TRACK.z, -TRACK.z].entries()) {
      const n = `wheel${k}${i}`;
      node(n, 'all', [x, TRACK.y, z]);
      const r = TRACK.r - 0.02;
      b.turned(
        [
          [0, -0.56],
          [0.17, -0.56, 1],
          [0.2, -0.52, 1],
          [0.2, -0.42],
          [r * 0.72, -0.4],
          [r * 0.78, -0.46, 1],
          [r, -0.46, 1],
          [r, 0.46, 1],
          [r * 0.78, 0.46, 1],
          [r * 0.72, 0.4],
          [0.2, 0.42],
          [0.2, 0.52, 1],
          [0.17, 0.56, 1],
          [0, 0.56],
        ],
        22,
        { at: X },
      );
      add(n, 'brass', 'wheel', {
        axis: [
          [0, 0, 0],
          [1, 0, 0],
        ],
      });
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * PI) / 5;
        b.turned(
          [
            [0.075, 0],
            [0, 0.002],
          ],
          8,
          { at: seat([s * 0.405, cos(a) * 0.3, sin(a) * 0.3], [s, 0, 0]) },
        );
      }
      add(n, 'black', 'wheel holes');
    }
    const t = new Tread({
      wheels: [
        [-TRACK.z, TRACK.y, TRACK.r - TRACK.thick * 0.1],
        [TRACK.z, TRACK.y, TRACK.r - TRACK.thick * 0.1],
      ],
      width: TRACK.w,
      link: 0.5,
      thick: TRACK.thick,
      x,
    });
    treads.push(t);
    parts.push({ node: 'all', mesh: t.mesh, name: 'tread' });
  }
  // ---- the gatehouse: one cast box, a face, a flat roof
  const H = 3.82,
    y = (v) => v - FLOOR,
    slab = (w, d, y0, y1, c, bevel) =>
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
        { bevel },
      );
  node('body', 'all', [0, FLOOR, 0], 'body');
  slab(1.6, 1.3, 0, H - 0.36, 0.16, 0.07);
  add('body', 'red', 'box');
  slab(1.52, 1.22, H - 0.42, H - 0.28, 0.16, 0.02);
  add('body', 'black', 'seam');
  slab(1.68, 1.38, H - 0.32, H, 0.18, 0.07);
  add('body', 'red', 'roof');
  b.plate(
    [
      [-1.42, 0.64],
      [1.42, 0.64],
      [1.42, 3.4],
      [-1.42, 3.4],
    ],
    1.26,
    1.42,
    { bevel: 0.05 },
  );
  add('body', 'yellow', 'plate');
  for (const [i, [x, v]] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].entries())
    parts.push(...screw('body', { at: [x * 1.26, 2.02 + v * 1.22, 1.42], r: 0.095, spin: i * 1.3 + 0.3, n: 14 }));
  const face = makeFace('walker', { node: 'body', size: 2.83, z: 1.42, y: 2.02, inside: 0.4 });
  parts.push(...face.parts);
  // Two rails, and the apron between them: his door.
  for (const s of [1, -1]) {
    b.box(s * 1.525, 1.63, 1.44, 0.19, 3.4, 0.34, { bevel: 0.035 });
    for (const v of [0.25, 3.05]) {
      b.turned(
        [
          [0.07, 0],
          [0.055, 0.03, 1],
          [0, 0.04],
        ],
        8,
        { at: seat([s * 1.525, v, 1.61], [0, 0, 1]) },
      );
    }
    add('body', 'blue', 'rail');
  }
  node('gate', 'body', [0, 0, 0], 'gate');
  b.plate(
    [
      [-1.3, -1.28],
      [1.3, -1.28],
      [1.3, -0.2],
      [1.41, -0.08],
      [1.41, 0.72],
      [-1.41, 0.72],
      [-1.41, -0.08],
      [-1.3, -0.2],
    ],
    1.5,
    1.66,
    { bevel: 0.05 },
  );
  for (const v of [-0.86, -0.3, 0.26]) b.box(0, v, 1.68, 2.2, 0.2, 0.1, { bevel: 0.03 });
  add('gate', 'red', 'gate');
  b.box(0, 0.62, 1.76, 0.62, 0.13, 0.12, { bevel: 0.03 });
  for (const s of [1, -1]) b.box(s * 0.24, 0.6, 1.69, 0.12, 0.13, 0.12, { bevel: 0.02 });
  add('gate', 'brass', 'handle');
  // Back: a blue service plate and the key.
  b.plate(
    [
      [-0.95, 0.7],
      [0.95, 0.7],
      [0.95, 2.6],
      [-0.95, 2.6],
    ],
    1.26,
    1.38,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045 },
  );
  add('body', 'blue', 'back plate');
  for (const [x, v] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ])
    stud('body', [x * 0.78, 1.65 + v * 0.78, -1.38], [0, 0, -1], 0.09);
  {
    const k = key('walker', { parent: 'body', at: [0, 1.65, -1.38], out: [0, 0, -1], size: 1.25, n: 16 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }

  // ---- the planks
  for (const [s, k] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const Yk = 'yoke' + k,
      P = 'plank' + k;
    b.box(s * 1.66, YOKE[1], 0, 0.22, 1.5, 1.3, { bevel: 0.05 });
    for (const v of [-0.52, 0.52])
      b.turned(
        [
          [0.12, -0.18],
          [0.29, -0.18, 1],
          [0.32, -0.14, 1],
          [0.32, 0.14, 1],
          [0.29, 0.18, 1],
          [0.12, 0.18],
        ],
        14,
        { at: at(s * YOKE[0], YOKE[1] + v, 0) },
      );
    add('body', 'blue', 'hinge plate');
    for (const [v, z] of [
      [0.58, 0.5],
      [-0.58, 0.5],
      [0.58, -0.5],
      [-0.58, -0.5],
    ])
      stud('body', [s * 1.77, YOKE[1] + v, z], [s, 0, 0], 0.09);
    node(Yk, 'body', [s * YOKE[0], YOKE[1], 0], 'body');
    // The yoke: a barrel on the upright pin, a fork cheek inside the plank, an arm down and forward that carries the ram.
    b.turned(
      [
        [0, -0.33],
        [0.28, -0.33, 1],
        [0.3, -0.3, 1],
        [0.3, 0.3, 1],
        [0.28, 0.33, 1],
        [0, 0.33],
      ],
      14,
    );
    b.box(s * 0.14, 0, 0, 0.3, 0.6, 0.62, { bevel: 0.04 });
    add(Yk, 'blue', 'yoke');
    {
      const [ry, rz] = RAM.base;
      b.block(
        [
          [-0.3, 0.3],
          [-0.3, -0.3],
          [ry - 0.22, rz - 0.2],
          [ry - 0.22, rz + 0.18],
          [ry + 0.2, rz + 0.22],
        ].flatMap(([v, z]) => [
          [s * 0.08, v, z],
          [s * 0.3, v, z],
        ]),
        { bevel: 0.04 },
      );
      add(Yk, 'blue', 'ram arm');
      b.turned(
        [
          [0, 0.05],
          [0.13, 0.05],
          [0.13, PIN + 0.26, 1],
          [0.1, PIN + 0.3, 1],
          [0, PIN + 0.3],
        ],
        12,
        { at: at(0, ry, rz, 0, 0, (-s * PI) / 2) },
      );
      add(Yk, 'steel', 'ram pin');
    }
    node(P, Yk, [s * PIN, 0, 0], P);
    // Hub, frame with three big triangles (red below, blue on the running side), steel lip.
    const w = PLANK.wide / 2,
      L = PLANK.long,
      tri = [0, 1, 2].map((i) => {
        const a = 0.78 + i * 1.5,
          e = a + 1.3,
          up = i % 2;
        return up
          ? [
              [-0.47, a],
              [0.47, a],
              [0.47, a + 0.16],
              [-0.31, e],
              [-0.47, e],
            ]
          : [
              [-0.47, a],
              [0.47, a],
              [0.47, e],
              [0.31, e],
              [-0.47, a + 0.16],
            ];
      }),
      line = [
        [-w, 0.3],
        [w, 0.3],
        [w, L],
        [-w, L],
      ];
    b.plate(line, -0.02, 0.25, { bevel: 0.04, band: 0.02 }, tri);
    add(P, 'red', 'plank');
    b.plate(line, -0.25, -0.04, { bevel: 0.04, band: 0.02 }, tri);
    for (const v of [1.62, 3.12]) b.box(0, v + 0.56, -0.27, 1.3, 0.12, 0.08, { bevel: 0.025 });
    add(P, 'blue', 'deck');
    b.block(
      [
        [L - 0.12, 0.29],
        [L + PLANK.lip - 0.03, OUT[1]],
        [L + PLANK.lip, 0.02],
        [L + PLANK.lip - 0.05, -0.12],
        [L - 0.12, -0.29],
      ].flatMap(([v, z]) => [
        [-w - 0.03, v, z],
        [w + 0.03, v, z],
      ]),
      { bevel: 0.035 },
    );
    add(P, 'steel', 'lip');
    b.turned(
      [
        [0.2, -w + 0.19],
        [0.38, -w + 0.19, 1],
        [0.41, -w + 0.23, 1],
        [0.41, w - 0.04, 1],
        [0.38, w, 1],
        [0.2, w],
      ],
      18,
      { at: X },
    );
    b.box(0, 0.36, 0, PLANK.wide - 0.24, 0.4, 0.42, { bevel: 0.05 });
    add(P, 'blue', 'hub');
    // The pin with its brass ring: here he can be taken apart.
    b.turned(
      [
        [0, -w + 0.1],
        [0.17, -w + 0.1],
        [0.17, w + 0.1],
        [0.27, w + 0.1, 1],
        [0.29, w + 0.14, 1],
        [0.27, w + 0.22, 1],
        [0.12, w + 0.25],
        [0, w + 0.25],
      ],
      14,
      { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
    );
    add(P, 'steel', 'pin', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
    b.turned(
      [
        [0.25, w + 0.0],
        [0.4, w + 0.0, 1],
        [0.44, w + 0.04, 1],
        [0.44, w + 0.13, 1],
        [0.4, w + 0.17, 1],
        [0.3, w + 0.17],
      ],
      18,
      { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
    );
    add(P, 'brass', 'ring', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
    {
      const [v, z] = RAM.lug;
      b.block(
        [
          [v - 0.34, 0.2],
          [v - 0.13, z + 0.1],
          [v + 0.13, z + 0.1],
          [v + 0.34, 0.2],
        ].flatMap(([a, c]) => [
          [-0.42, a, c],
          [0.42, a, c],
        ]),
        { bevel: 0.04 },
      );
      add(P, 'red', 'lug');
    }
    // The ram: barrel on the yoke, a middle stage, the rod on the lug.
    const R = 'ram' + k,
      Md = 'mid' + k,
      Rd = 'rod' + k;
    node(R, Yk, [s * PIN, ...RAM.base], P);
    node(Md, Yk, [s * PIN, 0.6, 0.6], Md);
    node(Rd, Yk, [s * PIN, 1.6, 0.6], Rd);
    b.turned(
      [
        [0, -0.24],
        [0.19, -0.24, 1],
        [0.24, -0.18, 1],
        [0.24, RAM.barrel - 0.12, 1],
        [0.27, RAM.barrel - 0.1, 1],
        [0.27, RAM.barrel - 0.02, 1],
        [0.24, RAM.barrel, 1],
        [0.16, RAM.barrel],
      ],
      16,
    );
    add(R, 'blue', 'ram');
    b.turned(
      [
        [0.17, 0],
        [0.17, RAM.mid - 0.1],
        [0.19, RAM.mid - 0.09, 1],
        [0.19, RAM.mid - 0.02, 1],
        [0.17, RAM.mid, 1],
        [0.1, RAM.mid],
      ],
      14,
    );
    add(Md, 'steel', 'stage');
    b.turned(
      [
        [0.11, -1.12],
        [0.11, -0.06],
        [0.17, -0.02, 1],
        [0.17, 0.14, 1],
        [0, 0.18],
      ],
      12,
    );
    add(Rd, 'steel', 'rod');
  }
  // ---- a guest for later: a small cart with a crate
  node('cart', 'all', [0, 0.5, 9]);
  b.box(0, 0.3, 0, 0.62, 0.14, 0.95, { bevel: 0.03 });
  add('cart', 'blue', 'cart');
  b.box(0, 0.6, -0.08, 0.5, 0.48, 0.55, { bevel: 0.05 });
  add('cart', 'red', 'crate');
  for (const z of [-0.3, 0.3])
    b.turned(
      [
        [0, -0.42],
        [0.17, -0.42, 1],
        [0.19, -0.39, 1],
        [0.19, 0.39, 1],
        [0.17, 0.42, 1],
        [0, 0.42],
      ],
      12,
      { at: at(0, 0.19, z, 0, 0, -PI / 2) },
    );
  add('cart', 'brass', 'cart wheels', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });

  // ---- his history
  const m = (kind, n, ...a) => mark(kind, nodes, n, ...a),
    mine = [
      m('knock', 'body', [1.66, 3.78, 1.36], [1.4, 3.8, 1.36], 0.18, 0.9),
      m('knock', 'body', [-1.58, 0.05, 1.28], null, 0.17, 0.9),
      m('scrape', 'body', [-0.9, 3.62, 1.38], [-0.2, 3.64, 1.38], 0.07, 0.8),
      m('dent', 'body', [1.6, 2.6, 0.4], null, 0.22, 0.8),
      m('cut', 'body', [0.6, 0.95, 1.42], [0.95, 1.1, 1.42], 0.012, 0.6),
      m('scuff', 'body', [-0.5, 2.6, 1.42], [0.1, 2.68, 1.42], 0.07, 0.5),
      ...['L', 'R'].flatMap((k, i) => [
        m('scrape', 'plank' + k, [-0.4, 5.1, 0.25], [0.5, 5.06, 0.25], 0.1, 0.9),
        m('dent', 'plank' + k, [0.6, 3.4 - i, 0.25], null, 0.15, 0.8),
        m('scuff', 'plank' + k, [-0.5, 2.2 + i, -0.25], [-0.3, 3.6, -0.25], 0.09, 0.8),
      ]),
      m('scrape', 'gate', [-0.9, -1.1, 1.66], [0.2, -1.15, 1.66], 0.08, 0.9),
    ];
  const marks = [
    ...mine,
    ...wearOf(
      nodes,
      parts.filter((p) => ['box', 'roof', 'plate', 'plank', 'deck', 'chassis', 'gate'].includes(p.name)),
      { room: 80 - mine.length, amount: 0.75, bleeds: false },
    ),
  ];
  for (const p of parts)
    if (p.geometry && ['red', 'blue'].includes(p.kind)) {
      const e = p.geometry.attributes.edge;
      for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * (p.name === 'ram' ? 0.6 : 0.97));
    }
  void bolt;
  void sin;
  void sqrt;
  void T;
  return {
    nodes,
    parts,
    marks,
    face,
    treads,
    core: { node: 'body', at: [0, 2.02, 1.42], r: 1.45 },
    mounts: ['L', 'R'].map((k, i) => ({ node: 'plank' + k, at: [(i ? -1 : 1) * 0.86, 0, 0], r: 0.45 })),
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 4.42, 0], r: 1.4, size: 0.34 } }],
  };
}
