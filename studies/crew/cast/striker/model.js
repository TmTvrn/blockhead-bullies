// Striker: a tall plain block with a square bucket of a bell for a hat, one mallet arm and one giant foot under it. 7.9
// units tall, soles on y = 0, facing +z.
// Joints: all > body (leans at the hips) > plate, key, sleeve (steel, second stage of the mast), mast (slides) > bell
// (swings at its top); puck (the clapper: runs up inside him
//   and along the mast), upper > fore > mallet (comes off at the wrist), pin (the wedge that holds it). all > bootL
//     (the giant one) > pad, bootR, legs;
//   wave0..3 (rings of sound), pal (for "Helps").
// One way for the force: mallet, pad, puck, bell. The bell fits over his whole head when the mast goes down.
import * as T from 'three';
import { at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { sponge } from '../../kit/stuff.js';
import { Board, boots } from '../../kit/acting/boots.js';
import { marks } from './marks.js';
const { cos, sin, PI, abs } = Math;
export const STAND = 1.38;
const TALL = 3.45;
export const PLATE = [0, 2.2, 1.26],
  HIP = [0.8, 0.02, 0],
  ANKLE = 0.78,
  ROD = 1.15,
  FEET = 0.9,
  MAST = 6.0,
  SLEEVE = 3.8,
  DROP = 2.52;
const LIP = -1.85;
export const SHOULDER = [2.55, 1.12, -0.3],
  BONE = 1.58,
  HEAD = 1.0;
const HALF = 1.1;
export const PAD = [1.72, 0.72, 1.3];

export const BIG = [
  [-0.45, -0.7],
  [2.5, -0.7],
  [2.5, 1.75],
  [2.15, 2.15],
  [-0.1, 2.15],
  [-0.45, 1.75],
];
const WORN = { block: 0.98, bell: 0.96, arm: 0.96, boot: 0.96, 'face plate': 0.94, mallet: 0.56, yoke: 0.9 };
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(WORN),
    node = (name, parent, p) => nodes.push({ name, parent, at: p, shade: name }),
    take = (n, kind, name, o) => parts.push(b.take(n, kind, name, o));
  node('all', undefined, [0, 0, 0]);
  node('body', 'all', [0, STAND, 0]);
  const oct = (y, w, d, c = 0.2) =>
    [
      [-w, -d + c],
      [-w + c, -d],
      [w - c, -d],
      [w, -d + c],
      [w, d - c],
      [w - c, d],
      [-w + c, d],
      [-w, d - c],
    ].map(([x, z]) => [x, y, z]);
  // ---- the block
  b.block([...oct(0.12, 1.45, 1.15), ...oct(3.15, 1.45, 1.15), ...oct(TALL, 1.2, 0.95)], { bevel: 0.06, band: 0.09 });
  take('body', 'red', 'block');
  b.block([...oct(-0.12, 1.2, 0.94), ...oct(0.13, 1.3, 1.03)], { bevel: 0.05, band: 0.08 });
  b.box(0, TALL + 0.03, 0, 1.0, 0.16, 1.0, { bevel: 0.04 });
  b.turned(
    [
      [0, 0],
      [0.55, 0, 1],
      [0.57, 0.05, 1],
      [0.54, 0.22, 1],
      [0.48, 0.26, 1],
      [0.48, 0.64, 1],
      [0, 0.64],
    ],
    30,
    { at: at(1.43, SHOULDER[1], SHOULDER[2], 0, 0, -PI / 2) },
  );
  take('body', 'blue', 'yoke');
  b.plate(
    [
      [-1.15, -1.15],
      [1.15, -1.15],
      [1.15, 1.13],
      [-1.15, 1.13],
    ],
    1.11,
    1.18,
    { at: at(0, PLATE[1], 0), bevel: 0.02 },
  );
  for (const s of [-1, 1])
    b.turned(
      [
        [0.2, 0],
        [0.34, -0.03, 1],
        [0.35, -0.12, 1],
        [0.2, -0.14],
      ],
      16,
      { at: at(s * HIP[0], -0.1, 0) },
    );
  take('body', 'black', 'gasket');
  node('plate', 'body', PLATE);
  b.plate(
    [
      [-0.97, -1.12],
      [0.97, -1.12],
      [1.12, -0.97],
      [1.12, 0.97],
      [0.97, 1.12],
      [-0.97, 1.12],
      [-1.12, 0.97],
      [-1.12, -0.97],
    ],
    -0.13,
    0,
    { bevel: 0.045, band: 0.07 },
  );
  take('plate', 'yellow', 'face plate');
  [
    [-0.94, 0.94],
    [0.94, 0.94],
    [-0.94, -0.94],
    [0.94, -0.94],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, 0], r: 0.08, spin: 0.3 + i * 1.3 })));
  const face = makeFace('bomb', { node: 'plate', size: 2.22, x: 0, y: 0, z: 0 });
  parts.push(...face.parts);
  const k = key('bomb', { parent: 'body', at: [0, 1.5, -1.15], out: [0, 0, -1], size: 1.25, n: 18 });
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- mast, puck, bell
  node('sleeve', 'body', [0, SLEEVE, 0]);
  b.box(0, -1.25, 0, 0.62, 2.5, 0.62, { bevel: 0.05 });
  take('sleeve', 'steel', 'sleeve');
  node('mast', 'body', [0, MAST, 0]);
  b.box(0, -1.35, 0, 0.44, 2.7, 0.44, { bevel: 0.04 });
  take('mast', 'chrome', 'mast');
  node('puck', 'body', [0, 0.4, 0]);
  for (const s of [-1, 1]) {
    b.box(s * 0.53, 0, 0, 0.32, 0.36, 1.38, { bevel: 0.05 });
    b.box(0, 0, s * 0.53, 0.74, 0.36, 0.32, { bevel: 0.05 });
  }
  take('puck', 'steel', 'puck');
  node('bell', 'mast', [0, 0, 0]);
  // Four walls, mitered; [y, outer half width] from tier to tier.
  const wall = (y0, a0, y1, a1, t = 0.14, o = {}) => {
    for (let i = 0; i < 4; i++) {
      const p = [
        [y0, a0],
        [y1, a1],
      ].flatMap(([y, a]) => [
        [-a, y, a],
        [a, y, a],
        [a - t, y, a - t],
        [-a + t, y, a - t],
      ]);
      b.block(p, { at: at(0, 0, 0, 0, (i * PI) / 2, 0), bevel: 0.03, band: 0.07, ...o });
    }
  };
  wall(-1.59, 1.66, -0.4, 1.64);
  wall(-0.41, 1.64, 0.02, 1.2, 0.16);
  b.block([...oct(-0.04, 1.2, 1.2, 0.05), ...oct(0.13, 1.15, 1.15, 0.05)], { bevel: 0.05 });
  take('bell', 'red', 'bell');
  wall(LIP, 1.8, -1.57, 1.68, 0.2, { bevel: 0.05 });
  take('bell', 'steel', 'lip');
  b.hose(
    [
      [-0.42, 0.1, 0],
      [-0.42, 0.3, 0],
      [-0.3, 0.48, 0],
      [0, 0.55, 0],
      [0.3, 0.48, 0],
      [0.42, 0.3, 0],
      [0.42, 0.1, 0],
    ],
    0.13,
    12,
    { steps: 18 },
  );
  take('bell', 'blue', 'handle');
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    for (const s of [-1, 1])
      parts.push(
        ...rivet('bell', {
          at: [1.67 * sin(a) + s * 1.3 * cos(a), -1.31, 1.67 * cos(a) - s * 1.3 * sin(a)],
          out: [sin(a), 0, cos(a)],
          r: 0.075,
          n: 10,
          gap: false,
        }),
      );
  }

  // ---- the arm: two blue pieces, brass pins; the mallet
  const bone = (n, name) => {
    b.box(0, -BONE / 2, 0, 0.6, BONE - 0.5, 0.56, { bevel: 0.07, band: 0.09 });
    for (const y of [0, -BONE])
      b.turned(
        [
          [0, -0.34],
          [0.4, -0.34, 1],
          [0.42, -0.29, 1],
          [0.42, 0.29, 1],
          [0.4, 0.34, 1],
          [0, 0.34],
        ],
        24,
        { at: at(0, y, 0, 0, 0, PI / 2) },
      );
    take(n, 'blue', name);
  };
  node('upper', 'body', SHOULDER);
  bone('upper', 'arm');
  node('fore', 'upper', [0, -BONE, 0]);
  b.box(0, -BONE / 2, 0, 0.5, BONE - 0.4, 0.5, { bevel: 0.06, band: 0.09 });
  b.turned(
    [
      [0, -0.3],
      [0.34, -0.3, 1],
      [0.34, 0.3, 1],
      [0, 0.3],
    ],
    22,
    { at: at(0, -BONE, 0, 0, 0, PI / 2) },
  );
  take('fore', 'blue', 'arm');
  for (const [n, y] of [
    ['upper', 0],
    ['upper', -BONE],
  ]) {
    b.turned(
      [
        [0, 0],
        [0.24, 0, 1],
        [0.24, 0.08, 1],
        [0.18, 0.12, 1],
        [0, 0.12],
      ],
      18,
      { at: at(0.33, y, 0, 0, 0, -PI / 2) },
    );
    take(n, 'brass', 'joint', {
      axis: [
        [0, y, 0],
        [1, 0, 0],
      ],
    });
    parts.push(...screw(n, { at: [0.45, y, 0], out: [1, 0, 0], r: 0.11, n: 14, spin: y + 0.5 }));
  }
  node('mallet', 'fore', [0, -BONE, 0]);
  for (const s of [-1, 1]) b.box(s * 0.42, 0, 0.12, 0.2, 0.74, 0.86, { bevel: 0.05 });
  take('mallet', 'steel', 'socket');
  b.turned(
    [
      [0, -0.82],
      [0.7, -0.82, 1],
      [0.74, -0.78, 1],
      [0.76, 0.78, 1],
      [0.7, 0.82, 1],
      [0, 0.82],
    ],
    32,
    { at: at(0, 0, HEAD + 0.12, 0, 0, 0) },
  );
  take('mallet', 'red', 'mallet');
  for (const s of [-1, 1])
    b.turned(
      [
        [0, -HALF],
        [0.72, -HALF, 1],
        [0.82, -HALF + 0.08, 1],
        [0.84, -0.8, 1],
        [0.78, -0.74, 1],
        [0, -0.74],
      ],
      32,
      { at: at(0, 0, HEAD + 0.12, s > 0 ? 0 : PI, 0, 0) },
    );
  take('mallet', 'steel', 'striking face', {
    axis: [
      [0, 0, HEAD + 0.12],
      [0, 1, 0],
    ],
  });
  node('pin', 'fore', [0, -BONE, 0]);
  b.block(
    [
      [-0.6, -0.13, -0.13],
      [-0.6, 0.13, -0.13],
      [-0.6, 0.13, 0.13],
      [-0.6, -0.13, 0.13],
      [0.72, -0.2, -0.2],
      [0.72, 0.2, -0.2],
      [0.72, 0.2, 0.2],
      [0.72, -0.2, 0.2],
    ],
    { bevel: 0.03 },
  );
  b.box(0.78, 0, 0, 0.2, 0.56, 0.56, { bevel: 0.05 });
  take('pin', 'brass', 'pin');
  parts.push(...screw('pin', { at: [0.88, 0, 0], out: [1, 0, 0], r: 0.13, n: 14, spin: 0.9 }));

  // ---- the feet: a plain one and a giant one with the strike pad
  {
    const N = [],
      Pt = [];
    boots({ nodes: N, parts: Pt, board: b, hip: HIP, ankle: ANKLE, rod: ROD, size: FEET });
    nodes.push(...N);
    parts.push(...Pt.filter((p) => p.node !== 'bootL'));
  }
  const slab = (y, d) => BIG.map(([x, z]) => [x + (x > 0.9 ? -d : d), y, z + (z > 0.6 ? -d : d)]);
  b.plate(
    BIG.map(([x, z]) => [x, -z]),
    0,
    0.1,
    { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.02 },
  );
  take('bootL', 'black', 'sole');
  b.block([...slab(0.09, -0.02), ...slab(0.42, 0.0), ...slab(0.62, 0.14)], { bevel: 0.06, band: 0.09 });
  b.block(
    [
      [-0.42, 0.55, -0.55],
      [0.42, 0.55, -0.55],
      [0.42, 0.55, 0.5],
      [-0.42, 0.55, 0.5],
      [-0.36, 0.8, -0.42],
      [0.36, 0.8, -0.42],
      [0.36, 0.8, 0.36],
      [-0.36, 0.8, 0.36],
    ],
    { bevel: 0.05, band: 0.08 },
  );
  take('bootL', 'blue', 'boot');
  b.turned(
    [
      [0.26, 0.78],
      [0.26, 0.83, 1],
      [0.22, 0.86, 1],
      [0.15, 0.86],
    ],
    18,
  );
  b.turned(
    [
      [0.5, 0.6],
      [0.78, 0.6, 1],
      [0.78, 0.66, 1],
      [0.7, 0.68, 1],
      [0.5, 0.68],
    ],
    30,
    { at: at(PAD[0], 0, PAD[2]) },
  );
  take('bootL', 'black', 'cuff');
  node('pad', 'bootL', PAD);
  b.turned(
    [
      [0, -0.2],
      [0.62, -0.2, 1],
      [0.64, -0.04, 1],
      [0.58, 0, 1],
      [0, 0.02],
    ],
    32,
  );
  take('pad', 'steel', 'pad', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  for (const [x, z] of [
    [-0.12, 1.75],
    [2.2, -0.4],
    [0.75, -0.45],
  ])
    parts.push(...screw('bootL', { at: [x, 0.6, z], out: [0, 1, 0], r: 0.085, n: 12, spin: x }));

  const waves = [0, 1, 2, 3].map((i) => {
    node('wave' + i, 'all', [0, 0, 0]);
    const mesh = new T.Mesh(
      new T.TorusGeometry(1, 0.035, 6, 56),
      new T.MeshBasicMaterial({ color: '#fff2c4', transparent: true, opacity: 0, depthWrite: false }),
    );
    mesh.visible = false;
    mesh.frustumCulled = false;
    parts.push({ node: 'wave' + i, mesh, name: 'wave' });
    return mesh;
  });
  node('pal', 'all', [0, 0, 5]);
  const g = new T.BoxGeometry(2, 2, 2, 6, 6, 6),
    Q = g.attributes.position,
    v = new T.Vector3();
  for (let j = 0; j < Q.count; j++) {
    v.fromBufferAttribute(Q, j);
    v.multiplyScalar(1 / (abs(v.x) ** 5 + abs(v.y) ** 5 + abs(v.z) ** 5) ** 0.2);
    Q.setXYZ(j, v.x * 0.52, (v.y + 1) * 0.48, v.z * 0.48);
  }
  g.computeVertexNormals();
  const pal = sponge(g, { color: '#f7c23a' });
  pal.visible = false;
  parts.push({ node: 'pal', mesh: pal, name: 'pal' });
  // goes out instead of flying when he bursts, see kit/burst.js
  for (const p of parts) if (['wave'].includes(p.name)) p.mesh.userData.stays = true;
  return {
    nodes,
    parts,
    face,
    waves,
    pal,
    marks: marks(nodes, parts),
    mounts: [{ node: 'pin', at: [0.78, 0, 0], r: 0.55 }],
    core: { node: 'plate', at: [0, 0, 0], r: 1.2 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 3.7, 0], r: 2.0, size: 0.34 } }],
  };
}
