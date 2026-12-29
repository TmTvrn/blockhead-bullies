// Tuba: a square red block that carries one huge round funnel over his head on a fat bent neck. 7.5 units tall, soles
// on y = 0, facing +z.
// Joints: all > body (middle of the block) > plate, cheekL/R (rubber, they fill with air), key, bell (the coupling
// behind his head, hinge on x;
//   this is where it comes off) > cork (sits in the throat). all > boots and legs; kite0/1 and wave0..2 (rings of
//     sound) for the moments that need them.
// The air has one way: key and works press it into the cheeks, from there through the neck, past the cork, out of the
// bell.
import * as T from 'three';
import { at } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { rubber } from '../../kit/stuff.js';
import { Board, boots } from '../../kit/acting/boots.js';
import { marks } from './marks.js';
const { cos, sin, PI } = Math,
  X = [
    [0, 0, 0],
    [1, 0, 0],
  ];
export const STAND = 2.62,
  PLATE = [0, 0.06, 1.22],
  HIP = [0.8, -1.28, 0],
  ANKLE = 0.84,
  ROD = 1.35,
  FEET = 1.12,
  CHEEK = [1.5, -0.3, 0.1],
  COUPLE = [0, 1.98, -1.42],
  AXIS = 1.42,
  THROAT = 0.45,
  LONG = 2.3;
const MOUTH = 1.72;
export const SEAT = 0.62; // AXIS: how high the middle line of the bell lies over the hinge
const WORN = {
  block: 0.915,
  bell: 0.84,
  neck: 0.86,
  elbow: 0.86,
  boot: 0.885,
  'face plate': 0.9,
  lip: 0.94,
  ear: 0.87,
};
// Half width of the bell at u (0 throat, 1 mouth).
const flare = (u) => 0.46 + 0.42 * u + (MOUTH - 0.88) * u ** 3.4;
export function makeModel() {
  const nodes = [],
    parts = [],
    b = new Board(WORN),
    node = (name, parent, p) => nodes.push({ name, parent, at: p, shade: name }),
    take = (n, kind, name, o) => parts.push(b.take(n, kind, name, o));
  node('all', undefined, [0, 0, 0]);
  node('body', 'all', [0, STAND, 0]);
  node('plate', 'body', PLATE);

  // ---- the block, in a front and a back half
  const oct = (z, k, w = 1.56, h = 1.36, c = 0.3) =>
    [
      [-w, -h + c],
      [-w + c, -h],
      [w - c, -h],
      [w, -h + c],
      [w, h - c],
      [w - c, h],
      [-w + c, h],
      [-w, h - c],
    ].map(([x, y]) => [x * k, y * k, z]);
  b.block([...oct(0.03, 1), ...oct(0.9, 1), ...oct(1.12, 0.88)], { bevel: 0.055, band: 0.09 });
  b.block([...oct(-0.03, 1), ...oct(-0.85, 1), ...oct(-1.1, 0.86)], { bevel: 0.055, band: 0.09 });
  take('body', 'red', 'block');
  b.block([...oct(-0.1, 0.97), ...oct(0.1, 0.97)], { bevel: 0.01 });
  b.plate(
    [
      [-1.2, -1.12],
      [1.2, -1.12],
      [1.2, 1.24],
      [-1.2, 1.24],
    ],
    1.08,
    1.17,
    { bevel: 0.02 },
  );
  take('body', 'black', 'gasket');
  b.plate(
    [
      [-1.0, -1.15],
      [1.0, -1.15],
      [1.15, -1.0],
      [1.15, 1.0],
      [1.0, 1.15],
      [-1.0, 1.15],
      [-1.15, 1.0],
      [-1.15, -1.0],
    ],
    -0.14,
    0,
    { bevel: 0.05, band: 0.08 },
  );
  take('plate', 'yellow', 'face plate');
  [
    [-0.96, 0.96],
    [0.96, 0.96],
    [-0.96, -0.96],
    [0.96, -0.96],
  ].forEach(([x, y], i) => parts.push(...screw('plate', { at: [x, y, 0], r: 0.09, spin: 0.4 + i * 1.7 })));
  const face = makeFace('walker', { node: 'plate', size: 2.24, x: 0, y: 0, z: 0 });
  parts.push(...face.parts);
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0.18, 0.02],
        [0.33, -0.04, 1],
        [0.38, -0.16, 1],
        [0.32, -0.2],
      ],
      18,
      { at: at(s * HIP[0], HIP[1] - 0.02, 0) },
    );
  }
  take('body', 'black', 'hip ring');
  // The cheeks: two ports in his sides, a thick lip round each, blue rubber in them.
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const m = at(s * 1.54, CHEEK[1], CHEEK[2], 0, 0, (-s * PI) / 2);
    b.turned(
      [
        [0.66, 0],
        [0.98, 0, 1],
        [1.0, 0.05, 1],
        [0.96, 0.17, 1],
        [0.88, 0.21, 1],
        [0.72, 0.18, 1],
        [0.66, 0.05],
      ],
      36,
      { at: m },
    );
    take('body', 'red', 'ear', {
      axis: [
        [s * 1.54, CHEEK[1], CHEEK[2]],
        [1, 0, 0],
      ],
    });
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + 0.3;
      parts.push(
        ...rivet('body', {
          at: [s * 1.73, CHEEK[1] + 0.9 * sin(a), CHEEK[2] + 0.9 * cos(a)],
          out: [s, 0, 0],
          r: 0.06,
          n: 8,
          gap: false,
        }),
      );
    }
    node('cheek' + n, 'body', [s * CHEEK[0], CHEEK[1], CHEEK[2]]);
    const cheek = rubber(new T.SphereGeometry(1, 36, 22));
    parts.push({ node: 'cheek' + n, mesh: cheek, name: 'cheek' });
  }
  // The neck: out of his back, up behind his head. One cast pipe with a collar at each end.
  b.hose(
    [
      [0, -0.35, -1.0],
      [0, -0.35, -1.4],
      [0, -0.28, -1.62],
      [0, -0.1, -1.74],
      [0, 0.15, -1.76],
      [0, 0.9, -1.66],
      [0, 1.5, -1.5],
      [0, COUPLE[1] - 0.12, -1.42],
    ],
    0.44,
    22,
    { steps: 26 },
  );
  take('body', 'blue', 'neck');
  b.turned(
    [
      [0.4, 0],
      [0.68, 0, 1],
      [0.7, 0.05, 1],
      [0.7, 0.16, 1],
      [0.64, 0.22, 1],
      [0.42, 0.22],
    ],
    30,
    { at: at(0, -0.35, -1.07, -PI / 2, 0, 0) },
  );
  take('body', 'brass', 'flange', {
    axis: [
      [0, -0.35, 0],
      [0, 0, 1],
    ],
  });
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    parts.push(
      ...rivet('body', {
        at: [0.56 * sin(a), -0.35 + 0.56 * cos(a), -1.29],
        out: [0, 0, -1],
        r: 0.06,
        n: 8,
        gap: false,
      }),
    );
  }
  // The coupling: a fork on the neck, a fat brass nut on either side of the hinge.
  const [, cy, cz] = COUPLE;
  for (const s of [-1, 1]) b.box(s * 0.56, cy - 0.12, cz, 0.18, 0.72, 0.56, { bevel: 0.05 });
  b.turned(
    [
      [0.4, 0],
      [0.62, 0, 1],
      [0.64, 0.05, 1],
      [0.64, 0.2, 1],
      [0.58, 0.25, 1],
      [0.4, 0.25],
    ],
    28,
    { at: at(0, cy - 0.58, cz - 0.03, 0.12, 0, 0) },
  );
  take('body', 'blue', 'fork');
  // Small key low on his back, under the pipe's elbow.
  const k = key('walker', { parent: 'body', at: [0, -0.98, -1.06], out: [0, 0, -1], size: 1.1, n: 18 });
  nodes.push(k.node);
  parts.push(...k.parts);

  // ---- the bell: elbow, funnel, lip. Red outside and inside, so that nobody takes it for a second face.
  node('bell', 'body', COUPLE);
  const flat = at(0, AXIS, 0, PI / 2, 0, 0),
    N = 12;
  b.turned(
    [
      [0, -0.5],
      [0.4, -0.5, 1],
      [0.4, 0.5, 1],
      [0, 0.5],
    ],
    22,
    { at: at(0, 0, 0, 0, 0, PI / 2) },
  );
  take('bell', 'steel', 'hinge', { axis: X });
  for (const s of [-1, 1])
    b.plate(
      Array.from({ length: 6 }, (_, i) => [0.36 * cos((i * PI) / 3), 0.36 * sin((i * PI) / 3)]),
      0.65,
      0.88,
      { at: at(0, 0, 0, 0, (s * PI) / 2, 0), bevel: 0.045 },
    );
  take('bell', 'brass', 'nut', { axis: X });
  for (const s of [-1, 1])
    parts.push(...screw('bell', { at: [s * 0.88, 0, 0], out: [s, 0, 0], r: 0.16, n: 18, spin: 0.7 }));
  b.hose(
    [
      [0, 0.05, 0],
      [0, 0.55, 0],
      [0, 0.95, 0.02],
      [0, 1.22, 0.12],
      [0, AXIS - 0.03, 0.3],
      [0, AXIS, 0.5],
    ],
    0.43,
    22,
    { steps: 20 },
  );
  take('bell', 'blue', 'elbow');
  const out = [],
    inn = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      r = flare(u);
    out.push([r + 0.09, THROAT + LONG * u]);
    inn.unshift([r - 0.06, THROAT + LONG * u]);
  }
  b.turned([[0.42, THROAT], ...out, ...inn], 44, { at: flat });
  take('bell', 'red', 'bell', {
    axis: [
      [0, AXIS, 0],
      [0, 0, 1],
    ],
  });
  b.turned(
    [
      [0, SEAT - 0.06],
      [0.52, SEAT - 0.06],
    ],
    24,
    { at: flat },
  );
  take('bell', 'dark', 'throat');
  {
    const l = [];
    for (let i = 0; i <= 12; i++) {
      const a = -PI * 0.75 + (i / 12) * 1.75 * PI;
      l.push([MOUTH + 0.04 + 0.15 * cos(a), THROAT + LONG + 0.15 * sin(a)]);
    }
    b.turned(l, 48, { at: flat });
    b.turned(
      [
        [0.44, THROAT - 0.12],
        [0.6, THROAT - 0.1, 1],
        [0.62, THROAT + 0.1, 1],
        [0.58, THROAT + 0.16, 1],
        [0.44, THROAT + 0.16],
      ],
      28,
      { at: flat },
    );
    take('bell', 'brass', 'lip', {
      axis: [
        [0, AXIS, 0],
        [0, 0, 1],
      ],
    });
  }
  node('cork', 'bell', [0, AXIS, SEAT + 0.15]);
  b.turned(
    [
      [0, -0.22],
      [0.36, -0.22, 1],
      [0.4, -0.18, 1],
      [0.44, 0.2, 1],
      [0.38, 0.26, 1],
      [0, 0.26],
    ],
    20,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take('cork', 'blue', 'cork');

  boots({ nodes, parts, board: b, hip: HIP, ankle: ANKLE, rod: ROD, size: FEET });
  // Two toy kites, for "Helps" only, and the rings of a note.
  const kites = ['#1b45b8', '#d8261c'].map((c, i) => {
    node('kite' + i, 'all', [0, 6, 0]);
    const g = new T.BufferGeometry(),
      p = [],
      quad = (z) => [
        [0, 1.0, 0],
        [0.75, 0.16, z],
        [0, -0.85, 0],
        [-0.75, 0.16, z],
      ],
      q = quad(-0.14),
      hub = [0, 0.12, 0.06],
      tail = [
        [0, -0.85, 0],
        [0.14, -1.05, 0],
        [-0.14, -1.05, 0],
        [0, -1.2, 0],
        [0.14, -1.4, 0],
        [-0.14, -1.4, 0],
      ];
    for (let j = 0; j < 4; j++) p.push(...hub, ...q[(j + 1) % 4], ...q[j]);
    p.push(...tail.flat());
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: 0.6, side: T.DoubleSide }));
    mesh.castShadow = true;
    mesh.visible = false;
    parts.push({ node: 'kite' + i, mesh, name: 'kite' });
    return mesh;
  });
  const waves = [0, 1, 2].map((i) => {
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
  // goes out instead of flying when he bursts, see kit/burst.js
  for (const p of parts) if (['wave'].includes(p.name)) p.mesh.userData.stays = true;
  return {
    nodes,
    parts,
    face,
    kites,
    waves,
    marks: marks(nodes, parts),
    mounts: [{ node: 'bell', at: [0, 0, 0], r: 0.75 }],
    core: { node: 'plate', at: [0, 0, 0], r: 1.2 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 1.9, 0.6], r: 1.4, size: 0.34 } }],
  };
}
