// Shellroll: a small cube with a very big shell of six thick plates on his nape. Six plates of 1.7 and, as the seventh and longest side, his own face of 2.8 make a wheel.
//
// Joints: all > stand (turns about the middle of the wheel) > body > mask, p1 > p2 > ... > p6 (one knuckle each, axis x), pin. stand > legL/R, footL/R.
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { clock, sponge } from '../../kit/stuff.js';
import { V, boot } from '../../kit/acting/pieces.js';
import { marks } from './marks.js';
const { PI, sqrt } = Math;
// H: the hinges lie that far above and below the middle of the cube. All joints lie on one circle; FACE and APO are how far his side and the plates are from its middle.
export const SIDE = 1.7,
  H = 1.4,
  ROUND = 2.1539,
  FACE = sqrt(ROUND ** 2 - H ** 2),
  APO = sqrt(ROUND ** 2 - (SIDE / 2) ** 2),
  RIM = 2.45,
  MID = 2.42,
  LINK = 0.5,
  HIP = [0.7, -1.1, -0.65],
  FEET = [0.76, -0.15],
  ANKLE = 0.6,
  FY = -0.05,
  FZ = 0.33;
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
  // body: origin in the middle of his side of the wheel; its two hinges are SIDE / 2 above and below it
  node('all');
  node('stand', 'all');
  node('body', 'stand', [0, MID, LINK]);
  node('mask', 'body', [0, FY, FZ + 0.04], 'body');
  node('pin', 'body', [0, H, 0]);
  for (let i = 1; i < 7; i++) node('p' + i, i > 1 ? 'p' + (i - 1) : 'body', [0, i > 1 ? SIDE : H, 0]);
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('leg' + n, 'stand', [s * FEET[0], ANKLE, FEET[1]]);
    node('foot' + n, 'stand', [s * FEET[0], 0, FEET[1]]);
  }
  for (const i of [0, 1, 2]) node('chum' + i, 'all', [i - 1, 1, 0]);

  // ---- the cube, small and square
  const top = 1.12,
    low = -1.22,
    W = 1.36,
    BACK = -1.3;
  b.block(
    [low, top].flatMap((y) => [
      [-W, y, BACK],
      [W, y, BACK],
      [-W, y, FZ],
      [W, y, FZ],
    ]),
    { bevel: 0.085, band: 0.11 },
  );
  add('body', 'red', 'cube');
  b.box(0, low - 0.04, -0.5, 2.3, 0.16, 1.3, { bevel: 0.04 });
  add('body', 'black', 'pan');
  for (const s of [-1, 1]) {
    b.box(s * 0.86, 1.24, -0.02, 0.3, 0.44, 0.5, { bevel: 0.05 });
    for (const [y, z] of [
      [-0.9, -1.0],
      [0.8, -1.0],
    ])
      parts.push(...rivet('body', { at: [s * W, y, z], out: [s, 0, 0], r: 0.08, n: 9, gap: false }));
  }
  add('body', 'brass', 'lugs');
  const f = 1.1,
    c = 0.2,
    fy = FY;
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
    FZ - 0.04,
    FZ + 0.16,
    { bevel: 0.05, band: 0.08 },
  );
  add('body', 'yellow', 'face plate');
  [
    [-0.9, 0.9],
    [0.9, 0.9],
    [-0.9, -0.9],
    [0.9, -0.9],
  ].forEach(([x, y], i) =>
    parts.push(...screw('body', { at: [x, y + fy, FZ + 0.16], r: 0.09, spin: 0.5 + i * 1.1, n: 14 })),
  );
  const face = makeFace('bomb', { node: 'body', size: 2.18, y: FY + 0.02, z: FZ + 0.16 });
  parts.push(...face.parts); // on the joint of the plate: at the burst they fly together
  {
    const k = key('walker', { parent: 'body', at: [0, 0.05, BACK], out: [0, 0, -1], size: 1.25, n: 14 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }
  // ---- the nape pin: brass, a square head at each end
  b.turned(
    [
      [0, -1.5],
      [0.17, -1.5],
      [0.17, 1.5],
      [0, 1.5],
    ],
    14,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  for (const s of [-1, 1]) b.box(s * 1.66, 0, 0, 0.28, 0.55, 0.55, { bevel: 0.06 });
  add('pin', 'brass', 'nape pin');

  // ---- six plates. y runs along the plate from knuckle to knuckle, the back of the shell is +z; the wheel's middle is at z = -APO.
  const arc = (h, r) => sqrt(r * r - h * h) - APO,
    side = (l0, l1, r, z0) => {
      const m = SIDE / 2,
        L = [];
      for (let i = 0; i <= 4; i++) {
        const y = l0 + ((l1 - l0) * i) / 4;
        L.push([arc(y - m, r), y]);
      }
      return [[z0, l1], [z0, l0], ...L];
    };
  for (let i = 1; i < 7; i++) {
    const n = 'p' + i,
      end = i === 6 ? 1.6 : SIDE - 0.24,
      hull = side(0.24, end, RIM - 0.07, 0);
    // one convex curved plate: inner side flat, back round
    b.plate(hull, -1.28, 1.28, { at: at(0, 0, 0, 0, -PI / 2, 0), bevel: 0.06, band: 0.09 });
    add(n, 'blue', 'plate');
    b.box(0, (0.34 + end - 0.1) / 2, -0.015, 2.3, end - 0.44, 0.07, { bevel: 0.03 });
    add(n, 'blue', 'lining');
    const rib = side(0.06, i === 6 ? 1.68 : SIDE - 0.06, RIM, 0.06);
    for (const s of [-1, 1])
      b.block(
        rib.flatMap(([z, y]) => [
          [s * 1.3, y, z],
          [s * 1.54, y, z],
        ]),
        { bevel: 0.045 },
      );
    add(n, 'steel', 'running ribs');
    if (i > 1) {
      b.turned(
        [
          [0, -1.2],
          [0.24, -1.2, 1],
          [0.24, 1.2, 1],
          [0, 1.2],
        ],
        16,
        { at: at(0, 0, 0, 0, 0, PI / 2), wear: 0.55 },
      );
      add(n, 'steel', 'knuckle');
    } else {
      for (const s of [-0.38, 0.38])
        b.turned(
          [
            [0, -0.3],
            [0.25, -0.3, 1],
            [0.25, 0.3, 1],
            [0, 0.3],
          ],
          16,
          { at: at(s, 0, 0, 0, 0, PI / 2), wear: 0.55 },
        );
      b.box(0, 0.2, 0.06, 1.3, 0.3, 0.3, { bevel: 0.04 });
      add(n, 'steel', 'knuckle');
    }
    for (const s of [-1, 1])
      parts.push(
        ...screw(n, { at: [s * 0.86, SIDE / 2, arc(0, RIM - 0.07)], out: [0, 0, 1], r: 0.11, spin: i + s, n: 12 }),
      );
  }
  // ---- legs: short blocks that slide in the cube; boots with the toes turned in (acting.js)
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    void s;
    b.box(0, 0.3, 0, 0.64, 0.98, 0.64, { bevel: 0.06, band: 0.08, wear: 0.7 });
    add('leg' + n, 'blue', 'leg');
    boot(b, parts, 'foot' + n, new T.Matrix4(), 0.48, 0.74, -0.52, 0.84);
  }

  // ---- three little sponges who sleep in the shell, later
  const own = (n, mesh, name) => {
    mesh.name = name;
    parts.push({ node: n, mesh, name });
    return mesh;
  };
  const chums = [0, 1, 2].map((i) => {
    const m = own(
        'chum' + i,
        sponge(new T.BoxGeometry(0.8, 0.84, 0.6, 3, 3, 3), { color: ['#f2c531', '#f0a02c', '#f4d04a'][i] }),
        'chum',
      ),
      e = new T.InstancedMesh(
        new T.SphereGeometry(0.1, 10, 8),
        new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
        2,
      );
    [-1, 1].forEach((s, j) =>
      e.setMatrixAt(j, new T.Matrix4().makeScale(1.25, 0.28, 0.6).setPosition(s * 0.18, 0.06, 0.3)),
    );
    m.add(e);
    const q = m.geometry.attributes.position;
    for (let j = 0; j < q.count; j++) {
      const v = V().fromBufferAttribute(q, j),
        r = v.length();
      v.multiplyScalar(0.72 + 0.14 / r);
      q.setXYZ(j, v.x, v.y, v.z);
    }
    m.geometry.computeVertexNormals();
    return m;
  });
  for (const p of parts) {
    const e = p.geometry?.attributes.edge?.array;
    if (e) for (let i = 0; i < e.length; i++) e[i] *= 0.95;
  } // edges worn like saw, bomb and walker
  return {
    nodes,
    parts,
    face,
    chums,
    clock,
    marks: marks(nodes, parts),
    core: { node: 'mask', at: [0, 0, 0.12], r: 1.1 },
    mounts: [1, -1].map((s) => ({ node: 'pin', at: [s * 1.7, 0, 0], r: 0.45 })),
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 1.5, 0.5], r: 1.2, size: 0.3 } }],
  };
}
