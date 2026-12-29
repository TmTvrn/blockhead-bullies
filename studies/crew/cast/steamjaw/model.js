// Steamjaw: a red brick with a big square face, and under it a wider blue drawer of a jaw that sticks out in front: a bulldog's underbite.
// Drawn standing at rest in his own space (soles on y = 0, facing +z, mouth shut) and moved into the space of its joint by `add`.
//
// Joints: all > body (an empty frame at the hips) > upper (the brick with the face) and lower (the jaw), both turning on the ONE hinge line H.
//   upper > roof (cap that rides up on the pressure); denture (gum with the three upper teeth, comes off in one piece); key; cylL/cylR > rodL/rodR.
//   body > capL, capR (brass hinge caps with their half of the axle: the mounts). lower > baby.
//   all > snack (the bent bolt he always chews), crumb, thighL.., shinL.., footL... The hips sit on the brick: acting reaches from there to the boots.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { sin, cos, PI, abs, sign, max, min } = Math;
export const H = [0, 2.15, -0.5],
  HIP = [2.36, 3.1, -1.3],
  BODY = [0, HIP[1], HIP[2]],
  FOOTX = 2.72,
  FOOTZ = -1.45,
  ANKLE = 0.86,
  THIGH = 1.52,
  SHIN = 1.52;
export const PEG = [2.24, 4.02, 0.5],
  EYE = [2.24, 1.5, 1.3]; // piston: where its cylinder hangs on the brick, where its rod holds the jaw
export const ROD = Math.hypot(PEG[1] - EYE[1], PEG[2] - EYE[2]);
export const SOLE = [0.6, -0.78, 0.45, 1.06]; // half width, heel, where the nose begins, tip (from the ankle)
export const MOUTH = [0, 1.12, 1.72]; // where the bolt lies when he has it inside
export const FRONT = 1.55,
  RIM = 1.95,
  ROOF = 5.08; // front of the brick, upper edge of the jaw, top of the cap
const side = at(0, 0, 0, 0, -PI / 2, 0),
  flat = at(0, 0, 0, -PI / 2, 0, 0); // plates drawn in [z, y] with x = -depth; plates drawn in [x, -z] lying down

export function makeModel() {
  const W = {
    all: [0, 0, 0],
    body: BODY,
    lower: H,
    upper: H,
    denture: [0, 1.8, 1.2],
    roof: [0, 4.78, -0.1],
    capL: [2.08, H[1], H[2]],
    capR: [-2.08, H[1], H[2]],
    baby: [0, 2.36, 1.3],
    snack: MOUTH,
    crumb: [1.5, 3.1, 2.0],
  };
  const nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]);
  const add = (name, kind, label = kind, o = {}) => {
    const p = b.take(name, kind, label, o.axis ? { ...o, axis: [local(name, o.axis[0]), o.axis[1]] } : o);
    p.geometry.translate(...W[name].map((v) => -v));
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label) => {
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const fix = (make, name, p, o) => parts.push(...make(name, { at: local(name, p), ...o }));
  node('all');
  node('body', 'all');
  node('upper', 'body');
  node('lower', 'body');
  node('capL', 'body');
  node('capR', 'body');
  node('denture', 'upper');
  node('roof', 'upper');
  node('baby', 'lower');
  node('snack', 'all');
  node('crumb', 'all');
  // Solid between two outlines from above, [x, z] at height y each.
  const slab = (lines, o) =>
    b.block(
      lines.flatMap(([l, y]) => l.map(([x, z]) => [x, y, z])),
      o,
    );
  const cut = (w, z0, z1, c, back = c) => [
    [-w, z0 + back],
    [-w + back, z0],
    [w - back, z0],
    [w, z0 + back],
    [w, z1 - c],
    [w - c, z1],
    [-w + c, z1],
    [-w, z1 - c],
  ];

  // ---- the brick: two castings bolted together over a black gasket, flat faces, one clipped corner all round
  slab(
    [
      [cut(1.7, -0.12, FRONT, 0.2, 0.02), 1.86],
      [cut(1.7, -0.12, FRONT, 0.2, 0.02), 4.62],
      [cut(1.62, -0.12, FRONT - 0.08, 0.18, 0.02), 4.74],
      [cut(1.6, -0.12, FRONT - 0.12, 0.18, 0.02), 1.76],
    ],
    { bevel: 0.05, band: 0.1 },
  );
  slab(
    [
      [cut(1.7, -1.85, -0.24, 0.02, 0.2), 1.98],
      [cut(1.7, -1.85, -0.24, 0.02, 0.2), 4.62],
      [cut(1.62, -1.77, -0.24, 0.02, 0.18), 4.74],
      [cut(1.6, -1.6, -0.24, 0.02, 0.18), 1.76],
    ],
    { bevel: 0.05, band: 0.1 },
  );
  add('upper', 'red', 'head');
  b.box(0, 3.24, -0.18, 3.28, 2.86, 0.4, { bevel: 0.02 });
  add('upper', 'black', 'gasket');
  b.plate(
    cut(1.38, -1.45, 1.2, 0.2).map(([x, z]) => [x, -z]),
    1.68,
    1.82,
    { at: flat, bevel: 0.03 },
    [circle(0.56, 24, 0, -0.1)],
  );
  for (const q of [-0.3, 0, 0.3]) b.box(q, 1.72, 0.1, 0.1, 0.1, 1.16 - abs(q) * 0.7, { bevel: 0.02 });
  add('upper', 'black', 'palate');
  b.plate(
    cut(1.42, -1.6, 1.32, 0.2).map(([x, z]) => [x, -z]),
    4.7,
    5.0,
    { at: flat, bevel: 0.03 },
  );
  add('upper', 'black', 'neck');
  // Back: a door in the casting with the winding key.
  b.plate(
    [
      [-0.95, 2.62],
      [-0.72, 2.39],
      [0.72, 2.39],
      [0.95, 2.62],
      [0.95, 4.08],
      [0.72, 4.31],
      [-0.72, 4.31],
      [-0.95, 4.08],
    ],
    1.8,
    1.97,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045, band: 0.08 },
  );
  add('upper', 'red', 'back door');
  for (const [x, y] of [
    [-0.68, 2.68],
    [0.68, 2.68],
    [-0.68, 4.02],
    [0.68, 4.02],
  ])
    fix(screw, 'upper', [x, y, -1.97], { out: [0, 0, -1], r: 0.1, spin: x * 3 + y, n: 14 });
  {
    const k = key('bomb', { parent: 'upper', at: local('upper', [0, 3.35, -1.965]), out: [0, 0, -1], size: 1.7 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }

  // ---- the cap on top: steam lifts it off its black neck like the lid of a pot
  slab(
    [
      [cut(1.7, -1.85, FRONT, 0.24), 4.79],
      [cut(1.7, -1.85, FRONT, 0.24), 4.98],
      [cut(1.58, -1.72, FRONT - 0.12, 0.22), ROOF],
    ],
    { bevel: 0.04, band: 0.09 },
  );
  add('roof', 'red', 'roof cap');

  // His teeth are cared for: clean light steel, dark only where they grow out of the gum, honed edges.
  const teeth = (name, y0, up, h, label) => {
    const p = b.take(name, 'steel', label),
      g = p.geometry,
      P = g.attributes.position,
      E = g.attributes.edge,
      C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const u = max(0, min(1, ((P.getY(i) - y0) * up) / h)),
        k = 0.3 + 0.56 * min(1, u / 0.25) + 0.16 * u * u,
        e = E.getX(i) * min(1, 0.25 + u * 3);
      C[i * 3] = k + (1 - k) * e;
      C[i * 3 + 1] = k * 0.99 + (1 - k) * e;
      C[i * 3 + 2] = k * 0.985 + (1 - k) * e;
    }
    g.setAttribute('color', new T.BufferAttribute(C, 3));
    g.translate(...W[name].map((v) => -v));
    const m = new T.Mesh(g, toothSteel());
    m.castShadow = m.receiveShadow = true;
    return own(name, m, label);
  };
  const tooth = (x, z, y, up, h) =>
    b.block(
      [
        [0.36, -0.06, 0.24],
        [0.36, 0.2, 0.25],
        [0.29, h, 0.17],
      ].flatMap(([w, u, d]) =>
        [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d],
        ].map(([i, j]) => [x + i, y + up * u, z + j]),
      ),
      { bevel: 0.05, band: 0.06 },
    );

  // ---- the jaw: a heavy cast drawer. Five leaning walls, a thick floor, a chin that is cut off below so that it can tip to the floor.
  const O = [
      [-2.12, -0.42],
      [-2.12, 1.9],
      [-1.58, 2.48],
      [1.58, 2.48],
      [2.12, 1.9],
      [2.12, -0.42],
    ].reverse(),
    foot = [
      [-1.95, -0.42],
      [-1.95, 1.72],
      [-1.45, 2.24],
      [1.45, 2.24],
      [1.95, 1.72],
      [1.95, -0.42],
    ].reverse(),
    inn = (l, t) =>
      l.map(([x, z]) => [
        sign(x) * (abs(x) - (abs(x) > 1.7 ? t : t * 0.5)),
        z > 2 ? z - t * 1.15 : z > 1 ? z - t * 0.45 : z,
      ]);
  {
    const I = inn(O, 0.3),
      J = inn(foot, 0.3);
    for (let i = 0; i < 5; i++)
      b.block(
        [
          [O[i], RIM],
          [O[i + 1], RIM],
          [I[i], RIM],
          [I[i + 1], RIM],
          [foot[i], 0.86],
          [foot[i + 1], 0.86],
          [J[i], 0.86],
          [J[i + 1], 0.86],
        ].map(([[x, z], y]) => [x, y, z]),
        { bevel: 0.05, band: 0.1 },
      );
  }
  b.box(0, 1.1, -0.36, 3.7, 0.66, 0.26, { bevel: 0.04 });
  add('lower', 'blue', 'jaw');
  slab(
    [
      [foot.map(([x, z]) => [x * 0.995, z - 0.01]), 0.92],
      [foot.map(([x, z]) => [x * 0.985, min(z, 2.06)]), 0.68],
      [foot.map(([x, z]) => [x * 0.93, z < 0 ? -0.2 : min(z, 1.62)]), 0.45],
    ],
    { bevel: 0.05, band: 0.1 },
  );
  add('lower', 'blue', 'jaw floor');
  b.plate(
    cut(1.55, -0.2, 2.06, 0.3, 0.02).map(([x, z]) => [x, -z]),
    0.88,
    0.97,
    { at: flat, bevel: 0.025 },
  );
  add('lower', 'black', 'mouth floor');
  b.plate(
    [
      [-1.1, 0.12],
      [1.1, 0.12],
      [1.1, -1.3],
      [0.85, -1.55],
      [-0.85, -1.55],
      [-1.1, -1.3],
    ],
    0.39,
    0.5,
    { at: flat, bevel: 0.03 },
  );
  add('lower', 'steel', 'skid'); // he lands on this
  // Two tusks in black sockets, with room for one eye between them.
  for (const s of [-1, 1])
    slab(
      [
        [
          [
            [0.24, 1.7],
            [1.16, 1.7],
            [1.16, 2.36],
            [0.24, 2.36],
          ].map(([x, z]) => [s * x, z]),
          1.6,
        ],
        [
          [
            [0.27, 1.74],
            [1.13, 1.74],
            [1.13, 2.4],
            [0.27, 2.4],
          ].map(([x, z]) => [s * x, z]),
          RIM + 0.07,
        ],
      ],
      { bevel: 0.035 },
    );
  add('lower', 'black', 'sockets');
  for (const s of [-1, 1]) tooth(s * 0.7, 2.07, RIM + 0.05, 1, 0.76);
  teeth('lower', RIM + 0.05, 1, 0.76, 'tusks');
  for (const s of [-1, 1]) {
    // Ear: takes the hinge between the brick and the brass cap.
    const ear = [
      [1.0, RIM - 0.02],
      [0.02, 2.62],
      ...circle(0.54, 18, H[2], H[1])
        .map((p) => [Math.atan2(p[1] - H[1], p[0] - H[2]), p])
        .filter(([a]) => a > 1.0 || a < -2.2)
        .sort(([a], [c]) => (a < 0 ? a + 7 : a) - (c < 0 ? c + 7 : c))
        .map(([, p]) => p),
      [-0.62, 0.98],
      [-0.3, 0.8],
      [1.0, 0.9],
    ];
    b.plate(ear, ...(s > 0 ? [-2.1, -1.78] : [1.78, 2.1]), { at: side, bevel: 0.05, band: 0.09 });
    add('lower', 'blue', 'ear');
    b.box(s * 2.08, EYE[1], EYE[2], 0.16, 0.66, 0.66, { bevel: 0.045 });
    add('lower', 'black', 'rod bracket');
    b.turned(
      [
        [0.13, 0],
        [0.13, 0.42, 1],
        [0.21, 0.44, 1],
        [0.21, 0.52, 1],
        [0.15, 0.57, 1],
        [0, 0.58],
      ],
      16,
      { at: at(s * 2.0, EYE[1], EYE[2], 0, 0, (-s * PI) / 2) },
    );
    add('lower', 'steel', 'rod stud', {
      axis: [
        [0, EYE[1], EYE[2]],
        [1, 0, 0],
      ],
    });
    fix(screw, 'lower', [s * 1.35, 1.42, 2.375], { out: [0, -0.2, 1], r: 0.12, spin: 0.5 + s, n: 14 });
    // Below the caps, seen when they are gone: a steel race on the brick, a dark bore in the ear.
    b.turned(
      [
        [0.4, 0],
        [0.4, 0.07, 1],
        [0.34, 0.09, 1],
        [0.24, 0.08, 1],
        [0.22, 0.0],
      ],
      20,
      { at: at(s * 1.68, H[1], H[2], 0, 0, (-s * PI) / 2) },
    );
    add('upper', 'steel', 'race', { axis: [H, [1, 0, 0]] });
    b.turned(
      [
        [0.23, 0.02],
        [0, 0.02],
      ],
      16,
      { at: at(s * 1.72, H[1], H[2], 0, 0, (-s * PI) / 2) },
    );
    add('upper', 'dark', 'bore');
    b.turned(
      [
        [0.27, 0],
        [0, 0],
      ],
      18,
      { at: at(s * 2.108, H[1], H[2], 0, 0, (-s * PI) / 2) },
    );
    add('lower', 'dark', 'ear bore');
    const n = s > 0 ? 'capL' : 'capR';
    b.turned(
      [
        [0.12, -0.72],
        [0.19, -0.7, 1],
        [0.19, -0.02],
        [0.5, 0, 1],
        [0.54, 0.04, 1],
        [0.54, 0.16, 1],
        [0.48, 0.23, 1],
        [0.34, 0.25],
        [0.3, 0.27],
        [0.3, 0.36, 1],
        [0.24, 0.41, 1],
        [0, 0.42],
      ],
      22,
      { at: at(s * 2.09, H[1], H[2], 0, 0, (-s * PI) / 2) },
    );
    add(n, 'brass', 'hinge cap', { axis: [H, [1, 0, 0]] });
  }

  // ---- three upper teeth on one gum: hidden inside the jaw while the mouth is shut
  slab(
    [
      [cut(1.56, 0.82, 1.5, 0.1), 1.8],
      [cut(1.6, 0.8, 1.5, 0.1), 1.62],
    ],
    { bevel: 0.035 },
  );
  add('denture', 'black', 'gum');
  for (const x of [-1.16, 0, 1.16]) tooth(x, 1.16, 1.64, -1, 0.7);
  teeth('denture', 1.64, -1, 0.7, 'upper teeth');

  // ---- the face: the biggest calm shape on him
  const S = 1.14,
    c = 0.26,
    Fy = 3.5,
    big = S / 1.06,
    F = at(0, Fy, FRONT),
    plate = (s) => [
      [-s + c, -s],
      [s - c, -s],
      [s, -s + c],
      [s, s - c],
      [s - c, s],
      [-s + c, s],
      [-s, s - c],
      [-s, -s + c],
    ];
  b.plate(plate(S * 1.045), -0.12, 0.09, { at: F, bevel: 0.03 });
  add('upper', 'black', 'mount');
  b.plate(plate(S), 0.05, 0.25, { at: F, bevel: 0.06, band: 0.09 });
  add('upper', 'yellow', 'face plate');
  const on = (x, y, z) => [x, Fy + y, FRONT + z];
  [
    [-0.9, 0.9],
    [0.9, 0.9],
    [-0.9, -0.89],
    [0.9, -0.89],
  ].forEach(([x, y], i) =>
    fix(screw, 'upper', on(x, y, 0.25), { out: [0, 0, 1], r: 0.095, spin: 0.4 + i * 1.3, n: 14 }),
  );
  W.face = on(0, 0.03, 0);
  nodes.push({ name: 'face', parent: 'upper', at: W.face.map((v, i) => v - H[i]), shade: 'upper' });
  const f0 = nodes.at(-1).at,
    face = makeFace('walker', { node: 'upper', size: 2.04 * big, x: f0[0], y: f0[1], z: f0[2] + 0.25 });
  parts.push(...face.parts); // in the space of the plate's own joint: burst.js throws one piece per joint, and eyes and mouth must stay in their plate. The joint 'face' only marks the core.

  // ---- a short piston on each cheek, drawn upright: it hangs from its peg, the rod slides out below
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const C = 'cyl' + n,
      D = 'rod' + n,
      X = s * PEG[0];
    W[C] = [X, PEG[1], PEG[2]];
    W[D] = [X, PEG[1], PEG[2]];
    node(C, 'upper');
    node(D, C);
    b.box(s * 1.74, PEG[1], PEG[2], 0.2, 0.84, 0.84, { bevel: 0.05 });
    add('upper', 'black', 'peg plate');
    b.turned(
      [
        [0.17, 0],
        [0.17, 0.5],
      ],
      14,
      { at: at(s * 1.75, PEG[1], PEG[2], 0, 0, (-s * PI) / 2) },
    );
    add('upper', 'steel', 'peg', {
      axis: [
        [0, PEG[1], PEG[2]],
        [1, 0, 0],
      ],
    });
    // Eight flat sides like the pods of the walker; a black gland where the rod comes out.
    const oct = (r) =>
      circle(r, 8, 0, 0).map(([x, z]) => {
        const a = PI / 8;
        return [X + x * cos(a) - z * sin(a), PEG[2] + x * sin(a) + z * cos(a)];
      });
    slab(
      [
        [oct(0.25), PEG[1] + 0.38],
        [oct(0.31), PEG[1] + 0.3],
        [oct(0.31), PEG[1] - 0.86],
        [oct(0.27), PEG[1] - 0.93],
      ],
      { bevel: 0.03, band: 0.06 },
    );
    add(C, 'blue', 'cylinder');
    slab(
      [
        [oct(0.27), PEG[1] - 0.87],
        [oct(0.27), PEG[1] - 1.05],
        [oct(0.21), PEG[1] - 1.1],
      ],
      { bevel: 0.025 },
    );
    add(C, 'black', 'gland');
    b.turned(
      [
        [0.22, 0],
        [0.22, 0.05, 1],
        [0.17, 0.09, 1],
        [0, 0.09],
      ],
      16,
      { at: at(X + s * 0.28, PEG[1], PEG[2], 0, 0, (-s * PI) / 2) },
    );
    add(C, 'steel', 'peg head', {
      axis: [
        [X, PEG[1], PEG[2]],
        [1, 0, 0],
      ],
    });
    const o = { at: at(X, PEG[1], PEG[2]) };
    b.turned(
      [
        [0.15, -ROD + 0.14],
        [0.15, -0.06, 1],
        [0, -0.04],
      ],
      16,
      o,
    );
    add(D, 'chrome', 'piston rod', {
      axis: [
        [X, PEG[1], PEG[2]],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.13, -0.13],
        [0.25, -0.13, 1],
        [0.28, -0.1, 1],
        [0.28, 0.1, 1],
        [0.25, 0.13, 1],
        [0.13, 0.13],
      ],
      16,
      { at: at(X, PEG[1] - ROD, PEG[2], 0, 0, PI / 2) },
    );
    add(D, 'steel', 'rod eye');
  }

  // ---- legs: short, thick and bowed, far out at the back corners
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const A = 'thigh' + n,
      B = 'shin' + n,
      C = 'foot' + n,
      [hx, hy, hz] = HIP,
      x = s * hx,
      ky = hy - THIGH;
    W[A] = [x, hy, hz];
    W[B] = [x, ky, hz];
    W[C] = [s * FOOTX, 0, FOOTZ];
    node(A, 'all');
    node(B, 'all');
    node(C, 'all');
    b.turned(
      [
        [0.6, 0],
        [0.6, 0.1, 1],
        [0.52, 0.17, 1],
        [0.38, 0.18],
        [0.36, 0.3],
        [0, 0.3],
      ],
      20,
      { at: at(s * 1.68, hy, hz, 0, 0, (-s * PI) / 2) },
    );
    add('upper', 'black', 'hip socket');
    const ring = (y, w, d, dx = 0) =>
        [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d],
        ].map(([i, j]) => [x + i + s * dx, y, hz + j]),
      wedge = (l, o) =>
        b.block(
          l.flatMap(([y, ...q]) => ring(y, ...q)),
          o,
        );
    const drum = (r, w, y, bev = 0.07) =>
      b.turned(
        [
          [r - bev, -w],
          [r, -w + bev, 1],
          [r, w - bev, 1],
          [r - bev, w, 1],
          [0, w + 0.01],
        ].concat([]),
        8,
        { at: at(x, y, hz, 0, 0, PI / 2) },
      );
    wedge(
      [
        [hy + 0.46, 0.4, 0.26],
        [hy + 0.22, 0.44, 0.5],
        [hy - 0.5, 0.48, 0.5, 0.05],
        [ky + 0.36, 0.42, 0.38, 0.03],
      ],
      { bevel: 0.06, band: 0.1 },
    );
    add(A, 'blue', 'thigh');
    for (const d of [-1, 1])
      b.plate(
        [...circle(0.4, 16, 0, ky).filter(([, y]) => y < ky + 0.12), [0.36, ky + 0.62], [-0.36, ky + 0.62]].map(
          ([z, y]) => [z + hz, y],
        ),
        -(x + d * 0.36) - 0.09,
        -(x + d * 0.36) + 0.09,
        { at: side, bevel: 0.035 },
      );
    add(A, 'black', 'knee fork');
    b.turned(
      [
        [0.13, -0.04],
        [0.24, -0.02, 1],
        [0.24, 0.06, 1],
        [0.17, 0.1, 1],
        [0, 0.11],
      ],
      14,
      { at: at(x + s * 0.44, ky, hz, 0, 0, (-s * PI) / 2) },
    );
    b.turned(
      [
        [0.16, -0.05],
        [0.28, -0.03, 1],
        [0.28, 0.06, 1],
        [0.2, 0.11, 1],
        [0, 0.12],
      ],
      14,
      { at: at(x + s * 0.44, hy, hz, 0, 0, (-s * PI) / 2) },
    );
    add(A, 'steel', 'leg pins', {
      axis: [
        [x, hy, hz],
        [1, 0, 0],
      ],
    });
    wedge(
      [
        [ky + 0.34, 0.24, 0.18],
        [ky + 0.1, 0.255, 0.36],
        [ky - 0.42, 0.255, 0.3],
      ],
      { bevel: 0.04 },
    );
    wedge(
      [
        [ky - 0.36, 0.4, 0.38],
        [ky - 0.52, 0.48, 0.46, 0.02],
        [ky - 1.02, 0.46, 0.44, 0.02],
        [ky - 1.16, 0.36, 0.34],
      ],
      { bevel: 0.06, band: 0.1 },
    );
    add(B, 'blue', 'shin');
    b.turned(
      [
        [0, -SHIN - 0.24],
        [0.16, -SHIN - 0.2],
        [0.27, -SHIN],
        [0.2, -SHIN + 0.2],
        [0.17, -1.05],
      ],
      14,
      { at: at(x, ky, hz) },
    );
    add(B, 'black', 'ankle ball');
    const X = s * FOOTX,
      [w, heel, mid, toe] = SOLE,
      line = (g, nose = 0.72, f = 0) =>
        [
          [-w + g, heel + g],
          [w - g, heel + g],
          [w - g, mid],
          [(w - g) * nose, toe - g - f],
          [-(w - g) * nose, toe - g - f],
          [-w + g, mid],
        ].map(([a, z]) => [X + a, FOOTZ + z]);
    b.plate(
      line(0).map(([a, z]) => [a, -z]),
      0.0,
      0.14,
      { at: flat, bevel: 0.025 },
    );
    add(C, 'black', 'sole');
    slab(
      [
        [line(0.02), 0.13],
        [line(0.03), 0.34],
        [line(0.12, 0.7, 0.34), 0.6],
      ],
      { bevel: 0.05, band: 0.09 },
    );
    slab(
      [
        [cut(0.45, -0.52, 0.42, 0.12).map(([a, z]) => [X + a, FOOTZ + z]), 0.56],
        [cut(0.42, -0.48, 0.38, 0.12).map(([a, z]) => [X + a, FOOTZ + z]), 0.84],
      ],
      { bevel: 0.05, band: 0.09 },
    );
    add(C, 'blue', 'boot');
    b.turned(
      [
        [0.36, 0.8],
        [0.36, 0.87, 1],
        [0.3, 0.9, 1],
        [0.14, 0.89],
      ],
      18,
      { at: at(X, 0, FOOTZ) },
    );
    add(C, 'black', 'cuff');
  }

  // ---- what he has been chewing all the time: a bent bolt with its nut. And a crumb from between two teeth.
  const N = 1.3,
    Q = (p) => p.map(([x, y, z]) => [x * N + MOUTH[0], y * N + MOUTH[1], z * N + MOUTH[2]]),
    bend = Q([
      [-0.42, 0.03, 0],
      [-0.1, -0.02, 0.0],
      [0.2, 0.06, 0.05],
      [0.42, 0.24, 0.12],
      [0.55, 0.45, 0.16],
    ]);
  b.hose(bend, 0.155, 12, { steps: 12 });
  b.turned(
    [
      [0.155, 0],
      [0.12, 0.04, 1],
      [0, 0.04],
    ],
    12,
    { at: at(...bend[4], 0.2, 0, -0.45) },
  );
  b.block(
    [...circle(0.37, 6), ...circle(0.37, 6)].map(([y, z], i) => [
      MOUTH[0] - (i < 6 ? 0.54 : 0.84),
      MOUTH[1] + y + 0.04,
      MOUTH[2] + z,
    ]),
    { bevel: 0.03 },
  );
  add('snack', 'steel', 'bent bolt');
  b.plate(circle(0.32, 6), -0.11, 0.11, { at: at(...Q([[0.3, 0.14, 0.08]])[0], 0.1, PI / 2, 0.55), bevel: 0.025 }, [
    circle(0.16, 12),
  ]);
  add('snack', 'brass', 'old nut');
  b.plate(circle(0.34, 6), -0.1, 0.1, { at: at(...W.crumb), bevel: 0.03 }, [circle(0.16, 10)]);
  add('crumb', 'brass', 'crumb');

  const kept = () => {
    for (let i = 0; i < b.kind.length; i += 4) b.kind[i] *= 0.2;
  }; // nobody ever hit the little one
  // ---- the little one who sleeps in his mouth later (hidden until then)
  {
    const [x, y, z] = W.baby,
      o = { at: at(x, y, z, 0, 0, 0, 1.12) };
    b.block(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].flatMap(([i, j]) => [
        [i * 0.36, 0.02, j * 0.32],
        [i * 0.45, 0.2, j * 0.4],
        [i * 0.42, 0.56, j * 0.37],
        [i * 0.27, 0.74, j * 0.24],
      ]),
      { ...o, bevel: 0.05 },
    );
    kept();
    add('baby', 'yellow', 'little one');
    for (const s of [-1, 1]) {
      b.box(s * 0.26, 0.0, 0.34, 0.24, 0.16, 0.26, { ...o, bevel: 0.04 });
      b.block(
        [
          [0, 0],
          [0.24, -0.05],
          [0.3, -0.36],
          [0.06, -0.34],
        ].flatMap(([a, c]) => [-0.09, 0.07].map((d) => [s * (0.3 + a), 0.7 + c, d])),
        { ...o, bevel: 0.025 },
      );
    }
    kept();
    add('baby', 'blue', 'little feet and ears');
    for (const s of [-1, 1]) {
      b.box(s * 0.18, 0.4, 0.378, 0.2, 0.055, 0.05, { ...o, bevel: 0.008 });
    }
    b.box(0, 0.25, 0.39, 0.1, 0.045, 0.05, { ...o, bevel: 0.008 });
    add('baby', 'black', 'closed eyes');
    b.box(0, -0.09, 0, 1.5, 0.18, 1.3, { ...o, bevel: 0.06 });
    b.box(0, -0.62, 0, 0.9, 1.0, 0.8, { ...o, bevel: 0.06 });
    add('baby', 'red', 'pillow');
  }

  // Light behind him: through the bars in his palate and out of the slit under the cap.
  const throat = new T.Mesh(glowShape(local), new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide }));
  throat.castShadow = false;
  own('upper', throat, 'throat light');
  const ring = steamRing();
  own('all', ring.mesh, 'steam ring');
  const cracks = crackLight(local);
  own('upper', cracks, 'cracks');
  const worn = marks(nodes, parts, { local, on: (x, y, z) => on(x * big, y * big, z) });
  rub(parts);
  for (const p of parts) if (['throat light', 'steam ring'].includes(p.name)) p.mesh.userData.stays = true; // goes out instead of flying when he bursts, see kit/burst.js
  // A hinge cap is gone: a torn sleeve round the hinge, and the screw that was never tight.
  for (const s of [-1, 1])
    broke.stump(
      { nodes, parts },
      { after: s > 0 ? 'capL' : 'capR', parent: 'upper', at: [s * 1.72, 0, 0], turn: broke.facing([s, 0, 0.1]) },
      (b, take) => {
        broke.torn(b, 0.36, { high: 0.42, n: 7, wide: 0.9, thick: 0.08, seed: s + 4 });
        take('brass', 'torn hinge cap');
        broke.strap(
          b,
          [
            [-0.1, -0.05],
            [0.5, -0.02],
            [0.75, 0.35],
          ],
          0.34,
          0.1,
        );
        take('steel', 'bent bracket');
        broke.loose(b, at(0, 0.1, -0.3, -0.5, 0, 0.3), 0.12);
        take('steel', 'loose screw');
      },
    );
  return {
    nodes,
    parts,
    face,
    W,
    ring,
    lights: { throat, cracks },
    marks: worn,
    mounts: [
      { node: 'capL', at: [0.2, 0, 0], r: 0.55 },
      { node: 'capR', at: [-0.2, 0, 0], r: 0.55 },
    ],
    core: { node: 'face', at: [0, 0, 0.25], r: 1.16 },
    sockets: [
      ...[1, -1].map((s) => ({
        fx: 'steam',
        node: 'upper',
        live: 'valve',
        o: { at: local('upper', [s * 1.66, ROOF - 0.12, -0.5]), dir: [s, 0.8, -0.1], r: 0.2 },
      })),
      ...[1, -1].map((s) => ({
        fx: 'steam',
        node: 'upper',
        live: 'side',
        o: { at: local('upper', [s * 1.85, 2.0, 1.2]), dir: [s, 0.2, 0.25], r: 0.26 },
      })),
      { fx: 'stars', node: 'upper', live: 'dizzy', o: { at: local('upper', [0, 6.0, 0.2]), r: 1.6, size: 0.4 } },
    ],
  };
}

// Light steel with fine lines of the grindstone from root to tip; the colors are painted on by height.
let toothPaint;
const toothSteel = () =>
  (toothPaint ??= Object.assign(
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      color: '#e9ebee',
      metalness: 0.55,
      roughness: 0.3,
      envMapIntensity: 1.25,
    }),
    {
      onBeforeCompile(s) {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vP;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <common>',
            '#include <common>\nvarying vec3 vP;float g1(float x){float i=floor(x),f=fract(x);return mix(fract(sin(i*12.9898)*43758.5453),fract(sin((i+1.)*12.9898)*43758.5453),f*f*(3.-2.*f));}',
          )
          .replace(
            '#include <roughnessmap_fragment>',
            'float line_=(g1((vP.x+vP.z)*38.)-.5)*smoothstep(.6,.15,fwidth((vP.x+vP.z)*38.));float roughnessFactor=roughness+line_*.2;diffuseColor.rgb*=1.+line_*.2;',
          );
      },
    },
  ));
// The perfect steam ring: one soft torus that rolls through itself, grows, wears thin and tears. `set(age 0..1, radius)`.
function steamRing() {
  const u = { uAge: { value: 0 }, uR: { value: 1 }, uTube: { value: 0.3 } },
    m = new T.MeshStandardMaterial({
      color: '#eef1f4',
      roughness: 1,
      emissive: '#9aa3ad',
      emissiveIntensity: 0.22,
      transparent: true,
      depthWrite: false,
    }),
    N =
      'uniform float uAge,uR,uTube;varying vec2 vRing;float rh(vec3 p){p=fract(p*.3183+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}\nvec3 rw(vec2 r,float k){float a=r.x*6.28318,b=r.y*6.28318-uAge*9.;return vec3(cos(a)*k,sin(a)*k,0.)+vec3(cos(b)*cos(a),cos(b)*sin(a),sin(b))*.9+5.;}\n';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + N)
      .replace(
        '#include <begin_vertex>',
        'vRing=uv;float a_=uv.x*6.28318,l_=rn(rw(uv,1.6)),t_=uTube*(.62+.75*l_);vec3 transformed=vec3(cos(a_),sin(a_),0.)*uR*(1.+.05*sin(a_*3.+uAge*5.))+normal*t_;transformed.z+=.10*sin(a_*2.+uAge*7.)*uAge;',
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + N)
      .replace(
        '#include <map_fragment>',
        'float f1=rn(rw(vRing,2.2)*1.5),f2=rn(rw(vRing,2.2)*3.6),sm=f1*.65+f2*.35;float look=abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.a*=smoothstep(.06,.75,look-.30*(1.-sm))*smoothstep(uAge*1.25-.55,uAge*1.25-.2,sm)*(1.-smoothstep(.75,1.,uAge))*.88;diffuseColor.rgb*=.72+.42*sm;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=normalize(normal+(vec3(f1,f2,.5)-.5)*1.1);',
      );
  };
  const mesh = new T.Mesh(new T.TorusGeometry(1, 0.3, 10, 40), m);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.visible = false;
  mesh.renderOrder = 7;
  return {
    mesh,
    set(age, r) {
      mesh.visible = age > 0 && age < 1;
      u.uAge.value = age;
      u.uR.value = r;
      u.uTube.value = (0.24 + 0.34 * age) * min(1, 0.3 + age * 8);
    },
  };
} // The hot places: a round window in the palate, a band under the roof cap.
function glowShape(local) {
  const P = [],
    quad = (a, b, c, d) => {
      for (const p of [a, b, c, a, c, d]) P.push(...local('upper', p));
    },
    y = 1.75,
    n = 20;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI,
      b = ((i + 1) / n) * 2 * PI;
    for (const p of [
      [0, y, 0.1],
      [0.55 * cos(a), y, 0.1 + 0.55 * sin(a)],
      [0.55 * cos(b), y, 0.1 + 0.55 * sin(b)],
    ])
      P.push(...local('upper', p));
  }
  const w = 1.424,
    z0 = -1.605,
    z1 = 1.325,
    c = 0.2,
    l = [
      [-w, z0 + c],
      [-w + c, z0],
      [w - c, z0],
      [w, z0 + c],
      [w, z1 - c],
      [w - c, z1],
      [-w + c, z1],
      [-w, z1 - c],
    ];
  l.forEach((p, i) => {
    const q = l[(i + 1) % 8];
    quad([p[0], 4.76, p[1]], [q[0], 4.76, q[1]], [q[0], 4.96, q[1]], [p[0], 4.96, p[1]]);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
// Light breaking out of the brick just before he bursts: ragged lines laid on its front and sides, black (invisible) until then.
function crackLight(local) {
  const P = [],
    run = (l, place, w = 0.05) => {
      for (let i = 0; i < l.length - 1; i++) {
        const [a, b] = [l[i], l[i + 1]],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          L = Math.hypot(dx, dy),
          wa = i ? w : 0.004,
          wb = i < l.length - 2 ? w : 0.004,
          n = [-dy / L, dx / L],
          c = [
            [a[0] + n[0] * wa, a[1] + n[1] * wa],
            [a[0] - n[0] * wa, a[1] - n[1] * wa],
            [b[0] - n[0] * wb, b[1] - n[1] * wb],
            [b[0] + n[0] * wb, b[1] + n[1] * wb],
          ].map(place);
        for (const k of [0, 1, 2, 0, 2, 3]) P.push(...local('upper', c[k]));
      }
    };
  for (const s of [-1, 1]) {
    const plate = ([x, y]) => [s * x, y, FRONT + 0.256],
      front = ([x, y]) => [s * x, y, FRONT + 0.006],
      cheek = ([z, y]) => [s * 1.706, y, z];
    if (s > 0)
      run(
        [
          [-1.12, 4.0],
          [-0.8, 4.2],
          [-0.64, 4.12],
          [-0.32, 4.58],
        ],
        plate,
      );
    else
      run(
        [
          [1.1, 2.86],
          [0.72, 2.72],
          [0.56, 2.54],
          [0.2, 2.42],
        ],
        plate,
      );
    run(
      [
        [1.2, 3.9],
        [1.32, 3.75],
        [1.36, 3.95],
        [1.5, 3.8],
      ],
      front,
    );
    run(
      [
        [1.2, 2.7],
        [1.3, 2.9],
        [1.36, 2.6],
        [1.48, 2.7],
      ],
      front,
    );
    run(
      [
        [1.35, 3.5],
        [1.05, 3.2],
        [1.1, 2.9],
        [0.6, 2.5],
        [0.3, 2.62],
      ],
      cheek,
    );
    run(
      [
        [-0.3, 4.4],
        [-0.6, 4.1],
        [-0.5, 3.8],
        [-0.62, 3.4],
        [-0.4, 3.0],
      ],
      cheek,
    );
    run(
      [
        [-0.6, 4.1],
        [-1.0, 4.3],
        [-1.3, 4.05],
        [-1.7, 4.2],
      ],
      cheek,
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide }));
  m.castShadow = false;
  m.visible = false;
  return m;
}
