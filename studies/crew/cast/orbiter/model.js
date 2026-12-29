// Orbiter: a square red head on a round red belly, a big blue ring round his waist, and three heavy balls that hang from it.
// 5.6 units tall with the nut on top, soles on y = 0, facing +z.
// Joints: all > body (middle of his waist) > head (turns on the neck) > plate; body > ring (turns round the waist, rolls on three pinions)
//   > pinion0..2, buckle (the clasp that closes it), arm0..2 (hinges at the rim) > ball0..2. all > boots and legs.
// The machine: a steel gear wheel is fixed to his belly. Ring and pinions roll round it, so a pinion turns SUN / PIN times against the ring.
// The arms hang; the faster the ring turns, the higher they fly.
import * as T from 'three';
import { at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { sponge } from '../../kit/stuff.js';
import { Board, boots } from './feet.js';
import { marks } from './marks.js';
const { sin, cos, PI, abs } = Math,
  X = [
    [0, 0, 0],
    [1, 0, 0],
  ],
  Y = [
    [0, 0, 0],
    [0, 1, 0],
  ];
export const WAIST = 2.2,
  NECK = 0.62,
  PLATE = [0, 1.36, 1.25],
  HIP = [0.74, -0.72, 0],
  ANKLE = 0.8,
  ROD = 1.25,
  SUN = 30,
  PIN = 8,
  PITCH = 1.46,
  IN = 1.84,
  OUT = 2.3,
  HINGE = 2.42,
  ARM = 0.72;
export const BALL = [0.66, 0.78, 0.94],
  TURN = [0, 1, 2].map((i) => 0.62 + (i * 2 * PI) / 3); // radius of each ball; where its arm sits on the ring, from the front to his left
export const CLASP = TURN[0] - PI / 3;
const PR = (PITCH * PIN) / SUN,
  PC = PITCH + PR;
export const WORN = {
  head: 0.94,
  belly: 0.86,
  ring: 0.9,
  arm: 0.92,
  boot: 0.94,
  'face plate': 0.95,
  ball0: 0.6,
  ball1: 0.6,
  ball2: 0.6,
  cap: 0.92,
  hook: 0.92,
};
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(WORN),
    node = (name, parent, p, turn) => nodes.push({ name, parent, at: p, shade: name, ...(turn && { turn }) }),
    take = (n, kind, name, o) => parts.push(b.take(n, kind, name, o));
  node('all', undefined, [0, 0, 0]);
  node('body', 'all', [0, WAIST, 0]);
  node('head', 'body', [0, NECK, 0]);
  node('plate', 'head', PLATE);

  // ---- belly: a round pot with a steel gear wheel on it
  b.turned(
    [
      [0, -0.98],
      [0.9, -0.98],
      [1.12, -0.86, 1],
      [1.24, -0.34, 1],
      [1.24, -0.2],
      [1.24, 0.24],
      [1.2, 0.36, 1],
      [0.95, 0.44, 1],
      [0.9, 0.44],
    ],
    12,
    { at: at(0, 0, 0, 0, PI / 12) },
  );
  take('body', 'red', 'belly');
  b.plate(cog(SUN, PITCH - 0.1, PITCH + 0.085, 0.52, 0.32), -0.13, 0.13, {
    at: at(0, 0, 0, -PI / 2, 0, 0),
    bevel: 0.02,
  });
  take('body', 'steel', 'gear', { axis: Y });
  b.turned(
    [
      [0.86, 0.42],
      [0.86, 0.66],
    ],
    28,
  );
  take('body', 'black', 'neck');
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.2, 0.05],
        [0.33, -0.03, 1],
        [0.37, -0.17, 1],
        [0.3, -0.2],
      ],
      18,
      { at: at(s * HIP[0], HIP[1] - 0.12, 0) },
    );
    take('body', 'black', 'hip ring');
  }
  // ---- head: one square block in two halves, a face as wide as he is
  const face8 = (z, q) =>
    [
      [-1.42, 0.3],
      [-1.12, 0.06],
      [1.12, 0.06],
      [1.42, 0.3],
      [1.42, 2.42],
      [1.16, 2.68],
      [-1.16, 2.68],
      [-1.42, 2.42],
    ].map(([x, y]) => [x * q, 1.37 + (y - 1.37) * q, z]);
  b.block([...face8(0.03, 1), ...face8(0.96, 1), ...face8(1.16, 0.88)], { bevel: 0.055, band: 0.09 });
  b.block([...face8(-0.03, 1), ...face8(-0.96, 1), ...face8(-1.18, 0.86)], { bevel: 0.055, band: 0.09 });
  take('head', 'red', 'head');
  b.block([...face8(-0.1, 0.97), ...face8(0.1, 0.97)], { bevel: 0.01 });
  b.plate(
    [
      [-1.16, 0.24],
      [1.16, 0.24],
      [1.16, 2.5],
      [-1.16, 2.5],
    ],
    1.1,
    1.2,
    { bevel: 0.02 },
  );
  take('head', 'black', 'gasket');
  b.turned(
    [
      [0.95, -0.02],
      [1.02, 0.0, 1],
      [1.02, 0.1],
    ],
    28,
  );
  take('head', 'black', 'neck ring');
  b.plate(
    [
      [-0.96, -1.11],
      [0.96, -1.11],
      [1.11, -0.96],
      [1.11, 0.96],
      [0.96, 1.11],
      [-0.96, 1.11],
      [-1.11, 0.96],
      [-1.11, -0.96],
    ],
    -0.14,
    0,
    { bevel: 0.05, band: 0.08 },
  );
  take('plate', 'yellow', 'face plate');
  [
    [-0.92, 0.92],
    [0.92, 0.92],
    [-0.92, -0.92],
    [0.92, -0.92],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, 0], r: 0.09, spin: 0.7 + i * 1.3 })));
  const face = makeFace('bomb', { node: 'plate', size: 2.18, x: 0, y: 0, z: 0 });
  parts.push(...face.parts);
  // The axle the world turns about, by his own account: a big hexagon nut on his crown.
  b.turned(
    [
      [0.7, 2.64],
      [0.7, 2.76, 1],
      [0.62, 2.82, 1],
      [0.3, 2.82],
    ],
    24,
  );
  take('head', 'blue', 'cap');
  b.plate(circle(0.36, 6), 2.8, 3.06, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.045 });
  take('head', 'brass', 'nut', { axis: Y });
  b.turned(
    [
      [0.19, 3.0],
      [0.19, 3.18, 1],
      [0.13, 3.22, 1],
      [0, 3.22],
    ],
    14,
  );
  take('head', 'steel', 'axle', { axis: Y });
  for (const s of [-1, 1])
    for (const [y, z] of [
      [0.62, 0.55],
      [2.12, 0.55],
      [0.62, -0.55],
      [2.12, -0.55],
    ])
      parts.push(...rivet('head', { at: [s * 1.42, y, z], out: [s, 0, 0], r: 0.085, n: 9, gap: false }));
  b.turned(
    [
      [0.6, 0],
      [0.6, 0.07, 1],
      [0.54, 0.11, 1],
      [0, 0.11],
    ],
    26,
    { at: at(0, 1.4, -1.18, -PI / 2, 0, 0) },
  );
  take('head', 'blue', 'key plate');
  const k = key('bomb', { parent: 'head', at: [0, 1.4, -1.29], out: [0, 0, -1], size: 1.35, n: 18 });
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- the ring: two blue plates with three pinions between them, three arms on its rim
  node('ring', 'body', [0, 0, 0]);
  for (const s of [-1, 1])
    b.turned(
      [
        [IN, s * 0.23 - 0.075],
        [OUT - 0.04, s * 0.23 - 0.075, 1],
        [OUT, s * 0.23 - 0.04, 1],
        [OUT, s * 0.23 + 0.04, 1],
        [OUT - 0.04, s * 0.23 + 0.075, 1],
        [IN, s * 0.23 + 0.075, 1],
        [IN, s * 0.23 - 0.075],
      ],
      48,
    );
  b.turned(
    [
      [OUT - 0.14, -0.2],
      [OUT - 0.1, 0],
      [OUT - 0.14, 0.2],
    ],
    48,
  );
  take('ring', 'blue', 'ring');
  for (let i = 0; i < 9; i++) {
    const a = TURN[0] + ((i + 0.5) * 2 * PI) / 9;
    parts.push(
      ...rivet('ring', {
        at: [sin(a) * 2.08, 0.305, cos(a) * 2.08],
        out: [0, 1, 0],
        r: 0.075,
        n: 8,
        kind: 'brass',
        gap: false,
      }),
    );
  }
  // The clasp that closes the ring, between two arms: a steel shoe over both plates, and in front a fat brass buckle with a cross pin.
  node('buckle', 'ring', [0, 0, 0], [0, CLASP, 0]);
  for (const s of [-1, 1]) b.box(0, s * 0.37, 2.1, 0.62, 0.12, 0.56, { bevel: 0.03 });
  b.box(0, 0, 2.36, 0.62, 0.84, 0.14, { bevel: 0.03 });
  take('buckle', 'steel', 'hook');
  b.box(0, 0, 2.48, 0.98, 0.84, 0.2, { bevel: 0.06 });
  take('buckle', 'brass', 'buckle');
  parts.push(...screw('buckle', { at: [0, 0, 2.58], r: 0.22, spin: 0.5, n: 20 }));
  for (let i = 0; i < 3; i++) {
    const a = TURN[i],
      sa = sin(a),
      ca = cos(a),
      r = BALL[i],
      P = 'pinion' + i,
      A = 'arm' + i,
      B = 'ball' + i,
      fat = 0.17 + 0.025 * i;
    node(P, 'ring', [sa * PC, 0, ca * PC]);
    b.plate(cog(PIN, PR - 0.1, PR + 0.075, 0.56, 0.3), -0.13, 0.13, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.015 });
    b.turned(
      [
        [0, -0.34],
        [0.12, -0.33, 1],
        [0.12, 0.33, 1],
        [0, 0.34],
      ],
      10,
    );
    take(P, 'brass', 'pinion', { axis: Y });
    for (const s of [-1, 1]) b.box(s * 0.27, 0, 2.36, 0.16, 0.56, 0.48, { at: at(0, 0, 0, 0, a, 0), bevel: 0.035 });
    take('ring', 'blue', 'ring');
    // In an arm's own space z points outward from the ring and -y hangs down; it turns on x.
    node(A, 'ring', [sa * HINGE, 0, ca * HINGE], [0, a, 0]);
    parts.push(...pin(A, { from: [-0.36, 0, 0], to: [0.36, 0, 0], r: 0.09, caps: 0.14, n: 12, bare: true }));
    b.box(0, -0.02, 0, 0.36, 0.38, 0.38, { bevel: 0.05 });
    b.turned(
      [
        [fat, -ARM + 0.05],
        [fat, -0.14],
      ],
      14,
    );
    take(A, 'blue', 'arm');
    b.turned(
      [
        [0.12, -ARM - 0.2],
        [r * 0.5, -ARM - 0.14, 1],
        [r * 0.52, -ARM + 0.0, 1],
        [r * 0.4, -ARM + 0.09, 1],
        [fat, -ARM + 0.1],
      ],
      22,
    );
    take(A, 'brass', 'cup', { axis: Y });
    // Each ball: two cast halves and a belt that sits askew, so that one sees it turn.
    node(B, A, [0, -ARM - r, 0]);
    const tilt = at(0, 0, 0, 0.45, 0, 0.3),
      line = [];
    for (let j = 0; j <= 14; j++) {
      const q = -PI / 2 + (j / 14) * PI;
      if (abs(sin(q)) < 0.2) continue;
      line.push([r * cos(q), r * sin(q)]);
    }
    b.turned(line.slice(0, line.length / 2), 28, { at: tilt });
    b.turned(line.slice(line.length / 2), 28, { at: tilt });
    take(B, 'steel', 'ball' + i);
    b.turned(
      [
        [r * 0.9, -r * 0.21],
        [r * 1.03, -r * 0.2, 1],
        [r * 1.05, -r * 0.13, 1],
        [r * 1.05, r * 0.13, 1],
        [r * 1.03, r * 0.2, 1],
        [r * 0.9, r * 0.21],
      ],
      32,
      { at: tilt },
    );
    take(B, 'blue', 'belt', {
      axis: [
        [0, 0, 0],
        [-sin(0.3), cos(0.3) * cos(0.45), sin(0.45)],
      ],
    });
  }
  boots({ nodes, parts, board: b, hip: HIP, ankle: ANKLE, rod: ROD });
  // A small guest, for "Helps" only.
  node('guest', 'all', [0, 0, 5]);
  const g = new T.BoxGeometry(2, 2, 2, 7, 7, 7),
    Q = g.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < Q.count; i++) {
    v.fromBufferAttribute(Q, i);
    v.multiplyScalar(1 / (abs(v.x) ** 5 + abs(v.y) ** 5 + abs(v.z) ** 5) ** 0.2);
    Q.setXYZ(i, v.x * 0.52, v.y * 0.46 + 0.46, v.z * 0.46);
  }
  g.computeVertexNormals();
  const guest = sponge(g, { color: '#f7c23a' });
  guest.visible = false;
  parts.push({ node: 'guest', mesh: guest, name: 'guest' });
  return {
    nodes,
    parts,
    face,
    guest,
    marks: marks(nodes, parts),
    mounts: [{ node: 'buckle', at: [0, 0, 2.55], r: 0.6 }],
    core: { node: 'plate', at: [0, 0, 0], r: 1.15 },
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 3.5, 0], r: 1.4, size: 0.34 } }],
  };
}
