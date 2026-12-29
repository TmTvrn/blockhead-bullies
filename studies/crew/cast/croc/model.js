// The croc: a red cube with a face at the back of a long flat snout, and a thick tail that stands up in a hook behind him. He says he is a bridge.
// Soles on y = 0, he faces +z, his left is +x. 1 unit = .43 m.
//
// Joints: all > footFL/FR/BL/BR, shin** (a peg that points at its sleeve); all > body > sleeve**, upper (the bridge deck, hinged under the face), lower (the ramp) > t0..t7 (teeth, each on
//   its own hinge), pinL/R (his mounts); body > cylL/R (points at the pin) > rodL/R; body > tail0 > .. tail4; key on tail0. `ground` never moves: two toy carts for later.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, pin, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { calm } from '../../kit/acting/floor.js';
const { PI } = Math;
export const BODY = [0, 1.6, 0],
  UPPER = [0, 1.55, 1.52],
  LOWER = [0, 0.88, 0.95],
  LONG = 3.05,
  HOLD = [1.46, 0.92, 1.95],
  CYL = [1.58, 2.55, 0.25],
  ROOT = [0, 1.75, -1.42],
  LINK = 1.38,
  PADDLE = 0.82,
  LEGS = [
    ['FL', 1, 0.62],
    ['FR', -1, 0.62],
    ['BL', 1, -0.78],
    ['BR', -1, -0.78],
  ],
  HIPX = 1.42,
  HIPY = 1.12,
  FOOTX = 1.92,
  ANKLE = 0.42;
export const TEETH = [
    [1.12, 1.55, 0],
    [1.12, 2.3, 0],
    [1.12, 3.05, 0],
    [0.45, 3.72, 1],
    [-0.45, 3.72, 1],
    [-1.12, 3.05, 0],
    [-1.12, 2.3, 0],
    [-1.12, 1.55, 0],
  ],
  TOP = 1.14;

export function makeModel() {
  const W = { size: [0, 0, 0], all: [0, 0, 0], ground: [0, 0, 0], body: BODY, upper: UPPER, lower: LOWER },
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
  const own = (name, mesh, label) => {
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
  node('size');
  node('ground', 'size');
  node('all', 'size');
  node('body', 'all');
  const slab = (y0, y1, l) =>
      l.flatMap(([x, z]) => [
        [x, y0, z],
        [-x, y0, z],
        [x, y1, z],
        [-x, y1, z],
      ]),
    oct = (y, w, z0, z1, c) =>
      [
        [w, z0 + c],
        [w - c, z0],
        [w, z1 - c],
        [w - c, z1],
      ].flatMap(([x, z]) => [
        [x, y, z],
        [-x, y, z],
      ]);

  // ---- the cube
  b.block(
    [
      ...oct(0.78, 1.16, -1.0, 0.86, 0.3),
      ...oct(1.1, 1.42, -1.2, 1.06, 0.34),
      ...oct(3.72, 1.42, -1.2, 1.06, 0.34),
      ...oct(3.98, 1.18, -0.98, 0.84, 0.3),
    ],
    { bevel: 0.07, band: 0.12 },
  );
  b.block([...oct(1.16, 0.86, -1.42, -1.0, 0.16), ...oct(2.34, 0.86, -1.42, -1.0, 0.16)], { bevel: 0.05 });
  for (const x of [-0.72, 0.72]) b.box(x, 1.56, 1.32, 0.34, 0.36, 0.7, { bevel: 0.05 });
  add('body', 'red', 'body');
  const plate = (w, h, z0, z1, kind, label, o) => {
    const c = 0.22;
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
      ].map(([x, y]) => [x, y + 2.8]),
      z0,
      z1,
      o,
    );
    add('body', kind, label);
  };
  plate(1.2, 1.02, 0.96, 1.14, 'black', 'gasket', { bevel: 0.03 });
  plate(1.12, 0.94, 1.1, 1.28, 'yellow', 'face plate', { bevel: 0.055, band: 0.09 });
  [
    [-0.91, 0.73],
    [0.91, 0.73],
    [-0.91, -0.73],
    [0.91, -0.73],
  ].forEach(([x, y], i) => hw(screw, 'body', [x, y + 2.8, 1.28], { r: 0.09, n: 14, spin: 0.6 + i * 1.3 }));
  const f = local('body', [0, 2.82, 1.28]),
    face = makeFace('saw', { node: 'body', size: 2.02, x: f[0], y: f[1], z: f[2] });
  parts.push(...face.parts);

  // ---- the deck: a plain thick plate with a steel lip. The ramp: a thicker one, broader, with the teeth standing outside the deck
  node('upper', 'body');
  b.block(
    slab(1.36, 1.74, [
      [0.98, 1.68],
      [0.98, 3.2],
      [0.72, 3.56],
    ]),
    { bevel: 0.055, band: 0.1 },
  );
  b.block(
    slab(1.4, 1.7, [
      [0.5, 1.4],
      [0.5, 1.8],
    ]),
    { bevel: 0.04 },
  );
  add('upper', 'red', 'upper jaw');
  b.block(
    slab(1.42, 1.68, [
      [0.7, 3.5],
      [0.6, 3.72],
    ]),
    { bevel: 0.04 },
  );
  add('upper', 'steel', 'lip');
  parts.push(...pin('upper', { from: [-0.9, 0, 0], to: [0.9, 0, 0], r: 0.13, caps: 0.2, n: 14 }));
  for (const x of [-0.72, 0.72])
    for (const z of [1.75, 3.05])
      hw(screw, 'upper', [x, 1.74, z + (z < 2 ? 0.25 : 0)], { out: [0, 1, 0], r: 0.09, n: 14, spin: z + x });
  node('lower', 'body');
  b.block(
    slab(0.62, TOP, [
      [1.34, 1.2],
      [1.34, 3.5],
      [1.0, 3.98],
    ]),
    { bevel: 0.06, band: 0.1 },
  );
  b.block(
    slab(0.68, 1.06, [
      [0.8, 0.86],
      [0.8, 1.3],
    ]),
    { bevel: 0.04 },
  );
  add('lower', 'red', 'lower jaw');
  b.block(
    slab(0.6, 0.72, [
      [0.98, 3.96],
      [0.86, 4.14],
    ]),
    { bevel: 0.03 },
  );
  add('lower', 'steel', 'lip');
  TEETH.forEach(([x, z, front], i) => {
    const n = 't' + i;
    W[n] = [x, TOP, z];
    node(n, 'lower', 'teeth');
    const s = 0.235,
      d = 0.17,
      [w, q] = front ? [s, d] : [d, s];
    b.block(
      [
        [-w, -0.04, -q],
        [w, -0.04, -q],
        [-w, -0.04, q],
        [w, -0.04, q],
        [-w, 0.12, -q],
        [w, 0.12, -q],
        [-w, 0.12, q],
        [w, 0.12, q],
        [-0.07, 0.52, -0.07],
        [0.07, 0.52, -0.07],
        [-0.07, 0.52, 0.07],
        [0.07, 0.52, 0.07],
      ].map(([a, y, c]) => [x + a, TOP + y, z + c]),
      { bevel: 0.035 },
    );
    add(n, 'steel', 'tooth');
  });
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    W['pin' + n] = [s * HOLD[0], HOLD[1], HOLD[2]];
    node('pin' + n, 'lower');
    const P = W['pin' + n];
    b.turned(
      [
        [0, -0.2],
        [0.17, -0.2],
        [0.17, 0.12],
        [0.3, 0.12, 1],
        [0.34, 0.17, 1],
        [0.34, 0.33, 1],
        [0.28, 0.39, 1],
        [0, 0.4],
      ],
      6,
      { at: at(...P, 0, 0, (-s * PI) / 2) },
    );
    add('pin' + n, 'brass', 'jaw pin');
    W['cyl' + n] = [s * CYL[0], CYL[1], CYL[2]];
    node('cyl' + n, 'body');
    const C = W['cyl' + n];
    b.turned(
      [
        [0, -0.86],
        [0.2, -0.86],
        [0.28, -0.82, 1],
        [0.28, -0.1, 1],
        [0.2, 0.02],
        [0, 0.02],
      ],
      14,
      { at: at(...C) },
    );
    b.turned(
      [
        [0.1, -0.2],
        [0.27, -0.2, 1],
        [0.31, -0.15, 1],
        [0.31, 0.15, 1],
        [0.27, 0.2, 1],
        [0, 0.2],
      ],
      14,
      { at: at(...C, 0, 0, (-s * PI) / 2) },
    );
    add('cyl' + n, 'blue', 'cylinder');
    W['rod' + n] = [C[0], C[1] - 1.6, C[2]];
    node('rod' + n, 'cyl' + n);
    const R = W['rod' + n];
    b.turned(
      [
        [0, 0],
        [0.13, 0],
        [0.13, 1.2],
        [0, 1.2],
      ],
      12,
      { at: at(...R) },
    );
    b.turned(
      [
        [0, -0.13],
        [0.2, -0.13, 1],
        [0.24, -0.09, 1],
        [0.24, 0.09, 1],
        [0.2, 0.13, 1],
        [0, 0.13],
      ],
      14,
      { at: at(...R, 0, 0, PI / 2) },
    );
    add('rod' + n, 'steel', 'rod', { axis: up });
  }

  // ---- tail: five blocks, each thinner, on blue knuckles; a blue paddle at the end
  for (let i = 0; i < 5; i++) {
    const n = 'tail' + i,
      Z = ROOT[2] - i * LINK,
      w = 0.775 - i * 0.094,
      h = 0.7 - i * 0.081;
    W[n] = [0, ROOT[1], Z];
    node(n, i ? 'tail' + (i - 1) : 'body');
    const M = at(0, ROOT[1], Z);
    b.turned(
      [
        [0, -h * 0.98],
        [w * 0.62, -h * 0.98, 1],
        [w * 0.72, -h * 0.86, 1],
        [w * 0.72, h * 0.86, 1],
        [w * 0.62, h * 0.98, 1],
        [0, h * 0.98],
      ],
      14,
      { at: M },
    );
    add(n, 'blue', 'knuckle', { axis: up });
    const w1 = w - 0.06,
      h1 = h - 0.05,
      y = ROOT[1],
      c = 0.14,
      ring = (z, w, h) =>
        [
          [w, h - c],
          [w - c, h],
          [w, -h + c],
          [w - c, -h],
        ].flatMap(([a, q]) => [
          [a, y + q, z],
          [-a, y + q, z],
        ]);
    b.block(
      [
        ...ring(Z - 0.3, w, h),
        ...ring(Z - LINK + 0.29, w1, h1),
        ...(i < 4
          ? []
          : [
              ...ring(Z - 0.85, w * 0.95, h * 1.42),
              ...ring(Z - LINK - 0.1, w * 0.8, h * 1.3),
              ...ring(Z - LINK - PADDLE + 0.06, 0.18, 0.2),
            ]),
      ],
      { bevel: 0.05 },
    );
    add(n, i < 4 ? 'red' : 'blue', i < 4 ? 'tail' : 'tail tip');
  }
  const k = key('bomb', {
    parent: 'tail0',
    at: local('tail0', [0, ROOT[1] + 0.64, ROOT[2] - 0.6]),
    out: [0, 1, 0],
    size: 0.95,
    n: 14,
  });
  k.node.shade = 'key';
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- legs: four pegs in four sleeves, square boots with black soles
  for (const [n, s, z] of LEGS) {
    const X = s * FOOTX;
    W['sleeve' + n] = [s * HIPX, HIPY, z];
    W['foot' + n] = [X, 0, z];
    W['shin' + n] = [X, ANKLE, z];
    node('sleeve' + n, 'body');
    node('foot' + n, 'all');
    node('shin' + n, 'all');
    b.turned(
      [
        [0, -0.4],
        [0.36, -0.4, 1],
        [0.42, -0.34, 1],
        [0.44, 0.08, 1],
        [0.3, 0.34],
        [0, 0.42],
      ],
      16,
      { at: at(s * HIPX, HIPY, z) },
    );
    add('sleeve' + n, 'blue', 'sleeve');
    b.turned(
      [
        [0, -0.2],
        [0.2, -0.14],
        [0.29, 0],
        [0.29, 0.66],
        [0, 0.66],
      ],
      14,
      { at: at(X, ANKLE, z) },
    );
    add('shin' + n, 'blue', 'shin');
    b.block(
      [
        [-0.5, 0.1, -0.56],
        [0.5, 0.1, -0.56],
        [-0.5, 0.1, 0.72],
        [0.5, 0.1, 0.72],
        [-0.46, 0.36, 0.7],
        [0.46, 0.36, 0.7],
        [-0.4, 0.58, 0.28],
        [0.4, 0.58, 0.28],
        [-0.4, 0.58, -0.46],
        [0.4, 0.58, -0.46],
      ].map(([x, y, c]) => [X + x, y, z + c]),
      { bevel: 0.05 },
    );
    add('foot' + n, 'blue', 'boot');
    b.box(X, 0.06, z + 0.08, 1.04, 0.12, 1.32, { bevel: 0.03 });
    add('foot' + n, 'black', 'sole');
  }

  // ---- for later: two wind-up carts that would like to get to the other side
  const tint = (g, c) => {
      g = g.toNonIndexed();
      const a = new Float32Array(g.attributes.position.count * 3),
        q = new T.Color(c);
      for (let i = 0; i < a.length; i += 3) q.toArray(a, i);
      g.setAttribute('color', new T.BufferAttribute(a, 3));
      g.deleteAttribute('uv');
      return g;
    },
    carts = [],
    paint = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.6 });
  for (const [n, c, w] of [
    ['A', '#b01217', '#1a3f9a'],
    ['B', '#1a3f9a', '#b01217'],
  ]) {
    W['cart' + n] = [0, 0, 0];
    node('cart' + n, 'ground');
    const l = [
      tint(new T.BoxGeometry(0.5, 0.34, 0.66).translate(0, 0.36, 0), c),
      tint(new T.BoxGeometry(0.3, 0.2, 0.26).translate(0, 0.62, -0.1), w),
    ];
    for (const x of [-0.28, 0.28])
      for (const z of [-0.2, 0.2])
        l.push(tint(new T.CylinderGeometry(0.17, 0.17, 0.1, 10).rotateZ(PI / 2).translate(x, 0.17, z), w));
    const m = own('cart' + n, new T.Mesh(mergeGeometries(l), paint), 'toy cart');
    m.visible = false;
    carts.push(m);
  }

  const m = (kind, n, a, q, w, power, x) =>
      mark(kind, nodes, n, local(n, a), q && local(n, q), w, power, x && local(n, x)),
    mine = [
      m('scrape', 'upper', [-0.4, 1.74, 1.9], [0.3, 1.74, 3.0], 0.07, 0.9),
      m('scrape', 'upper', [0.5, 1.74, 1.9], [0.62, 1.74, 2.7], 0.05, 0.8),
      m('dent', 'upper', [-0.55, 1.74, 2.6], null, 0.18, 0.8),
      m('knock', 'lower', [1.34, 0.9, 3.4], [1.0, 0.9, 3.9], 0.14, 0.9, [1.18, 1.1, 3.7]),
      m('dent', 'body', [1.42, 3.2, -0.5], null, 0.24, 0.9),
      m('scrape', 'body', [-1.42, 2.9, -0.8], [-1.42, 2.8, 0.4], 0.07, 0.8),
      m('dent', 'body', [0.75, 3.55, 1.28], null, 0.15, 0.7),
      m('cut', 'body', [-0.95, 2.15, 1.28], [-0.7, 2.35, 1.28], 0.013, 0.8),
      m('scuff', 'tail4', [0.2, 1.75, -6.6], [0.2, 1.75, -7.0], 0.08, 0.9),
    ];
  const wear = wearOf(
    nodes,
    parts.filter((p) =>
      ['body', 'upper jaw', 'lower jaw', 'face plate', 'tail', 'tail tip', 'boot', 'screw'].includes(p.name),
    ),
    { room: 96 - mine.length, amount: 0.55 },
  );
  calm(parts, ['blue', 'red'], 0.84);
  calm(parts, ['yellow'], 0.92);
  return {
    nodes,
    parts,
    face,
    carts,
    mounts: [
      ['L', 1],
      ['R', -1],
    ].map(([n, s]) => ({ node: 'pin' + n, at: [s * 0.25, 0, 0], r: 0.5 })),
    core: { node: 'body', at: local('body', [0, 2.8, 1.28]), r: 1.15 },
    marks: [...mine, ...wear],
    sockets: [
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 2.9, 0], r: 1.3, size: 0.32 } },
      { fx: 'steam', node: 'body', live: 'smoke', o: { at: [0, 2.4, 0], r: 0.2 } },
    ],
  };
}
