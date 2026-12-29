// Clawpod: a square red block with one propeller on top, standing on the tips of four thick bent fingers: a box on an open tulip.
// The body is drawn standing (pads on y = 0, facing +z) and moved into the space of its joint by `add`; fingers are drawn hanging down in the space of their own bones (`raw`).
//
// Joints: all > body > mast (nods sideways on the roof) > nut (brass collar: mount 1), rotor > bent (its fourth blade); pin (brass grip pin under the belly: mount 2); key; face.
//   body > post0..3 (turn on y at the corners) > bone > shank > tip. all > ball (his dearest), roof, hut, baby: props, hidden until a clip needs them.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { SX, SZ, ROOT, OFF, L1, L2, TIP, OUT, stand } from './hand.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { sin, cos, PI, abs, min, max } = Math;
export const BODY = [0, 4.2, 0],
  UP = 0.34,
  MAST = [0, 5.66 + UP, 0],
  NUT = [0, 6.02 + UP, 0],
  ROTOR = [0, 6.42 + UP, 0],
  PIN = [0, 3.0, 0],
  FACE = [0, 4.33, 1.72],
  SPAN = 2.3,
  BALL = 0.44,
  POCKET = [-0.84, 0.45]; // pocket: z, radius. UP: how much the roof lies higher than in the first drawing, where the mast was measured
const flat = at(0, 0, 0, -PI / 2, 0, 0),
  side = at(0, 0, 0, 0, -PI / 2, 0); // plates drawn in [x, -z] lying down; in [z, y] with x = -depth

export function makeModel() {
  const W = {
    all: [0, 0, 0],
    body: BODY,
    mast: MAST,
    nut: NUT,
    rotor: ROTOR,
    bent: ROTOR,
    pin: PIN,
    ball: [0, BALL, -3],
    roof: [0, 1.75, 0],
    hut: [0, 0, 0],
    baby: [0, 0.1, 0.5],
  };
  const nodes = [],
    parts = [],
    b = new Board();
  let rise = 0; // rise: what is drawn next stands so much higher
  const node = (name, parent, shade = name) => {
    const p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: W[name].map((v, i) => v - p[i]), shade });
  };
  const local = (name, p) => p.map((v, i) => v - W[name][i]);
  const add = (name, kind, label = kind, o = {}) => {
    const p = b.take(name, kind, label, o.axis ? { ...o, axis: [local(name, o.axis[0]), o.axis[1]] } : o);
    p.geometry.translate(-W[name][0], rise - W[name][1], -W[name][2]);
    parts.push(p);
    return p;
  };
  const raw = (name, kind, label = kind, o = {}) => {
    const p = b.take(name, kind, label, o);
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label) => {
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const fix = (name, p, o) => parts.push(...screw(name, { at: local(name, p), n: 10, ...o }));
  for (const [n, p] of [
    ['all'],
    ['body', 'all'],
    ['mast', 'body'],
    ['nut', 'mast'],
    ['rotor', 'mast'],
    ['bent', 'rotor'],
    ['pin', 'body'],
    ['ball', 'all'],
    ['roof', 'all'],
    ['hut', 'all'],
    ['baby', 'all'],
  ])
    node(n, p, n === 'bent' ? 'rotor' : n);
  const slab = (lines, o) =>
    b.block(
      lines.flatMap(([l, y]) => l.map(([x, z]) => [x, y, z])),
      o,
    );
  const cut = (w, z0, z1, c) => [
    [-w, z0 + c],
    [-w + c, z0],
    [w - c, z0],
    [w, z0 + c],
    [w, z1 - c],
    [w - c, z1],
    [-w + c, z1],
    [-w, z1 - c],
  ];
  const oct = (r, x = 0, z = 0) =>
    circle(r, 8).map(([u, v]) => {
      const a = PI / 8;
      return [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)];
    });

  // ---- the box: a heavy lid over a shallow tray, a black gasket between them that runs out into the four corner sockets
  slab(
    [
      [cut(1.95, -1.72, 1.7, 0.64), 3.56],
      [cut(1.95, -1.72, 1.7, 0.64), 5.42],
      [cut(1.4, -1.17, 1.28, 0.42), 5.6 + UP],
    ],
    { bevel: 0.055, band: 0.1 },
  );
  slab(
    [
      [cut(1.74, -1.51, 1.49, 0.6), 2.96],
      [cut(1.95, -1.72, 1.7, 0.64), 3.12],
      [cut(1.95, -1.72, 1.7, 0.64), 3.4],
    ],
    { bevel: 0.05, band: 0.09 },
  );
  slab(
    [
      [cut(1.34, 0.9, 1.72, 0.02), 3.02],
      [cut(1.34, 0.9, 1.72, 0.02), 5.62],
      [cut(1.27, 0.9, 1.48, 0.02), 5.73],
    ],
    { bevel: 0.04, band: 0.08 },
  );
  add('body', 'red', 'box');
  slab(
    [
      [cut(1.88, -1.65, 1.63, 0.62), 3.36],
      [cut(1.88, -1.65, 1.63, 0.62), 3.6],
    ],
    { bevel: 0.02 },
  );
  for (let i = 0; i < 4; i++)
    slab(
      [
        [oct(0.52, SX[i] * ROOT[0], SZ[i] * ROOT[2]), 3.36],
        [oct(0.56, SX[i] * ROOT[0], SZ[i] * ROOT[2]), 3.58],
      ],
      { bevel: 0.03 },
    );
  b.plate(oct(0.72), 2.86, 3.0, { at: flat, bevel: 0.03 }, [circle(0.4, 16)]);
  b.turned(
    [
      [0, 2.925],
      [POCKET[1] - 0.03, 2.925],
      [POCKET[1], 2.95, 1],
      [POCKET[1], 3.0],
    ],
    18,
    { at: at(0, 0, POCKET[0]) },
  ); // the mouth of his pocket, just behind the palm: here the ball lives
  add('body', 'black', 'gasket');
  // Back: a door with the key.
  b.plate(
    [
      [-0.98, 3.94],
      [-0.78, 3.74],
      [0.78, 3.74],
      [0.98, 3.94],
      [0.98, 5.1],
      [0.78, 5.3],
      [-0.78, 5.3],
      [-0.98, 5.1],
    ],
    1.67,
    1.84,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045, band: 0.08 },
  );
  add('body', 'red', 'back door');
  for (const [x, y] of [
    [-0.72, 4.0],
    [0.72, 4.0],
    [-0.72, 5.04],
    [0.72, 5.04],
  ])
    fix('body', [x, y, -1.84], { out: [0, 0, -1], r: 0.1, spin: x * 3 + y });
  {
    const k = key('bomb', { parent: 'body', at: local('body', [0, 4.52, -1.835]), out: [0, 0, -1], size: 1.6, n: 18 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }

  // ---- the mast: a thick steel rod in a black fork on the roof; it nods sideways when the rotor brakes
  rise = UP;
  slab(
    [
      [cut(0.62, -0.55, 0.55, 0.16), 5.56],
      [cut(0.62, -0.55, 0.55, 0.16), 5.68],
      [cut(0.55, -0.48, 0.48, 0.14), 5.74],
    ],
    { bevel: 0.03 },
  );
  for (const s of [-1, 1])
    b.plate(
      [
        [-0.34, 5.66],
        [0.34, 5.66],
        [0.24, 5.9],
        [0.1, 6.0],
        [-0.1, 6.0],
        [-0.24, 5.9],
      ],
      s * 0.37 - 0.08,
      s * 0.37 + 0.08,
      { bevel: 0.03 },
    );
  add('body', 'black', 'mast fork');
  {
    const line = [
      [0.24, 5.62],
      [0.25, 5.68, 1],
      [0.25, 6.55, 1],
      [0.2, 6.6],
    ];
    b.turned(line, 16);
    add('mast', 'steel', 'mast', { axis: [MAST, [0, 1, 0]] });
  }
  // Collar nut: six big flats.
  b.block(
    [
      ...circle(0.4, 6).map(([x, z]) => [x, 5.94, z]),
      ...circle(0.46, 6).map(([x, z]) => [x, 5.99, z]),
      ...circle(0.46, 6).map(([x, z]) => [x, 6.13, z]),
      ...circle(0.4, 6).map(([x, z]) => [x, 6.18, z]),
    ],
    { bevel: 0.03 },
  );
  add('nut', 'brass', 'collar nut');
  // ---- the rotor: a square cast hub with four broad blades, each set at 25 degrees
  slab(
    [
      [cut(0.42, -0.42, 0.42, 0.14), 6.2],
      [cut(0.5, -0.5, 0.5, 0.16), 6.27],
      [cut(0.5, -0.5, 0.5, 0.16), 6.56],
      [cut(0.36, -0.36, 0.36, 0.12), 6.68],
    ],
    { bevel: 0.04, band: 0.08 },
  );
  add('rotor', 'blue', 'hub');
  b.turned(
    [
      [0.2, 6.66],
      [0.2, 6.74, 1],
      [0.14, 6.79, 1],
      [0, 6.8],
    ],
    14,
  );
  add('rotor', 'steel', 'hub cap', { axis: [ROTOR, [0, 1, 0]] });
  const blade = (k) => {
    const A = (25 * PI) / 180,
      c = cos((k * PI) / 2),
      s = sin((k * PI) / 2),
      P = [];
    for (const [r, w, h] of [
      [0.36, 0.3, 0.13],
      [0.78, 0.475, 0.15],
      [SPAN - 0.2, 0.475, 0.15],
      [SPAN, 0.32, 0.12],
    ])
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const z = u * w * cos(A) + v * h * sin(A),
            y = -u * w * sin(A) + v * h * cos(A);
          P.push([r * c - z * s, 6.42 + y, r * s + z * c]);
        }
    b.block(P, { bevel: 0.04, band: 0.08 });
  };
  for (const k of [0, 1, 2]) blade(k);
  add('rotor', 'blue', 'blades');
  blade(3);
  add('bent', 'blue', 'blades');
  rise = 0;

  // ---- the grip pin: a brass plunger in the palm, a steel cross on it that pulls the four fingers shut
  for (const a of [PI / 4, -PI / 4]) b.box(0, 2.72, 0, 1.7, 0.16, 0.3, { at: at(0, 0, 0, 0, a, 0), bevel: 0.035 });
  add('pin', 'steel', 'grip cross');
  b.turned(
    [
      [0.3, 3.1],
      [0.3, 2.62],
      [0.44, 2.6, 1],
      [0.47, 2.56, 1],
      [0.47, 2.42, 1],
      [0.4, 2.34, 1],
      [0.2, 2.3],
      [0, 2.3],
    ].reverse(),
    18,
  );
  add('pin', 'brass', 'grip pin', { axis: [PIN, [0, 1, 0]] });

  // ---- four fingers, all cast in one mould
  const arc = (r, n, a, c) =>
    Array.from({ length: n }, (_, k) => {
      const t = a + ((c - a) * k) / (n - 1);
      return [r * cos(t), r * sin(t)];
    });
  const drum = (y, r, w) =>
    b.turned(
      [
        [0, -w],
        [r - 0.04, -w],
        [r, -w + 0.04, 0.6],
        [r, w - 0.04, 0.6],
        [r - 0.04, w],
        [0, w],
      ],
      8,
      { at: at(0, y, 0, PI / 8, 0, PI / 2) },
    );
  const caps = (y, x, r, z = 0) => {
    for (const s of [-1, 1])
      b.turned(
        [
          [r * 0.7, -0.05],
          [r, 0, 1],
          [r, 0.07, 1],
          [r * 0.7, 0.12, 1],
          [0, 0.125],
        ],
        9,
        { at: at(s * x, y, z, 0, 0, (-s * PI) / 2) },
      );
  };
  const cheeks = (y, x, r, back, t = 0.1) => {
    for (const s of [-1, 1])
      b.plate(
        [...arc(r, 9, -PI, 0).map(([q, p]) => [q, y + p]), [r, y + back], [-r, y + back]],
        -(s * x) - t,
        -(s * x) + t,
        { at: side, bevel: 0.03, band: 0.05 },
      );
  };
  // Outlines of the hook seen from the side, [out, up]; `slim` narrows it towards the point and says how much each edge has been worn bare.
  const HOOK = [
      [-0.3, -0.2],
      [0.36, -0.2],
      [0.5, -0.46],
      [0.42, -0.78],
      [0.12, -1.04],
      [-0.3, -TIP + 0.05],
      [-0.66, -TIP + 0.05],
      [-0.76, -TIP + 0.18],
      [-0.46, -0.84],
      [-0.34, -0.56],
    ],
    PAD = [
      [-0.28, -0.5],
      [-0.4, -0.5],
      [-0.55, -0.82],
      [-0.86, -TIP + 0.2],
      [-0.76, -TIP],
      [-0.42, -TIP],
      [-0.36, -TIP + 0.12],
      [-0.6, -TIP + 0.2],
      [-0.4, -0.84],
    ];
  const slim = (p, worn) => {
    const P = p.geometry.attributes.position,
      N = p.geometry.attributes.normal,
      E = p.geometry.attributes.edge,
      n = new T.Vector3();
    for (let k = 0; k < P.count; k++) {
      const y = P.getY(k),
        z = P.getZ(k),
        f = 1 - 0.34 * min(1, max(0, (-0.45 - y) / (TIP - 0.45)));
      if (y < -0.45) {
        P.setX(k, P.getX(k) * f);
        n.fromBufferAttribute(N, k);
        if (abs(n.x) > 0.5) {
          n.y -= 0.18 * abs(n.x);
          n.normalize();
          N.setXYZ(k, n.x, n.y, n.z);
        }
      }
      if (worn) E.setX(k, E.getX(k) * worn(y, z));
    }
    return p;
  };
  for (let i = 0; i < 4; i++) {
    const [A, B, C, D] = ['post', 'bone', 'shank', 'tip'].map((n) => n + i),
      [yaw, a, c] = stand(i),
      shade = 'finger' + i;
    nodes.push(
      {
        name: A,
        parent: 'body',
        at: local('body', [SX[i] * ROOT[0], ROOT[1], SZ[i] * ROOT[2]]),
        turn: [0, OUT[i] + yaw, 0],
        shade,
      },
      { name: B, parent: A, at: [0, 0, OFF], turn: [-a, 0, 0], shade },
      { name: C, parent: B, at: [0, -L1, 0], turn: [a - c, 0, 0], shade },
      { name: D, parent: C, at: [0, -L2, 0], turn: [c, 0, 0], shade },
    );
    // Post: a square block under the corner socket, two cheeks hold the first hinge.
    slab(
      [
        [cut(0.4, -0.44, 0.0, 0.1), -0.42],
        [cut(0.46, -0.5, 0.02, 0.12), -0.34],
        [cut(0.46, -0.5, 0.02, 0.12), 0.36],
      ],
      { bevel: 0.04, band: 0.08 },
    );
    for (const s of [-1, 1])
      b.plate(
        [[-0.2, -0.38], ...arc(0.38, 9, -PI / 2, PI / 2).map(([q, p]) => [q + OFF, p]), [-0.2, 0.38]],
        -(s * 0.37) - 0.1,
        -(s * 0.37) + 0.1,
        { at: side, bevel: 0.03, band: 0.05 },
      );
    raw(A, 'blue', 'post');
    caps(0, 0.46, 0.2, OFF);
    raw(A, 'brass', 'finger pins', {
      axis: [
        [0, 0, OFF],
        [1, 0, 0],
      ],
    });
    // First bone.
    const beam = (l, o) =>
      slab(
        l.map(([y, w, z0, z1, k = 0.12]) => [cut(w, z0, z1, k), y]),
        o,
      );
    drum(0, 0.36, 0.25);
    beam(
      [
        [-0.3, 0.25, -0.26, 0.26],
        [-0.52, 0.42, -0.4, 0.4],
        [-L1 + 0.62, 0.42, -0.42, 0.42],
        [-L1 + 0.44, 0.4, -0.36, 0.36],
      ],
      { bevel: 0.05, band: 0.09 },
    );
    cheeks(-L1, 0.35, 0.4, 0.6, 0.11);
    raw(B, 'blue', 'bone');
    caps(-L1, 0.45, 0.22);
    raw(B, 'brass', 'finger pins', {
      axis: [
        [0, -L1, 0],
        [1, 0, 0],
      ],
    });
    // Second bone.
    drum(0, 0.37, 0.23);
    beam(
      [
        [-0.3, 0.23, -0.27, 0.27],
        [-0.54, 0.42, -0.4, 0.4],
        [-L2 + 0.58, 0.4, -0.36, 0.38],
        [-L2 + 0.42, 0.37, -0.3, 0.32],
      ],
      { bevel: 0.05, band: 0.09 },
    );
    cheeks(-L2, 0.33, 0.35, 0.56, 0.1);
    raw(C, 'blue', 'shank');
    caps(-L2, 0.42, 0.18);
    raw(C, 'brass', 'finger pins', {
      axis: [
        [0, -L2, 0],
        [1, 0, 0],
      ],
    });
    // Tip: one thick steel hook, bent inward to a blunt point. The rubber lies on the inner, grabbing side and runs round the very point: that is all he stands on.
    drum(0, 0.32, 0.22);
    b.plate(HOOK, -0.44, 0.44, { at: side, bevel: 0.07, band: 0.05 });
    slim(raw(D, 'steel', 'hook'), (y, z) => (y < -TIP + 0.5 && z < 0.1 ? 0.8 : 0.3));
    b.plate(PAD, -0.33, 0.33, { at: side, bevel: 0.03 });
    slim(raw(D, 'black', 'pad'));
  }

  // ---- the face
  const S = 1.26,
    c = 0.28,
    F = at(...FACE),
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
  b.plate(plate(S * 1.05), -0.05, 0.09, { at: F, bevel: 0.03 });
  add('body', 'black', 'mount');
  b.plate(plate(S), 0.05, 0.25, { at: F, bevel: 0.06, band: 0.09 });
  add('body', 'yellow', 'face plate');
  const on = (x, y, z) => [x, FACE[1] + y, FACE[2] + z];
  [
    [-0.99, 0.99],
    [0.99, 0.99],
    [-0.99, -0.99],
    [0.99, -0.99],
  ].forEach(([x, y], i) => fix('body', on(x, y, 0.25), { out: [0, 0, 1], r: 0.1, spin: 0.4 + i * 1.3 }));
  W.face = on(0, 0.03, 0);
  nodes.push({ name: 'face', parent: 'body', at: local('body', W.face), shade: 'body' });
  const f0 = nodes.at(-1).at,
    face = makeFace('saw', { node: 'body', size: 2.4, x: f0[0], y: f0[1], z: f0[2] + 0.25 });
  parts.push(...face.parts); // in the space of the plate's own joint: burst.js throws one piece per joint, and eyes and mouth must stay in their plate. The joint 'face' only marks the core.

  // ---- props. His dearest: a steel ball with a red belt.
  const kept = () => {
    for (let i = 0; i < b.kind.length; i += 4) b.kind[i] *= 0.2;
  };
  {
    const R = BALL,
      line = [];
    for (let k = 0; k <= 10; k++) {
      const a = -PI / 2 + (PI * k) / 10;
      line.push([max(0, R * 0.97 * cos(a)), W.ball[1] + R * 0.97 * sin(a)]);
    }
    b.turned(line, 18, { at: at(0, 0, W.ball[2]) });
    add('ball', 'steel', 'ball', { axis: [W.ball, [0, 1, 0]] });
    b.turned(
      [
        [R * 0.9, BALL - 0.15],
        [R * 0.985, BALL - 0.13, 0.4],
        [R, BALL - 0.1],
        [R, BALL + 0.1],
        [R * 0.985, BALL + 0.13, 0.4],
        [R * 0.9, BALL + 0.15],
      ],
      18,
      { at: at(0, 0, W.ball[2]) },
    );
    kept();
    add('ball', 'red', 'belt');
  }
  // The little one who lives in the hut.
  {
    const [x, y, z] = W.baby,
      o = { at: at(x, y, z) };
    b.block(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].flatMap(([i, j]) => [
        [i * 0.3, 0.02, j * 0.26],
        [i * 0.36, 0.2, j * 0.32],
        [i * 0.33, 0.5, j * 0.3],
        [i * 0.22, 0.66, j * 0.2],
      ]),
      { ...o, bevel: 0.04 },
    );
    kept();
    add('baby', 'yellow', 'little one');
    for (const s of [-1, 1]) {
      b.box(s * 0.2, -0.02, 0.26, 0.19, 0.14, 0.22, { ...o, bevel: 0.03 });
      b.box(s * 0.14, 0.36, 0.305, 0.08, 0.13, 0.04, { ...o, bevel: 0.008 });
    }
    b.box(0, 0.2, 0.325, 0.12, 0.05, 0.04, { ...o, bevel: 0.008 });
    add('baby', 'black', 'little eyes');
  }
  own('hut', hutWalls(), 'hut walls');
  own('roof', hutRoof(), 'hut roof');
  const hutM = parts.at(-2).mesh,
    roofM = parts.at(-1).mesh,
    mark = own('all', floorMark(), 'warning');
  mark.userData.stays = true;
  /* goes out instead of flying when he bursts */ const cracks = own('body', crackLight(local), 'cracks');

  const worn = marks(nodes, parts, { local, on });
  rub(parts);
  // The collar is gone: a bent tab and a spring under the blades. The pin is gone: its fork hangs open below.
  broke.stump(
    { nodes, parts },
    { after: 'nut', parent: 'mast', at: [0.1, 0.36, 0.1], turn: broke.facing([0.7, 0.25, 0.7]) },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.05, 0],
          [0.4, 0],
          [0.62, 0.3],
        ],
        0.34,
        0.09,
        { tear: 0.1 },
      );
      take('brass', 'bent collar');
      broke.spring(b, { r: 0.12, high: 0.6, turns: 3, wire: 0.04, lean: 0.9 });
      take('steel', 'spring');
    },
  );
  broke.stump(
    { nodes, parts },
    { after: 'pin', parent: 'body', at: [0, -1.2, 0.1], turn: broke.facing([0, -1, 0], [0, 0, 1]) },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.1, 0.12],
          [0.4, 0.2],
          [0.62, 0.55],
        ],
        0.42,
        0.1,
        { tear: 0.12 },
      );
      broke.strap(
        b,
        [
          [-0.1, -0.12],
          [0.5, -0.12],
        ],
        0.42,
        0.1,
        { tear: 0.14 },
      );
      take('steel', 'bent fork');
      broke.loose(b, at(0.36, 0.05, 0, 0.3, 0, -0.4), 0.12);
      take('steel', 'loose screw');
    },
  );
  return {
    nodes,
    parts,
    face,
    W,
    mark,
    hut: hutM,
    roof: roofM,
    cracks,
    marks: worn,
    mounts: [
      { node: 'nut', at: [0, 0.04, 0], r: 0.75 },
      { node: 'pin', at: [0, -0.55, 0], r: 0.5 },
    ],
    core: { node: 'face', at: [0, 0, 0.25], r: 1.25 },
    sockets: [
      {
        fx: 'swish',
        node: 'rotor',
        live: 'spin',
        o: { r: SPAN, r0: 0.6, teeth: 4, hook: 0, thick: 0.3, axis: [0, 1, 0], color: '#3560c0', ghost: 0.7 },
      },
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: local('body', [0, 7.3 + UP, 0]), r: 1.7, size: 0.4 } },
    ],
  };
}

// A painted toy house: cream walls with a round-cornered door, a roof he can take off. Colors sit on the corners.
const paint = () =>
  new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 });
function toy(draw) {
  const b = new Board(),
    P = [],
    N = [],
    C = [],
    I = [];
  const lay = (color) => {
    const g = b.take('x', 'red').geometry,
      n = P.length / 3,
      c = new T.Color(color);
    P.push(...g.attributes.position.array);
    N.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
    for (const k of g.index.array) I.push(k + n);
  };
  draw(b, lay);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  const m = new T.Mesh(g, paint());
  m.castShadow = m.receiveShadow = true;
  m.visible = false;
  return m;
}
export const HUT = [1.12, 1.72, 1.0]; // half width, height of the walls, half depth
const hutWalls = () =>
  toy((b, lay) => {
    const [w, h, d] = HUT,
      t = 0.12;
    b.plate(
      [
        [-w, 0.1],
        [-0.46, 0.1],
        [-0.46, 0.95],
        [-0.3, 1.14],
        [0.3, 1.14],
        [0.46, 0.95],
        [0.46, 0.1],
        [w, 0.1],
        [w, h],
        [-w, h],
      ],
      d - 2 * t,
      d,
      { bevel: 0.03 },
    );
    b.box(0, h / 2 + 0.05, -d + t, 2 * w, h - 0.1, 2 * t, { bevel: 0.03 });
    for (const s of [-1, 1]) b.box(s * (w - t), h / 2 + 0.05, 0, 2 * t, h - 0.1, 2 * d - 0.3, { bevel: 0.03 });
    lay('#e9d8b0');
    for (const s of [-1, 1])
      for (const z of [-1, 1]) b.box(s * w, h / 2 + 0.04, z * d, 0.24, h - 0.08, 0.24, { bevel: 0.04 });
    b.box(0, 0.06, 0, 2 * w + 0.4, 0.12, 2 * d + 0.4, { bevel: 0.03 });
    lay('#b98a52');
  });
const hutRoof = () =>
  toy((b, lay) => {
    const [w, , d] = HUT; // its own floor line is the top of the walls
    b.block(
      [
        [-w - 0.3, 0, -d - 0.3],
        [w + 0.3, 0, -d - 0.3],
        [w + 0.3, 0, d + 0.3],
        [-w - 0.3, 0, d + 0.3],
      ].flatMap(([x, , z]) => [
        [x, -0.02, z],
        [x, 0.16, z],
        [x * 0.42, 0.62, z * 0.4],
      ]),
      { bevel: 0.05 },
    );
    lay('#2f6f73');
    b.box(0, 0.66, 0, 0.7, 0.12, 0.62, { bevel: 0.035 });
    lay('#e9d8b0');
  });
// The shadow of the hand on the floor: four dark arcs that close in on the place he will hit. uK 0 = wide open, 1 = shut; uA strength.
function floorMark() {
  const u = { uK: { value: 0 }, uA: { value: 0 } },
    g = new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    m = new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      vertexShader:
        'varying vec2 q;void main(){q=position.xz*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 q;uniform float uK,uA;void main(){float r=length(q),a=atan(q.y,q.x),R=mix(.86,.52,uK),c=abs(cos(2.*(a-.7854))),w=mix(.32,1.,uK);float f=fwidth(r)*1.5+.004;float arc=smoothstep(R-.07-f,R-.07,r)*smoothstep(R+f,R,r)*smoothstep(1.-w-.05,1.-w+.02,c+(uK>.97?1.:0.));float shade=smoothstep(R,R*.2,r)*(.18+.34*uK);float line=smoothstep(.035,.02,abs(r-.52))*.3;float al=max(max(arc*.9,shade),line)*uA;gl_FragColor=vec4(mix(vec3(.02,.01,.02),vec3(.62,.03,.02),arc),al);\n#include <colorspace_fragment>\n}',
    });
  const mesh = new T.Mesh(g, m);
  mesh.visible = false;
  mesh.castShadow = false;
  mesh.renderOrder = 1;
  mesh.userData.u = u;
  mesh.scale.setScalar(6.4);
  return mesh;
}
// Light that breaks out of the box before he bursts.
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
        for (const k of [0, 1, 2, 0, 2, 3]) P.push(...local('body', c[k]));
      }
    };
  const plate =
      (s) =>
      ([x, y]) => [s * x * 1.145, FACE[1] + y * 1.145, FACE[2] + 0.256],
    cheek =
      (s) =>
      ([z, y]) => [s * 1.956, 3.56 + (y - 3.56) * 1.2, z];
  run(
    [
      [-1.06, 0.4],
      [-0.78, 0.62],
      [-0.62, 0.5],
      [-0.34, 0.98],
    ],
    plate(1),
  );
  run(
    [
      [1.06, -0.4],
      [0.7, -0.62],
      [0.52, -0.8],
      [0.2, -1.0],
    ],
    plate(1),
  );
  for (const s of [-1, 1]) {
    run(
      [
        [1.05, 4.6],
        [0.7, 4.3],
        [0.8, 4.0],
        [0.3, 3.62],
      ],
      cheek(s),
    );
    run(
      [
        [-0.1, 5.05],
        [-0.4, 4.7],
        [-0.25, 4.3],
        [-0.5, 3.8],
      ],
      cheek(s),
    );
    run(
      [
        [-0.4, 4.7],
        [-0.8, 4.4],
        [-1.05, 4.6],
      ],
      cheek(s),
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide }));
  m.castShadow = false;
  m.visible = false;
  return m;
}
