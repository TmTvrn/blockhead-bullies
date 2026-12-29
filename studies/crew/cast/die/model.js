// Die: one big red cube on two boots. White pistons are his pips. 4.6 units tall over the studs, soles on y = 0, facing
// +z.
// Joints: all > body (middle of the cube; never rolls) > cube (rolls on the axle in its back) > plate (the face, clicks
// back upright),
//   side0..3 (four lids that come off: top 3, left 5, bottom 4, right 2; 2 and 5, 3 and 4 lie opposite) > pip0..13;
//     ram0..3 (the rods that push the pips).
//   body > fork (blue, two prongs that carry him from below; slides up the rails on his back and folds down flat for
//     rolling), key.
//   all > boots, legs; pal0, pal1 (sponges, for "Helps").
// The back has no pips at all. That is why he has never thrown a six.
import * as T from 'three';
import { at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key, hole } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { sponge } from '../../kit/stuff.js';
import { Board, boots } from '../../kit/acting/boots.js';
import { marks } from './marks.js';
const { cos, sin, PI, abs } = Math;
export const E = 1.7,
  STAND = 2.86,
  ANKLE = 0.7,
  ROD = 0.92,
  FEET = 0.9,
  HIP = 0.82,
  HINGE = -1.98,
  LOW = -1.84,
  HIGH = 1.02,
  REACH = 2.0,
  LID = 1.44,
  DEEP = 1.3;
// Which pips sit where: [side, x along the lid, z]. Side k is turned -90 degrees * k, so that its own y points out.
const D = 0.86,
  Q = 0.74;
export const PIPS = [
  [0, -D, Q],
  [0, 0, 0],
  [0, D, -Q],
  [1, -D, -Q],
  [1, -D, Q],
  [1, 0, 0],
  [1, D, -Q],
  [1, D, Q],
  [2, -D, -Q],
  [2, -D, Q],
  [2, D, -Q],
  [2, D, Q],
  [3, -D, -Q],
  [3, D, Q],
];
export const PR = 0.34,
  CAP = 0.62;
const WORN = { cage: 0.86, lid: 0.8, 'face plate': 0.84, fork: 0.84, yoke: 0.84, boot: 0.8 };
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(WORN),
    node = (name, parent, p, turn) => nodes.push({ name, parent, at: p, shade: name, ...(turn && { turn }) }),
    take = (n, kind, name, o) => parts.push(b.take(n, kind, name, o));
  node('all', undefined, [0, 0, 0]);
  node('body', 'all', [0, STAND, 0]);
  node('cube', 'body', [0, 0, 0]);
  const sq = (w, c = 0.12) => [
    [-w + c, -w],
    [w - c, -w],
    [w, -w + c],
    [w, w - c],
    [w - c, w],
    [-w + c, w],
    [-w, w - c],
    [-w, -w + c],
  ];
  // ---- the cage: a front, a back, four posts; dark works in the middle
  b.plate(sq(E), 1.34, E, { bevel: 0.07, band: 0.1 }, [sq(1.13, 0.05).reverse()]);
  b.plate(sq(E), -E, -1.34, { bevel: 0.07, band: 0.1 });
  for (const x of [-1, 1])
    for (const y of [-1, 1]) b.box(x * 1.575, y * 1.575, 0, 0.21, 0.21, 2.76, { bevel: 0.05, band: 0.08 });
  take('cube', 'red', 'cage');
  b.plate(sq(1.12, 0.3), -1.36, 1.36, { bevel: 0.02 });
  b.plate(sq(1.2, 0.05), 1.3, 1.52, { bevel: 0.01 });
  take('cube', 'black', 'works');
  // ---- the face
  node('plate', 'cube', [0, 0, 1.72]);
  b.plate(sq(1.05, 0.13), -0.14, 0, { bevel: 0.045, band: 0.07 });
  take('plate', 'yellow', 'face plate');
  [
    [-0.88, 0.88],
    [0.88, 0.88],
    [-0.88, -0.88],
    [0.88, -0.88],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, 0], r: 0.085, spin: 0.5 + i * 1.9 })));
  const face = makeFace('saw', { node: 'plate', size: 2.06, x: 0, y: 0, z: 0 });
  parts.push(...face.parts);
  // ---- four lids, each with its pips and its latch
  const white = new T.MeshPhysicalMaterial({
    color: '#efe4cd',
    roughness: 0.32,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  const flat = at(0, 0, 0, -PI / 2, 0, 0),
    outline = [
      [-LID + 0.08, -DEEP],
      [LID - 0.08, -DEEP],
      [LID, -DEEP + 0.08],
      [LID, DEEP - 0.08],
      [LID - 0.08, DEEP],
      [-LID + 0.08, DEEP],
      [-LID, DEEP - 0.08],
      [-LID, -DEEP + 0.08],
    ];
  for (let k = 0; k < 4; k++) {
    const S = 'side' + k,
      a = (-PI / 2) * k;
    node(S, 'cube', [-sin(a) * E, cos(a) * E, 0], [0, 0, a]);
    const mine = PIPS.filter((p) => p[0] === k);
    b.plate(
      outline,
      -0.2,
      0,
      { at: flat, bevel: 0.045, band: 0.08 },
      mine.map(([, x, z]) => hole(x, -z, PR + 0.01, 20)),
    );
    for (const s of [-1, 1]) {
      b.box(s * 1.31, -0.29, 0, 0.12, 0.22, 2.4, { bevel: 0.02 });
      b.box(0, -0.34, s * 1.18, 2.5, 0.32, 0.12, { bevel: 0.02 });
    }
    take(S, 'red', 'lid');
    b.box(0, -0.11, 1.5, 0.5, 0.12, 0.5, { bevel: 0.02 });
    b.box(0, -0.27, 1.8, 0.54, 0.48, 0.17, { bevel: 0.055 });
    take(S, 'brass', 'latch');
    parts.push(...screw(S, { at: [0, -0.27, 1.89], out: [0, 0, 1], r: 0.12, n: 14, spin: k + 0.4 }));
    node('ram' + k, 'cube', [-sin(a) * E, cos(a) * E, 0], [0, 0, a]);
    for (const [, x, z] of mine)
      b.turned(
        [
          [0.19, -1.5],
          [0.19, -0.36, 1],
          [0.15, -0.32, 1],
          [0, -0.32],
        ],
        12,
        { at: at(x, 0, z, 0, 0, 0) },
      );
    take('ram' + k, 'chrome', 'ram');
  }
  PIPS.forEach(([k, x, z], i) => {
    node('pip' + i, 'side' + k, [x, 0.4, z]);
    const l = [
        [0.001, -CAP],
        [0.26, -CAP],
        [0.27, -0.42],
        [PR, -0.4],
        [PR, -0.09],
        [PR - 0.03, -0.03],
        [PR - 0.09, 0],
        [0.001, 0.005],
      ],
      g = new T.LatheGeometry(
        l.map(([r, y]) => new T.Vector2(r, y)),
        22,
      );
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, white);
    mesh.castShadow = mesh.receiveShadow = true;
    parts.push({ node: 'pip' + i, mesh, name: 'pip' });
  });
  // ---- the back: axle, two rails, the fork, the key
  b.turned(
    [
      [0, 0],
      [0.98, 0, 1],
      [1.0, 0.05, 1],
      [0.96, 0.12, 1],
      [0, 0.12],
    ],
    36,
    { at: at(0, 0, -1.72, -PI / 2, 0, 0) },
  );
  for (const s of [-1, 1]) b.box(s * HIP, -0.22, -1.86, 0.36, 2.6, 0.16, { bevel: 0.04 });
  take('body', 'blue', 'yoke');
  b.turned(
    [
      [0, 0],
      [0.34, 0, 1],
      [0.34, 0.16, 1],
      [0.28, 0.2, 1],
      [0, 0.2],
    ],
    24,
    { at: at(0, 0, -1.82, -PI / 2, 0, 0) },
  );
  take('body', 'steel', 'axle', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  for (const s of [-1, 1])
    for (const y of [0.95, -1.4])
      parts.push(...rivet('body', { at: [s * HIP, y, -1.94], out: [0, 0, -1], r: 0.08, n: 10, gap: false }));
  const k = key('saw', { parent: 'body', at: [0, 0, -2.0], out: [0, 0, -1], size: 1.0, n: 18 });
  nodes.push(k.node);
  parts.push(...k.parts);
  node('fork', 'body', [0, LOW, HINGE]);
  for (const s of [-1, 1]) {
    b.box(s * HIP, 0, 1.24, 0.6, 0.15, 2.7, { bevel: 0.045 });
    b.box(s * HIP, 0.12, -0.02, 0.6, 0.4, 0.22, { bevel: 0.045 });
  }
  take('fork', 'blue', 'fork');
  for (const s of [-1, 1])
    b.turned(
      [
        [0, -0.36],
        [0.13, -0.36, 1],
        [0.13, 0.36, 1],
        [0, 0.36],
      ],
      12,
      { at: at(s * HIP, 0.02, -0.1, 0, 0, PI / 2) },
    );
  take('fork', 'brass', 'hinge');
  for (const s of [-1, 1])
    b.turned(
      [
        [0.22, -0.2],
        [0.34, -0.18, 1],
        [0.34, -0.06, 1],
        [0.22, -0.05],
      ],
      16,
      { at: at(s * HIP, 0, REACH, 0, 0, 0) },
    );
  take('fork', 'black', 'hip ring');
  boots({ nodes, parts, board: b, hip: [HIP, 0, 0], ankle: ANKLE, rod: ROD, size: FEET });
  const pals = [
    ['#f7c23a', 0.62],
    ['#f08a12', 0.42],
  ].map(([color, s], i) => {
    node('pal' + i, 'all', [0, 0, 5]);
    const g = new T.BoxGeometry(2, 2, 2, 6, 6, 6),
      Q2 = g.attributes.position,
      v = new T.Vector3();
    for (let j = 0; j < Q2.count; j++) {
      v.fromBufferAttribute(Q2, j);
      v.multiplyScalar(1 / (abs(v.x) ** 5 + abs(v.y) ** 5 + abs(v.z) ** 5) ** 0.2);
      Q2.setXYZ(j, v.x * s, (v.y + 1) * s * 0.9, v.z * s * 0.9);
    }
    g.computeVertexNormals();
    const m = sponge(g, { color });
    m.visible = false;
    parts.push({ node: 'pal' + i, mesh: m, name: 'pal' });
    return m;
  });
  return {
    nodes,
    parts,
    face,
    pals,
    marks: marks(nodes, parts),
    mounts: [0, 1, 3].map((s) => ({ node: 'side' + s, at: [0, -0.2, 1.75], r: 0.5 })),
    core: { node: 'plate', at: [0, 0, 0], r: 1.1 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 2.3, 0.4], r: 1.4, size: 0.34 } }],
  };
}
