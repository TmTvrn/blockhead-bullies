// The carousel: a stout red host with a big face who wears a merry-go-round for a hat. Four fat blue buckets hang on chains from its edge, and nobody ever sits in them.
// Soles on y = 0, he faces +z, his left is +x. 1 unit = .43 m.
//
// Joints: all > footL/R, shinL/R (pegs that point at their sleeves); all > body (bends at the hips) > sleeveL/R, armL/R > foreL/R (with the mitten), collar (tips the roof; its lever is his mount)
//   > roof (turns) > c00 > c01 > c02 > b0 and so on: four chains of three links, a bucket on each. `ground` never moves.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board as Plain, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, pin, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { mark, wearOf } from '../../../bullies-v2/skin/marks.js';
import { spring, stump, torn } from '../../kit/broken.js';
const { PI, sin, cos } = Math;
export const HIPS = [0, 1.25, 0],
  NECK = [0, 4.72, 0],
  ROOF = [0, 5.0, 0],
  RIM = 2.86,
  RING = 0.44,
  SHOULDER = [1.5, 3.35, 0],
  UPPER = 0.95,
  FORE = 0.98,
  HAND = 0.42,
  HIP = [0.72, 1.3, 0],
  ANKLE = 0.42,
  CUP = 0.98;
export const SPOT = [0, 1, 2, 3].map((k) => PI / 4 + (k * PI) / 2); // where the chains hang: on the diagonals, never before his face

// Where the paint has gone from the edges; most where buckets, boots and mittens knock.
export const WORN = {
  body: 0.96,
  roof: 0.96,
  rim: 0.9,
  bucket: 0.76,
  mitten: 0.93,
  boot: 0.93,
  'face plate': 0.95,
  'upper arm': 0.96,
  forearm: 0.96,
  sleeve: 0.94,
  neck: 0.94,
};
class Board extends Plain {
  take(node, kind, name = kind, o) {
    const p = super.take(node, kind, name, o),
      e = p.geometry.attributes.edge,
      k = WORN[name] ?? 1;
    for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * k);
    return p;
  }
}

export function makeModel() {
  const W = { all: [0, 0, 0], ground: [0, 0, 0], body: HIPS, collar: NECK, roof: ROOF },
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
  const local = (name, p) => p.map((v, i) => v - W[name][i]),
    hw = (make, name, p, o) => parts.push(...make(name, { ...o, at: local(name, p) })),
    up = [
      [0, 0, 0],
      [0, 1, 0],
    ];
  node('ground');
  node('all');
  node('body', 'all');

  // ---- body: a big upright block, a little wider at the top
  const oct = (y, w, d, c) =>
    [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => [
        [x * w, y, z * (d - c)],
        [x * (w - c), y, z * d],
      ]),
    );
  b.block(
    [
      ...oct(1.22, 1.06, 0.86, 0.3),
      ...oct(1.6, 1.36, 1.1, 0.36),
      ...oct(3.95, 1.46, 1.16, 0.36),
      ...oct(4.3, 1.14, 0.9, 0.32),
    ],
    { bevel: 0.07, band: 0.12 },
  );
  b.plate(circle(0.46, 8, 0, 2.9), 1.06, 1.22, { at: at(0, 0, 0, 0, PI, 0), bevel: 0.03 });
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
      ].map(([x, y]) => [x, y + 2.86]),
      z0,
      z1,
      o,
    );
    add('body', kind, label);
  };
  plate(1.24, 1.14, 1.02, 1.24, 'black', 'gasket', { bevel: 0.03 });
  plate(1.16, 1.06, 1.2, 1.38, 'yellow', 'face plate', { bevel: 0.055, band: 0.09 });
  [
    [-0.93, 0.83],
    [0.93, 0.83],
    [-0.93, -0.83],
    [0.93, -0.83],
  ].forEach(([x, y], i) => hw(screw, 'body', [x, y + 2.86, 1.38], { r: 0.095, n: 14, spin: 0.3 + i * 1.3 }));
  const f = local('body', [0, 2.9, 1.38]),
    face = makeFace('saw', { node: 'body', size: 2.2, x: f[0], y: f[1], z: f[2] });
  parts.push(...face.parts);
  b.turned(
    [
      [0.62, 4.24],
      [0.62, 4.38, 1],
      [0.48, 4.42, 1],
      [0.48, 4.72],
      [0, 4.72],
    ],
    24,
  );
  for (const s of [-1, 1])
    b.turned(
      [
        [0.44, 0],
        [0.5, 0, 1],
        [0.5, 0.1, 1],
        [0.4, 0.14, 1],
        [0.2, 0.14],
      ],
      18,
      { at: at(s * 1.4, SHOULDER[1], 0, 0, 0, (-s * PI) / 2) },
    );
  add('body', 'blue', 'neck');
  const k = key('bomb', { parent: 'body', at: local('body', [0, 2.9, -1.2]), out: [0, 0, -1], size: 1.2, n: 14 });
  k.node.shade = 'key';
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- collar: brass, with the lever that holds the whole party on his neck
  node('collar', 'body');
  b.turned(
    [
      [0.4, 4.6],
      [0.7, 4.6, 1],
      [0.76, 4.66, 1],
      [0.76, 4.86, 1],
      [0.7, 4.92, 1],
      [0.4, 4.92],
    ],
    24,
  );
  b.block(
    [
      [0.68, 4.66, -0.13],
      [0.68, 4.66, 0.13],
      [0.68, 4.86, -0.13],
      [0.68, 4.86, 0.13],
      [1.34, 4.56, -0.1],
      [1.34, 4.56, 0.1],
      [1.34, 4.74, -0.1],
      [1.34, 4.74, 0.1],
    ],
    { bevel: 0.03 },
  );
  b.turned(
    [
      [0, -0.24],
      [0.2, -0.16],
      [0.24, 0],
      [0.2, 0.16],
      [0, 0.24],
    ],
    12,
    { at: at(1.42, 4.65, 0) },
  );
  add('collar', 'brass', 'collar');
  // ---- roof: eight plain red plates, a thick blue rim, a steel floor under it, a brass cap nut
  node('roof', 'collar');
  const V8 = at(0, 0, 0, 0, PI / 8, 0);
  b.turned(
    [
      [2.9, 5.36],
      [3.02, 5.4, 1],
      [2.88, 5.443],
      [0.52, 6.171],
      [0.36, 6.22, 1],
      [0, 6.24],
    ],
    8,
    { at: V8 },
  );
  add('roof', 'red', 'roof');
  b.turned(
    [
      [0, 4.98],
      [3.0, 4.98, 1],
      [3.18, 5.06, 1],
      [3.18, 5.13],
      [3.18, 5.29],
      [3.18, 5.36, 1],
      [3.1, 5.44, 1],
      [2.9, 5.44],
    ],
    8,
    { at: V8 },
  );
  add('roof', 'blue', 'rim');
  b.turned(
    [
      [0, 6.16],
      [0.34, 6.16, 1],
      [0.38, 6.22, 1],
      [0.38, 6.44, 1],
      [0.3, 6.52, 1],
      [0, 6.54],
    ],
    6,
  );
  add('roof', 'brass', 'cap nut');
  SPOT.forEach((a, i) => {
    const X = RIM * sin(a),
      Z = RIM * cos(a);
    b.box(X, 4.96, Z, 0.4, 0.16, 0.4, { bevel: 0.03, at: undefined });
    add('roof', 'steel', 'hook ' + i);
    for (let j = 0; j < 3; j++) {
      const n = 'c' + i + j,
        y = 4.94 - j * RING;
      W[n] = [X, y, Z];
      node(n, j ? 'c' + i + (j - 1) : 'roof', 'chain');
      const M = at(X, y - RING / 2, Z, 0, a + (j % 2 ? PI / 2 : 0), 0),
        t = 0.13;
      for (const s of [-1, 1]) {
        b.box(s * 0.13, 0, 0, t, RING + 0.12, t, { at: M, bevel: 0.03 });
        b.box(0, s * (RING / 2 + 0.02), 0, 0.3, t, t, { at: M, bevel: 0.03 });
      }
      add(n, 'steel', 'link');
    }
    const n = 'b' + i,
      y = 4.94 - 3 * RING;
    W[n] = [X, y, Z];
    node(n, 'c' + i + 2, 'bucket');
    const M = at(X, y, Z, 0, a, 0);
    b.box(0, 0, 0, 1.0, 0.14, 0.16, { at: M, bevel: 0.03 });
    for (const s of [-1, 1]) b.box(s * 0.47, -0.16, 0, 0.12, 0.36, 0.18, { at: M, bevel: 0.03 });
    add(n, 'steel', 'bail');
    b.turned(
      [
        [0, -CUP],
        [0.42, -CUP, 1],
        [0.5, -CUP + 0.07, 1],
        [0.6, -0.36],
        [0.66, -0.36, 1],
        [0.68, -0.3, 1],
        [0.68, -0.18, 1],
        [0.64, -0.13, 1],
        [0.54, -0.13, 1],
        [0.5, -0.2],
        [0.4, -CUP + 0.14],
        [0, -CUP + 0.14],
      ],
      18,
      { at: M },
    );
    add(n, 'blue', 'bucket');
  });

  // ---- arms: short, with a mitten. They hang along -y; the elbow folds toward -z
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const S = [s * SHOULDER[0], SHOULDER[1], 0],
      E = [S[0], S[1] - UPPER, 0];
    W['arm' + n] = S;
    W['fore' + n] = E;
    node('arm' + n, 'body');
    node('fore' + n, 'arm' + n);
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
        [0, -0.4],
        [0.24, -0.33],
        [0.38, -0.16],
        [0.4, 0],
        [0.38, 0.16],
        [0.24, 0.33],
        [0, 0.4],
      ],
      16,
      { at: at(...S) },
    );
    box8(S, -0.2, 0.28, 0.28, -UPPER + 0.18, 0.26, 0.26);
    add('arm' + n, 'blue', 'upper arm');
    b.turned(
      [
        [0.15, -0.31],
        [0.32, -0.31, 1],
        [0.36, -0.26, 1],
        [0.36, 0.26, 1],
        [0.32, 0.31, 1],
        [0.15, 0.31],
      ],
      14,
      { at: at(...E, 0, 0, PI / 2) },
    );
    box8(E, -0.16, 0.25, 0.25, -FORE + 0.06, 0.3, 0.3);
    add('fore' + n, 'blue', 'forearm');
    parts.push(
      ...pin('fore' + n, { from: [-0.32, 0, 0], to: [0.32, 0, 0], r: 0.09, caps: 0.16, kind: 'brass', n: 12 }),
    );
    b.turned(
      [
        [0.2, -0.1],
        [0.36, -0.1, 1],
        [0.4, -0.05, 1],
        [0.4, 0.08, 1],
        [0.36, 0.13, 1],
        [0.2, 0.13],
      ],
      14,
      { at: at(E[0], E[1] - FORE + 0.06, 0) },
    );
    add('fore' + n, 'black', 'cuff');
    b.block(
      [
        [-0.3, 0],
        [0.3, 0],
        [-0.42, -0.22],
        [0.42, -0.22],
        [-0.4, -0.66],
        [0.4, -0.66],
        [-0.3, -0.8],
        [0.3, -0.8],
      ].flatMap(([z, y]) => [
        [E[0] - 0.24, E[1] - FORE + y, z],
        [E[0] + 0.24, E[1] - FORE + y, z],
      ]),
      { bevel: 0.07 },
    );
    b.block(
      [
        [0.3, -0.12],
        [0.62, -0.3],
        [0.62, -0.52],
        [0.3, -0.5],
      ].flatMap(([z, y]) => [
        [E[0] - 0.17, E[1] - FORE + y, z],
        [E[0] + 0.17, E[1] - FORE + y, z],
      ]),
      { bevel: 0.05 },
    );
    add('fore' + n, 'red', 'mitten');
  }
  // ---- legs: two pegs in two sleeves, broad boots with black soles
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const X = s * HIP[0];
    W['sleeve' + n] = [X, HIP[1], 0];
    W['foot' + n] = [X, 0, 0];
    W['shin' + n] = [X, ANKLE, 0];
    node('sleeve' + n, 'body');
    node('foot' + n, 'all');
    node('shin' + n, 'all');
    b.turned(
      [
        [0.3, -0.42],
        [0.42, -0.42, 1],
        [0.46, -0.37, 1],
        [0.46, -0.31],
        [0.46, -0.16],
        [0.46, -0.1, 1],
        [0.3, 0.1],
      ],
      16,
      { at: at(X, HIP[1], 0) },
    );
    add('sleeve' + n, 'blue', 'sleeve');
    b.turned(
      [
        [0, -0.06],
        [0.34, -0.06],
        [0.31, 0.1],
        [0.31, 0.66],
        [0, 0.66],
      ],
      14,
      { at: at(X, ANKLE, 0) },
    );
    add('shin' + n, 'blue', 'shin');
    b.block(
      [
        [-0.54, 0.1, -0.62],
        [0.54, 0.1, -0.62],
        [-0.54, 0.1, 0.98],
        [0.54, 0.1, 0.98],
        [-0.5, 0.36, 0.96],
        [0.5, 0.36, 0.96],
        [-0.46, 0.64, 0.4],
        [0.46, 0.64, 0.4],
        [-0.46, 0.64, -0.5],
        [0.46, 0.64, -0.5],
      ].map(([x, y, z]) => [X + x, y, z]),
      { bevel: 0.05 },
    );
    add('foot' + n, 'blue', 'boot');
    b.box(X, 0.06, 0.18, 1.12, 0.12, 1.66, { bevel: 0.03 });
    add('foot' + n, 'black', 'sole');
  }

  // ---- for later: lunch
  const pile = mergeGeometries(
      [
        [0, 0, 0],
        [0.24, -0.02, 0.1],
        [-0.22, -0.02, 0.12],
        [0.02, -0.02, -0.25],
        [0.02, 0.2, 0.02],
      ].map(([x, y, z]) => new T.SphereGeometry(0.17, 9, 7).translate(x, y - 0.18, z)),
    ),
    one = new T.SphereGeometry(0.17, 10, 8),
    skin = new T.MeshPhysicalMaterial({ color: '#c21a16', roughness: 0.35, clearcoat: 0.7 }),
    fruit = [];
  for (let i = 0; i < 4; i++) {
    const m = new T.Mesh(pile, skin);
    m.name = 'apples';
    m.castShadow = true;
    m.visible = false;
    parts.push({ node: 'b' + i, mesh: m, name: 'apples' });
    fruit.push(m);
  }
  W.apple = [0, 0, 0];
  node('apple', 'ground');
  const apple = new T.Mesh(one, skin);
  apple.name = 'apple';
  apple.castShadow = true;
  apple.visible = false;
  parts.push({ node: 'apple', mesh: apple, name: 'apple' });

  const m = (kind, n, a, q, w, power, x) =>
      mark(kind, nodes, n, local(n, a), q && local(n, q), w, power, x && local(n, x)),
    mine = [
      m('scrape', 'body', [0.3, 1.98, 1.38], [0.8, 2.06, 1.38], 0.05, 0.8),
      m('dent', 'body', [-0.7, 3.72, 1.38], null, 0.18, 0.7),
      m('cut', 'body', [-1.0, 2.2, 1.38], [-0.75, 2.45, 1.38], 0.013, 0.8),
      m('dent', 'body', [1.44, 2.4, 0.3], null, 0.3, 0.95),
      m('scrape', 'body', [-1.42, 2.2, -0.6], [-1.42, 2.3, 0.4], 0.07, 0.8),
      m('crush', 'roof', [1.6, 5.76, 0.5], null, 0.24, 0.8),
      m('scrape', 'roof', [-0.6, 5.76, 1.6], [0.5, 5.76, 1.62], 0.07, 0.8),
      m('knock', 'roof', [2.6, 5.2, 0.9], [2.6, 5.2, 1.3], 0.14, 0.9, [2.7, 5.4, 1.1]),
      m('scuff', 'footL', [0.4, 0.4, 0.96], [1.0, 0.4, 0.96], 0.08, 0.9),
    ];
  const wear = wearOf(
    nodes,
    parts.filter((p) =>
      ['body', 'roof', 'rim', 'face plate', 'bucket', 'mitten', 'boot', 'upper arm', 'screw'].includes(p.name),
    ),
    { room: 96 - mine.length, amount: 0.75 },
  );
  // The roof was wrung off his neck: a torn collar, and the spring that made it go round.
  stump(
    { nodes, parts },
    { after: 'collar', parent: 'body', at: [0, 3.42, 0], turn: [0.05, 0.6, -0.06] },
    (b, take) => {
      b.turned(
        [
          [0.6, -0.12],
          [0.7, -0.1, 1],
          [0.7, 0.06, 1],
          [0.6, 0.08],
        ],
        24,
      );
      torn(b, 0.67, { high: 0.44, n: 12, wide: 0.75, thick: 0.07, seed: 6 });
      take('brass', 'torn collar');
      spring(b, { r: 0.26, high: 1.25, turns: 6, wire: 0.055, lean: 0.7 });
      take('steel', 'spring');
    },
  );
  return {
    nodes,
    parts,
    face,
    fruit,
    apple,
    mounts: [{ node: 'collar', at: [1.3, -0.07, 0], r: 0.5 }],
    core: { node: 'body', at: local('body', [0, 2.86, 1.38]), r: 1.2 },
    marks: [...mine, ...wear],
    sockets: [
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 2.6, 0.9], r: 1.5, size: 0.32 } },
      { fx: 'steam', node: 'collar', live: 'smoke', o: { at: [0, 0.1, 0.7], r: 0.2 } },
    ],
  };
}
