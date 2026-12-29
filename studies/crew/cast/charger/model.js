// Charger: a noble game piece that stamps. One proud block of a head on one fat telescoping column on one round, dented foot, and a
// stepped crest of five plates that he combs, droops and spreads like a parachute.
// Joints: all (where he stands, which way the foot looks) > foot, post (tilts at the ankle) > mast (slides), body (head-body) > crest0..4 (x).
//   lug0 (his right, -x) and lug1 sit on the brass bayonet collar of the foot.
// How to disarm him: hit both latch lugs (`mounts`) and the column jumps off its foot.
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { sponge } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
import * as T from 'three';
const { PI } = Math,
  both = [-1, 1];
// Foot radius; ankle height; where the head-body sits on the post = SEAT + length of the column; the mast's own length; plates [hinge z, half width, length, rest angle].
export const FOOT = 1.6,
  ANKLE = 1.0,
  SEAT = 0.15,
  REST = 1.7,
  MAST = 2.4,
  STUMP = 0.3;
export const PLATES = [
  [1.0, 0.72, 1.3, -0.06],
  [0.56, 0.95, 1.62, -0.26],
  [0.12, 1.12, 1.38, -0.43],
  [-0.32, 1.25, 1.08, -0.62],
  [-0.76, 1.36, 0.8, -0.84],
];
const HIGH = 2.7,
  cut = (w, h, k) => [
    [-w + k, -h],
    [w - k, -h],
    [w, -h + k],
    [w, h - k],
    [w - k, h],
    [-w + k, h],
    [-w, h - k],
    [-w, -h + k],
  ];

export function makeModel() {
  const nodes = [
      { name: 'all', at: [0, 0, 0] },
      { name: 'foot', parent: 'all', at: [0, 0, 0] },
      { name: 'post', parent: 'all', at: [0, ANKLE, 0] },
      { name: 'mast', parent: 'post', at: [0, -0.6, 0], shade: 'mast' },
      { name: 'body', parent: 'post', at: [0, SEAT + REST, 0], turn: [0.1, 0, 0] },
    ],
    parts = [],
    b = new Board(),
    take = (...a) => parts.push(b.take(...a));
  foot(b, nodes, parts, take);
  column(b, take);
  body(b, nodes, parts, take);
  PLATES.forEach((p, i) => plate(b, nodes, take, p, i));
  const face = makeFace('walker', { node: 'body', size: 2.02, y: 1.3, z: 1.27 });
  parts.push(...face.parts);
  const scars = marks(nodes, parts);
  rub(parts);
  const { yard, guests } = helpers(nodes, parts);
  return {
    nodes,
    parts,
    face,
    yard,
    guests,
    marks: scars,
    core: { node: 'body', at: [0, 1.3, 1.27], r: 1.05 },
    mounts: both.map((s, i) => ({ node: 'lug' + i, at: [s * 0.22, 0, 0], r: 0.45 })),
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 4.3, 0], r: 1.5, size: 0.4 } }],
  };
}

function foot(b, nodes, parts, take) {
  b.turned(
    [
      [0, 0],
      [1.5, 0],
      [1.56, 0.03, 1],
      [1.56, 0.12, 1],
      [1.5, 0.14],
    ],
    32,
  );
  b.turned(
    [
      [0.86, 0.95],
      [0.62, 0.95, 1],
      [0.62, 0.6, 1],
      [0, 0.6],
    ],
    24,
  );
  take('foot', 'black', 'sole');
  b.turned(
    [
      [1.4, 0.1],
      [FOOT, 0.13, 1],
      [FOOT, 0.42, 1],
      [1.5, 0.53, 1],
      [1.1, 0.53],
    ],
    32,
  );
  b.box(0, 0.29, FOOT + 0.02, 0.5, 0.3, 0.2, { bevel: 0.05 });
  take('foot', 'steel', 'rim', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  b.turned(
    [
      [1.34, 0.5],
      [1.34, 0.86, 1],
      [1.24, 0.96, 1],
      [0.6, 0.96],
    ],
    32,
  );
  take('foot', 'red', 'step');
  b.turned(
    [
      [1.04, 0.9],
      [1.04, 1.16, 1],
      [0.98, 1.22, 1],
      [0.83, 1.22, 1],
      [0.83, 0.9],
    ],
    28,
  );
  take('foot', 'brass', 'collar', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2;
    parts.push(
      ...bolt('foot', { at: [1.19 * Math.sin(a), 0.95, 1.19 * Math.cos(a)], out: [0, 1, 0], r: 0.1, gap: false }),
    );
  }
  both.forEach((s, i) => {
    nodes.push({ name: 'lug' + i, parent: 'foot', at: [s * 1.02, 1.08, 0], shade: 'foot' });
    b.box(s * 0.12, 0, 0, 0.42, 0.34, 0.62, { bevel: 0.05 });
    b.turned(
      [
        [0.21, 0],
        [0.21, 0.3, 1],
        [0.15, 0.36, 1],
        [0, 0.36],
      ],
      6,
      { at: at(s * 0.2, 0, 0, 0, 0, (-s * PI) / 2) },
    );
    take('lug' + i, 'brass', 'latch lug', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
  });
}

// Two smooth sleeves with the mast between them; the upper one hangs under the head.
function column(b, take) {
  b.turned(
    [
      [0, -STUMP],
      [0.7, -STUMP],
      [0.78, -0.22, 1],
      [0.78, 0.82, 1],
      [0.86, 0.87, 1],
      [0.86, 1.03, 1],
      [0.79, 1.08, 1],
      [0.62, 1.08],
    ],
    26,
  );
  take('post', 'blue', 'sleeve');
  b.turned(
    [
      [0, 0],
      [0.65, 0],
      [0.65, MAST],
      [0, MAST],
    ],
    24,
  );
  take('mast', 'blue', 'mast');
}

function body(b, nodes, parts, take) {
  const Y = [
      [0, 1.06, 0.92, 0.22],
      [0.5, 1.35, 1.1, 0.26],
      [HIGH - 0.18, 1.35, 1.1, 0.26],
      [HIGH, 1.2, 0.95, 0.24],
    ],
    ring = ([y, w, d, c]) =>
      [
        [w, d - c],
        [w - c, d],
        [-w + c, d],
        [-w, d - c],
        [-w, -d + c],
        [-w + c, -d],
        [w - c, -d],
        [w, -d + c],
      ].map(([x, z]) => [x, y, z]);
  b.block(Y.flatMap(ring), { bevel: 0.065 });
  take('body', 'red', 'head');
  b.turned(
    [
      [0.62, -0.2],
      [0.88, -0.2, 1],
      [0.93, -0.14, 1],
      [0.93, 0.04],
    ],
    26,
  );
  b.box(0, HIGH + 0.02, 0.12, 0.62, 0.16, 2.0, { bevel: 0.04 });
  take('body', 'black', 'neck ring and rail');
  b.plate(
    cut(1.12, 1.08, 0.16).map(([x, y]) => [x, y + 1.3]),
    1.04,
    1.27,
    { bevel: 0.05, band: 0.05 },
  );
  take('body', 'yellow', 'face plate');
  [
    [-0.98, 0.38],
    [0.98, 0.38],
    [-0.98, 2.22],
    [0.98, 2.22],
  ].forEach(([x, y], i) => parts.push(...screw('body', { at: [x, y, 1.27], r: 0.1, spin: i * 1.1 + 0.3, n: 12 })));
  const k = key('walker', { parent: 'body', at: [0, 1.35, -1.1], out: [0, 0, -1], size: 1.5 });
  nodes.push(k.node);
  parts.push(...k.parts);
}

function plate(b, nodes, take, [z, w, l, rest], i) {
  const n = 'crest' + i;
  nodes.push({ name: n, parent: 'body', at: [0, HIGH + 0.16, z], turn: [rest, 0, 0], shade: n });
  b.plate(
    [
      [-w * 0.72, 0.02],
      [w * 0.72, 0.02],
      [w, 0.3],
      [w, l - 0.26],
      [w - 0.26, l],
      [-w + 0.26, l],
      [-w, l - 0.26],
      [-w, 0.3],
    ],
    -0.13,
    0.13,
    { bevel: 0.055, band: 0.05 },
  );
  b.turned(
    [
      [0, -0.46],
      [0.16, -0.46, 1],
      [0.16, 0.46, 1],
      [0, 0.46],
    ],
    14,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  take(n, 'blue', 'crest plate');
}

// For "Helps" only: a puddle, four plates to stand on, two little sponges. Hidden otherwise.
function helpers(nodes, parts) {
  const { sin, cos, abs } = Math,
    Y = 3.3,
    mat = (color, o) => new T.MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.5, ...o }),
    put = (node, mesh, name) => {
      mesh.visible = false;
      mesh.receiveShadow = true;
      parts.push({ node, mesh, name });
      return mesh;
    };
  nodes.push({ name: 'yard', at: [0, 0, 0] });
  const g = new T.CylinderGeometry(1, 1.03, 0.04, 56),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      r = 3.75 + 0.28 * sin(a * 3 + 1) + 0.16 * sin(a * 7);
    p.setXYZ(i, x * r + Y / 2, p.getY(i) + 0.02, z * r + Y / 2);
  }
  g.computeVertexNormals();
  const slime = put('yard', new T.Mesh(g, mat('#55cf1d', { roughness: 0.16, emissive: '#174d00' })), 'slime'),
    plates = put('yard', new T.InstancedMesh(new T.CylinderGeometry(1.6, 1.68, 0.09, 8), mat('#1f46b4'), 4), 'plates');
  [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 0],
  ].forEach(([x, z], i) =>
    plates.setMatrixAt(i, new T.Matrix4().makeRotationY(PI / 8).setPosition(x * Y, 0.025, z * Y)),
  );
  const small = new T.BoxGeometry(2, 2, 2, 5, 5, 5),
    Q = small.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < Q.count; i++) {
    v.fromBufferAttribute(Q, i);
    v.multiplyScalar(1 / (abs(v.x) ** 5 + abs(v.y) ** 5 + abs(v.z) ** 5) ** 0.2);
    Q.setXYZ(i, v.x * 0.5, v.y * 0.42 + 0.42, v.z * 0.45);
  }
  small.computeVertexNormals();
  const black = new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
    guests = [0, 1].map((k) => {
      nodes.push({ name: 'little' + k, at: [0, 0, 0] });
      const m = sponge(small, { color: k ? '#f0a02c' : '#f7c23a' }),
        e = new T.InstancedMesh(new T.SphereGeometry(0.085, 10, 8), black, 2);
      both.forEach((s, i) => e.setMatrixAt(i, new T.Matrix4().setPosition(s * 0.17, 0.56, 0.43)));
      m.add(e);
      return put('little' + k, m, 'guest');
    });
  return { yard: [slime, plates], guests };
}
