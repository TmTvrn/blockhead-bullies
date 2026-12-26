// The potter: a stout red blockhead with a wheel on his head and two hands that are far too big. On the wheel lie four steel rings, one in the other:
// pulled up they stand like a vase, the widest on top, slapped flat they are his discus. Soles on y = 0, he faces +z, his left is +x. 1 unit = .43 m.
//
// Joints: all > hips > sleeveL/R; all > footL/R, shinL/R (a piston points at its sleeve); hips > body (turns on the hips) > wheel > disc > ring0..3 (outer to inner);
//   body > armL/R > foreL/R > handL/R > fingers aL bL cL, thumb tL. body > latch (the clamp that holds the wheel: his mount).
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { rub } from './marks.js';
import { rubber, tire } from '../../kit/stuff.js';
const { PI, sin, cos } = Math;
export const HIPS = [0, 1.36, 0],
  TURN = [0, 1.62, 0],
  HIP = [0.84, 1.3, 0.05],
  ANKLE = 0.42,
  WHEEL = [0, 5.0, 0],
  DISC = [0, 5.38, 0],
  RISE = 0.46,
  RINGS = [
    [1.42, 1.14],
    [1.1, 0.86],
    [0.82, 0.62],
    [0.58, 0.0],
  ],
  TALL = 0.7;
export const SHOULDER = [1.98, 3.5, 0],
  UPPER = 1.45,
  FORE = 1.5,
  PALM = 0.95;

export function makeModel() {
  const W = {
      all: [0, 0, 0],
      ground: [0, 0, 0],
      hips: HIPS,
      body: TURN,
      latch: [0, 4.82, 0.98],
      wheel: WHEEL,
      disc: DISC,
    },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const add = (name, kind, label, o = {}) => {
    const p = b.take(name, kind, label, o);
    p.geometry.translate(...W[name].map((v) => -v));
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label, [x, y, z] = W[name]) => {
    const w = W[name];
    mesh.position.set(x - w[0], y - w[1], z - w[2]);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]),
    hw = (make, name, p, o) => parts.push(...make(name, { ...o, at: local(name, p) })),
    up = [
      [0, 0, 0],
      [0, 1, 0],
    ];
  node('ground');
  node('all');
  node('hips', 'all');
  node('body', 'hips');
  node('latch', 'body');
  node('wheel', 'body');
  node('disc', 'wheel');

  // ---- hips: a thick blue plate with a brass bearing, on which all the rest of him turns
  b.block(
    [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => [
        [x * 1.3, 1.12, z * 0.5],
        [x * 0.9, 1.12, z * 0.8],
        [x * 1.36, 1.46, z * 0.56],
        [x * 0.96, 1.46, z * 0.86],
      ]),
    ),
    { bevel: 0.05 },
  );
  add('hips', 'blue', 'hips');
  b.turned(
    [
      [1.0, 1.44],
      [1.0, 1.55, 1],
      [0.94, 1.6, 1],
      [0.5, 1.6],
    ],
    28,
  );
  add('hips', 'brass', 'bearing', { axis: up });
  // ---- legs: a sleeve in the hips, a piston on the foot, a big blue shoe with a black sole
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    W['sleeve' + n] = [s * HIP[0], HIP[1], HIP[2]];
    W['foot' + n] = [s * HIP[0], 0, HIP[2]];
    W['shin' + n] = [s * HIP[0], ANKLE, HIP[2]];
    node('sleeve' + n, 'hips');
    node('foot' + n, 'all');
    node('shin' + n, 'all');
    const M = at(s * HIP[0], 0, HIP[2]),
      X = s * HIP[0],
      Z = HIP[2];
    b.turned(
      [
        [0.3, 0.86],
        [0.44, 0.86, 1],
        [0.47, 0.9, 1],
        [0.47, 1.2, 1],
        [0.4, 1.3],
      ],
      18,
      { at: M },
    );
    add('sleeve' + n, 'blue', 'sleeve');
    b.turned(
      [
        [0.36, 0.34],
        [0.36, 0.5, 1],
        [0.32, 0.54],
        [0.32, 1.08],
      ],
      16,
      { at: M },
    );
    add('shin' + n, 'blue', 'shin');
    b.block(
      [
        [-0.6, 0.1, -0.68],
        [0.6, 0.1, -0.68],
        [-0.6, 0.1, 1.08],
        [0.6, 0.1, 1.08],
        [-0.56, 0.36, 1.06],
        [0.56, 0.36, 1.06],
        [-0.5, 0.62, 0.44],
        [0.5, 0.62, 0.44],
        [-0.5, 0.62, -0.56],
        [0.5, 0.62, -0.56],
      ].map(([x, y, z]) => [X + x, y, Z + z]),
      { bevel: 0.05 },
    );
    add('foot' + n, 'blue', 'shoe');
    b.box(X, 0.06, Z + 0.2, 1.24, 0.12, 1.82, { bevel: 0.03 });
    add('foot' + n, 'black', 'sole');
  }

  // ---- body: one big cast block, eight-sided, drawn in at the bottom and the top
  const oct = (y, w, d, c) =>
    [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => [
        [x * w, y, z * (d - c)],
        [x * (w - c), y, z * d],
      ]),
    );
  b.block(
    [
      ...oct(1.64, 1.3, 1.02, 0.4),
      ...oct(2.12, 1.76, 1.4, 0.5),
      ...oct(4.14, 1.76, 1.4, 0.5),
      ...oct(4.6, 1.34, 1.04, 0.4),
    ],
    { bevel: 0.07, band: 0.12 },
  );
  for (const s of [-1, 1])
    b.plate(
      circle(0.72, 8, 0, 3.5).map(([x, y]) => [
        x * cos(0.39) - (y - 3.5) * sin(0.39),
        3.5 + x * sin(0.39) + (y - 3.5) * cos(0.39),
      ]),
      0,
      0.12,
      { at: at(s * 1.75, 0, 0, 0, (s * PI) / 2, 0), bevel: 0.035 },
    );
  add('body', 'red', 'body');
  const plate = (w, h, z0, z1, kind, label, o) => {
    const c = 0.24;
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
      ].map(([x, y]) => [x, y + 3.12]),
      z0,
      z1,
      o,
    );
    add('body', kind, label);
  };
  plate(1.34, 1.24, 1.3, 1.5, 'black', 'gasket', { bevel: 0.03 });
  plate(1.26, 1.16, 1.46, 1.64, 'yellow', 'face plate', { bevel: 0.055, band: 0.09 });
  [
    [-1.02, 0.92],
    [1.02, 0.92],
    [-1.02, -0.92],
    [1.02, -0.92],
  ].forEach(([x, y], i) => hw(screw, 'body', [x, y + 3.12, 1.64], { r: 0.1, n: 14, spin: 0.5 + i * 1.2 }));
  const f = local('body', [0, 3.16, 1.64]),
    face = makeFace('saw', { node: 'body', size: 2.4, x: f[0], y: f[1], z: f[2] });
  parts.push(...face.parts);
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.5, 0],
        [0.56, 0, 1],
        [0.56, 0.1, 1],
        [0.46, 0.14, 1],
        [0.3, 0.14],
      ],
      20,
      { at: at(s * 1.86, 3.5, 0, 0, 0, (-s * PI) / 2) },
    );
  }
  add('body', 'black', 'socket');
  b.plate(circle(0.62, 8, 0, 3.1), 1.38, 1.5, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.035 });
  add('body', 'red', 'key plate');
  const k = key('bomb', { parent: 'body', at: local('body', [0, 3.1, -1.5]), out: [0, 0, -1], size: 1.35, n: 14 });
  k.node.shade = 'key';
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- on his head: a black neck, the brass latch in front that clamps it, the wheel, the four rings
  b.turned(
    [
      [0.86, 4.56],
      [0.86, 4.68, 1],
      [0.7, 4.72, 1],
      [0.7, 4.94],
    ],
    28,
  );
  add('body', 'black', 'neck');
  b.block(
    [
      [-0.36, 4.6, 0.6],
      [0.36, 4.6, 0.6],
      [-0.36, 4.95, 0.6],
      [0.36, 4.95, 0.6],
      [-0.36, 4.6, 1.12],
      [0.36, 4.6, 1.12],
      [-0.3, 4.92, 1.06],
      [0.3, 4.92, 1.06],
    ],
    { bevel: 0.035 },
  );
  add('latch', 'brass', 'latch');
  b.turned(
    [
      [0, -0.52],
      [0.13, -0.5, 1],
      [0.15, -0.44, 1],
      [0.15, 0.44, 1],
      [0.13, 0.5, 1],
      [0, 0.52],
    ],
    14,
    { at: at(0, 4.77, 1.14, 0, 0, PI / 2) },
  );
  add('latch', 'steel', 'cross pin', {
    axis: [
      [0, -0.05, 0.16],
      [1, 0, 0],
    ],
  });
  b.turned(
    [
      [0.7, 4.92],
      [1.5, 4.94, 1],
      [1.62, 5.0, 1],
      [1.62, 5.3, 1],
      [1.56, 5.36, 1],
      [1.46, 5.36, 1],
      [1.44, 5.33],
      [0, 5.33],
    ],
    32,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI;
    b.box(0, 5.15, 1.6, 0.5, 0.26, 0.18, { at: at(0, 0, 0, 0, a, 0), bevel: 0.03 });
  }
  add('wheel', 'blue', 'wheel');
  RINGS.forEach(([R, r], i) => {
    const n = 'ring' + i,
      y0 = DISC[1],
      h = TALL;
    W[n] = DISC;
    node(n, 'disc');
    if (i < 3)
      b.turned(
        [
          [r, y0 + 0.04],
          [r + 0.04, y0, 1],
          [R - 0.06, y0, 1],
          [R, y0 + 0.06, 1],
          [R, y0 + 0.17, 1],
          [R - 0.05, y0 + 0.21],
          [R - 0.05, y0 + 0.29],
          [R, y0 + 0.33, 1],
          [R, y0 + h - 0.06, 1],
          [R - 0.06, y0 + h, 1],
          [r + 0.04, y0 + h, 1],
          [r, y0 + h - 0.04, 1],
          [r, y0 + 0.04],
        ],
        [30, 24, 20][i],
      );
    else
      b.turned(
        [
          [0, y0],
          [R - 0.06, y0, 1],
          [R, y0 + 0.06, 1],
          [R, y0 + 0.17, 1],
          [R - 0.05, y0 + 0.21],
          [R - 0.05, y0 + 0.29],
          [R, y0 + 0.33, 1],
          [R, y0 + h - 0.06, 1],
          [R - 0.08, y0 + h, 1],
          [0.16, y0 + h + 0.02],
          [0.12, y0 + h + 0.1, 1],
          [0, y0 + h + 0.11],
        ],
        16,
      );
    add(n, 'steel', 'ring', { axis: up });
  });

  // ---- arms like his brothers', with a red guard over the elbow. They hang along -y; the elbow folds toward -z
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const S = [s * SHOULDER[0], SHOULDER[1], SHOULDER[2]],
      E = [S[0], S[1] - UPPER, 0],
      F = [S[0], E[1] - FORE, 0];
    Object.assign(W, { ['arm' + n]: S, ['fore' + n]: E, ['hand' + n]: F });
    node('arm' + n, 'body');
    node('fore' + n, 'arm' + n);
    node('hand' + n, 'fore' + n);
    const box8 = (o, y0, w0, d0, y1, w1, d1) =>
      b.block(
        [-1, 1].flatMap((x) =>
          [-1, 1].flatMap((z) => [
            [o[0] + x * w0, o[1] + y0, o[2] + z * d0],
            [o[0] + x * w1, o[1] + y1, o[2] + z * d1],
          ]),
        ),
        { bevel: 0.05 },
      );
    b.turned(
      [
        [0, -0.44],
        [0.24, -0.37],
        [0.4, -0.2],
        [0.44, 0],
        [0.4, 0.2],
        [0.24, 0.37],
        [0, 0.44],
      ],
      16,
      { at: at(...S) },
    );
    box8(S, -0.2, 0.28, 0.28, -1.12, 0.25, 0.25);
    add('arm' + n, 'blue', 'upper arm');
    b.turned(
      [
        [0.2, -0.36],
        [0.4, -0.36, 1],
        [0.44, -0.3, 1],
        [0.44, 0.3, 1],
        [0.4, 0.36, 1],
        [0.2, 0.36],
      ],
      6,
      { at: at(...E, 0, 0, PI / 2).multiply(at(0, 0, 0, 0, 0.5, 0)) },
    );
    add('fore' + n, 'blue', 'elbow');
    parts.push(...pin('fore' + n, { from: [-0.37, 0, 0], to: [0.37, 0, 0], r: 0.1, caps: 0.17, n: 12 }));
    box8(E, -0.3, 0.24, 0.24, -1.14, 0.36, 0.36);
    b.turned(
      [
        [0.3, -1.3],
        [0.38, -1.26, 1],
        [0.38, -1.12, 1],
        [0.3, -1.08],
      ],
      16,
      { at: at(...E) },
    );
    add('fore' + n, 'blue', 'forearm');
    // The hand. Fingers along -y, palm to +z, thumb on the inside.
    b.turned(
      [
        [0, -0.34],
        [0.2, -0.28],
        [0.32, -0.12],
        [0.33, 0.04],
        [0.26, 0.2],
        [0, 0.32],
      ],
      14,
      { at: at(...F) },
    );
    add('hand' + n, 'black', 'wrist');
    b.block(
      [
        [-0.42, -0.16],
        [0.42, -0.16],
        [-0.66, -0.4],
        [0.66, -0.4],
        [-0.68, -PALM],
        [0.68, -PALM],
      ].flatMap(([x, y]) => [
        [F[0] + x, F[1] + y, -0.24],
        [F[0] + x, F[1] + y, 0.2],
      ]),
      { bevel: 0.06 },
    );
    b.block(
      [-1, 1].flatMap((x) =>
        [
          [x * 0.6, -0.86, -0.32],
          [x * 0.52, -0.45, -0.3],
          [x * 0.6, -0.9, -0.2],
          [x * 0.56, -0.4, -0.2],
        ].map(([a, y, z]) => [F[0] + a, F[1] + y, z]),
      ),
      { bevel: 0.03 },
    );
    add('hand' + n, 'red', 'hand');
    [-1, 0, 1].forEach((i) => {
      const m = 'abc'[i + 1] + n,
        K = [F[0] + i * 0.45, F[1] - PALM, -0.02];
      W[m] = K;
      node(m, 'hand' + n, 'fingers' + n);
      const l = i ? 0.92 : 1.04;
      b.turned(
        [
          [0, -0.2],
          [0.21, -0.2, 1],
          [0.21, 0.2, 1],
          [0, 0.2],
        ],
        12,
        { at: at(...K, 0, 0, PI / 2) },
      );
      b.block(
        [
          [-0.2, -0.05, -0.2],
          [0.2, -0.05, -0.2],
          [-0.2, -0.05, 0.2],
          [0.2, -0.05, 0.2],
          [-0.2, -l * 0.55, -0.2],
          [0.2, -l * 0.55, -0.2],
          [-0.2, -l * 0.55, 0.18],
          [0.2, -l * 0.55, 0.18],
        ].map((p) => p.map((v, j) => v + K[j])),
        { bevel: 0.045 },
      );
      b.block(
        [
          [-0.21, -l * 0.52, -0.21],
          [0.21, -l * 0.52, -0.21],
          [-0.21, -l * 0.52, 0.2],
          [0.21, -l * 0.52, 0.2],
          [-0.17, -l * 0.98, -0.02],
          [0.17, -l * 0.98, -0.02],
          [-0.17, -l, 0.24],
          [0.17, -l, 0.24],
        ].map((p) => p.map((v, j) => v + K[j])),
        { bevel: 0.05 },
      );
      add(m, 'red', 'finger');
    });
    {
      const m = 't' + n,
        K = [F[0] + s * 0.6, F[1] - 0.5, 0.02];
      W[m] = K;
      node(m, 'hand' + n, 'fingers' + n);
      b.turned(
        [
          [0, -0.2],
          [0.21, -0.2, 1],
          [0.21, 0.2, 1],
          [0, 0.2],
        ],
        12,
        { at: at(...K, PI / 2, 0, 0) },
      );
      b.block(
        [
          [0, 0.17, -0.18],
          [0, -0.2, -0.18],
          [0, 0.17, 0.18],
          [0, -0.2, 0.18],
          [0.5, -0.02, -0.19],
          [0.36, -0.42, -0.19],
          [0.5, -0.02, 0.21],
          [0.36, -0.42, 0.21],
          [0.62, -0.4, -0.1],
          [0.44, -0.62, -0.1],
          [0.62, -0.4, 0.2],
          [0.44, -0.62, 0.2],
        ].map(([x, y, z]) => [K[0] + s * x, K[1] + y, K[2] + z]),
        { bevel: 0.05 },
      );
      add(m, 'red', 'thumb');
    }
  }

  // ---- for later: a bent cart wheel, blue rubber on a red rim
  const g = tire({ r: 0.95, width: 0.46, lugs: 14 }).rotateZ(PI / 2),
    hoop = rubber(g);
  const rim = new T.Mesh(
    new T.CylinderGeometry(0.6, 0.6, 0.3, 18),
    new T.MeshPhysicalMaterial({ color: '#b01217', roughness: 0.4, clearcoat: 0.7 }),
  );
  W.cart = [0, 0, 0];
  node('cart', 'ground');
  own('cart', hoop, 'cart tire');
  own('cart', rim, 'cart rim');
  hoop.visible = rim.visible = false;

  const m = (kind, n, a, q, w, power, x) =>
    mark(kind, nodes, n, local(n, a), q && local(n, q), w, power, x && local(n, x));
  const mine = [
    m('cut', 'body', [0.86, 2.4, 1.64], [1.1, 2.7, 1.64], 0.013, 0.8),
    m('knock', 'body', [1.02, 4.28, 1.64], [1.26, 4.04, 1.64], 0.17, 0.9, [1.14, 4.16, 1.64]),
    m('dent', 'body', [1.76, 2.5, 0.4], null, 0.26, 0.9),
    m('scrape', 'body', [-1.76, 2.6, -0.5], [-1.76, 2.5, 0.4], 0.07, 0.8),
    m('crush', 'body', [-0.95, 4.0, -1.4], null, 0.17, 0.8),
    m('scuff', 'handL', [F(1), 1.2, 0.2], [F(1) + 0.4, 0.9, 0.2], 0.1, 0.9),
    m('scuff', 'handR', [-F(1), 1.2, 0.2], [-F(1) - 0.3, 0.9, 0.2], 0.1, 0.9),
  ];
  function F(s) {
    return s * SHOULDER[0] - 0.2;
  }
  const wear = wearOf(
    nodes,
    parts.filter((p) => ['body', 'face plate', 'hips', 'shoe', 'sole', 'elbow', 'hand', 'screw'].includes(p.name)),
    { room: 96 - mine.length, amount: 0.55 },
  );
  rub(parts);
  return {
    nodes,
    parts,
    face,
    hoop,
    rim,
    mounts: [{ node: 'latch', at: [0, -0.05, 0.16], r: 0.5 }],
    core: { node: 'body', at: local('body', [0, 3.12, 1.64]), r: 1.28 },
    marks: [...mine, ...wear],
    sockets: [
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 4.3, 0], r: 2.1, size: 0.34 } },
      { fx: 'steam', node: 'wheel', live: 'smoke', o: { at: [0, 0.1, 1.5], r: 0.2 } },
    ],
  };
}
