// Snapper: a trap that thinks it is invisible. A block of a head slides up and down in a low red dish; two thick
// half-moon jaws are hinged on the rims of the dish, left and right, so shut they stand beside his cheeks and never
// cross his face. A bait button sits on his head:
// it opens the jaws, and with no hands there is only one way to press it: stand on it.
// Joints: all (topples) > body (the dish) > head > button; body > jaw0/1 (z); all > leg0/1 (sleeve at the hip), rod0/1
// (at the ankle), foot0/1.
//   0 is his right (-x), 1 his left.
// How to disarm him: one brass pin head at the front end of each jaw hinge (`mounts`), knee height, pointing at you
// while he is stuck.
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { screw, bolt, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
import * as T from 'three';
import { sponge } from '../../kit/stuff.js';
const { sin, cos, PI } = Math,
  both = [-1, 1],
  ZX = -PI / 2;
// Bottom of the dish when he stands; how far the head stands above it and ducks; hinge of a jaw [x, y]; reach and half
// length of a jaw.
export const MID = 1.05,
  UP = 0.86,
  DUCK = 0.8,
  PIN = [1.62, 0.66],
  REACH = 2.0,
  HALF = 1.5,
  HIP = [0.8, 0.14, 0.42],
  ANKLE = 0.5,
  TALL = 2.1,
  KNOB = 0.36,
  PRESS = 0.2,
  SHUT = 1.74;
const oct = (w, z, c) => [
  [w, z - c],
  [w - c, z],
  [-w + c, z],
  [-w, z - c],
  [-w, -z + c],
  [-w + c, -z],
  [w - c, -z],
  [w, -z + c],
];
const flat = (y = 0) => at(0, y, 0, ZX, 0, 0); // a plate lies down: its z looks up, its y looks back

export function makeModel() {
  const nodes = [
      { name: 'all', at: [0, 0, 0] },
      { name: 'body', parent: 'all', at: [0, MID, 0] },
      { name: 'head', parent: 'body', at: [0, UP, 0] },
      { name: 'button', parent: 'head', at: [0, TALL, 0], shade: 'head' },
    ],
    parts = [],
    b = new Board(),
    take = (...a) => parts.push(b.take(...a));
  dish(b, parts, take, nodes);
  head(b, parts, take);
  both.forEach((s, i) => {
    jaw(b, nodes, take, s, i);
    leg(b, nodes, take, s, i);
  });
  // The little one of `Helps`: a yellow sponge with two eyes, no paint of his own, seen only there.
  nodes.push({ name: 'chum', parent: 'all', at: [0, 1, 0] });
  const g = new T.BoxGeometry(0.76, 0.76, 0.62, 3, 3, 3),
    P = g.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).multiplyScalar(0.74 + 0.123 / v.length());
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const chum = sponge(g, { color: '#f2c531' }),
    eyes = new T.InstancedMesh(
      new T.SphereGeometry(0.1, 10, 8),
      new T.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.15 }),
      2,
    );
  both.forEach((s, i) => eyes.setMatrixAt(i, new T.Matrix4().setPosition(s * 0.15, 0.08, 0.27)));
  chum.add(eyes);
  parts.push({ node: 'chum', mesh: chum, name: 'chum' });
  const face = makeFace('saw', { node: 'head', size: 1.86, y: 1.06, z: 1.1 });
  parts.push(...face.parts);
  const scars = marks(nodes, parts);
  rub(parts);
  return {
    nodes,
    parts,
    face,
    marks: scars,
    core: { node: 'head', at: [0, 1.06, 1.1], r: 1 },
    mounts: both.map((s, i) => ({ node: 'jaw' + i, at: [0, 0, HALF + 0.2], r: 0.45 })),
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 3.0, 0], r: 1.4, size: 0.36 } }],
  };
}

function dish(b, parts, take, nodes) {
  const ring = (y, w, z, c) => oct(w, z, c).map(([x, k]) => [x, y, k]);
  b.block([...ring(0, 1.16, 1.08, 0.36), ...ring(0.36, 1.5, 1.42, 0.46)], { bevel: 0.06 });
  b.plate(oct(1.5, 1.42, 0.46), 0.33, 0.98, { at: flat(), bevel: 0.055, band: 0.03 }, [oct(1.24, 1.17, 0.26)]);
  take('body', 'red', 'dish');
  // The hinges of the jaws: a bracket on each side with two knuckles.
  for (const s of both)
    for (const z of [-0.72, 0.72]) {
      b.box(s * 1.54, PIN[1] - 0.06, z, 0.26, 0.34, 0.5, { bevel: 0.04 });
      b.turned(
        [
          [0, -0.25],
          [0.2, -0.25, 1],
          [0.2, 0.25, 1],
          [0, 0.25],
        ],
        14,
        { at: at(s * PIN[0], PIN[1], z, PI / 2, 0, 0) },
      );
    }
  take('body', 'black', 'knuckles');
  b.plate(oct(1.2, 1.13, 0.26), 0.3, 0.42, { at: flat(), bevel: 0.01, bareSides: true });
  take('body', 'dark', 'floor');
  b.box(0, -0.03, 0, 2.05, 0.16, 1.9, { bevel: 0.04 });
  both.forEach((s, i) =>
    b.turned(
      [
        [0.28, -0.26],
        [0.42, -0.2, 1],
        [0.44, 0.05],
      ],
      18,
      { at: at(s * HIP[0], HIP[1], (i ? 1 : -1) * HIP[2]) },
    ),
  );
  take('body', 'black', 'seat');
  for (const s of both)
    parts.push(...bolt('body', { at: [s * 0.78, 0.66, 1.42], out: [0, 0, 1], r: 0.13, gap: false }));
  const k = key('bomb', { parent: 'body', at: [0, 0.62, -1.42], out: [0, 0, -1], size: 1.35 });
  nodes.push(k.node);
  parts.push(...k.parts);
}

function head(b, parts, take) {
  const w = 1.14,
    d = 0.92,
    c = 0.2,
    shell = [
      ...oct(w, d, c).map(([x, z]) => [x, 0, z]),
      ...oct(w, d, c).map(([x, z]) => [x, TALL - 0.24, z]),
      ...oct(w - 0.2, d - 0.2, c).map(([x, z]) => [x, TALL - 0.02, z]),
    ];
  b.block(shell, { bevel: 0.06 });
  b.block(
    [...oct(1.0, 0.78, 0.2).map(([x, z]) => [x, 0.02, z]), ...oct(1.0, 0.78, 0.2).map(([x, z]) => [x, -0.14, z])],
    { bevel: 0.03 },
  );
  take('head', 'red', 'head');
  const cut = (h, k) => [
    [-h + k, -h],
    [h - k, -h],
    [h, -h + k],
    [h, h - k],
    [h - k, h],
    [-h + k, h],
    [-h, h - k],
    [-h, -h + k],
  ];
  b.plate(
    cut(0.98, 0.12).map(([x, y]) => [x, y + 1.06]),
    0.9,
    1.1,
    { bevel: 0.045, band: 0.05 },
  );
  take('head', 'yellow', 'face plate');
  [
    [-0.84, 0.22],
    [0.84, 0.22],
    [-0.84, 1.9],
    [0.84, 1.9],
  ].forEach(([x, y], i) => parts.push(...screw('head', { at: [x, y, 1.1], r: 0.09, spin: i * 1.3 + 0.4, n: 12 })));
  b.turned(
    [
      [0.56, -0.04],
      [0.56, 0.08, 1],
      [0.48, 0.12, 1],
      [0.4, 0.12],
    ],
    20,
    { at: at(0, TALL, 0) },
  );
  take('head', 'black', 'button ring');
  b.turned(
    [
      [0.4, -0.2],
      [0.4, KNOB - 0.09, 1],
      [0.32, KNOB, 1],
      [0, KNOB],
    ],
    22,
  );
  take('button', 'red', 'button');
}

// A half moon, thick as a boot sole. Flat out it lies in x/z; its teeth lean up, so that they meet over his head when
// it is shut.
function jaw(b, nodes, take, s, i) {
  const n = 'jaw' + i,
    N = 12,
    lie = at(0, 0, 0, PI / 2, 0, 0),
    arc = (R, H, x0 = 0.1) => [
      [s * x0, H],
      ...Array.from({ length: N + 1 }, (_, k) => {
        const a = (k / N) * PI;
        return [s * (0.28 + (R - 0.28) * sin(a)), H * cos(a)];
      }),
      [s * x0, -H],
    ];
  nodes.push({ name: n, parent: 'body', at: [s * PIN[0], PIN[1], 0], shade: n });
  b.plate(arc(REACH, HALF), -0.17, 0.17, { at: lie, bevel: 0.07 });
  b.plate(arc(REACH - 0.42, HALF - 0.42, 0.42), -0.24, 0.24, { at: lie, bevel: 0.05 });
  for (const z of [-0.2, 0.2])
    b.turned(
      [
        [0, -0.24],
        [0.2, -0.24, 1],
        [0.2, 0.24, 1],
        [0, 0.24],
      ],
      14,
      { at: at(0, 0, z, PI / 2, 0, 0) },
    );
  for (const z of [-1.24, 1.24])
    b.turned(
      [
        [0, -0.24],
        [0.2, -0.24, 1],
        [0.2, 0.24, 1],
        [0, 0.24],
      ],
      14,
      { at: at(0, 0, z, PI / 2, 0, 0) },
    );
  take(n, 'blue', 'jaw');
  for (let k = 0; k < 4; k++) {
    const a = PI * (0.2 + k * 0.2),
      x = s * (0.28 + (REACH - 0.28) * sin(a)),
      z = HALF * cos(a);
    const nx = s * sin(a) * HALF,
      nz = cos(a) * REACH,
      l = Math.hypot(nx, nz),
      m = at(x, 0, z, 0, Math.atan2(nx / l, nz / l), 0); // z of the tooth looks out of the rim
    b.block(
      [
        [-0.3, -0.15, -0.2],
        [0.3, -0.15, -0.2],
        [-0.3, 0.2, -0.2],
        [0.3, 0.2, -0.2],
        [-0.27, -0.12, 0.14],
        [0.27, -0.12, 0.14],
        [-0.06, 0.52, 0.42],
        [0.06, 0.52, 0.42],
        [-0.08, 0.5, 0.24],
        [0.08, 0.5, 0.24],
      ],
      { at: m, bevel: 0.035 },
    );
  }
  take(n, 'steel', 'teeth');
  // The pin: a six-sided brass head as big as a fist in front, a plain steel end behind.
  b.turned(
    [
      [0.12, 1.4],
      [0.12, 1.5],
      [0.31, 1.5, 1],
      [0.31, 1.62, 1],
      [0.24, 1.65, 1],
      [0.24, 1.84, 1],
      [0.18, 1.89, 1],
      [0, 1.89],
    ],
    6,
    { at: at(0, 0, 0, PI / 2, 0, 0) },
  );
  take(n, 'brass', 'pin head', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  b.turned(
    [
      [0, 1.46],
      [0.17, 1.46],
      [0.17, 1.55, 1],
      [0.1, 1.59, 1],
      [0, 1.59],
    ],
    12,
    { at: at(0, 0, 0, -PI / 2, 0, 0) },
  );
  take(n, 'steel', 'pin end', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
}

function leg(b, nodes, take, s, i) {
  const N = (n) => n + i;
  nodes.push(
    { name: N('leg'), parent: 'all', at: [s * HIP[0], MID + HIP[1], (i ? 1 : -1) * HIP[2]], shade: N('l') },
    { name: N('rod'), parent: 'all', at: [s * 0.95, ANKLE, 0], shade: N('f') },
    { name: N('foot'), parent: 'all', at: [s * 0.95, ANKLE, 0], turn: [0, s * 0.25, 0], shade: N('f') },
  );
  b.turned(
    [
      [0, -0.56],
      [0.33, -0.56, 1],
      [0.38, -0.5, 1],
      [0.38, -0.34, 1],
      [0.33, -0.3],
      [0.33, 0],
      [0.24, 0.24],
      [0, 0.32],
    ],
    18,
  );
  take(N('leg'), 'blue', 'sleeve');
  b.turned(
    [
      [0.32, -0.12],
      [0.3, 0.12],
      [0.24, 0.2],
      [0.24, 0.9],
      [0, 0.9],
    ],
    16,
  );
  take(N('rod'), 'black', 'ankle');
  const Y = (y) => y - ANKLE,
    plan = (w, back, mid, tip, y, nose = 0.72) =>
      both.flatMap((e) => [
        [e * w, Y(y), back],
        [e * w, Y(y), mid],
        [e * w * nose, Y(y), tip],
      ]);
  b.plate(
    [
      [-0.68, -0.7],
      [0.68, -0.7],
      [0.68, 0.7],
      [0.48, 1.1],
      [-0.48, 1.1],
      [-0.68, 0.7],
    ].map(([x, z]) => [x, -z]),
    Y(0),
    Y(0.14),
    { at: flat(), bevel: 0.03 },
  );
  take(N('foot'), 'black', 'sole');
  b.block(
    [
      ...plan(0.65, -0.67, 0.68, 1.06, 0.12),
      ...plan(0.63, -0.64, 0.64, 1.0, 0.36),
      ...plan(0.48, -0.48, 0.24, 0.4, 0.62, 0.85),
    ],
    { bevel: 0.055 },
  );
  take(N('foot'), 'blue', 'boot');
  b.block(
    both.flatMap((e) => [
      [e * 0.48, Y(0.13), 1.1],
      [e * 0.48, Y(0.42), 1.06],
      [e * 0.42, Y(0.54), 0.74],
      [e * 0.6, Y(0.13), 0.88],
    ]),
    { bevel: 0.04 },
  );
  take(N('foot'), 'blue', 'toe cap');
}
