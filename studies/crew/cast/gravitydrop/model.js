// Gravity Drop: a red block on two straight stilts who carries a yoke: one chain over two wheels, a tray with a crystal at each end.
// What one side gains the other loses. Drawn standing at rest in his own space (soles on y 0, facing +z), moved into the space of its joint by `add`.
//
// Joints all hang on `all` (acting.js places every one of them), so any part can fall off:
//   hips (blue block) > body (red block with the face, key) > armL/R (turn on y at the front corners) > wheelL/R (turn on z)
//   legL/R (stilt, no knee) + rodL/R (steel, slides in the stilt: his only give) + bootL/R; hookL/R, trayL/R, gemL/R at the chain's ends; nut, kid: props.
// The chain is one instanced mesh; its way over the wheels is worked out link by link in chain.js.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
const { sin, cos, PI, abs, sign, min, max } = Math;
const K = 0.45; // his upper half is drawn at the height of the first sketch and lifted by this much: longer stilts
export const HIP = [0.85, 3.15 + K, 0],
  WAIST = 3.7 + K,
  ANKLE = 0.72,
  LEG = HIP[1] - ANKLE; // hip ball, where the red block turns, ankle ball, rest length of a leg
export const PIN = [2.05, 6.0 + K, 2.15],
  WHEEL = [3.1, 6.0 + K, 1.83]; // hinge of an arm, middle of a wheel
export const R = 0.72,
  LINKS = 35,
  PITCH = (2 * PI * R) / 12,
  LEN = LINKS * PITCH; // six flat links and six upright ones once round a wheel
export const HANG = LEN / 2 - WHEEL[0] - (PI / 2) * R,
  DROP = 2.1,
  PLAY = 1.86; // free chain on each side when level; from the hook's eye to the tray's sole; how far a side can sink
export const FRONT = 1.3,
  HOLE = 0.42; // front of the red block; the wheel's three windows sit this far out
const flat = at(0, 0, 0, -PI / 2, 0, 0);

export function makeModel() {
  const TX = WHEEL[0] + R,
    TY = WHEEL[1] - HANG - DROP,
    W = { all: [0, 0, 0], hips: [0, HIP[1], 0], body: [0, WAIST, 0], nut: [0, 9, 1.83], kid: [0, 0.05, 4.4] };
  const nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent = 'all', shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent: name === 'all' ? undefined : parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const up = (name) => (/^(hips|body|face|arm|wheel)/.test(name) ? K : 0),
    local = (name, p) => p.map((v, i) => v - W[name][i] + (i === 1 ? up(name) : 0));
  const add = (name, kind, label = kind, o = {}) => {
    const p = b.take(name, kind, label, o.axis ? { ...o, axis: [local(name, o.axis[0]), o.axis[1]] } : o);
    p.geometry.translate(...local(name, [0, 0, 0]));
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label) => {
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  // Weapon steel is his own clean metal, the same as the chain: edges bright, hollows and undersides dark.
  const steel = (name, label) => {
    const { geometry: g } = b.take(name, 'steel', label),
      P = g.attributes.position,
      N = g.attributes.normal,
      E = g.attributes.edge,
      C = new Float32Array(P.count * 3),
      tray = label === 'tray';
    for (let i = 0; i < P.count; i++) {
      let k = 0.4 + 0.08 * N.getY(i) + 0.62 * E.getX(i);
      if (tray) {
        const y = P.getY(i) - W[name][1],
          x = abs(P.getX(i) - W[name][0]),
          z = abs(P.getZ(i) - W[name][2]);
        if (y < 0.66 && y > 0.25 && x < 0.67 && z < 0.67) k *= 0.45;
      } else if (abs(P.getZ(i) - W[name][2]) < 0.14) k *= 0.4;
      C.set([k, k * 0.985, k * 0.96], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(C, 3));
    g.deleteAttribute('edge');
    g.translate(...local(name, [0, 0, 0]));
    const m = new T.Mesh(g, tray ? traySteel() : linkSteel());
    m.castShadow = m.receiveShadow = true;
    own(name, m, label);
  };
  const fix = (make, name, p, o) => parts.push(...make(name, { at: local(name, p), ...o }));
  const slab = (lines, o) =>
    b.block(
      lines.flatMap(([l, y]) => l.map(([x, z]) => [x, y, z])),
      o,
    ); // solid between outlines from above
  const cut = (w, z0, z1, c, back = c, x = 0) =>
    [
      [-w, z0 + back],
      [-w + back, z0],
      [w - back, z0],
      [w, z0 + back],
      [w, z1 - c],
      [w - c, z1],
      [-w + c, z1],
      [-w, z1 - c],
    ].map(([a, z]) => [a + x, z]);
  node('all');
  node('hips');
  node('body');

  // ---- the red block: front and back casting on a black gasket, a heavy brow above, a step in at the chin
  slab(
    [
      [cut(1.8, -0.06, FRONT, 0.3, 0.02), 3.98],
      [cut(1.8, -0.06, FRONT, 0.3, 0.02), 6.3],
      [cut(1.7, -0.06, FRONT - 0.1, 0.26, 0.02), 6.44],
      [cut(1.6, -0.06, FRONT - 0.2, 0.26, 0.02), 3.8],
    ],
    { bevel: 0.05, band: 0.1 },
  );
  slab(
    [
      [cut(1.8, -FRONT, -0.18, 0.02, 0.3), 3.98],
      [cut(1.8, -FRONT, -0.18, 0.02, 0.3), 6.3],
      [cut(1.7, -FRONT + 0.1, -0.18, 0.02, 0.26), 6.44],
      [cut(1.6, -FRONT + 0.2, -0.18, 0.02, 0.26), 3.8],
    ],
    { bevel: 0.05, band: 0.1 },
  );
  add('body', 'red', 'head');
  b.box(0, 5.1, -0.12, 3.46, 2.5, 0.4, { bevel: 0.02 });
  add('body', 'black', 'gasket');
  slab(
    [
      [cut(1.36, -0.98, 0.98, 0.24), 6.4],
      [cut(1.36, -0.98, 0.98, 0.24), 6.56],
      [cut(1.24, -0.86, 0.86, 0.22), 6.63],
    ],
    { bevel: 0.04, band: 0.08 },
  );
  add('body', 'red', 'top plate');
  for (const [x, z] of [
    [-1.05, -0.68],
    [1.05, -0.68],
    [-1.05, 0.68],
    [1.05, 0.68],
  ])
    fix(screw, 'body', [x, 6.63, z], { out: [0, 1, 0], r: 0.095, spin: x * 2 + z, n: 12 });
  b.turned(
    [
      [0.62, 3.6],
      [0.62, 3.84],
    ],
    16,
  );
  add('body', 'black', 'waist');
  // Back: a door with the winding key.
  b.plate(
    [
      [-0.95, 4.42],
      [-0.72, 4.19],
      [0.72, 4.19],
      [0.95, 4.42],
      [0.95, 5.82],
      [0.72, 6.05],
      [-0.72, 6.05],
      [-0.95, 5.82],
    ],
    FRONT - 0.05,
    FRONT + 0.12,
    { at: at(0, 0, 0, 0, PI, 0), bevel: 0.045, band: 0.08 },
  );
  add('body', 'red', 'back door');
  for (const [x, y] of [
    [-0.68, 4.48],
    [0.68, 4.48],
    [-0.68, 5.76],
    [0.68, 5.76],
  ])
    fix(screw, 'body', [x, y, -FRONT - 0.12], { out: [0, 0, -1], r: 0.1, spin: x * 3 + y, n: 12 });
  {
    const k = key('saw', { parent: 'body', at: local('body', [0, 5.12, -FRONT - 0.115]), out: [0, 0, -1], size: 1.6 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }

  // ---- the face
  const S = 1.2,
    c = 0.27,
    Fy = 5.17,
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
  b.plate(plate(S * 1.05), -0.05, 0.08, { at: F, bevel: 0.03 });
  add('body', 'black', 'mount');
  b.plate(plate(S), 0.05, 0.25, { at: F, bevel: 0.06, band: 0.09 });
  add('body', 'yellow', 'face plate');
  const on = (x, y, z) => [x, Fy + y, FRONT + z];
  [
    [-0.95, 0.94],
    [0.95, 0.94],
    [-0.95, -0.94],
    [0.95, -0.94],
  ].forEach(([x, y], i) =>
    fix(screw, 'body', on(x, y, 0.25), { out: [0, 0, 1], r: 0.105, spin: 0.4 + i * 1.3, n: 14 }),
  );
  W.face = on(0, 0.02 + K, 0);
  nodes.push({ name: 'face', parent: 'body', at: local('body', on(0, 0.02, 0)), shade: 'body' });
  const f0 = nodes.at(-1).at,
    face = makeFace('saw', { node: 'body', size: 2.3, x: f0[0], y: f0[1], z: f0[2] + 0.25 });
  parts.push(...face.parts); // in the space of the plate's own joint: burst.js throws one piece per joint, and eyes and mouth must stay in their plate. The joint 'face' only marks the core.

  // ---- hips: one blue block, a black socket for each stilt
  slab(
    [
      [cut(1.5, -0.74, 0.74, 0.2), 3.24],
      [cut(1.5, -0.74, 0.74, 0.2), 3.5],
      [cut(1.3, -0.6, 0.6, 0.18), 3.66],
    ],
    { bevel: 0.06, band: 0.1 },
  );
  add('hips', 'blue', 'hip block');

  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const A = 'arm' + n,
      H = 'wheel' + n,
      P0 = [s * PIN[0], PIN[1], PIN[2]],
      C0 = [s * WHEEL[0], WHEEL[1] - K, WHEEL[2]];
    W[A] = P0;
    W[H] = [C0[0], WHEEL[1], C0[2]];
    node(A, 'all');
    node(H, 'all');
    // Bracket on the corner of the block: two ears hold the hinge pin. Its inner side runs outward, so that the edge of the face stays free from the side too.
    b.block(
      [
        [1.4, 5.46, 0.95],
        [2.26, 5.46, 0.95],
        [1.4, 6.44, 0.95],
        [2.26, 6.44, 0.95],
        [1.64, 5.5, 1.74],
        [2.26, 5.5, 1.74],
        [1.64, 6.42, 1.74],
        [2.26, 6.42, 1.74],
      ].map(([x, y, z]) => [s * x, y, z]),
      { bevel: 0.05, band: 0.08 },
    );
    {
      const ear = [
        [1.74, -1.6],
        ...Array.from({ length: 9 }, (_, i) => {
          const q = PI + (i / 8) * PI;
          return [PIN[0] + 0.25 * cos(q), -PIN[2] + 0.25 * sin(q)];
        }),
        [2.32, -1.6],
      ].map(([x, y]) => [s * x, y]);
      if (s < 0) ear.reverse();
      for (const [y0, y1] of [
        [5.46, 5.64],
        [6.3, 6.45],
      ])
        b.plate(ear, y0, y1, { at: flat, bevel: 0.035, band: 0.05 });
    }
    add('body', 'red', 'bracket');
    b.turned(
      [
        [0.19, 5.36],
        [0.19, 5.47, 1],
        [0.13, 5.47],
        [0.13, 6.44],
        [0.19, 6.44, 1],
        [0.19, 6.5, 1],
        [0.14, 6.53, 1],
        [0, 6.53],
      ],
      14,
      { at: at(P0[0], 0, P0[2]) },
    );
    add('body', 'brass', 'hinge pin', {
      axis: [
        [P0[0], 0, P0[2]],
        [0, 1, 0],
      ],
    });
    // The arm: thick at the hinge, a boss at the wheel.
    b.turned(
      [
        [0, 5.67],
        [0.2, 5.67, 1],
        [0.23, 5.7, 1],
        [0.23, 6.24, 1],
        [0.2, 6.27, 1],
        [0, 6.27],
      ],
      14,
      { at: at(P0[0], 0, P0[2]) },
    );
    b.box(s * 1.9, 6, P0[2], 0.36, 0.54, 0.24, { bevel: 0.03, band: 0.05 }); // tongue: folded in, the arm slides inward on its pin by this much
    b.block(
      [
        [2.05, 0.28, 2.17, 2.36],
        [2.35, 0.44, 2.18, 2.58],
        [2.7, 0.42, 2.18, 2.6],
        [3.1, 0.24, 2.18, 2.56],
        [3.28, 0.17, 2.18, 2.56],
      ].flatMap(([x, h, z0, z1]) =>
        [-h, h].flatMap((y) => [
          [s * x, 6 + y, z0],
          [s * x, 6 + y, z1],
        ]),
      ),
      { bevel: 0.055, band: 0.09 },
    );
    add(A, 'red', 'arm');
    b.turned(
      [
        [0.2, 0],
        [0.2, 0.06, 1],
        [0.15, 0.1, 1],
        [0, 0.11],
      ],
      16,
      { at: at(C0[0], C0[1], 2.55, PI / 2, 0, 0) },
    );
    add(A, 'brass', 'axle cap', { axis: [C0, [0, 0, 1]] });
    // The wheel: two cheeks with six fat teeth; the upright links run in the groove between them.
    const line = [];
    for (let i = 0; i < 6; i++)
      for (const [a, r] of [
        [-15, 0.6],
        [-7, 0.83],
        [7, 0.83],
        [15, 0.6],
      ]) {
        const q = ((i * 60 + a) * PI) / 180;
        line.push([C0[0] + r * cos(q), C0[1] + r * sin(q)]);
      }
    const holes = [60, 180, 300].map((a) =>
      circle(0.2, 14, C0[0] + HOLE * cos((a * PI) / 180), C0[1] + HOLE * sin((a * PI) / 180)),
    );
    // Three windows in front, but only one goes through: folded in before his face a wheel is solid steel with a single peephole (Surrender).
    for (const z of [-0.215, 0.215])
      b.plate(
        line,
        WHEEL[2] + z - 0.085,
        WHEEL[2] + z + 0.085,
        { at: at(), bevel: 0.022, band: 0.03, wear: 0.8 },
        z > 0 ? holes : holes.slice(0, 1),
      );
    b.turned(
      [
        [0.19, -0.2],
        [0.19, 0.36],
      ],
      14,
      { at: at(...C0, PI / 2, 0, 0) },
    );
    b.block(
      [-0.36, -0.28].flatMap((z) => circle(0.2, 6).map(([x, y]) => [C0[0] + x, C0[1] + y, C0[2] + z])),
      { bevel: 0.025 },
    );
    steel(H, 'wheel');
  }

  // ---- trays, crystals, hooks
  const gems = {};
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const X = s * TX,
      Z = WHEEL[2],
      TR = 'tray' + n,
      HK = 'hook' + n,
      G = 'gem' + n;
    W[TR] = [X, TY, Z];
    W[HK] = [X, TY + DROP, Z];
    W[G] = [X, TY + 0.3, Z];
    node(TR);
    node(HK);
    node(G, 'all', TR);
    const o = { at: at(X, TY, Z) };
    b.block(
      [
        [0.6, 0],
        [0.7, 0.1],
        [0.7, 0.3],
      ].flatMap(([w, y]) => [
        [-w, y, -w],
        [w, y, -w],
        [w, y, w],
        [-w, y, w],
      ]),
      { ...o, bevel: 0.04, band: 0.07 },
    );
    for (let k = 0; k < 4; k++)
      b.block(
        [
          [-0.7, 0.2, 0.55],
          [0.7, 0.2, 0.55],
          [-0.7, 0.2, 0.71],
          [0.7, 0.2, 0.71],
          [-0.75, 0.7, 0.58],
          [0.75, 0.7, 0.58],
          [-0.75, 0.7, 0.75],
          [0.75, 0.7, 0.75],
        ],
        { at: at(X, TY, Z, 0, (k * PI) / 2, 0), bevel: 0.035, band: 0.05 },
      );
    // Bail: a bent flat bar over the crystal.
    const B = [
        [0.78, 0.36],
        [0.8, 0.98],
        [0.64, 1.3],
        [0.2, 1.52],
      ],
      bar = (p, q, w0 = 0.075) => {
        const dx = q[0] - p[0],
          dy = q[1] - p[1],
          L = Math.hypot(dx, dy),
          nx = (-dy / L) * w0,
          ny = (dx / L) * w0;
        for (const e of [-1, 1])
          b.block(
            [p, q].flatMap(([x, y], i) =>
              [-1, 1].flatMap((k) =>
                [-0.15, 0.15].map((z) => [
                  e * (x + k * nx + (i ? 1 : -1) * (dx / L) * 0.03),
                  y + k * ny + (i ? 1 : -1) * (dy / L) * 0.03,
                  z,
                ]),
              ),
            ),
            { ...o, bevel: 0.025, band: 0.03 },
          );
      };
    for (let k = 0; k < 3; k++) bar(B[k], B[k + 1]);
    b.box(0, 1.53, 0, 0.46, 0.13, 0.3, { ...o, bevel: 0.025 });
    for (const z of [-0.2, 0.2])
      b.plate(
        [
          [-0.2, 1.5],
          [0.2, 1.5],
          [0.15, 1.78],
          [-0.15, 1.78],
        ],
        z - 0.05,
        z + 0.05,
        { ...o, bevel: 0.02 },
      );
    steel(TR, 'tray');
    b.turned(
      [
        [0.1, -0.29],
        [0.1, 0.29],
      ],
      10,
      { at: at(X, TY + 1.67, Z, PI / 2, 0, 0) },
    );
    for (const e of [-1, 1])
      b.turned(
        [
          [0.13, 0],
          [0.13, 0.05, 1],
          [0.08, 0.08, 1],
          [0, 0.08],
        ],
        12,
        { at: at(X + e * 0.85, TY + 0.55, Z, 0, 0, (-e * PI) / 2) },
      );
    add(TR, 'brass', 'bail pins');
    // Hook: an open J round the pin, an eye for the last link.
    const arc = (r, a, z, k, y = 1.67) =>
      Array.from({ length: k + 1 }, (_, i) => {
        const q = ((a + ((z - a) * i) / k) * PI) / 180;
        return [s * r * cos(q), y + r * sin(q)];
      });
    const J = [...arc(0.29, 55, -155, 9), ...arc(0.115, -165, 60, 6), ...arc(0.21, 235, -55, 8, DROP + 0.02)];
    b.plate(s > 0 ? J.reverse() : J, -0.13, 0.13, { ...o, bevel: 0.03, band: 0.04 }, [
      circle(0.095, 10, 0, DROP + 0.04),
    ]);
    add(HK, 'brass', 'hook');
    gems[n] = own(G, gem(gemShape(s)), 'crystal');
  }

  // ---- stilts: a long blue box, a steel rod that slides in it, a flat boot
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const A = 'leg' + n,
      B = 'rod' + n,
      C = 'boot' + n,
      x = s * HIP[0];
    W[A] = [x, HIP[1], 0];
    W[B] = [x, ANKLE, 0];
    W[C] = [x, 0, 0];
    node(A);
    node(B);
    node(C);
    b.turned(
      [
        [0.5, 3.1],
        [0.52, 3.15, 1],
        [0.52, 3.26, 1],
      ],
      18,
      { at: at(x, 0, 0) },
    );
    add('hips', 'black', 'hip socket');
    b.turned(
      [
        [0.2, -0.45],
        [0.36, -0.2],
        [0.41, 0],
        [0.33, 0.24],
        [0, 0.4],
      ],
      16,
      { at: at(...W[A]) },
    );
    add(A, 'black', 'hip ball');
    const q = (y, w, d) =>
      [
        [-w, y, -d],
        [w, y, -d],
        [w, y, d],
        [-w, y, d],
      ].map(([i, j, k]) => [x + i, HIP[1] + j, k]);
    b.block(
      [...q(-0.24, 0.34, 0.32), ...q(-0.44, 0.49, 0.46), ...q(-1.62 - K, 0.4, 0.38), ...q(-1.78 - K, 0.3, 0.29)],
      { bevel: 0.06, band: 0.1 },
    );
    b.box(x, HIP[1] - 1.0 - K / 2, 0.42, 0.4, 0.95 + K, 0.1, { bevel: 0.03, band: 0.05 });
    add(A, 'blue', 'stilt');
    b.turned(
      [
        [0.27, -1.98 - K],
        [0.31, -1.95 - K, 1],
        [0.31, -1.72 - K],
      ],
      16,
      { at: at(...W[A]) },
    );
    add(A, 'black', 'gland');
    b.turned(
      [
        [0.17, 0],
        [0.17, 1.4, 1],
        [0, 1.42],
      ],
      14,
      { at: at(...W[B]) },
    );
    add(B, 'chrome', 'stilt rod', { axis: [W[B], [0, 1, 0]] });
    const [w, heel, mid, toe] = SOLE,
      line = (g, nose = 0.76, f = 0) =>
        [
          [-w + g, heel + g],
          [w - g, heel + g],
          [w - g, mid],
          [(w - g) * nose, toe - g - f],
          [-(w - g) * nose, toe - g - f],
          [-w + g, mid],
        ].map(([a, z]) => [x + a, z]);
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
        [line(0.13, 0.74, 0.42), 0.52],
      ],
      { bevel: 0.05, band: 0.09 },
    );
    slab(
      [
        [cut(0.46, -0.48, 0.46, 0.12, 0.12, x), 0.48],
        [cut(0.42, -0.42, 0.4, 0.12, 0.12, x), 0.7],
      ],
      { bevel: 0.05, band: 0.09 },
    );
    add(C, 'blue', 'boot');
    b.turned(
      [
        [0.35, 0.66],
        [0.35, 0.74, 1],
        [0.29, 0.78, 1],
        [0.16, 0.76],
      ],
      16,
      { at: at(x, 0, 0) },
    );
    add(C, 'black', 'cuff');
    fix(screw, C, [x + s * 0.44, 0.59, 0], { out: [s, 0.16, 0], r: 0.085, spin: s + 0.4, n: 12 });
  }

  // ---- props: the nut that breaks the peace; the little one who shares out the harvest with him
  node('nut');
  node('kid');
  b.plate(circle(0.34, 6, 0, 0), -0.13, 0.13, { at: at(...W.nut), bevel: 0.035 }, [circle(0.17, 10)]);
  add('nut', 'brass', 'nut');
  const kept = () => {
      for (let i = 0; i < b.kind.length; i += 4) b.kind[i] *= 0.2;
    },
    o = { at: at(...W.kid, 0, 0, 0, 1.1) };
  b.block(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].flatMap(([i, j]) => [
      [i * 0.36, 0.14, j * 0.3],
      [i * 0.45, 0.3, j * 0.38],
      [i * 0.43, 0.82, j * 0.36],
      [i * 0.32, 0.94, j * 0.26],
    ]),
    { ...o, bevel: 0.05 },
  );
  kept();
  add('kid', 'yellow', 'little one');
  for (const s of [-1, 1]) {
    b.box(s * 0.22, 0.04, 0.05, 0.28, 0.18, 0.4, { ...o, bevel: 0.04 });
    b.box(s * 0.52, 0.52, 0.12, 0.16, 0.18, 0.34, { ...o, bevel: 0.04 });
  }
  kept();
  add('kid', 'blue', 'little feet and hands');
  for (const s of [-1, 1]) b.box(s * 0.16, 0.62, 0.37, 0.09, 0.17, 0.05, { ...o, bevel: 0.01 });
  b.block(
    [
      [-0.16, 0.42],
      [0.16, 0.42],
      [0, 0.32],
    ].flatMap(([x, y]) => [0.34, 0.39].map((z) => [x, y, z])),
    { ...o, bevel: 0.008 },
  );
  add('kid', 'black', 'little eyes and mouth');
  const chain = new T.InstancedMesh(linkShape(), linkSteel(), LINKS);
  chain.castShadow = chain.receiveShadow = true;
  chain.frustumCulled = false;
  own('all', chain, 'chain');
  const fruit = new T.InstancedMesh(
    fruitShape(),
    new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    4,
  );
  fruit.castShadow = fruit.receiveShadow = true;
  fruit.frustumCulled = false;
  fruit.visible = false;
  own('all', fruit, 'fruit');
  const cracks = crackLight(local);
  own('body', cracks, 'cracks');
  // Marks first, they look for sharp edges; then how bare each edge is.
  const worn = marks(nodes, parts, { local, on });
  rub(parts);
  void abs;
  void sign;
  void min;
  void max;
  return {
    nodes,
    parts,
    face,
    W,
    chain,
    fruit,
    gems,
    lights: { cracks },
    marks: worn,
    mounts: [
      { node: 'hookL', at: [0, -0.35, 0], r: 0.45, tool: ['hookL', 'trayL', 'gemL'] },
      { node: 'hookR', at: [0, -0.35, 0], r: 0.45, tool: ['hookR', 'trayR', 'gemR'] },
    ],
    core: { node: 'face', at: [0, 0, 0.25], r: 1.2 },
    sockets: [
      { fx: 'stars', node: 'body', live: 'dizzy', o: { at: local('body', [0, 7.7, 0.1]), r: 1.7, size: 0.42 } },
    ],
  };
}
export const SOLE = [0.68, -0.8, 0.62, 1.2]; // half width, heel, where the nose begins, tip

// One big crystal, six uneven sides, its point off the middle. Stands on y 0.
function gemShape(s) {
  const ring = (r, y, dx, dz, o) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * 2 * PI + o,
        k = r * (1 + 0.1 * sin(i * 2.7 + s));
      return [cos(a) * k + dx, y + 0.05 * sin(i * 1.9 + s * 2), sin(a) * k + dz];
    });
  const L = [ring(0.34, 0.06, 0, 0, 0.2), ring(0.5, 0.36, 0, 0, 0.25), ring(0.42, 0.76, s * 0.03, 0, 0.3)],
    top = [s * 0.07, 1.13, 0.03],
    P = [],
    tri = (...l) => l.forEach((p) => P.push(...p));
  for (let k = 0; k < 2; k++)
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      tri(L[k][i], L[k + 1][i], L[k + 1][j]);
      tri(L[k][i], L[k + 1][j], L[k][j]);
    }
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    tri(L[2][i], top, L[2][j]);
    tri(L[0][j], [0, 0, 0], L[0][i]);
  }
  // Each facet a green of its own, as if you looked into it; the sharp ones light.
  const g = new T.BufferGeometry(),
    C = [];
  for (let f = 0; f < P.length / 9; f++) {
    const y = (P[f * 9 + 1] + P[f * 9 + 4] + P[f * 9 + 7]) / 3,
      k = 0.5 + 0.42 * y + 0.34 * (0.5 + 0.5 * sin(f * 4.7 + s));
    for (let i = 0; i < 3; i++) C.push(k, k, k);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
}
const gem = (g) => {
  const m = new T.Mesh(
    g,
    new T.MeshPhysicalMaterial({
      color: '#35d04a',
      vertexColors: true,
      flatShading: true,
      roughness: 0.13,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.3,
    }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
};
// One link, long way along x, flat in x/y: a thick cast ring with a slot.
function linkShape() {
  const oct = (l, w, c) => [
      [-l + c, -w],
      [l - c, -w],
      [l, -w + c],
      [l, w - c],
      [l - c, w],
      [-l + c, w],
      [-l, w - c],
      [-l, -w + c],
    ],
    h = 0.085,
    b = 0.04,
    P = [],
    C = [];
  const rings = [
      [oct(0.35, 0.285, 0.15), h - b, 0.5],
      [oct(0.35 - b, 0.285 - b, 0.15 - b * 0.6), h, 0.62],
      [oct(0.185, 0.115, 0.05), h, 0.62],
    ],
    all = [...rings, [rings[2][0], -h, 0.62], [rings[1][0], -h, 0.62], [rings[0][0], -h + b, 0.5]];
  const quad = (A, B, k, i) => {
    const j = (i + 1) % 8,
      a = [...A[0][i], A[1]],
      c = [...A[0][j], A[1]],
      d = [...B[0][j], B[1]],
      e = [...B[0][i], B[1]];
    for (const p of [a, c, d, a, d, e]) {
      P.push(...p);
      C.push(k, k * 0.985, k * 0.96);
    }
  };
  const SHADE = [1, 0.42, 0.16, 0.42, 1, 0.34];
  for (let r = 0; r < 6; r++) for (let i = 0; i < 8; i++) quad(all[r], all[(r + 1) % 6], SHADE[r], i); // chamfers bright, the slot dark
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return g;
}
let paint;
const linkSteel = () =>
  (paint ??= new T.MeshPhysicalMaterial({
    vertexColors: true,
    color: '#d8d6d2',
    metalness: 0.6,
    roughness: 0.38,
    envMapIntensity: 1.05,
  }));
// The trays hit the floor in every attack: ground sheet steel, bright at the lower corners, scraped, one dent in the lower edge. Worked out in the shader from the place on the wall.
let used;
const traySteel = () => {
  if (used) return used;
  used = linkSteel().clone();
  used.customProgramCacheKey = () => 'gravitydrop tray';
  used.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt, vOut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vOut=normal;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAt, vOut;
float h1(float n){return fract(sin(n*127.1)*43758.5);} float n1(float x){float i=floor(x),f=fract(x);return mix(h1(i),h1(i+1.),f*f*(3.-2.*f));}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.x+i.y*57.;return mix(mix(h1(a),h1(a+1.),f.x),mix(h1(a+57.),h1(a+58.),f.x),f.y);}
float line(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;float t=clamp(dot(p-a,d)/dot(d,d),0.,1.);return 1.-smoothstep(w*.4,w,length(p-a-d*t)/(.35+.65*sin(3.14*clamp(t,.06,.94))));}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
if(vAt.y<.8&&abs(vOut.y)<.6){ bool ax=abs(vOut.x)>abs(vOut.z); vec2 p=vec2(ax?vAt.z:vAt.x,vAt.y); float id=ax?sign(vOut.x)+2.:sign(vOut.z)+5., side=ax?abs(vAt.x):abs(vAt.z);
 if(side>.56){ p.x*=mod(id,4.)<2.?1.:-1.; float k=.93+.1*n1(p.y*95.+n1(p.x*3.)*.7)+.07*n1(p.y*31.+id)-.05*n2(p*vec2(3.,5.)+id);
  float worn=smoothstep(.78,.3,length((vec2(abs(p.x),p.y)-vec2(.68,.02))*vec2(1.,1.15))+.22*n2(p*vec2(9.,14.)+id*7.)); k=mix(k,1.5+.3*n1(p.y*60.),worn*.75);
  float s=max(line(p,vec2(-.5,.17),vec2(-.05,.27),.022),max(line(p,vec2(-.42,.12),vec2(-.12,.185),.015),line(p,vec2(.25,.5),vec2(.52,.4),.016))); k=mix(k,1.75,s*.8); k*=1.-.4*max(line(p,vec2(-.5,.14),vec2(-.05,.24),.014),line(p,vec2(.25,.475),vec2(.52,.375),.012));
  if(id>2.){ vec2 q=(p-vec2(.2,.13))*vec2(1.,1.25); float r=length(q)/.17; k*=1.+smoothstep(1.,.55,r)*(r<1.?-1.:0.)*(.55*q.y/.17+.12)+.45*smoothstep(.18,0.,abs(r-1.))*smoothstep(.05,-.1,q.y); }
  diffuseColor.rgb*=k; } }`,
      );
  };
  return used;
};
// A round fruit with a stub, orange, red at one cheek.
function fruitShape() {
  const g = new T.LatheGeometry(
      [
        [0, -0.27],
        [0.17, -0.25],
        [0.3, -0.1],
        [0.3, 0.1],
        [0.19, 0.25],
        [0.05, 0.22],
        [0.05, 0.36],
        [0, 0.36],
      ].map((p) => new T.Vector2(...p)),
      10,
    ),
    P = g.attributes.position,
    C = new Float32Array(P.count * 3),
    a = new T.Color('#f08c16'),
    r = new T.Color('#d8430f'),
    s = new T.Color('#5a3a17'),
    c = new T.Color();
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i),
      in_ = Math.hypot(P.getX(i), P.getZ(i)) < 0.06 && y > 0.2;
    c.copy(in_ ? s : a).lerp(r, in_ ? 0 : max(0, min(1, P.getX(i) * 2 + 0.2)));
    c.toArray(C, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  return g;
}
// Light breaking out of the block just before he bursts.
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
  for (const s of [-1, 1]) {
    const plate = ([x, y]) => [s * x, y, FRONT + 0.256],
      front = ([x, y]) => [s * x, y, FRONT + 0.006],
      cheek = ([z, y]) => [s * 1.806, y, z];
    if (s > 0)
      run(
        [
          [-1.16, 5.75],
          [-0.82, 5.98],
          [-0.62, 5.8],
          [-0.3, 6.32],
        ],
        plate,
      );
    else
      run(
        [
          [1.15, 4.6],
          [0.72, 4.42],
          [0.55, 4.2],
          [0.2, 4.1],
        ],
        plate,
      );
    run(
      [
        [1.27, 5.2],
        [1.38, 4.9],
        [1.32, 4.6],
        [1.48, 4.2],
      ],
      front,
    );
    run(
      [
        [1.0, 5.9],
        [0.7, 5.4],
        [0.8, 4.9],
        [0.4, 4.5],
        [0.1, 4.55],
      ],
      cheek,
    );
    run(
      [
        [-0.3, 6.1],
        [-0.6, 5.7],
        [-0.5, 5.2],
        [-0.8, 4.7],
        [-0.6, 4.2],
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
