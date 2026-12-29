// Foldfrost: a red box with a pointed roof, two broad folding wings and two folding legs. A house that can fold itself
// into a dart, if it could make up its mind.
// Every plate is cast metal on a real hinge: the shoulder lifts, brings forward and twists a wing; one crease in each
// wing; hip, knee and ankle in each leg.
//
// Joints: all > stand (turns and flies as one) > body > wingL/R (shoulder) > tipL/R (crease); body > mask, point
// (roof). stand > thighL/R, shinL/R, footL/R.
import * as T from 'three';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { clock, sponge } from '../../kit/stuff.js';
import { V, boot } from '../../kit/acting/pieces.js';
import { marks } from './marks.js';
import { strap, spring, stump } from '../../kit/broken.js';
const { PI } = Math;
const LOW = 2.02,
  HIGH = 4.62;
export const MID = 3.4;
const SHOULDER = [1.62, 4.02, 0.1];
export const CREASE = 1.62,
  HIP = [0.78, 2.24, -0.05],
  ANKLE = 0.72,
  THIGH = 0.98,
  SHIN = 0.98,
  FEET = [0.94, -0.1],
  TOP = 6.12;
const FLAT = at(0, 0, 0, -PI / 2, 0, 0); // outline x, -z; thickness goes up
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(),
    W = { stand: [0, 0, 0], body: [0, MID, 0] };
  const node = (name, parent, p = [0, 0, 0], shade = name) => nodes.push({ name, parent, at: p, shade }),
    add = (n, kind, label, o = {}) => {
      const p = b.take(n, kind, label, o);
      const w = W[n];
      if (w) p.geometry.translate(-w[0], -w[1], -w[2]);
      parts.push(p);
      return p;
    },
    loc = (p, n = 'body') => p.map((v, i) => v - W[n][i]);
  node('all');
  node('stand', 'all', [0, 0, 0]);
  node('body', 'stand', W.body);
  W.point = [0, HIGH + 0.3, 0];
  node('point', 'body', loc(W.point));
  node('mask', 'body', loc([0, 3.4, 1.0]), 'body');
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    node('wing' + n, 'body', loc([s * SHOULDER[0], SHOULDER[1], SHOULDER[2]]));
    node('tip' + n, 'wing' + n, [s * CREASE, -0.17, 0]);
    node('thigh' + n, 'stand', [s * HIP[0], HIP[1], HIP[2]]);
    node('shin' + n, 'stand', [s * HIP[0], 1.5, 0.5]);
    node('foot' + n, 'stand', [s * FEET[0], 0, FEET[1]]);
  }
  node('chum0', 'all', [-2.6, 0.45, 0.4]);
  node('chum1', 'all', [2.6, 0.45, 0.4]);

  // ---- the house: one red box, a black foot under it, a face, a brass collar on the roof
  b.block(
    [LOW + 0.1, HIGH].flatMap((y) => [
      [-1.42, y, -1],
      [1.42, y, -1],
      [-1.42, y, 1],
      [1.42, y, 1],
    ]),
    { bevel: 0.075, band: 0.11 },
  );
  add('body', 'red', 'box');
  b.box(0, LOW + 0.03, 0, 2.5, 0.2, 1.7, { bevel: 0.05 });
  add('body', 'black', 'pan');
  for (const s of [-1, 1])
    for (const y of [2.7, 3.3])
      parts.push(...rivet('body', { at: loc([s * 1.42, y, -0.72]), out: [s, 0, 0], r: 0.075, n: 9, gap: false }));
  for (const [x, y] of [
    [-1, 2.6],
    [1, 2.6],
    [-1, 4.3],
    [1, 4.3],
  ])
    parts.push(...rivet('body', { at: loc([x, y, -1]), out: [0, 0, -1], r: 0.08, n: 9, gap: false }));
  const f = [1.24, 1.24, 0.24],
    fy = 3.38;
  b.plate(
    [
      [-f[0] + f[2], -f[1]],
      [f[0] - f[2], -f[1]],
      [f[0], -f[1] + f[2]],
      [f[0], f[1] - f[2]],
      [f[0] - f[2], f[1]],
      [-f[0] + f[2], f[1]],
      [-f[0], f[1] - f[2]],
      [-f[0], -f[1] + f[2]],
    ].map(([x, y]) => [x, y + fy]),
    0.94,
    1.17,
    { bevel: 0.055, band: 0.09 },
  );
  add('body', 'yellow', 'face plate');
  [
    [-1.01, 1.01],
    [1.01, 1.01],
    [-1.01, -1.01],
    [1.01, -1.01],
  ].forEach(([x, y], i) =>
    parts.push(...screw('body', { at: loc([x, y + fy, 1.17]), r: 0.09, spin: 0.3 + i * 1.2, n: 14 })),
  );
  const eyes = loc([0, fy + 0.02, 1.17]),
    face = makeFace('saw', { node: 'body', size: 2.44, x: eyes[0], y: eyes[1], z: eyes[2] });
  parts.push(...face.parts); // on the joint of the plate: at the burst they fly together
  const sq = (r, y, z = r) => [
    [-r, y, -z],
    [r, y, -z],
    [-r, y, z],
    [r, y, z],
  ];
  b.block([...sq(1.0, HIGH - 0.04, 0.8), ...sq(1.0, HIGH + 0.16, 0.8), ...sq(0.92, HIGH + 0.28, 0.72)], {
    bevel: 0.045,
  });
  add('body', 'brass', 'collar');
  // ---- the point: red pyramid, solid steel at the end, held by one steel pin through the collar
  b.block([...sq(1.3, HIGH + 0.3, 0.97), ...sq(1.3, HIGH + 0.46, 0.97), ...sq(0.42, 5.62, 0.36)], {
    bevel: 0.055,
    band: 0.09,
  });
  add('point', 'blue', 'roof');
  b.block([...sq(0.4, 5.6, 0.34), ...sq(0.4, 5.68, 0.34), ...sq(0.06, TOP, 0.06)], { bevel: 0.03 });
  add('point', 'steel', 'tip');
  b.turned(
    [
      [0, 0.6],
      [0.17, 0.6],
      [0.17, 1.12, 1],
      [0, 1.14],
    ],
    14,
    { at: at(0, HIGH + 0.13, 0, PI / 2, 0, 0) },
  );
  b.turned(
    [
      [0, 1.02],
      [0.3, 1.02, 1],
      [0.3, 1.14, 1],
      [0.22, 1.2, 1],
      [0, 1.2],
    ],
    6,
    { at: at(0, HIGH + 0.13, 0, PI / 2, 0, 0) },
  );
  add('point', 'steel', 'latch', {
    axis: [
      [0, HIGH + 0.13, 0],
      [0, 0, 1],
    ],
  });

  // ---- wings, drawn stretched out sideways and lying flat: blue on top, red below, a steel core that looks out as the
  // edge
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const skin = (nd, o, y0) => {
      const flip = (l) => (s > 0 ? l : l.map(([x, z]) => [-x, z]).reverse()),
        grow = (l, d) => {
          const cx = l.reduce((a, p) => a + p[0], 0) / l.length;
          return l.map(([x, z]) => [x + Math.sign(x - cx) * d, z + Math.sign(z) * d]);
        };
      const M = (y) => at(0, y0 + y, 0).multiply(FLAT);
      b.plate(flip(o), 0.035, 0.17, { at: M(0), bevel: 0.045, band: 0.08, wear: 0.7 });
      parts.push(b.take(nd, 'blue', 'plate'));
      b.plate(flip(o), -0.17, -0.035, { at: M(0), bevel: 0.045, band: 0.08, wear: 0.6 });
      parts.push(b.take(nd, 'red', 'lining'));
      b.plate(flip(grow(o, 0.05)), -0.045, 0.045, { at: M(0), bevel: 0.02 });
    };
    skin(
      'wing' + n,
      [
        [0.3, -0.48],
        [CREASE - 0.17, -0.98],
        [CREASE - 0.17, 0.98],
        [0.3, 0.48],
      ],
      0,
    );
    parts.push(b.take('wing' + n, 'steel', 'core'));
    skin(
      'tip' + n,
      [
        [0.17, -0.98],
        [1.08, -0.92],
        [1.46, -0.56],
        [1.46, 0.56],
        [1.08, 0.92],
        [0.17, 0.98],
      ],
      0.17,
    );
    parts.push(b.take('tip' + n, 'steel', 'core'));
    for (const z of [-0.5, 0.5])
      parts.push(...screw('wing' + n, { at: [s * 1.12, 0.17, z], out: [0, 1, 0], r: 0.085, spin: z * 3 + s, n: 12 }));
    parts.push(...screw('tip' + n, { at: [s * 1.05, 0.34, 0], out: [0, 1, 0], r: 0.11, spin: 1 + s, n: 14 }));
    // Shoulder: a brass ball in a black cup; crease: three brass barrels on a steel pin.
    b.turned(
      [
        [0, -0.3],
        [0.21, -0.21],
        [0.3, 0],
        [0.21, 0.21],
        [0, 0.3],
      ],
      14,
    );
    b.box(s * 0.3, 0, 0, 0.4, 0.26, 0.6, { bevel: 0.04 });
    for (const z of [-0.66, 0.66])
      b.turned(
        [
          [0, -0.19],
          [0.15, -0.19, 1],
          [0.15, 0.19, 1],
          [0, 0.19],
        ],
        12,
        { at: at(s * CREASE, -0.17, z, PI / 2, 0, 0) },
      );
    parts.push(b.take('wing' + n, 'brass', 'knuckle'));
    b.turned(
      [
        [0, -0.42],
        [0.15, -0.42, 1],
        [0.15, 0.42, 1],
        [0, 0.42],
      ],
      12,
      { at: at(0, 0, 0, PI / 2, 0, 0) },
    );
    parts.push(b.take('tip' + n, 'brass', 'barrel'));
  }
  for (const s of [-1, 1])
    b.turned(
      [
        [0.42, 0],
        [0.42, 0.12, 1],
        [0.36, 0.18, 1],
        [0.24, 0.12],
      ],
      16,
      { at: new T.Matrix4().makeRotationZ((-s * PI) / 2).premultiply(at(s * 1.39, SHOULDER[1], SHOULDER[2])) },
    );
  add('body', 'black', 'cups');
  // ---- legs: two thick plates each, on brass pins. Drawn hanging from their joint.
  for (const n of 'LR') {
    const slab = (w0, w1, l, z = 0) =>
        b.block(
          [
            [-w0, -0.02, z - 0.29],
            [w0, -0.02, z - 0.29],
            [-w0, -0.02, z + 0.29],
            [w0, -0.02, z + 0.29],
            [-w1, -l + 0.06, z - 0.27],
            [w1, -l + 0.06, z - 0.27],
            [-w1, -l + 0.06, z + 0.27],
            [w1, -l + 0.06, z + 0.27],
          ],
          { bevel: 0.05, band: 0.08, wear: 0.6 },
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
    for (const x of [-0.56, 0.56])
      b.turned(
        [
          [0, 0],
          [0.13, 0],
          [0.13, 0.06, 1],
          [0, 0.09],
        ],
        6,
        { at: at(x + Math.sign(x) * 0.05, -SHIN + 0, 0, 0, 0, (-Math.sign(x) * PI) / 2) },
      );
    parts.push(b.take('shin' + n, 'steel', 'pin'));
    slab(0.57, 0.54, THIGH);
    parts.push(b.take('thigh' + n, 'blue', 'thigh'));
    roll(0, 0.62, 0.29);
    parts.push(b.take('thigh' + n, 'brass', 'hip'));
    slab(0.53, 0.49, SHIN);
    parts.push(b.take('shin' + n, 'blue', 'shin'));
    roll(0, 0.62, 0.31);
    roll(-SHIN, 0.55, 0.22);
    parts.push(b.take('shin' + n, 'blue', 'knee'));
    boot(b, parts, 'foot' + n, new T.Matrix4(), 0.64, 0.66, -0.62, 1.0);
  }
  // ---- later: two little sponges out of the rain, and the rain
  const own = (n, mesh, name) => {
    mesh.name = name;
    parts.push({ node: n, mesh, name });
    return mesh;
  };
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
    [-1, 1].forEach((s, k) => e.setMatrixAt(k, new T.Matrix4().setPosition(s * 0.17, 0.1, 0.29)));
    m.add(e);
    const q = m.geometry.attributes.position;
    for (let k = 0; k < q.count; k++) {
      const v = V().fromBufferAttribute(q, k),
        r = v.length();
      v.multiplyScalar(0.72 + 0.14 / r);
      q.setXYZ(k, v.x, v.y, v.z);
    }
    m.geometry.computeVertexNormals();
    return m;
  });
  const rain = own(
    'all',
    new T.InstancedMesh(
      new T.SphereGeometry(1, 7, 5),
      new T.MeshPhysicalMaterial({ color: '#9fd4ff', roughness: 0.08, clearcoat: 1 }),
      44,
    ),
    'rain',
  );
  rain.frustumCulled = false;
  rain.visible = false;
  for (const p of parts) {
    const e = p.geometry?.attributes.edge?.array;
    if (e) for (let i = 0; i < e.length; i++) e[i] *= p.name === 'knee' ? 0.6 : 0.95;
  } // edges worn like saw, bomb and walker
  // goes out instead of flying when he bursts, see kit/burst.js
  for (const p of parts) if (['rain'].includes(p.name)) p.mesh.userData.stays = true;
  // No roof: the spring that shot it up is still out, and the catch in front hangs open.
  stump({ nodes, parts }, { after: 'point', parent: 'body', at: [0, 1.5, 0] }, (b, take) => {
    spring(b, { y: -0.02, r: 0.34, high: 1.35, turns: 6, wire: 0.06, lean: 0.55 });
    b.box(0, 0.02, 0, 1.0, 0.08, 0.9, { bevel: 0.025 });
    take('steel', 'spring');
    for (const s of [-1, 1]) {
      strap(
        b,
        s > 0
          ? [
              [0.0, 0.55],
              [0.16, 0.8],
              [0.02, 1.12],
              [-0.32, 1.2],
            ]
          : [
              [0.0, 0.55],
              [0.34, 0.62],
              [0.62, 0.9],
            ],
        0.34,
        0.08,
        { x: s * 0.62 },
      );
    }
    take('blue', 'bent catch');
  });
  return {
    nodes,
    parts,
    face,
    chums,
    rain,
    clock,
    marks: marks(nodes, parts, loc),
    core: { node: 'mask', at: [0, fy - 3.4, 0.17], r: 1.12 },
    mounts: [{ node: 'point', at: [0, HIGH + 0.13 - W.point[1], 1.12], r: 0.45 }],
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: loc([0, 6.6, 0]), r: 1.5, size: 0.34 } }],
  };
}
