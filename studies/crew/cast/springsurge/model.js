// Springsurge: a snail that thinks he is a cannon. A red block with a flat front and a big square face, a round back, a brass key as big as his face
// on his left side, and under his chin a thick roll of blued steel ribbon. Soles on y = 0, he faces +z, his left is +x. 1 unit = .43 m.
//
// Joints: all > bootL/R, legL/R (a block on the ankle pin) > rodL/R (steel, slides in it, ends in the hip); all > body (origin: the axle of his spring) > front (face, slot; slides a little), key and arbor (one axle), clamp (his mount),
//   window (glass on his right side). The ribbon is one mesh in the space of `all`, worked out in ribbon.js. `ground` holds the cart of later days.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key, bolt, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { glass } from '../../kit/stuff.js';
import { makeRibbon } from './ribbon.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { PI, sin, cos } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
export const AXLE = [0, 3.3, 0],
  HIP = [1.05, 1.3, 0],
  ANKLE = 0.66,
  SLEEVE = 0.58,
  ROD = 0.82,
  SLOT = [0, 1.62, 2.06],
  CLAMP = [1.43, 1.62, 2.06];
export const SOLE = [0.65, -0.78, 0.84, 1.1]; // half width, heel, where the nose begins, tip
const HALF = 1.7,
  WALL = 0.36,
  SEAM = 1.48;

export function makeModel() {
  const W = {
      all: [0, 0, 0],
      ground: [0, 0, 0],
      body: AXLE,
      front: [0, 3.3, SEAM],
      arbor: AXLE,
      window: [-HALF, 3.3, 0],
      clamp: CLAMP,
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
  const own = (name, mesh, label) => {
      mesh.name = label;
      parts.push({ node: name, mesh, name: label });
      return mesh;
    },
    local = (name, p) => p.map((v, i) => v - W[name][i]),
    hw = (make, name, p, o) => parts.push(...make(name, { ...o, at: local(name, p) }));
  node('ground');
  node('all');
  node('body', 'all');
  node('front', 'body', 'body');
  node('arbor', 'body', 'body');
  node('window', 'body', 'body');
  node('clamp', 'front');
  // A plate standing on his side: outline as [z, y], thickness from x0 (outside) to x1.
  const cheek = new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)),
    sideways = (x) => at(x, 3.3, 0, 0, 0, -PI / 2),
    rounds = (r, n = 7) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = PI / 2 + (i / n) * PI;
        return [cos(a) * r, 3.3 + sin(a) * r];
      });

  // ---- the shell: two thick cheeks, between them a mantle of cast staves
  const D = [[SEAM - 0.02, 5.33], ...rounds(2.03), [SEAM - 0.02, 1.27]];
  b.plate(D, -HALF, -HALF + WALL, { at: cheek, bevel: 0.05, band: 0.08 });
  b.plate(D, HALF - WALL, HALF, { at: cheek, bevel: 0.05, band: 0.08 }, [circle(1.24, 28, 0, 3.3)]);
  const P = rounds(1.94),
    Q = rounds(1.68),
    xs = HALF - WALL - 0.01,
    stave = (l) =>
      b.block(
        l.flatMap(([z, y]) => [
          [-xs, y, z],
          [xs, y, z],
        ]),
        { bevel: 0.045, band: 0.07 },
      );
  for (let i = 0; i < 7; i++) stave([P[i], P[i + 1], Q[i], Q[i + 1]]);
  stave([[SEAM - 0.03, 5.24], P[0], Q[0], [SEAM - 0.03, 4.98]]);
  stave([[SEAM - 0.03, 1.36], P[7], Q[7], [SEAM - 0.03, 1.62]]);
  add('body', 'red', 'shell');
  b.box(0, 5.08, 1.45, 3.0, 0.2, 0.3, { bevel: 0.02 });
  b.box(0, 1.52, 1.45, 3.0, 0.2, 0.3, { bevel: 0.02 });
  for (const s of [-1, 1]) b.box(s * 1.5, 3.3, 1.45, 0.12, 3.7, 0.3, { bevel: 0.02 });
  add('body', 'black', 'collar');
  // What you see through the glass: a dark drum, its far wall, a brass washer round the arbor.
  b.turned(
    [
      [1.6, 1.3],
      [1.6, -1.32],
    ],
    28,
    { at: sideways(0) },
  );
  b.turned(
    [
      [0, 1.26],
      [1.61, 1.26],
    ],
    28,
    { at: sideways(0) },
  );
  add('body', 'black', 'drum');
  b.turned(
    [
      [0.3, -1.2],
      [0.3, 1.14, 1],
      [0.25, 1.19, 1],
      [0, 1.19],
    ],
    14,
    { at: at(0, 3.3, 0, 0, 0, PI / 2) },
  );
  b.box(-1.2, 3.3, 0, 0.1, 0.46, 0.15, { bevel: 0.025 });
  add('arbor', 'brass', 'arbor', { axis: [AXLE, [1, 0, 0]] });
  for (const [y, z] of [
    [4.9, 1.1],
    [1.7, 1.1],
  ])
    hw(screw, 'body', [HALF, y, z], { out: [1, 0, 0], r: 0.11, spin: y + z, n: 14 });
  // The lid over the place where the spring is anchored: four bolts, one corner that he keeps falling on.
  b.plate(
    [
      [-0.86, 3.02],
      [-0.7, 2.86],
      [0.7, 2.86],
      [0.86, 3.02],
      [0.86, 3.58],
      [0.7, 3.74],
      [-0.7, 3.74],
      [-0.86, 3.58],
    ].map(([x, y]) => [-x, y]),
    1.85,
    2.03,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045, band: 0.07 },
  );
  add('body', 'red', 'service cover');
  for (const x of [-0.64, 0.64])
    for (const y of [3.06, 3.54]) hw(bolt, 'body', [x, y, -2.03], { out: [0, 0, -1], r: 0.085, spin: x + y });

  // ---- the window: a flat cast plate with twelve corners, six sunk screws, behind it the spring
  const twelve = (r) => circle(r, 12, 0, 3.3, PI / 12);
  b.plate(twelve(1.6), HALF - 0.04, HALF + 0.13, { at: at(0, 0, 0, 0, -PI / 2, 0), bevel: 0.03, band: 0.045 }, [
    twelve(1.18),
  ]);
  add('window', 'red', 'window plate');
  b.plate(twelve(1.21), HALF - 0.02, HALF + 0.03, { at: at(0, 0, 0, 0, -PI / 2, 0), bevel: 0.01 }, [twelve(1.1)]);
  add('window', 'black', 'seal');
  for (let i = 0; i < 6; i++) {
    const a = i * (PI / 3) + PI / 6;
    b.turned(
      [
        [0.13, -0.02],
        [0.13, 0.004],
        [0, 0.004],
      ],
      14,
      { at: at(-HALF - 0.13, 3.3 + sin(a) * 1.375, cos(a) * 1.375, 0, 0, PI / 2) },
    );
    hw(screw, 'window', [-HALF - 0.1, 3.3 + sin(a) * 1.375, cos(a) * 1.375], {
      out: [-1, 0, 0],
      r: 0.09,
      spin: a * 2.3,
      n: 12,
      gap: false,
    });
  }
  add('window', 'black', 'screw wells');
  own(
    'window',
    glass(
      new T.CylinderGeometry(1.16, 1.16, 0.02, 12, 1)
        .rotateY(PI / 12)
        .rotateZ(PI / 2)
        .translate(-0.045, 0, 0),
      { strength: 0.05 },
    ),
    'glass',
  );

  // ---- the key on its boss
  b.turned(
    [
      [0.98, -0.05],
      [1.02, 0.0, 1],
      [1.02, 0.1, 1],
      [0.96, 0.15, 1],
      [0.86, 0.155],
      [0, 0.155],
    ],
    32,
    { at: sideways(HALF) },
  );
  add('body', 'red', 'boss');
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3 + 0.5;
    hw(rivet, 'body', [HALF + 0.155, 3.3 + sin(a) * 0.77, cos(a) * 0.77], { out: [1, 0, 0], r: 0.085, n: 10 });
  }
  const k = key('bomb', {
    parent: 'body',
    at: local('body', [HALF + 0.155, 3.3, 0]),
    out: [1, 0, 0],
    size: 2.2,
    spin: PI / 2,
    n: 20,
  });
  k.node.shade = 'key';
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- the front: one thick plate with cut corners, the face on it, the slot under the chin
  const cut = (w, y0, y1, c) => [
    [-w + c, y0],
    [w - c, y0],
    [w, y0 + c],
    [w, y1 - c],
    [w - c, y1],
    [-w + c, y1],
    [-w, y1 - c],
    [-w, y0 + c],
  ];
  b.plate(cut(HALF + 0.03, 1.27, 5.33, 0.3), SEAM + 0.06, 2.0, { bevel: 0.07, band: 0.1 });
  add('front', 'red', 'front');
  b.plate(cut(1.29, 2.42, 5.0, 0.3), 1.98, 2.09, { bevel: 0.025 });
  add('front', 'black', 'gasket');
  b.plate(cut(1.2, 2.51, 4.91, 0.27), 2.05, 2.25, { bevel: 0.06, band: 0.1 });
  add('front', 'yellow', 'face plate');
  [
    [-0.98, 4.69],
    [0.98, 4.69],
    [-0.98, 2.73],
    [0.98, 2.73],
  ].forEach(([x, y], i) => hw(screw, 'front', [x, y, 2.25], { r: 0.1, spin: 0.5 + i * 1.3, n: 16 }));
  const f = local('front', [0, 3.73, 2.25]),
    face = makeFace('bomb', { node: 'front', size: 2.32, x: f[0], y: f[1], z: f[2] });
  parts.push(...face.parts);
  b.plate(cut(1.3, 1.31, 2.02, 0.14), 1.98, 2.16, { bevel: 0.03, band: 0.04 }, [cut(1.13, 1.48, 1.81, 0.02)]);
  add('front', 'steel', 'lip');
  b.box(0, 1.645, 1.99, 2.3, 0.4, 0.06, { bevel: 0.01 });
  add('front', 'black', 'slot');
  // The clamp: a brass jaw over the end of the lip, one big hexagon bolt.
  b.block(
    [
      [-0.29, -0.2],
      [-0.29, 0.2],
      [-0.12, -0.38],
      [-0.12, 0.38],
      [0.31, -0.38],
      [0.31, 0.38],
    ].flatMap(([x, y]) => [
      [CLAMP[0] + x, CLAMP[1] + y, 1.99],
      [CLAMP[0] + x * 0.94, CLAMP[1] + y * 0.94, 2.3],
    ]),
    { bevel: 0.04 },
  );
  add('clamp', 'brass', 'clamp');
  hw(bolt, 'clamp', [CLAMP[0] + 0.03, CLAMP[1], 2.3], { r: 0.2, washer: false });

  // ---- legs and boots
  const foot = (w, back, mid, tip, y, nose = 0.8) => [
    [-w, y, back],
    [w, y, back],
    [w, y, mid],
    [w * nose, y, tip],
    [-w * nose, y, tip],
    [-w, y, mid],
  ];
  const eight = (x, z, c, y) =>
    [
      [-x, -z + c],
      [-x, z - c],
      [-x + c, z],
      [x - c, z],
      [x, z - c],
      [x, -z + c],
      [x - c, -z],
      [-x + c, -z],
    ].map(([X, Z]) => [X, y, Z]);
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const B = 'boot' + n,
      L = 'leg' + n,
      R = 'rod' + n,
      x = HIP[0] * s,
      O = { at: at(x, 0, 0) },
      A = ANKLE;
    W[B] = [x, 0, 0];
    W[L] = [x, A, 0];
    W[R] = [x, HIP[1], 0];
    node(B, 'all');
    node(L, 'all');
    node(R, L);
    b.plate(
      foot(SOLE[0], SOLE[1], SOLE[2], SOLE[3], 0).map(([X, , z]) => [X, -z]),
      0,
      0.1,
      { at: at(x, 0, 0, -PI / 2, 0, 0), bevel: 0.02 },
    );
    add(B, 'black', 'sole');
    b.block(
      [
        ...foot(0.64, -0.77, 0.83, 1.08, 0.09),
        ...foot(0.635, -0.765, 0.8, 1.04, 0.36),
        ...foot(0.55, -0.66, 0.34, 0.5, 0.56, 0.86),
      ],
      { ...O, bevel: 0.05, band: 0.08 },
    );
    // The ankle: two cheeks on the boot, a steel pin right through them and through the leg.
    for (const d of [-1, 1])
      b.block(
        [
          [-0.34, 0.48],
          [0.34, 0.48],
          [0.29, 0.74],
          [0.15, 0.9],
          [-0.15, 0.9],
          [-0.29, 0.74],
        ].flatMap(([z, y]) => [
          [d * 0.35, y, z],
          [d * 0.52, y, z],
        ]),
        { ...O, bevel: 0.03, band: 0.05 },
      );
    add(B, 'blue', 'boot');
    parts.push(...pin(B, { from: [-0.54, A, 0], to: [0.54, A, 0], r: 0.1, caps: 0.15, cross: true, n: 14 }));
    // The leg: a cast block, round at the pin, and in it a square steel rod that ends in the hip.
    b.block(
      [
        ...eight(0.3, 0.2, 0.08, A - 0.2),
        ...eight(0.32, 0.3, 0.1, A - 0.04),
        ...eight(0.35, 0.35, 0.1, A + 0.22),
        ...eight(0.35, 0.35, 0.1, A + SLEEVE),
      ],
      { ...O, bevel: 0.035, band: 0.06 },
    );
    add(L, 'blue', 'leg');
    b.block([...eight(0.25, 0.25, 0.07, HIP[1] - ROD), ...eight(0.25, 0.25, 0.07, HIP[1])], { ...O, bevel: 0.02 });
    add(R, 'steel', 'rod');
    // The hip: a cast foot plate under the housing, bolted on from the side.
    b.block([...eight(0.5, 0.56, 0.12, 1.1), ...eight(0.56, 0.62, 0.12, 1.2), ...eight(0.56, 0.62, 0.12, 1.34)], {
      ...O,
      bevel: 0.035,
      band: 0.06,
    });
    add('body', 'blue', 'hip');
    b.box(x, 1.1, 0, 0.62, 0.02, 0.62, { bevel: 0.004 });
    add('body', 'black', 'hip gap');
    hw(bolt, 'body', [x, 1.2, 0.6], { out: [0, -0.1, 1], r: 0.09 });
  }

  // ---- the ribbon, and for later: a small cart, a puddle of mud
  const ribbon = makeRibbon();
  own('all', ribbon.mesh, 'ribbon');
  const tint = (g, c) => {
    g = g.index ? g.toNonIndexed() : g;
    const a = new Float32Array(g.attributes.position.count * 3),
      q = new T.Color(c);
    for (let i = 0; i < a.length; i += 3) q.toArray(a, i);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) g.deleteAttribute(n);
    return g;
  };
  const solid = (draw, c) => {
      const B = new Board();
      draw(B);
      return tint(B.take('x', 'red').geometry, c);
    },
    coat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  W.cart = [0, 0.36, 0];
  W.axleA = [0, 0.36, 0.5];
  W.axleB = [0, 0.36, -0.5];
  node('cart', 'ground');
  node('axleA', 'cart');
  node('axleB', 'cart');
  const tub = mergeGeometries([
    solid(
      (B) =>
        B.block(
          [
            [0.42, 0.28, 0.62],
            [0.58, 0.92, 0.84],
          ].flatMap(([x, y, z]) =>
            [-1, 1].flatMap((i) => [
              [x * i, y, z],
              [x * i, y, -z],
            ]),
          ),
          { bevel: 0.05 },
        ),
      '#e6d2a4',
    ),
    solid((B) => {
      for (const s of [-1, 1]) B.box(0, 0.86, s * 0.84, 1.24, 0.14, 0.12, { bevel: 0.03 });
      for (const s of [-1, 1]) B.box(s * 0.6, 0.86, 0, 0.12, 0.14, 1.8, { bevel: 0.03 });
    }, '#a8171a'),
    solid((B) => B.box(-0.2, 1.06, 0.3, 0.44, 0.44, 0.44, { at: at(0, 0, 0, 0, 0.1, 0), bevel: 0.04 }), '#1a3f9a'),
    solid(
      (B) =>
        B.turned(
          [
            [0.24, 0.8],
            [0.26, 0.84, 1],
            [0.26, 1.3, 1],
            [0.22, 1.34, 1],
            [0, 1.34],
          ],
          12,
          { at: at(0.22, 0, -0.25) },
        ),
      '#a8171a',
    ),
    solid((B) => B.box(-0.22, 1.0, -0.4, 0.4, 0.34, 0.4, { bevel: 0.04 }), '#f2e6c8'),
  ]).translate(0, -0.36, 0);
  const wheel = (z) =>
    mergeGeometries(
      [-1, 1].flatMap((s) => [
        solid(
          (B) =>
            B.turned(
              [
                [0.12, -0.1],
                [0.33, -0.1],
                [0.36, -0.06, 1],
                [0.36, 0.06, 1],
                [0.33, 0.1],
                [0.12, 0.1],
                [0, 0.13],
              ],
              14,
              { at: at(s * 0.62, 0, 0, 0, 0, (-s * PI) / 2) },
            ),
          '#1746b4',
        ),
        solid((B) => {
          for (const r of [0, PI / 2])
            B.box(0, 0, 0, 0.04, 0.4, 0.09, { at: at(s * 0.735, 0, 0, r, 0, 0), bevel: 0.01 });
        }, '#e6d2a4'),
      ]),
    );
  // The mud hole: a soft rim round a pool that stands a third up the wheels.
  const hole = new T.RingGeometry(0.001, 1, 40, 14),
    sp = hole.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i),
      y = sp.getY(i),
      a = Math.atan2(y, x),
      q = Math.hypot(x, y),
      lump = 1 + 0.07 * sin(a * 3 + 1) + 0.05 * sin(a * 5),
      r = q * 1.36 * lump,
      up = Math.exp(-(((q - 0.76) / 0.12) ** 2)) * (0.2 + 0.05 * sin(a * 4 + 2) + 0.03 * sin(a * 9)),
      pool = 0.2 * (1 - Math.min(1, Math.max(0, (q - 0.7) / 0.28)) ** 2 * 1) * (q < 0.98 ? 1 : 0);
    sp.setXYZ(i, cos(a) * r * 1.12, sin(a) * r * 0.98, q > 0.99 ? 0.004 : 0.012 + pool + up);
  }
  hole.rotateX(-PI / 2);
  hole.computeVertexNormals();
  const cart = [
    own('cart', new T.Mesh(tub, coat), 'cart'),
    own('axleA', new T.Mesh(wheel(), coat), 'wheels'),
    own('axleB', new T.Mesh(wheel(), coat), 'wheels'),
    own(
      'ground',
      new T.Mesh(hole, new T.MeshPhysicalMaterial({ color: '#4a2c18', roughness: 0.42, envMapIntensity: 0.8 })),
      'mud',
    ),
  ];
  for (const m of cart) {
    m.castShadow = m.name !== 'mud';
    m.receiveShadow = true;
    m.visible = false;
  }

  const made = marks(nodes, parts, { local });
  rub(parts);
  // The clamp is gone: its foot is bent off the plate and the bolt is on its way out.
  broke.stump(
    { nodes, parts },
    { after: 'clamp', parent: 'front', at: [1.45, -1.72, 0.52], turn: broke.facing([0.25, 0, 1]) },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.05, 0.15],
          [0.35, 0.1],
          [0.6, -0.12],
          [0.62, -0.5],
        ],
        0.42,
        0.1,
        { tear: 0.12 },
      );
      broke.loose(b, at(0.02, 0.05, 0.42, 0.4, 0, 0.2), 0.12);
      take('steel', 'bent clamp foot');
    },
  );
  return {
    nodes,
    parts,
    face,
    ribbon,
    cart,
    marks: made,
    mounts: [{ node: 'clamp', at: [0, 0, 0.1], r: 0.45 }],
    core: { node: 'front', at: local('front', [0, 3.7, 2.25]), r: 1.2 },
    sockets: [
      { fx: 'stars', node: 'front', live: 'dizzy', o: { at: [0, 2.5, -0.9], r: 1.5, size: 0.36 } },
      { fx: 'steam', node: 'front', live: 'sigh', o: { at: [0, -1.0, 1.1], dir: [0, 0.35, 1], r: 0.18 } },
    ],
  };
}
