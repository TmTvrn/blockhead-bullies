// Digger: one fat arrow that points at the floor. A red wedge, a pump on each side, one big steel chisel, two bent legs
// beside it. He cannot stop shaking; only his face can.
//
// Joints: all > stand > body > front (the face plate hangs on springs and keeps still), chisel (slides on y), lever,
// armL/R (swings round y) > pumpL/R (tips) > rodL/R (stroke). stand > thigh, shin, footL/R.
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { clock, sponge } from '../../kit/stuff.js';
import { V, boot } from '../../kit/acting/pieces.js';
import { marks } from './marks.js';
import { loose, facing, strap, stump } from '../../kit/broken.js';
const { PI, cos, sin } = Math;
export const WAIST = 3.0,
  TIP = -2.88;
const ARM = [1.36, 1.72, 0.92],
  REACH = 0.74;
export const HIP = [0.8, 0.32, -0.15],
  THIGH = 1.4,
  SHIN = 1.52,
  ANKLE = 0.66,
  FEET = [1.85, -0.1],
  SLABS = 22,
  NUTS = 8,
  TREE = [-3.3, -0.9];
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    node = (name, parent, p = [0, 0, 0], shade = name) => nodes.push({ name, parent, at: p, shade }),
    add = (n, kind, label, o = {}) => {
      const p = b.take(n, kind, label, o);
      parts.push(p);
      return p;
    };
  node('all');
  node('stand', 'all');
  node('body', 'stand', [0, WAIST, 0]);
  node('front', 'body', [0, 1.95, 1.0], 'body');
  node('chisel', 'body');
  node('lever', 'body', [-0.86, -0.28, 0.1]);
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('arm' + n, 'body', [s * ARM[0], ARM[1], ARM[2]]);
    node('pump' + n, 'arm' + n, [s * REACH, 0, 0]);
    node('rod' + n, 'pump' + n);
    node('thigh' + n, 'stand', [s * HIP[0], 2.8, 0]);
    node('shin' + n, 'stand', [s * 1.4, 2, 0.5]);
    node('foot' + n, 'stand', [s * FEET[0], 0, FEET[1]]);
  }
  node('slab', 'all', [0, 0.2, 0]);
  node('tree', 'all', [TREE[0], 0, TREE[1]]);
  node('chum0', 'all', [-1, 0.45, 2]);
  node('chum1', 'all', [1, 0.45, 2]);

  // ---- the wedge
  const ring = (x, z, y) => [
    [-x, y, -z],
    [x, y, -z],
    [-x, y, z],
    [x, y, z],
  ];
  b.block([...ring(0.86, 1.0, 0.05), ...ring(1.62, 1.0, 3.02)], { bevel: 0.085, band: 0.11 });
  add('body', 'red', 'wedge');
  b.box(0, 3.1, 0, 2.7, 0.2, 1.6, { bevel: 0.04 });
  add('body', 'black', 'gasket');
  b.block([...ring(1.3, 0.76, 3.18), ...ring(1.16, 0.62, 3.42)], { bevel: 0.06, band: 0.09 });
  add('body', 'red', 'cap');
  for (const s of [-1, 1])
    for (const [y, x] of [
      [0.45, 0.72],
      [2.6, 1.26],
    ]) {
      parts.push(...rivet('body', { at: [s * x, y, -1], out: [0, 0, -1], r: 0.09, n: 9, gap: false }));
      if (y < 1)
        parts.push(...rivet('body', { at: [s * (x - 0.08), y, 1], out: [0, 0, 1], r: 0.09, n: 9, gap: false }));
    }
  {
    const k = key('bomb', { parent: 'body', at: [0, 1.75, -1], out: [0, 0, -1], size: 1.5, n: 16 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }
  const f = 1.13,
    c = 0.18,
    g = 1.06;
  b.plate(
    [
      [-0.94, -g],
      [0.94, -g],
      [f, -0.62],
      [f, g - c],
      [f - c, g],
      [-f + c, g],
      [-f, g - c],
      [-f, -0.62],
    ],
    0.03,
    0.25,
    { bevel: 0.05, band: 0.08 },
  );
  add('front', 'yellow', 'face plate');
  [
    [-0.95, 0.87],
    [0.95, 0.87],
    [-0.86, -0.88],
    [0.86, -0.88],
  ].forEach(([x, y], i) => parts.push(...screw('front', { at: [x, y, 0.25], r: 0.085, spin: 0.2 + i * 1.7, n: 14 })));
  const face = makeFace('walker', { node: 'front', size: 2.22, y: 0.03, z: 0.25 });
  parts.push(...face.parts);

  // ---- waist: a black socket, a brass quick-release collar with one lever on his right side, and the chisel in it
  b.box(0, 0, 0, 1.36, 0.2, 1.36, { bevel: 0.04 });
  add('body', 'black', 'socket');
  b.block([...ring(0.8, 0.8, -0.52), ...ring(0.8, 0.8, -0.08)], { bevel: 0.08, band: 0.06 });
  add('body', 'brass', 'collar');
  b.turned(
    [
      [0, -0.16],
      [0.2, -0.16, 1],
      [0.2, 0.16, 1],
      [0, 0.16],
    ],
    14,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  b.box(-0.1, 0.28, 0, 0.17, 0.66, 0.26, { bevel: 0.05 });
  add('lever', 'brass', 'lever');
  b.block([...ring(0.4, 0.4, 0.5), ...ring(0.4, 0.4, -0.9)], { bevel: 0.05 });
  b.block([...ring(0.6, 0.6, -0.62), ...ring(0.6, 0.6, -1.45), ...ring(0.1, 0.1, TIP)], { bevel: 0.06, band: 0.12 });
  add('chisel', 'steel', 'chisel', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });

  // ---- pumps: blue cylinder on a brass arm, steel rod, plain red cap
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    b.turned(
      [
        [0, -0.3],
        [0.22, -0.2],
        [0.3, 0],
        [0.22, 0.2],
        [0, 0.3],
      ],
      14,
    );
    b.box(s * REACH * 0.45, 0, 0, REACH * 0.7, 0.34, 0.34, { bevel: 0.05 });
    add('arm' + n, 'brass', 'arm');
    b.turned(
      [
        [0, -0.72],
        [0.36, -0.72, 1],
        [0.475, -0.6, 1],
        [0.475, -0.36, 1],
        [0.44, -0.33, 1],
        [0.44, 0.9, 1],
        [0.475, 0.93, 1],
        [0.475, 1.18, 1],
        [0.4, 1.24, 1],
        [0, 1.24],
      ],
      12,
      { wear: 0.75 },
    );
    add('pump' + n, 'blue', 'pump');
    b.turned(
      [
        [0, 1.2],
        [0.3, 1.2],
        [0.3, 1.29, 1],
        [0, 1.29],
      ],
      14,
    );
    add('pump' + n, 'black', 'gland');
    b.turned(
      [
        [0, 0.3],
        [0.2, 0.3],
        [0.2, 1.45, 1],
        [0, 1.45],
      ],
      14,
    );
    add('rod' + n, 'steel', 'rod');
    b.turned(
      [
        [0, 1.32],
        [0.44, 1.32, 1],
        [0.5, 1.38, 1],
        [0.5, 1.56, 1],
        [0.4, 1.68, 1],
        [0, 1.68],
      ],
      8,
      { wear: 0.8 },
    );
    add('rod' + n, 'red', 'cap');
    // legs, drawn hanging from their joint
    const slab = (w0, w1, l) =>
        b.block(
          [
            [-w0, -0.02, -w0],
            [w0, -0.02, -w0],
            [-w0, -0.02, w0],
            [w0, -0.02, w0],
            [-w1, -l + 0.06, -w1],
            [w1, -l + 0.06, -w1],
            [-w1, -l + 0.06, w1],
            [w1, -l + 0.06, w1],
          ],
          { bevel: 0.06, band: 0.08, wear: 0.7 },
        ),
      roll = (y, w, r) =>
        b.turned(
          [
            [0, -w],
            [r, -w, 1],
            [r, w, 1],
            [0, w],
          ],
          14,
          { at: at(0, y, 0, 0, 0, PI / 2) },
        );
    slab(0.34, 0.33, THIGH);
    add('thigh' + n, 'blue', 'thigh');
    slab(0.33, 0.36, SHIN);
    add('shin' + n, 'blue', 'shin');
    roll(0, 0.42, 0.3);
    add('shin' + n, 'brass', 'knee');
    boot(b, parts, 'foot' + n, new T.Matrix4(), 0.5, 0.72, -0.58, 0.95);
  }

  // ---- not his: the floor he goes through, the plate that sticks to him, and an orchard for later
  const own = (n, mesh, name) => {
      mesh.name = name;
      parts.push({ node: n, mesh, name });
      return mesh;
    },
    stone = new T.MeshStandardMaterial({ color: '#8f8b84', roughness: 0.9 }),
    many = (geo, mat, n, name) => {
      const m = own('all', new T.InstancedMesh(geo, mat, n), name);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      m.visible = false;
      return m;
    };
  const block = (draw) => {
    const q = new Board();
    draw(q);
    const g = q.take('all', 'red', 'x').geometry,
      o = new T.BufferGeometry();
    o.setIndex(g.index);
    for (const a of ['position', 'normal']) o.setAttribute(a, g.attributes[a]);
    return o;
  };
  const slabs = many(
    block((q) => q.box(0, 0, 0, 1.15, 0.26, 0.95, { bevel: 0.05 })),
    stone,
    SLABS,
    'slabs',
  );
  const plate = own(
    'slab',
    new T.Mesh(
      block((q) => {
        q.plate(
          [
            [-1.6, -1.6],
            [0.5, -1.6],
            [0.8, -1.3],
            [1.6, -1.45],
            [1.6, 0.9],
            [1.25, 1.6],
            [-0.4, 1.6],
            [-0.75, 1.35],
            [-1.6, 1.6],
          ],
          -0.18,
          0.18,
          { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.05, band: 0.03 },
          [
            [
              [-0.42, -0.42],
              [0.42, -0.42],
              [0.42, 0.42],
              [-0.42, 0.42],
            ],
          ],
        );
      }),
      stone,
    ),
    'floor plate',
  );
  plate.castShadow = plate.receiveShadow = true;
  // Below the floor nothing is seen of him, wherever he is shown: a block of floor that only writes depth.
  const lid = own(
    'all',
    new T.Mesh(new T.BoxGeometry(15, 9, 15).translate(0, -4.512, 0), new T.MeshBasicMaterial({ colorWrite: false })),
    'lid',
  );
  lid.renderOrder = -50;
  lid.visible = false;
  lid.castShadow = false;
  const wood = own(
      'tree',
      new T.Mesh(
        block((q) => {
          q.block([...ring(0.42, 0.42, 0), ...ring(0.3, 0.3, 5.6)], { bevel: 0.08 });
          q.block([...ring(0.75, 0.75, 0), ...ring(0.42, 0.42, 0.5)], { bevel: 0.08 });
        }),
        new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.85 }),
      ),
      'trunk',
    ),
    leaf = own(
      'tree',
      new T.Mesh(
        block((q) => {
          for (const [x, y, z, r] of [
            [0, 6.7, 0, 1.75],
            [1.15, 5.9, 0.4, 1.1],
            [-1.2, 6.0, 0.25, 1.2],
          ])
            q.block(
              [0, 1, 2].flatMap((k) =>
                Array.from({ length: 6 }, (_, i) => {
                  const a = (i * PI) / 3,
                    w = [0.72, 1, 0.62][k] * r;
                  return [x + w * cos(a), y + (k - 1) * r * 0.72, z + w * sin(a)];
                }),
              ),
              { bevel: 0.12 },
            );
        }),
        new T.MeshStandardMaterial({ color: '#4f9a3a', roughness: 0.8 }),
      ),
      'leaves',
    );
  wood.castShadow = leaf.castShadow = true;
  const nuts = many(
    block((q) =>
      q.turned(
        [
          [0.12, -0.1],
          [0.28, -0.1, 1],
          [0.28, 0.1, 1],
          [0.12, 0.1],
        ],
        6,
      ),
    ),
    new T.MeshStandardMaterial({ color: '#e0a52e', metalness: 0.75, roughness: 0.3 }),
    NUTS,
    'golden nuts',
  );
  const chums = [0, 1].map((i) => {
    const m = own(
        'chum' + i,
        sponge(new T.BoxGeometry(0.8, 0.84, 0.6, 3, 3, 3), { color: i ? '#f0a02c' : '#f2c531' }),
        'chum',
      ),
      e = new T.InstancedMesh(
        new T.SphereGeometry(0.1, 10, 8),
        new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
        2,
      );
    [-1, 1].forEach((s, j) => e.setMatrixAt(j, new T.Matrix4().setPosition(s * 0.17, 0.1, 0.29)));
    m.add(e);
    const q = m.geometry.attributes.position;
    for (let j = 0; j < q.count; j++) {
      const v = V().fromBufferAttribute(q, j),
        r = v.length();
      v.multiplyScalar(0.72 + 0.14 / r);
      q.setXYZ(j, v.x, v.y, v.z);
    }
    m.geometry.computeVertexNormals();
    own(
      'chum' + i,
      new T.Mesh(
        new T.CylinderGeometry(0.62, 0.44, 0.42, 10, 1, true).translate(0, 0.72, 0),
        new T.MeshStandardMaterial({ color: '#b07a3c', roughness: 0.9, side: T.DoubleSide }),
      ),
      'basket',
    );
    return m;
  });
  for (const p of parts) {
    const e = p.geometry?.attributes.edge?.array;
    if (e) for (let i = 0; i < e.length; i++) e[i] *= 0.95;
  } // edges worn like saw, bomb and walker
  for (const p of parts)
    // goes out instead of flying when he bursts, see kit/burst.js
    if (['slabs', 'floor plate', 'lid', 'golden nuts'].includes(p.name)) p.mesh.userData.stays = true;
  // The lever snapped: its bent root, and the screw that held it.
  stump(
    { nodes, parts },
    { after: 'lever', parent: 'body', at: [-0.96, -0.28, 0.1], turn: facing([-1, 0, 0.1], [0, 1, 0]) },
    (b, take) => {
      b.turned(
        [
          [0.12, -0.1],
          [0.27, -0.08, 1],
          [0.27, 0.1, 1],
          [0.12, 0.12],
        ],
        14,
      );
      strap(
        b,
        [
          [0.06, 0],
          [0.24, 0.02],
          [0.36, 0.2],
          [0.28, 0.5],
        ],
        0.28,
        0.12,
        { tear: 0.14 },
      );
      take('brass', 'bent root');
      loose(b, at(0, 0.1, -0.24, -0.5, 0, 0), 0.1);
      take('steel', 'loose screw');
    },
  );
  return {
    nodes,
    parts,
    face,
    slabs,
    lid,
    nuts,
    chums,
    clock,
    marks: marks(nodes, parts),
    core: { node: 'front', at: [0, 0, 0.25], r: 1.15 },
    mounts: [{ node: 'lever', at: [-0.1, 0.1, 0], r: 0.5 }],
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 4.0, 0], r: 1.5, size: 0.34 } }],
  };
}
