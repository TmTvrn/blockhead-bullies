// Domino: a tall, thick door with a face, stumpy arms, and a second, smaller door in his belly. He never bends. Never.
// He tips, rocks and falls in one piece: that is the joke.
// Behind the belly door his plates stand side by side on a sprung floor. They are real: every one tips over its own
// lower edge.
//
// Joints: all > stand (the whole slab: tips over its bottom edges) > low (lower half), top (upper half; the groove
// between them only opens when he goes to pieces).
// low > door, latch, legL/R. top > mask, armL/R > foreL/R > mittL/R > curlL/R (the second finger).
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { clock } from '../../kit/stuff.js';
import { helpers } from './helps.js';
import { boot } from '../../kit/acting/pieces.js';
import { marks } from './marks.js';
import { loose, facing, strap, stump } from '../../kit/broken.js';
const { PI } = Math;
const SPLIT = 3.5,
  HINGE = [1.1, 2.3, 0.8];
export const SHOULDER = [1.78, 4.35, 0.05],
  UPPER = 1.0,
  FORE = 1.0,
  FOOT = [1.36, -0.66, 1.06];
const LEG = 0.78;
export const PLATE = [1.1, 1.8, 0.36],
  TILES = 20,
  SLOT = [0.41, 1.385, 0.02];
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    W = { stand: [0, 0, 0], low: [0, 2.2, 0], top: [0, 4.7, 0], door: HINGE, latch: [-1.1, 2.3, 0.94] };
  const node = (name, parent, p = [0, 0, 0], shade = name) => nodes.push({ name, parent, at: p, shade }),
    add = (n, kind, label, o = {}) => {
      const p = b.take(n, kind, label, o),
        w = W[n];
      if (w) p.geometry.translate(-w[0], -w[1], -w[2]);
      parts.push(p);
      return p;
    },
    loc = (p, n) => p.map((v, i) => v - W[n][i]);
  node('all');
  node('stand', 'all');
  node('low', 'stand', W.low);
  node('top', 'stand', W.top);
  node('door', 'low', loc(W.door, 'low'));
  node('latch', 'door', loc(W.latch, 'door'));
  node('mask', 'top', loc([0, 4.7, 0.84], 'top'), 'top');
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('leg' + n, 'low', loc([s * LEG, 1.05, 0], 'low'));
    node('arm' + n, 'top', loc([s * SHOULDER[0], SHOULDER[1], SHOULDER[2]], 'top'));
    node('fore' + n, 'arm' + n, [0, -UPPER, 0]);
    node('mitt' + n, 'fore' + n, [0, -FORE, 0]);
    node('curl' + n, 'mitt' + n, [s * 0.25, -0.62, 0]);
  }

  // ---- the slab: two cast halves with one groove between them
  const box = (x, y0, y1) => [
      [-x, y0],
      [x, y0],
      [x, y1],
      [-x, y1],
    ],
    hole = box;
  b.plate(box(1.5, 1.0, SPLIT - 0.07), -0.8, 0.8, { bevel: 0.06, band: 0.04 }, [hole(1.08, 1.28, 3.22)]);
  add('low', 'red', 'frame');
  b.plate(box(1.06, 1.3, 3.2), -0.72, -0.6, { bevel: 0.03 });
  add('low', 'red', 'back');
  for (const [x, y] of [
    [-0.86, 1.46],
    [0.86, 1.46],
    [-0.86, 3.1],
    [0.86, 3.1],
  ])
    parts.push(...screw('low', { at: loc([x, y, -0.72], 'low'), out: [0, 0, -1], r: 0.085, spin: x + y, n: 12 }));
  b.box(0, SPLIT, 0, 2.84, 0.3, 1.44, { bevel: 0.03 });
  add('low', 'black', 'groove');
  b.box(0, 1.33, 0, 2.0, 0.1, 1.2, { bevel: 0.03 });
  b.turned(
    [
      [0, -0.12],
      [0.3, -0.12],
      [0.3, 0],
      [0, 0],
    ],
    14,
    { at: at(0, 1.3, 0) },
  );
  add('low', 'steel', 'sprung floor');
  b.block(
    [1.0, 0.8].flatMap((x, i) => [
      [-1.5, SPLIT + 0.07 + i * 2.43, -0.8],
      [1.5, SPLIT + 0.07 + i * 2.43, -0.8],
      [-1.5, SPLIT + 0.07 + i * 2.43, 0.8],
      [1.5, SPLIT + 0.07 + i * 2.43, 0.8],
    ]),
    { bevel: 0.08, band: 0.11 },
  );
  add('top', 'red', 'slab');
  for (const s of [-1, 1])
    for (const y of [3.9, 5.6])
      parts.push(...rivet('top', { at: loc([s * 1.2, y, -0.8], 'top'), out: [0, 0, -1], r: 0.09, n: 9, gap: false }));
  const f = 1.12,
    c = 0.2,
    fy = 4.74;
  b.plate(
    [
      [-f + c, -f],
      [f - c, -f],
      [f, -f + c],
      [f, f - c],
      [f - c, f],
      [-f + c, f],
      [-f, f - c],
      [-f, -f + c],
    ].map(([x, y]) => [x, y + fy]),
    0.76,
    1.0,
    { bevel: 0.055, band: 0.09 },
  );
  add('top', 'yellow', 'face plate');
  [
    [-0.9, 0.9],
    [0.9, 0.9],
    [-0.9, -0.9],
    [0.9, -0.9],
  ].forEach(([x, y], i) =>
    parts.push(...screw('top', { at: loc([x, y + fy, 1.0], 'top'), r: 0.09, spin: 0.7 + i * 1.3, n: 14 })),
  );
  const eyes = loc([0, fy + 0.02, 1.0], 'top'),
    face = makeFace('bomb', { node: 'top', size: 2.2, x: eyes[0], y: eyes[1], z: eyes[2] });
  parts.push(...face.parts); // on the joint of the plate: at the burst they fly together
  for (const s of [-1, 1])
    b.turned(
      [
        [0, 0],
        [0.42, 0],
        [0.42, 0.1, 1],
        [0.34, 0.16, 1],
        [0, 0.16],
      ],
      16,
      { at: at(s * 1.46, SHOULDER[1], SHOULDER[2], 0, 0, (-s * PI) / 2) },
    );
  add('top', 'black', 'cups');

  // ---- the belly door: plain red cast metal on two brass barrels, and one brass latch
  b.plate(box(1.06, 1.27, 3.3), 0.82, 1.0, { bevel: 0.06, band: 0.09 });
  add('door', 'red', 'door');
  for (const y of [1.65, 2.92])
    b.turned(
      [
        [0, -0.24],
        [0.13, -0.24, 1],
        [0.13, 0.24, 1],
        [0, 0.24],
      ],
      12,
      { at: at(HINGE[0] + 0.03, y, 0.92) },
    );
  add('door', 'brass', 'hinge');
  for (const [x, y] of [
    [-0.85, 1.48],
    [-0.85, 3.09],
    [0.72, 1.48],
    [0.72, 3.09],
  ])
    parts.push(...rivet('door', { at: loc([x, y, 1.0], 'door'), out: [0, 0, 1], r: 0.075, n: 9, gap: false }));
  const lm = at(-1.02, 2.3, 0.98, PI / 2, 0, 0);
  b.turned(
    [
      [0, 0],
      [0.3, 0],
      [0.3, 0.12, 1],
      [0.2, 0.18, 1],
      [0, 0.18],
    ],
    16,
    { at: lm },
  );
  b.box(-1.02, 2.3, 1.2, 0.2, 0.74, 0.18, { bevel: 0.05 });
  add('latch', 'brass', 'latch', {
    axis: [
      [-1.02, 2.3, 0.98],
      [0, 0, 1],
    ],
  });

  // ---- short legs, boots; stumpy arms, mitts with two fingers and a thumb. Arms are drawn hanging.
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    boot(b, parts, 'leg' + n, at(0, -1.05, 0), 0.57, 0.8, FOOT[1], FOOT[2]);
    b.box(0, -0.18, 0, 0.72, 0.4, 0.72, { bevel: 0.05 });
    parts.push(b.take('leg' + n, 'blue', 'leg'));
    const arm = (len, w, m = at(0, 0, 0)) =>
        b.block(
          [
            [-w, -0.16, -w],
            [w, -0.16, -w],
            [-w, -0.16, w],
            [w, -0.16, w],
            [-w, -len + 0.14, -w],
            [w, -len + 0.14, -w],
            [-w, -len + 0.14, w],
            [w, -len + 0.14, w],
          ],
          { at: m, bevel: 0.06, band: 0.08, wear: 0.7 },
        ),
      ball = (r) =>
        b.turned(
          [
            [0, -r],
            [r * 0.7, -r * 0.7],
            [r, 0],
            [r * 0.7, r * 0.7],
            [0, r],
          ],
          14,
        );
    arm(UPPER, 0.33);
    parts.push(b.take('arm' + n, 'blue', 'arm'));
    ball(0.33);
    parts.push(b.take('arm' + n, 'brass', 'shoulder'));
    arm(FORE, 0.33);
    parts.push(b.take('fore' + n, 'blue', 'forearm'));
    b.turned(
      [
        [0, -0.4],
        [0.26, -0.4, 1],
        [0.26, 0.4, 1],
        [0, 0.4],
      ],
      16,
      { at: at(0, 0, 0, 0, 0, PI / 2) },
    );
    parts.push(b.take('fore' + n, 'brass', 'elbow'));
    b.turned(
      [
        [0, -0.1],
        [0.27, -0.1, 1],
        [0.27, 0.12, 1],
        [0, 0.12],
      ],
      14,
      { at: at(0, 0, 0) },
    );
    parts.push(b.take('mitt' + n, 'brass', 'wrist'));
    const slab = (x0, x1, y0, y1, z) =>
      b.box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, z, { bevel: 0.075, band: 0.08, wear: 0.7 });
    slab(-0.5, 0.5, -0.66, -0.06, 0.56);
    slab(-0.47, -0.03, -1.18, -0.6, 0.46);
    b.block(
      [
        [0.42, -0.2],
        [0.42, -0.56],
        [0.86, -0.5],
        [0.86, -0.86],
        [0.56, -0.92],
      ].flatMap(([x, y]) => [
        [-s * x, y, -0.2],
        [-s * x, y, 0.2],
      ]),
      { bevel: 0.06 },
    );
    parts.push(b.take('mitt' + n, 'blue', 'mitt'));
    b.box(0, -0.25, 0, 0.44, 0.6, 0.46, { bevel: 0.075, band: 0.08, wear: 0.7 });
    parts.push(b.take('curl' + n, 'blue', 'finger'));
  }

  // ---- his plates, all of them one mesh: blue, steel edges, one steel stud
  const [w, h, d] = PLATE,
    own = (n, mesh, name) => {
      mesh.name = name;
      parts.push({ node: n, mesh, name });
      return mesh;
    },
    bits = [];
  const bit = (kind, color) => {
    const g = b.take('all', kind, 'x').geometry,
      q = new T.BufferGeometry(),
      src = g.index ? g.toNonIndexed() : g;
    for (const a of ['position', 'normal']) q.setAttribute(a, src.attributes[a].clone());
    bits.push([q, new T.Color(color)]);
  };
  b.box(0, h / 2, 0, w - 0.12, h - 0.12, d, { bevel: 0.03 });
  bit('blue', '#0e2f86');
  b.box(0, h / 2, 0, w, h, d - 0.1, { bevel: 0.03 });
  b.turned(
    [
      [0, 0],
      [0.17, 0],
      [0.17, 0.03, 1],
      [0.12, 0.06],
      [0, 0.06],
    ],
    12,
    { at: at(0, h / 2, -d / 2 + 0.015, -PI / 2, 0, 0) },
  );
  bit('steel', '#7d8288');
  const g = new T.BufferGeometry(),
    N = bits.reduce((a, [q]) => a + q.attributes.position.count, 0),
    P = new Float32Array(N * 3),
    Q = new Float32Array(N * 3),
    C = new Float32Array(N * 3);
  let k = 0;
  for (const [q, col] of bits) {
    P.set(q.attributes.position.array, k * 3);
    Q.set(q.attributes.normal.array, k * 3);
    for (let i = 0; i < q.attributes.position.count; i++) col.toArray(C, (k + i) * 3);
    k += q.attributes.position.count;
  }
  g.setAttribute('position', new T.BufferAttribute(P, 3));
  g.setAttribute('normal', new T.BufferAttribute(Q, 3));
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  const tiles = own(
    'all',
    new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15 }), TILES),
    'plates',
  );
  tiles.frustumCulled = false;
  tiles.castShadow = tiles.receiveShadow = true;
  const kids = helpers(parts);
  for (const p of parts) {
    const e = p.geometry?.attributes.edge?.array;
    if (e) for (let i = 0; i < e.length; i++) e[i] *= 0.95;
  } // edges worn like saw, bomb and walker
  // goes out instead of flying when he bursts, see kit/burst.js
  for (const p of parts) if (['plates'].includes(p.name)) p.mesh.userData.stays = true;
  // Two hinge leaves without a door, one bent out, one bent in.
  stump(
    { nodes, parts },
    { after: 'door', parent: 'low', at: [1.13, 0.1, 0.9], turn: facing([0, 0, 1]) },
    (b, take) => {
      strap(
        b,
        [
          [0.0, -0.92],
          [0.09, -0.7],
          [0.03, -0.36],
        ],
        0.5,
        0.07,
        { x: -0.16, tear: 0.1 },
      );
      strap(
        b,
        [
          [0.0, 0.3],
          [0.1, 0.5],
          [0.05, 0.86],
        ],
        0.46,
        0.07,
        { x: -0.1, tear: 0.12 },
      );
      take('brass', 'bent leaves');
      loose(b, at(0.0, -0.05, 0.05, 0.4, 0, 0.2), 0.09, 0.06);
      take('steel', 'loose screw');
    },
  );
  return {
    nodes,
    parts,
    face,
    tiles,
    kids,
    clock,
    marks: marks(nodes, parts, loc),
    core: { node: 'mask', at: [0, 0.04, 0.16], r: 1.12 },
    mounts: [{ node: 'door', at: loc([-1.1, 2.3, 1.12], 'door'), r: 0.45 }],
    sockets: [{ fx: 'stars', node: 'top', live: 'dizzy', o: { at: loc([0, 6.5, 0], 'top'), r: 1.5, size: 0.34 } }],
  };
}
