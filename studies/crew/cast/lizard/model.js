// The sneak ("lizard" on the roster): a hooded red head on a leaning trunk, a cable winch for a chin, a clock spring for a tail.
// Every joint hangs straight on `all` and is drawn round its own origin (acting.js carries each part itself, so any of them can come off).
//   body  trunk, origin between the hips        head  pivot in the neck; plate, hood and the two chin plates that hold the drum
//   drum  cable drum, axle along x              pin   brass T-pin through the left chin plate into the axle: the mount
//   plug  brass swivel, +z to its rubber cup (cup is a mesh of its own, so that it can squash)      jaw  grips the root of the tail, turns on a ball      tip  weight on the end of the tail
//   thigh, shin (hang down -y from their hinge), foot (origin on the floor under the ankle)
//   well, kid  what he helps with later
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt as hex } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { Strip, Rope, wraps, REEL_R, TURNS, PITCH } from './spring.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { PI, sin, cos } = Math;
export const LEG = 1.2; // legs and boots are drawn at 1 and made this much larger as a whole
export const BODY = [0, 2.38, -0.45],
  NECK = [0, 1.3, 0.5],
  HIP = [0.94, -0.1, 0.0],
  FOOTX = 1.1,
  ANKLE = 0.76 * LEG,
  THIGH = 0.94 * LEG,
  SHIN = 0.92 * LEG;
export const DRUM = [0, -0.44, 1.0],
  EYE = [0, -0.44, 1.72],
  ROOT = [0, 0.12, -1.42]; // drum and cable eye in the head's space, root of the tail in the body's
export const STEM = 0.36,
  DEEP = 0.45,
  RIM = 0.74; // of the cup: from the cable eye at 0 to its root, its depth, its radius
export const SOLE = [0.52, -0.6, 0.66, 1.0].map((v) => v * LEG); // half width, heel, where the nose begins, tip
export const FACE = [0, 1.2, 1.56],
  PLATE = 1.1;
const bolt = (n, o) => hex(n, o).slice(0, 1),
  flat = at(0, 0, 0, -PI / 2, 0, 0),
  side = at(0, 0, 0, 0, -PI / 2, 0); // drawn in [x, -z] lying down; drawn in [z, y] with x = -depth
const oct = (w, z0, z1, c, y) => [
  [w - c, y, z1],
  [w, y, z1 - c],
  [w, y, z0 + c],
  [w - c, y, z0],
  [c - w, y, z0],
  [-w, y, z0 + c],
  [-w, y, z1 - c],
  [c - w, y, z1],
];
export function makeModel() {
  const nodes = [{ name: 'all', at: [0, 0, 0] }],
    parts = [],
    b = new Board();
  const node = (name, p) => nodes.push({ name, parent: 'all', at: p }),
    add = (n, kind, name, o) => parts.push(b.take(n, kind, name, o)),
    own = (n, mesh, name) => {
      mesh.name = name;
      parts.push({ node: n, mesh, name });
      return mesh;
    };
  const head = BODY.map((v, i) => v + NECK[i]),
    over = (o) => head.map((v, i) => v + o[i]);
  node('body', BODY);
  node('head', head);
  node('drum', over(DRUM));
  node('pin', over([1.26, DRUM[1], DRUM[2]]));
  node('plug', over(EYE));
  node('tip', [0, 4, -3]);

  // ---- trunk: hips, a groove, a chest that leans forward
  b.block([...oct(0.74, -0.72, 0.5, 0.24, -0.52), ...oct(1.0, -1.0, 0.68, 0.32, -0.05)], { bevel: 0.05 });
  add('body', 'red', 'belly');
  b.block([...oct(0.93, -0.93, 0.62, 0.3, -0.1), ...oct(0.93, -0.93, 0.62, 0.3, 0.12)], { bevel: 0.015 });
  add('body', 'black', 'waist');
  b.block(
    [...oct(1.06, -1.08, 0.76, 0.34, 0.07), ...oct(1.1, -1.05, 0.86, 0.36, 0.42), ...oct(0.7, -0.45, 0.88, 0.24, 1.14)],
    { bevel: 0.05, band: 0.1 },
  );
  add('body', 'red', 'chest');
  b.turned(
    [
      [0.62, -0.18],
      [0.66, -0.14, 1],
      [0.66, 0.0, 1],
      [0.6, 0.05, 1],
      [0.42, 0.06],
    ],
    20,
    { at: at(0, 1.2, 0.36, 0.2) },
  );
  add('body', 'brass', 'collar', {
    axis: [
      [0, 1.2, 0.36],
      [0, 1, 0.2],
    ],
  });
  // Hips: a black yoke with the axle through it.
  for (const s of [-1, 1]) {
    b.block(
      [
        [0.5, -0.34, -0.3],
        [0.5, -0.34, 0.3],
        [0.5, 0.06, -0.3],
        [0.5, 0.06, 0.3],
        [0.62, -0.42, -0.24],
        [0.62, -0.42, 0.24],
      ]
        .flatMap(([x, y, z]) => [[s * x * 0.2, y - 0.1, z]])
        .concat([
          [s * 0.66, -0.4, -0.28],
          [s * 0.66, -0.4, 0.28],
          [s * 0.66, 0.02, -0.28],
          [s * 0.66, 0.02, 0.28],
        ]),
      { bevel: 0.03 },
    );
  }
  add('body', 'black', 'hip block');
  b.turned(
    [
      [0.13, -1.2],
      [0.13, 1.2],
    ],
    12,
    { at: at(HIP[0] * 0, HIP[1] - 0.06, 0, 0, 0, PI / 2) },
  );
  add('body', 'steel', 'hip axle', {
    axis: [
      [0, HIP[1], 0],
      [1, 0, 0],
    ],
  });
  // Root of the tail: a steel ball in a red socket; the black jaw that grips the spring turns on it, so the tail may point anywhere.
  b.block(
    [
      [-0.56, -0.36, -0.9],
      [0.56, -0.36, -0.9],
      [-0.56, 0.52, -0.95],
      [0.56, 0.52, -0.95],
      [-0.42, -0.24, -1.26],
      [0.42, -0.24, -1.26],
      [-0.42, 0.44, -1.26],
      [0.42, 0.44, -1.26],
    ],
    { bevel: 0.05 },
  );
  add('body', 'red', 'tail bracket');
  b.turned(
    [
      [0, -0.36],
      [0.2, -0.3],
      [0.33, -0.15],
      [0.36, 0],
      [0.33, 0.15],
      [0.2, 0.3],
      [0, 0.36],
    ],
    16,
    { at: at(...ROOT) },
  );
  add('body', 'steel', 'tail ball', { axis: [ROOT, [0, 1, 0]] });
  node(
    'jaw',
    BODY.map((v, i) => v + ROOT[i]),
  );
  b.block(
    [
      [0.4, 0.34, -0.2],
      [0.64, 0.46, -0.42],
      [0.64, 0.42, -0.98],
    ].flatMap(([x, y, z]) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [i * x, k * y, z]))),
    { bevel: 0.05 },
  );
  add('jaw', 'black', 'tail jaw');
  for (const s of [-1, 1])
    parts.push(
      ...bolt('jaw', { at: [s * 0.36, 0.445, -0.7], out: [0, 1, 0], r: 0.14, kind: 'brass', gap: false }),
      ...rivet('body', { at: [s * 1.08, 0.36, -0.1], out: [s, 0.1, 0], r: 0.09, n: 10, gap: false }),
    );

  // ---- head: one big casting under a hood whose lip stands out over the face like a cap pulled down
  b.block(
    [
      ...oct(1.34, -1.0, 1.3, 0.3, -0.12),
      ...oct(1.42, -1.16, 1.36, 0.34, 0.3),
      ...oct(1.42, -1.16, 1.36, 0.34, 1.7),
      ...oct(1.18, -0.8, 1.3, 0.3, 2.28),
    ],
    { bevel: 0.055, band: 0.1 },
  );
  add('head', 'red', 'head');
  // Its lower rim runs down to the nape, so that from the side he wears a cowl with a tip at the back.
  {
    const two = (x, y, z) => [
      [-x, y, z],
      [x, y, z],
    ];
    b.block(
      [
        ...two(1.34, 2.2, 1.62),
        ...two(1.3, 2.5, 1.62),
        ...two(1.5, 2.12, 1.3),
        ...two(1.53, 1.3, -1.0),
        ...two(1.53, 1.72, -1.0),
        ...two(1.2, 1.2, -1.34),
        ...two(1.02, 2.86, 0.7),
        ...two(0.86, 2.86, -0.7),
        ...two(0.42, 2.62, -1.9),
        ...two(0.42, 2.36, -1.95),
      ],
      { bevel: 0.055, band: 0.1 },
    );
    add('head', 'red', 'hood');
    // The brim of the cap: a thick visor of its own, far out over the plate and hanging down at the front.
    b.block(
      [
        ...two(1.4, 2.27, 1.2),
        ...two(1.4, 2.45, 1.2),
        ...two(1.4, 2.16, 2.05),
        ...two(1.4, 2.34, 2.05),
        ...two(0.92, 2.05, 2.62),
        ...two(0.92, 2.22, 2.62),
      ],
      { bevel: 0.05, band: 0.1 },
    );
    add('head', 'red', 'brim');
  }
  b.turned(
    [
      [0.3, -0.34],
      [0.46, -0.24],
      [0.5, -0.06],
      [0.5, 0.05],
    ],
    18,
    { at: at(0, 0, -0.1) },
  );
  add('head', 'steel', 'neck ball', {
    axis: [
      [0, 0, 0],
      [0, 1, 0],
    ],
  });
  // The face plate.
  const [, fy, fz] = FACE,
    c = 0.25,
    plate = (s) =>
      [
        [-s + c, -s],
        [s - c, -s],
        [s, -s + c],
        [s, s - c],
        [s - c, s],
        [-s + c, s],
        [-s, s - c],
        [-s, -s + c],
      ].map(([x, y]) => [x, y + fy]);
  b.plate(plate(PLATE * 1.05), 1.28, 1.42, { bevel: 0.03 });
  add('head', 'black', 'mount');
  b.plate(plate(PLATE), 1.38, fz, { bevel: 0.06, band: 0.09 });
  add('head', 'yellow', 'face plate');
  [
    [-0.87, 0.87],
    [0.87, 0.87],
    [-0.87, -0.87],
    [0.87, -0.87],
  ].forEach(([x, y], i) => parts.push(...screw('head', { at: [x, y + fy, fz], r: 0.09, spin: 0.4 + i * 1.3, n: 14 })));
  const face = makeFace('saw', { node: 'head', size: 2.02, y: fy + 0.01, z: fz });
  parts.push(...face.parts);
  // Behind: a plain hatch with four bolts.
  b.plate(circle(0.5, 8, 0, 0.62, PI / 8), -1.24, -1.12, { bevel: 0.03 });
  add('head', 'black', 'hatch seat');
  b.plate(circle(0.44, 8, 0, 0.62, PI / 8), -1.36, -1.2, { bevel: 0.045 });
  add('head', 'red', 'hatch');
  for (let i = 0; i < 4; i++) {
    const q = (i / 4) * 2 * PI + PI / 4;
    parts.push(
      ...rivet('head', {
        at: [sin(q) * 0.29, 0.62 + cos(q) * 0.29, -1.36],
        out: [0, 0, -1],
        r: 0.075,
        n: 9,
        gap: false,
      }),
    );
  }

  // ---- the chin: two red plates carry the drum, a black beam under it carries the cable eye
  const [, dy, dz] = DRUM;
  for (const s of [-1, 1]) {
    b.plate(
      [
        [0.3, 0.02],
        [1.36, 0.02],
        [1.5, -0.12],
        [1.5, dy - 0.16],
        [1.2, dy - 0.62],
        [0.72, dy - 0.62],
        [0.36, dy - 0.24],
      ],
      -s * 1.02 - 0.11,
      -s * 1.02 + 0.11,
      { at: side, bevel: 0.045, band: 0.08 },
    );
    add('head', 'red', 'chin plate');
    b.turned(
      [
        [0.31, 0],
        [0.31, 0.06, 1],
        [0.27, 0.1, 1],
        [0.17, 0.1],
      ],
      16,
      { at: at(s * 1.12, dy, dz, 0, 0, (-s * PI) / 2) },
    );
    add('head', 'brass', 'bearing', {
      axis: [
        [0, dy, dz],
        [1, 0, 0],
      ],
    });
  }
  // Between them a red jaw round the drum: a lip under the face, a trough below. Without it the bare coil was a gray gap that cut his head off from far away.
  b.box(0, 0.0, 1.54, 1.86, 0.2, 0.16, { bevel: 0.04 });
  b.plate(
    [
      [1.6, dy - 0.2],
      [1.69, dy - 0.24],
      [1.69, dy - 0.42],
      [1.36, dy - 0.75],
      [0.8, dy - 0.75],
      [0.8, dy - 0.64],
      [1.29, dy - 0.64],
      [1.57, dy - 0.36],
    ],
    -0.92,
    0.92,
    { at: side, bevel: 0.04, band: 0.08 },
  );
  add('head', 'red', 'chin trough');
  b.box(0, dy - 0.45, 1.6, 0.5, 0.42, 0.18, { bevel: 0.04 });
  b.box(0, dy + 0.3, 0.4, 1.86, 0.3, 0.12, { bevel: 0.03 });
  add('head', 'black', 'chin beam');
  b.turned(
    [
      [0.17, -0.1],
      [0.32, -0.1, 1],
      [0.38, -0.05, 1],
      [0.38, 0.06, 1],
      [0.32, 0.12, 1],
      [0.22, 0.12, 1],
      [0.15, 0.02],
      [0.17, -0.1, 1],
    ],
    20,
    { at: at(...EYE.map((v, i) => v - (i > 1 ? 0.06 : 0)), PI / 2) },
  );
  add('head', 'brass', 'cable eye', { axis: [EYE, [0, 0, 1]] });

  // ---- the drum
  const w = (TURNS * PITCH) / 2 + 0.05,
    lie = { at: at(0, 0, 0, 0, 0, -PI / 2) },
    ax = {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    };
  {
    b.turned(
      [
        [REEL_R, -w],
        [REEL_R, w],
      ],
      20,
      lie,
    );
    for (const s of [-1, 1]) {
      const l = [
        [REEL_R, w],
        [0.56, w],
        [0.6, w + 0.03, 1],
        [0.6, w + 0.08, 1],
        [0.56, w + 0.11, 1],
        [0.12, w + 0.11],
      ];
      b.turned(s > 0 ? l : l.map(([r, y, e]) => [r, -y, e]).reverse(), 24, lie);
    }
    add('drum', 'steel', 'drum', ax);
    for (const s of [-1, 1]) {
      b.turned(
        [
          [0, w + 0.1],
          [0.22, w + 0.1],
          [0.22, w + 0.15, 1],
          [0.15, w + 0.17, 1],
          [0.13, w + 0.17],
          [0.13, w + 0.3, 1],
          [0, w + 0.3],
        ],
        12,
        { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
      );
      for (let i = 0; i < 5; i++) {
        const q = (i / 5) * 2 * PI;
        b.turned(
          [
            [0.07, w + 0.1],
            [0.07, w + 0.135, 1],
            [0, w + 0.14],
          ],
          7,
          { at: at(0, 0, 0, 0, 0, (-s * PI) / 2).multiply(at(sin(q) * 0.4, 0, cos(q) * 0.4)) },
        );
      }
    }
    add('drum', 'brass', 'drum hubs', ax);
  }
  const wrap = wraps();
  own('drum', wrap.mesh, 'wraps');
  // The pin: through plate and bearing, with a cross bar to pull it by.
  b.turned(
    [
      [0, -0.2],
      [0.1, -0.2],
      [0.1, 0.02],
      [0.19, 0.03, 1],
      [0.21, 0.07, 1],
      [0.21, 0.16, 1],
      [0.15, 0.2, 1],
      [0.09, 0.2],
      [0.09, 0.42, 1],
      [0, 0.43],
    ],
    14,
    lie,
  );
  b.turned(
    [
      [0, -0.34],
      [0.08, -0.34, 1],
      [0.1, -0.3, 1],
      [0.1, 0.3, 1],
      [0.08, 0.34, 1],
      [0, 0.34],
    ],
    12,
    { at: at(0.33, 0, 0) },
  );
  add('pin', 'brass', 'pin', {
    axis: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  });

  // ---- the cup: a short brass swivel, then a shallow thick suction cup of twelve flats in a wide steel hoop. A workshop tool.
  b.turned(
    [
      [0, -0.06],
      [0.14, -0.05, 1],
      [0.18, 0.0, 1],
      [0.18, 0.1, 1],
      [0.15, 0.14],
      [0.27, 0.15, 1],
      [0.31, 0.19, 1],
      [0.31, 0.33, 1],
      [0.27, 0.37, 1],
      [0, 0.4],
    ],
    12,
    { at: at(0, 0, 0, PI / 2) },
  );
  add('plug', 'brass', 'swivel', {
    axis: [
      [0, 0, 0],
      [0, 0, 1],
    ],
  });
  const soft = (color, o) => new T.MeshPhysicalMaterial({ color, flatShading: true, ...o }),
    ring = (line, name) => {
      b.turned(line, 12, { at: at(0, 0, 0, PI / 2, PI / 12, 0) });
      return b.take('plug', 'blue', name).geometry;
    };
  const cup = own(
    'plug',
    new T.Mesh(
      ring(
        [
          [0.24, 0.0],
          [0.4, 0.0],
          [0.46, 0.05],
          [0.66, 0.2],
          [0.68, 0.24],
          [0.6, 0.4],
          [0.58, DEEP],
          [0.5, DEEP],
          [0.47, 0.38],
          [0.43, 0.24],
          [0.35, 0.24],
          [0.33, 0.35],
          [0.2, 0.35],
          [0.18, 0.24],
          [0, 0.24],
        ],
        'cup',
      ),
      soft('#1b46b4', { roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.5, vertexColors: true }),
    ),
    'cup',
  );
  cup.position.z = STEM;
  {
    const P = cup.geometry.attributes.position,
      C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const r = Math.hypot(P.getX(i), P.getY(i)),
        z = P.getZ(i);
      C.fill(z > 0.21 && r < 0.485 && z < 0.36 ? (z > 0.33 ? 1 : 0.12) : 1, i * 3, i * 3 + 3);
    }
    cup.geometry.setAttribute('color', new T.BufferAttribute(C, 3));
  }
  const hoop = new T.Mesh(
    ring(
      [
        [0.62, 0.13],
        [0.71, 0.14],
        [0.74, 0.17],
        [0.74, 0.37],
        [0.71, 0.41],
        [0.57, 0.41],
      ],
      'hoop',
    ),
    soft('#b9bcc2', { metalness: 1, roughness: 0.38 }),
  );
  hoop.name = 'hoop';
  cup.add(hoop);
  for (const x of [cup, hoop]) x.castShadow = x.receiveShadow = true;

  // ---- weight on the end of the tail: a red block in a brass shoe. Local: the strip comes in from -y, its width along x.
  b.block(
    [
      [-0.44, 0.0],
      [0.44, 0.0],
      [0.44, 0.22],
      [-0.44, 0.22],
    ].flatMap(([x, y]) => [-0.23, 0.23].map((z) => [x, y - 0.16, z])),
    { bevel: 0.035 },
  );
  add('tip', 'brass', 'shoe');
  b.block(
    [
      [0.46, 0.04, 0.24],
      [0.5, 0.2, 0.28],
      [0.5, 0.42, 0.28],
      [0.32, 0.6, 0.18],
    ].flatMap(([x, y, z]) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [i * x, y, k * z]))),
    { bevel: 0.05, band: 0.08 },
  );
  add('tip', 'red', 'weight');

  const strip = new Strip();
  own('all', strip.mesh, 'mainspring');
  const rope = new Rope();
  own('all', rope.mesh, 'cable');

  // Light through his seams, only when he is about to burst: round the face, under the head, in the waist.
  const seams = [];
  {
    const lit = (n, geometry) => {
        const m = own(n, new T.Mesh(geometry, new T.MeshBasicMaterial({ color: '#ffffff' })), 'seam');
        m.visible = false;
        seams.push(m);
      },
      sq = (s) =>
        [
          [-s + 0.3, -s],
          [s - 0.3, -s],
          [s, -s + 0.3],
          [s, s - 0.3],
          [s - 0.3, s],
          [-s + 0.3, s],
          [-s, s - 0.3],
          [-s, -s + 0.3],
        ].map(([x, y]) => [x, y + fy]);
    b.plate(sq(1.25), 1.3, 1.395, { bevel: 0.005 }, [sq(1.12)]);
    b.block([...oct(1.3, -0.98, 1.28, 0.3, -0.2), ...oct(1.3, -0.98, 1.28, 0.3, -0.1)], { bevel: 0.01 });
    lit('head', b.take('head', 'yellow', 'seam').geometry);
    b.block([...oct(0.985, -0.99, 0.68, 0.31, -0.04), ...oct(0.985, -0.99, 0.68, 0.31, 0.06)], { bevel: 0.01 });
    lit('body', b.take('body', 'yellow', 'seam').geometry);
  }

  // ---- legs. Hinges run along x. Lengths here are those of the drawing: the finished parts grow by LEG.
  const th = THIGH / LEG,
    sh = SHIN / LEG,
    legs = parts.length;
  const hinge = (y, wide, r) =>
    b.turned(
      [
        [r * 0.5, -wide],
        [r, -wide, 1],
        [r + 0.025, -wide + 0.03, 1],
        [r + 0.025, wide - 0.03, 1],
        [r, wide, 1],
        [r * 0.5, wide],
      ],
      14,
      { at: at(0, y, 0, 0, 0, -PI / 2) },
    );
  const slab = (rows, x = 0) =>
    b.block(
      rows.flatMap(([y, w0, d, z = 0]) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [x + i * w0, y, z + k * d]))),
      { bevel: 0.045, band: 0.07 },
    );
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const hx = s * (HIP[0] + 0.12),
      A = 'thigh' + n,
      B = 'shin' + n,
      F = 'foot' + n;
    node(A, [hx, BODY[1] + HIP[1], BODY[2]]);
    node(B, [hx, BODY[1] + HIP[1] - THIGH, BODY[2]]);
    node(F, [s * FOOTX, 0, 0]);
    hinge(0, 0.24, 0.3);
    slab([
      [-0.02, 0.2, 0.28],
      [-0.4, 0.27, 0.33],
      [-0.68, 0.24, 0.24],
    ]);
    for (const d of [-1, 1])
      slab(
        [
          [-th - 0.2, 0.07, 0.2],
          [-0.56, 0.07, 0.25],
        ],
        d * 0.23,
      );
    add(A, 'blue', 'thigh');
    b.turned(
      [
        [0, 0.22],
        [0.2, 0.22],
        [0.22, 0.27, 1],
        [0.2, 0.32, 1],
        [0.1, 0.34, 1],
        [0, 0.34],
      ],
      14,
      { at: at(0, 0, 0, 0, 0, (-s * PI) / 2) },
    );
    hinge(-th, 0.37, 0.13);
    add(A, 'brass', 'leg pins', {
      axis: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    });
    hinge(0, 0.13, 0.2);
    slab([
      [-0.14, 0.13, 0.24],
      [-0.34, 0.25, 0.29],
      [-0.72, 0.22, 0.23],
    ]);
    add(B, 'blue', 'shin');
    b.turned(
      [
        [0, -sh - 0.17],
        [0.1, -sh - 0.14],
        [0.17, -sh],
        [0.13, -sh + 0.1],
        [0.12, -0.68],
      ],
      14,
    );
    add(B, 'steel', 'ankle', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
    const [W, heel, mid, toe] = SOLE.map((v) => v / LEG),
      foot = (g, y, nose = 0.8, h = 0) => [
        [-W + g, y, heel + g],
        [W - g, y, heel + g],
        [W - g, y, mid],
        [(W - g) * nose, y, toe - g - h],
        [-(W - g) * nose, y, toe - g - h],
        [-W + g, y, mid],
      ];
    b.plate(
      foot(0, 0).map(([a, , z]) => [a, -z]),
      0.035,
      0.14,
      { at: flat, bevel: 0.02 },
    );
    for (let i = 0; i < 3; i++) b.box(0, 0.03, -0.36 + i * 0.48, W * 1.5, 0.06, 0.24, { bevel: 0.012 });
    add(F, 'black', 'sole');
    b.block(
      [
        ...foot(0.02, 0.12),
        ...foot(0.03, 0.34, 0.8, 0.03),
        ...[
          [-1, 0.42],
          [1, 0.42],
          [1, -0.52],
          [-1, -0.52],
        ].map(([i, z]) => [i * (W - 0.09), 0.58, z]),
      ],
      { bevel: 0.05, band: 0.08 },
    );
    b.block(
      [-1, 1].flatMap((i) =>
        [-1, 1].flatMap((k) => [
          [i * 0.34, 0.54, k * 0.36 - 0.04],
          [i * 0.39, 0.8, k * 0.41 - 0.04],
        ]),
      ),
      { bevel: 0.045, band: 0.07 },
    );
    add(F, 'blue', 'boot');
    b.turned(
      [
        [0.28, 0.79],
        [0.28, 0.83, 1],
        [0.24, 0.85, 1],
        [0.14, 0.84],
      ],
      16,
    );
    add(F, 'black', 'cuff');
  }
  for (const p of parts.slice(legs)) p.geometry.scale(LEG, LEG, LEG);

  // ---- what he helps with: a well with a brass rim, and a little one who has fallen in
  node('well', [0, 0, 4]);
  node('kid', [0, 0, 4]);
  b.plate(circle(1.0, 8, 0, 0, PI / 8), 0, 0.2, { at: flat, bevel: 0.05 }, [circle(0.64, 8, 0, 0, PI / 8)]);
  b.plate(circle(0.9, 8, 0, 0, PI / 8), 0.18, 1.0, { at: flat, bevel: 0.03 }, [circle(0.66, 8, 0, 0, PI / 8)]);
  add('well', 'blue', 'well');
  b.plate(circle(1.02, 8, 0, 0, PI / 8), 0.98, 1.2, { at: flat, bevel: 0.05 }, [circle(0.64, 8, 0, 0, PI / 8)]);
  add('well', 'brass', 'rim');
  b.turned(
    [
      [0.7, 0.48],
      [0, 0.48],
    ],
    12,
  );
  add('well', 'dark', 'bottom');
  b.block(
    [
      [0.27, 0.12],
      [0.36, 0.26],
      [0.36, 0.56],
      [0.26, 0.68],
    ].flatMap(([r, y]) => [-1, 1].flatMap((i) => [-1, 1].map((k) => [i * r, y, k * r * 0.92]))),
    { bevel: 0.05 },
  );
  add('kid', 'yellow', 'little one');
  b.turned(
    [
      [0.3, 0.66],
      [0.33, 0.68, 1],
      [0.33, 0.74, 1],
      [0.29, 0.77, 1],
      [0, 0.78],
    ],
    14,
  );
  for (const s of [-1, 1]) b.box(s * 0.17, 0.07, 0.05, 0.22, 0.14, 0.36, { bevel: 0.035 });
  add('kid', 'blue', 'little hat and feet');
  for (const s of [-1, 1]) b.box(s * 0.14, 0.47, 0.325, 0.09, 0.15, 0.04, { bevel: 0.01 });
  b.box(0, 0.31, 0.33, 0.13, 0.06, 0.04, { bevel: 0.01 });
  add('kid', 'black', 'little eyes');

  const scars = marks(nodes, parts);
  rub(parts);
  const keep = { red: 0.92, blue: 0.91, yellow: 0.85 };
  for (const p of parts)
    if (keep[p.kind]) {
      const E = p.geometry.attributes.edge.array,
        k = p.node === 'kid' || p.node === 'well' ? 0.25 : keep[p.kind];
      for (let i = 0; i < E.length; i++) E[i] *= k;
    }
  for (const p of parts) if (['mainspring', 'cable', 'seam'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // The pin is out: a torn collar, and the spring it used to hold down.
  broke.stump(
    { nodes, parts },
    { after: 'pin', parent: 'head', at: [1.12, -0.44, 1.0], turn: broke.facing([1, 0, 0.15]) },
    (b, take) => {
      broke.torn(b, 0.3, { high: 0.4, n: 7, wide: 0.9, thick: 0.07, seed: 2 });
      take('brass', 'torn collar');
      broke.spring(b, { r: 0.13, high: 0.75, turns: 5, wire: 0.04, lean: 1 });
      take('steel', 'spring');
    },
  );
  return {
    nodes,
    parts,
    face,
    strip,
    rope,
    wrap,
    cup,
    seams,
    marks: scars,
    mounts: [{ node: 'pin', at: [0.2, 0, 0], r: 0.5, hits: 7 }],
    core: { node: 'head', at: FACE, r: 1.1 },
    sockets: [{ fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 3.3, 0.2], r: 1.4, size: 0.34 } }],
  };
}
