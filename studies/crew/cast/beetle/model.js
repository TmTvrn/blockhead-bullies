// The beetle bully: a sumo wrestler built like an armoured machine. A low, wide block of flat red plates on four heavy blue legs; the face on
// a block that slides in and out of the front; a hood on the same axle; and round that axle a yoke with two huge cast horns on brass hinge pins,
// one steel piston each. Everything is drawn standing at rest in his own space (soles on y = 0, facing +z, left = +x), `add` moves it to its joint.
//
// Joints: all > body > head (slides back in), hood (axle), yoke (axle) > hornL/R (hinge pins, axis z), cylL/R, rodL/R (the pistons);
//   hood > knot (his cap, flat while he lies on it), body > caseL/R (wing cases, hinge CASE.axis), fanL/R (rise on posts). all > thighFL.., shinFL.., footFL.. (F/B = front/back, solved by acting.js).
//   all > armL/R: cranked blue arms on a brass pin beside the front arch, folded under the wing cases; in Surrender they carry the cases round to the front, like two doors.
//   Props for Helps, hidden otherwise: beam, pal, the saddles and repairs on the horns belong to the beam.
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, pin } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { marks, rub } from './marks.js';
const { sin, cos, PI, hypot, max, min, sign, abs } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
export const SIDE = [
    ['L', 1],
    ['R', -1],
  ],
  LEGS = [
    ['FL', 1, 1],
    ['FR', -1, 1],
    ['BL', 1, -1],
    ['BR', -1, -1],
  ];
export const BODY = [0, 2.7, -0.6],
  AXLE = [0, 3.1, 2.2],
  PIN = [2.72, 4.12, 2.2],
  LUG = [4.22, 4.78, 2.2],
  CYL = [3.42, 3.0, 2.2],
  HEAD = [0, 2.84, 1.7],
  FAN = [1.3, 3.42, -1.45];
export const HIP = [2.62, 1.6, [0.75, -2.0]],
  L1 = 1.4,
  L2 = 1.5,
  ANKLE = 0.95,
  STANCE = [3.85, [1.2, -2.35]];
export const CASE = { at: [1.35, 4.55, 0.5], axis: (s) => V(1, -0.3 * s, 0).normalize() }; // + angle opens
// The door: the arm turns about a pin at DOOR.at and holds the case at DOOR.grip (rest place in his space); at the front the case stands upright, turned by 90 degrees about x.
export const DOOR = { at: [2.95, 3.3, 1.2], grip: [2.6, 3.3, -1.8] };
// The armour is flat plates: roof, shoulder, side; behind, the same three slope down to the tail. Every row: z, then x/y from the middle outwards.
const ROOF = [
  [0.5, [0.035, 4.74], [1.62, 4.6], [2.86, 3.62], [2.9, 2.2]],
  [-2.15, [0.035, 4.66], [1.62, 4.52], [2.86, 3.54], [2.9, 2.2]],
  [-3.5, [0.035, 3.05], [1.2, 2.947], [1.944, 2.359], [1.949, 2.2]],
];
const ARCH = [
  [0.56, [1.62, 4.6], [2.86, 3.62], [2.9, 2.2]],
  [1.6, [1.7, 4.72], [2.64, 3.68], [2.67, 2.2]],
];

// A polygon looking along n: turned the right way round by itself.
function face(b, pts, n, edges, o = {}) {
  const v = pts.map((p, i) => b.put(p, Array.isArray(n) ? n[i] : n, o, edges[i])),
    m = Array.isArray(n) ? n.reduce((s, x) => s.add(x), V(0, 0, 0)) : n;
  for (let i = 2; i < v.length; i++) {
    const c = pts[i - 1].clone().sub(pts[0]).cross(pts[i].clone().sub(pts[0]));
    if (c.lengthSq() < 1e-12) continue;
    c.dot(m) > 0 ? b.tri(v[0], v[i - 1], v[i]) : b.tri(v[0], v[i], v[i - 1]);
  }
}
// Curved armour from a grid of points: flat facets with a crisp bevel on every fold, a rim all round, and a real inside. `out(p)` tells which way is outside.
function shell(b, G, thick, out, { bevel = 0.035, band = 0.07, fold = 0.2, o = {} } = {}) {
  // Folds are shallow and keep their paint; the rim loses it.
  const A = G.length - 1,
    B = G[0].length - 1,
    cells = [],
    W0 = (i, j) => (i === 0 || j === 0 || i === G.length - 1 || j === G[0].length - 1 ? 0.9 : fold),
    N0 = G.map((r) => r.map(() => V(0, 0, 0)));
  for (let i = 0; i < A; i++) {
    cells.push([]);
    for (let j = 0; j < B; j++) {
      const Q = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ],
        P = Q.map(([a, c]) => G[a][c]),
        n = P[2].clone().sub(P[0]).cross(P[3].clone().sub(P[1])).normalize(),
        mid = P.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(0.25);
      if (n.dot(out(mid)) < 0) n.negate();
      Q.forEach(([a, c]) => N0[a][c].add(n));
      const inset = (w) =>
        P.map((p, k) => {
          const e = P[(k + 1) % 4].clone().sub(p),
            f = P[(k + 3) % 4].clone().sub(p);
          return p
            .clone()
            .addScaledVector(e, min(0.4, w / max(e.length(), 1e-3)))
            .addScaledVector(f, min(0.4, w / max(f.length(), 1e-3)));
        });
      const r1 = inset(bevel),
        r2 = inset(bevel + band);
      cells[i].push({ n, r1 });
      face(b, r2, n, [0, 0, 0, 0], o);
      for (let k = 0; k < 4; k++) {
        const m = (k + 1) % 4;
        face(b, [r1[k], r1[m], r2[m], r2[k]], n, [W0(...Q[k]), W0(...Q[m]), 0, 0], o);
      }
    }
  }
  N0.forEach((r) => r.forEach((n) => n.normalize()));
  for (let i = 0; i < A; i++)
    for (let j = 0; j < B; j++) {
      const c = cells[i][j];
      if (i + 1 < A) {
        const d = cells[i + 1][j];
        face(
          b,
          [c.r1[1], c.r1[2], d.r1[3], d.r1[0]],
          [c.n, c.n, d.n, d.n],
          [W0(i + 1, j), W0(i + 1, j + 1), W0(i + 1, j + 1), W0(i + 1, j)],
          o,
        );
      }
      if (j + 1 < B) {
        const d = cells[i][j + 1];
        face(
          b,
          [c.r1[3], c.r1[2], d.r1[1], d.r1[0]],
          [c.n, c.n, d.n, d.n],
          [W0(i, j + 1), W0(i + 1, j + 1), W0(i + 1, j + 1), W0(i, j + 1)],
          o,
        );
      }
      if (i + 1 < A && j + 1 < B) {
        const l = [c, cells[i + 1][j], cells[i + 1][j + 1], cells[i][j + 1]];
        face(
          b,
          [l[0].r1[2], l[1].r1[3], l[2].r1[0], l[3].r1[1]],
          l.map((x) => x.n),
          [0, 0, 0, 0].map(() => W0(i + 1, j + 1)),
          o,
        );
      }
      const back = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].map(([a, d]) => G[a][d].clone().addScaledVector(N0[a][d], -thick));
      face(b, back, c.n.clone().negate(), [0, 0, 0, 0], o);
    }
  // The rim.
  const rim = (a, c, cell, ka, kc) => {
    const P = [G[a[0]][a[1]], G[c[0]][c[1]]],
      n = [N0[a[0]][a[1]], N0[c[0]][c[1]]],
      away = P[0]
        .clone()
        .add(P[1])
        .multiplyScalar(0.5)
        .sub(cell.r1.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(0.25));
    away.addScaledVector(cell.n, -away.dot(cell.n)).normalize();
    const lip = P.map((p, k) => p.clone().addScaledVector(n[k], -bevel)),
      low = P.map((p, k) => p.clone().addScaledVector(n[k], -thick));
    face(b, [cell.r1[ka], cell.r1[kc], lip[1], lip[0]], [cell.n, cell.n, away, away], [1, 1, 1, 1], o);
    face(b, [lip[0], lip[1], low[1], low[0]], away, [1, 1, 0, 0], o);
  };
  for (let j = 0; j < B; j++) {
    rim([0, j], [0, j + 1], cells[0][j], 0, 3);
    rim([A, j], [A, j + 1], cells[A - 1][j], 1, 2);
  }
  for (let i = 0; i < A; i++) {
    rim([i, 0], [i + 1, 0], cells[i][0], 0, 1);
    rim([i, B], [i + 1, B], cells[i][B - 1], 3, 2);
  }
}
// A horn: a path of three straight pieces with hard bends. `side(k)` = the line k half widths beside it, + = inside.
const PATH = [
    [2.72, 4.12],
    [3.8, 5.45],
    [3.5, 7.0],
    [2.0, 8.0],
  ],
  WIDE = [0.46, 0.52, 0.52, 0.42],
  TIP = [0.85, 8.36],
  THICK = 0.46;
const dir = (i) => {
  const a = PATH[max(0, min(2, i))],
    b = PATH[max(0, min(2, i)) + 1],
    l = hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};
const nor = (i) => {
  const [a, b] = [dir(i - 1), dir(i)],
    x = -a[1] - b[1],
    y = a[0] + b[0],
    k = 2 / (x * x + y * y);
  return [x * k, y * k];
};
const beside = (i, d) => {
  const n = nor(i);
  return [PATH[i][0] + n[0] * d, PATH[i][1] + n[1] * d];
};
// Along piece i, part t of the way, d to the inside.
const on = (i, t, d) => {
  const e = dir(i),
    a = PATH[i],
    b = PATH[i + 1];
  return [a[0] + (b[0] - a[0]) * t - e[1] * d, a[1] + (b[1] - a[1]) * t + e[0] * d];
};

export const GRIP = 0.1,
  CARRY = 0.95; // how far the horns are held out while he carries
const rnd = (n) => {
  const v = sin(n * 127.1 + 11.3) * 43758.5453;
  return v - Math.floor(v);
};

export function makeModel() {
  const W = { all: [0, 0, 0], body: BODY, head: HEAD, hood: AXLE, yoke: AXLE, beam: AXLE, pal: [0, 0, 0] },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, shade = name) => {
    const w = W[name],
      p = W[parent] ?? [0, 0, 0];
    nodes.push({ name, parent, at: w.map((v, i) => v - p[i]), shade });
  };
  const shift = (name, g) => g.translate(...W[name].map((v) => -v)),
    local = (name, p) => p.map((v, i) => v - W[name][i]);
  const add = (name, kind, label, o = {}) => {
    const p = b.take(name, kind, label, o);
    shift(name, p.geometry);
    parts.push(p);
    return p;
  };
  const own = (name, mesh, label) => {
    shift(name, mesh.geometry);
    mesh.name = label;
    parts.push({ node: name, mesh, name: label });
    return mesh;
  };
  const put = (make, name, o) =>
    parts.push(
      ...make(name, {
        ...o,
        ...(o.at ? { at: local(name, o.at) } : { from: local(name, o.from), to: local(name, o.to) }),
      }),
    );
  const flat = at(0, 0, 0, -PI / 2, 0, 0),
    side = (x) => at(x, 0, 0, 0, PI / 2, 0),
    hubAt = (x, y, z, s) => at(x, y, z, 0, 0, (-s * PI) / 2); // side(x): drawing y stays up, drawing x runs to -z
  node('all', undefined);
  node('body', 'all');
  node('head', 'body');
  node('hood', 'body');
  node('yoke', 'body');
  for (const [n, s] of SIDE) {
    W['horn' + n] = [PIN[0] * s, PIN[1], PIN[2]];
    W['cyl' + n] = [CYL[0] * s, CYL[1], CYL[2]];
    W['rod' + n] = [LUG[0] * s, LUG[1], LUG[2]];
    W['case' + n] = [CASE.at[0] * s, CASE.at[1], CASE.at[2]];
    W['fan' + n] = [FAN[0] * s, FAN[1], FAN[2]];
    for (const [k, p] of [
      ['horn', 'yoke'],
      ['cyl', 'yoke'],
      ['rod', 'yoke'],
      ['case', 'body'],
      ['fan', 'body'],
    ])
      node(k + n, p, k === 'fan' ? 'body' : undefined);
  }
  for (const [n, s, f] of LEGS) {
    const z = HIP[2][f > 0 ? 0 : 1];
    W['thigh' + n] = [HIP[0] * s, HIP[1], z];
    W['shin' + n] = [HIP[0] * s, HIP[1] + L1, z];
    W['foot' + n] = [STANCE[0] * s, 0, STANCE[1][f > 0 ? 0 : 1]];
    for (const k of ['thigh', 'shin', 'foot']) node(k + n, 'all');
  }
  for (const [n, s] of SIDE) {
    W['arm' + n] = [DOOR.at[0] * s, DOOR.at[1], DOOR.at[2]];
    node('arm' + n, 'body');
  }
  node('beam', 'all');
  node('pal', 'all');
  W.knot = [0, AXLE[1] + 2.12, AXLE[2] - 0.35];
  node('knot', 'hood', 'hood'); // the cap: squashed flat while he lies on it

  // ---- the body: a red belly in a thick blue chassis frame, the front arch, a bulkhead with a gate for the head
  const plan = (rows, g) => [...rows.map(([z, w]) => [w + g, z]), ...[...rows].reverse().map(([z, w]) => [-w - g, z])],
    ring = (y, rows, g) => plan(rows, g).map(([x, z]) => [x, y, z]);
  const low = [
      [0.55, 2.4],
      [-2.3, 2.4],
      [-3.1, 1.6],
    ],
    keel = [
      [0.4, 1.7],
      [-1.9, 1.7],
      [-2.6, 0.95],
    ],
    lift = (l, a, c) =>
      l.flatMap(([x, z]) => [
        [x, a, z],
        [x, c, z],
      ]);
  b.block([...ring(1.9, low, 0), ...ring(1.0, keel, 0)], { bevel: 0.05, band: 0.09 });
  for (const s of [1, -1])
    b.block(
      [
        [1.68, 1.05, 0.35],
        [2.08, 1.05, 0.35],
        [2.5, 1.7, 0.35],
        [1.68, 1.7, 0.35],
        [1.68, 1.2, 1.4],
        [2.02, 1.2, 1.4],
        [2.38, 1.7, 1.4],
        [1.68, 1.7, 1.4],
      ].map(([x, y, z]) => [x * s, y, z]),
      { bevel: 0.05, band: 0.09 },
    );
  add('body', 'red', 'belly');
  for (const s of [1, -1]) {
    const f = (l) => l.map(([x, z]) => [x * s, z]);
    b.block(
      lift(
        f([
          [2.2, 1.0],
          [3.02, 1.0],
          [3.02, -2.2],
          [2.2, -2.2],
        ]),
        1.5,
        2.14,
      ),
      { bevel: 0.06, band: 0.08 },
    );
    b.block(
      lift(
        f([
          [1.7, 1.0],
          [1.7, 1.66],
          [2.62, 1.66],
          [3.02, 1.24],
          [3.02, 1.02],
        ]),
        1.5,
        2.14,
      ),
      { bevel: 0.06, band: 0.08 },
    );
    b.block(
      lift(
        f([
          [2.2, -2.22],
          [3.02, -2.22],
          [2.1, -3.62],
          [1.32, -3.62],
          [1.32, -2.6],
        ]),
        1.5,
        2.14,
      ),
      { bevel: 0.06, band: 0.08 },
    );
  }
  add('body', 'blue', 'chassis');
  const both = (r) => [
    ...r
      .slice(1)
      .reverse()
      .map(([x, y]) => V(-x, y, r[0])),
    ...r.slice(1).map(([x, y]) => V(x, y, r[0])),
  ];
  shell(b, ARCH.map(both), 0.22, (p) => V(p.x, p.y - 1.9, 0), { bevel: 0.05, band: 0.07 });
  add('body', 'red', 'front arch');
  b.plate(
    [
      [-2.42, 1.75],
      [-2.4, 3.5],
      [-1.62, 4.49],
      [1.62, 4.49],
      [2.4, 3.5],
      [2.42, 1.75],
      [1.68, 1.75],
      [1.68, 4.43],
      [-1.68, 4.43],
      [-1.68, 1.75],
    ],
    1.34,
    1.52,
    { bevel: 0.02, band: 0.03 },
  );
  add('body', 'black', 'bulkhead');
  // Under the wing cases: a clean steel deck with screws, two posts, two brass fans that could not lift a hat.
  const deck = [
    [0.45, 2.5],
    [-2.1, 2.5],
    [-3.1, 1.6],
  ];
  b.block([...ring(1.95, deck, 0), ...ring(2.62, deck, -0.1)], { bevel: 0.05 });
  add('body', 'steel', 'deck');
  for (const [x, z] of [
    [2.2, 0.1],
    [-2.2, 0.1],
  ])
    put(rivet, 'body', { at: [x, 2.62, z], out: [0, 1, 0], r: 0.12, n: 6, gap: false });
  for (const [n, s] of SIDE) {
    const F = 'fan' + n,
      x = FAN[0] * s,
      y = FAN[1],
      z = FAN[2],
      M = at(x, y, z),
      R = 0.98;
    b.turned(
      [
        [0.62, 2.6],
        [0.62, 2.72, 1],
        [0.56, 2.78, 1],
        [0.34, 2.8],
        [0.34, 2.95, 1],
        [0.24, 2.98],
      ],
      8,
      { at: at(x, 0, z) },
    );
    add('body', 'black', 'fan mount');
    b.turned(
      [
        [0.2, -1.2],
        [0.2, -0.2],
      ],
      9,
      { at: M },
    );
    add(F, 'steel', 'post', {
      axis: [
        [x, y, z],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [R + 0.12, -0.24],
        [R + 0.12, 0.14, 1],
        [R + 0.07, 0.18, 1],
        [R - 0.01, 0.14, 1],
        [R - 0.01, -0.24],
        [R + 0.12, -0.24],
      ],
      10,
      { at: M },
    );
    b.box(x, y - 0.2, z, 2 * R, 0.1, 0.16, { bevel: 0.02 });
    add(F, 'brass', 'fan ring', {
      axis: [
        [x, y, z],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0.16, -0.1],
        [0.24, -0.06, 1],
        [0.24, 0.12, 1],
        [0.15, 0.22, 1],
        [0, 0.25],
      ],
      9,
      { at: M },
    );
    for (let i = 0; i < 3; i++)
      b.block(
        [
          [-0.1, 0.05],
          [0.1, -0.05],
          [-0.13, 0.1],
          [0.13, -0.1],
        ]
          .map(([u, w], k) => [u, 0, w, k])
          .flatMap(([u, , w, k]) => {
            const r = k < 2 ? 0.18 : R - 0.09,
              tw = k < 2 ? 0.75 : 1.9;
            return [
              [u * tw, w * 1.15 - 0.022, r],
              [u * tw, w * 1.15 + 0.022, r],
            ];
          }),
        { at: M.clone().multiply(at(0, 0.03, 0, 0, (i * 2 * PI) / 3, 0)), bevel: 0.012, band: 0.03 },
      );
    add(F, 'brass', 'fan', {
      axis: [
        [x, y, z],
        [0, 1, 0],
      ],
    });
    // ---- a wing case: six flat plates, a raised panel on roof and side, big rivets
    const C = 'case' + n,
      G = ROOF.map(([z0, ...l]) => l.map(([X, Y]) => V(X * s, Y, z0))),
      hi = (p) => V(p.x, p.y - 2.4, p.z < -2.4 ? p.z * 0.6 : 0);
    shell(b, G, 0.16, hi, { bevel: 0.055, band: 0.07 });
    const panel = (i, j, [a0, a1, c0, c1], h = 0.09) => {
      const q = (a, c) =>
          G[i][j]
            .clone()
            .lerp(G[i + 1][j], a)
            .lerp(G[i][j + 1].clone().lerp(G[i + 1][j + 1], a), c),
        o = q(1, 0)
          .sub(q(0, 0))
          .cross(q(0, 1).sub(q(0, 0)))
          .normalize();
      if (o.dot(hi(q(0.5, 0.5))) < 0) o.negate();
      const P = [
        [a0, c0],
        [a1, c0],
        [a1, c1 - 0.18],
        [a1 - 0.08, c1],
        [a0 + 0.08, c1],
        [a0, c1 - 0.18],
      ].map(([a, c]) => q(a, c));
      b.block(
        P.flatMap((p) => [p.clone().addScaledVector(o, -0.03), p.clone().addScaledVector(o, h)]),
        { bevel: 0.035, band: 0.06 },
      );
      return (a, c, up = h) => ({ at: q(a, c).addScaledVector(o, up).toArray(), out: o.toArray() });
    };
    const p1 = panel(0, 0, [0.14, 0.86, 0.2, 0.86]),
      p2 = panel(0, 2, [0.12, 0.88, 0.14, 0.72]);
    add(C, 'red', 'wing case');
    for (const [p, l, r] of [
      [
        p1,
        [
          [0.22, 0.32],
          [0.78, 0.32],
          [0.22, 0.74],
          [0.78, 0.74],
        ],
        0.1,
      ],
      [
        p2,
        [
          [0.2, 0.43],
          [0.8, 0.43],
        ],
        0.1,
      ],
    ])
      for (const [a, c] of l) put(rivet, C, { ...p(a, c), r: 0.11, n: 6, gap: false, kind: 'red' });
    // ---- the wall beside the head: carries hood and yoke, and hides the face when he pulls it in
    b.plate(
      [
        [-1.4, 1.98],
        [-2.7, 1.98],
        [-3.0, 2.28],
        [-3.0, 4.26],
        [-2.84, 4.42],
        [-1.4, 4.42],
      ],
      -0.12,
      0.12,
      { at: side(1.97 * s), bevel: 0.045 },
    );
    add('body', 'red', 'wall');
    // The door arm, drawn as it stands when the door is shut: out round the horn's root and in again behind the case. Two blue lugs and a brass pin on the arch.
    {
      const [ax, ay, az] = DOOR.at,
        bar = (l, y0, y1) =>
          b.block(
            l.flatMap(([x, z]) => [
              [(ax + x) * s, ay + y0, az + z],
              [(ax + x) * s, ay + y1, az + z],
            ]),
            { bevel: 0.05, band: 0.07 },
          );
      bar(
        [
          [-0.05, -0.2],
          [0.2, -0.24],
          [1.34, 0.3],
          [0.94, 0.62],
          [-0.05, 0.2],
        ],
        -0.17,
        0.17,
      );
      bar(
        [
          [0.94, 0.28],
          [1.34, 0.28],
          [1.34, 1.98],
          [0.94, 1.82],
        ],
        -0.17,
        0.17,
      );
      bar(
        [
          [1.34, 1.94],
          [0.94, 1.78],
          [-0.4, 2.78],
          [-0.4, 3.2],
          [-0.16, 3.2],
        ],
        -0.17,
        0.17,
      );
      add('arm' + n, 'blue', 'door arm');
      for (const e of [-1, 1])
        bar(
          [
            [-0.4, -0.24],
            [0.14, -0.24],
            [0.24, -0.12],
            [0.24, 0.12],
            [0.14, 0.24],
            [-0.4, 0.24],
          ],
          e > 0 ? 0.19 : -0.35,
          e > 0 ? 0.35 : -0.19,
        );
    }
    // Hip: two blue cheeks cast on the frame, a big brass pin.
    for (const f of [0, 1]) {
      const z = HIP[2][f];
      for (const e of [-1, 1])
        b.plate(
          [
            [2.15, 1.5],
            [2.15, 2.12],
            [3.0, 2.12],
            ...[0.3, -0.6, -1.6].map((q) => [HIP[0] + 0.52 * cos(q), HIP[1] + 0.52 * sin(q)]),
          ].map(([X, Y]) => [X * s, Y]),
          z + e * 0.6 - 0.1,
          z + e * 0.6 + 0.1,
          { bevel: 0.045 },
        );
    }
    add('body', 'blue', 'hip');
    for (const f of [0, 1]) {
      const z = HIP[2][f];
      put(pin, 'body', {
        from: [HIP[0] * s, HIP[1], z - 0.7],
        to: [HIP[0] * s, HIP[1], z + 0.7],
        r: 0.16,
        caps: 0.32,
        kind: 'brass',
        n: 8,
        bare: true,
      });
    }
    put(pin, 'body', {
      from: [DOOR.at[0] * s, DOOR.at[1] - 0.38, DOOR.at[2]],
      to: [DOOR.at[0] * s, DOOR.at[1] + 0.38, DOOR.at[2]],
      r: 0.1,
      caps: 0.17,
      kind: 'brass',
      n: 8,
      bare: true,
    });
  }
  // The tail: a cast plate under the slope of the cases, with a deep panel and four rivets.
  b.block(
    [
      [-1.3, 2.1, -3.6],
      [1.3, 2.1, -3.6],
      [-1.16, 2.86, -3.6],
      [1.16, 2.86, -3.6],
      [-1.3, 2.1, -2.9],
      [1.3, 2.1, -2.9],
      [-1.16, 2.86, -2.9],
      [1.16, 2.86, -2.9],
    ],
    { bevel: 0.05 },
  );
  add('body', 'blue', 'tail block');
  for (const [x, y] of [
    [-0.92, 2.28],
    [0.92, 2.28],
    [-0.86, 2.7],
    [0.86, 2.7],
  ])
    put(rivet, 'body', { at: [x, y, -3.6], out: [0, 0, -1], r: 0.11, n: 6, gap: false });
  for (const s of [1, -1])
    for (const z of [-0.2, -0.95])
      put(rivet, 'body', { at: [3.02 * s, 1.82, z], out: [s, 0, 0], r: 0.13, n: 6, gap: false });
  // ---- the head: a square block with the plate, sliding on a black neck
  const oct = (x, y, c, m = HEAD[1]) =>
    [
      [-x + c, -y],
      [x - c, -y],
      [x, -y + c],
      [x, y - c],
      [x - c, y],
      [-x + c, y],
      [-x, y - c],
      [-x, -y + c],
    ].map(([a, d]) => [a, d + m]);
  b.plate(oct(1.56, 1.56, 0.4), 1.78, 3.26, { bevel: 0.06, band: 0.1 });
  add('head', 'red', 'head');
  b.plate(oct(1.3, 1.3, 0.34), 0.75, 1.82, { bevel: 0.03 });
  for (const z of [1.4]) b.plate(oct(1.4, 1.4, 0.36), z - 0.07, z + 0.07, { bevel: 0.03 });
  add('head', 'black', 'neck');
  const Z = 3.46,
    f = 1.5;
  b.plate(oct(f, f, 0.38), 3.24, Z, { bevel: 0.065, band: 0.1 });
  add('head', 'yellow', 'face plate');
  [
    [-1.18, 1.18],
    [1.18, 1.18],
    [-1.18, -1.14],
    [1.18, -1.14],
  ].forEach(([x, y], i) => put(screw, 'head', { at: [x, y + HEAD[1], Z], r: 0.12, spin: 0.5 + i * 1.3, n: 9 }));
  const f0 = local('head', [0, HEAD[1] + 0.04, Z]),
    look = makeFace('walker', { node: 'head', size: 2.86, x: f0[0], y: f0[1], z: f0[2] });
  parts.push(...look.parts);
  for (const s of [1, -1])
    for (const y of [2.1, 3.58])
      put(rivet, 'head', { at: [1.56 * s, y, 3.02], out: [s, 0, 0], r: 0.08, n: 6, gap: false });

  // ---- the hood: flat plates round the axle with solid cheeks, a steel lip, and the knot every wrestler wears
  const HR = 2.15,
    round = (q, r, x) => V(x, AXLE[1] + cos(q) * r, AXLE[2] + sin(q) * r),
    Q0 = -0.72,
    Q1 = 0.72,
    qs = [0, 0.25, 0.5, 0.75, 1].map((k) => Q0 + (Q1 - Q0) * k);
  shell(
    b,
    qs.map((q) =>
      [
        [-1.83, 0.2],
        [-1.35, 0],
        [1.35, 0],
        [1.83, 0.2],
      ].map(([x, d]) => round(q, HR - d, x)),
    ),
    0.15,
    (p) => V(p.x * 0.4, p.y - AXLE[1], p.z - AXLE[2]),
    { bevel: 0.05, band: 0.07 },
  );
  for (const s of [1, -1]) {
    const p = (q, r) => [-(AXLE[2] + sin(q) * r), AXLE[1] + cos(q) * r];
    b.plate(
      [
        ...[-0.7, -0.35, 0, 0.35, 0.7].map((q) => p(q, 1.86)),
        p(0.95, 0.9),
        p(1.6, 0.4),
        p(2.6, 0.4),
        p(3.7, 0.4),
        p(4.8, 0.4),
        p(-1.32, 1.35),
        p(-1.0, 1.62),
      ],
      -0.07,
      0.07,
      { at: side(1.735 * s), bevel: 0.03 },
    );
  }
  add('hood', 'red', 'hood');
  b.block(
    [
      [-1.73, 2.06],
      [1.73, 2.06],
      [-1.73, 1.84],
      [1.73, 1.84],
    ].flatMap(([x, r]) => [round(Q1 - 0.01, r, x), round(Q1 + 0.055, r, x)]),
    { bevel: 0.025 },
  );
  add('hood', 'steel', 'lip');
  {
    const M = new T.Matrix4()
      .makeTranslation(0, AXLE[1] + HR - 0.03, AXLE[2] - 0.35)
      .multiply(at(0, 0, 0, -0.16, 0, 0));
    b.block(
      [
        [0.24, 0.2, -0.5],
        [0.24, 0.2, 0.2],
        [0.3, 0.42, 0.62],
        [0.26, 0.72, 0.66],
        [0.3, 0.74, -0.3],
        [0.32, 0.5, -0.72],
      ].flatMap(([x, y, z]) => [
        [x, y, z],
        [-x, y, z],
      ]),
      { at: M, bevel: 0.05 },
    );
    add('knot', 'blue', 'topknot');
    b.turned(
      [
        [0.44, -0.08],
        [0.54, 0],
        [0.56, 0.05, 1],
        [0.56, 0.2, 1],
        [0.5, 0.26, 1],
        [0.2, 0.26],
      ],
      8,
      { at: M.clone().multiply(at(0, 0, 0, 0, PI / 8, 0)) },
    );
    add('knot', 'brass', 'knot ring');
  }

  // ---- the yoke: on each side a big hub on the axle, cheeks for the horn, an arm for the piston
  const [, ay, az] = AXLE;
  for (const [n, s] of SIDE) {
    const O = hubAt(0, ay, az, s);
    b.turned(
      [
        [0.3, 1.88],
        [0.62, 1.9, 1],
        [0.66, 1.94, 1],
        [0.66, 2.32],
        [0.6, 2.38],
        [0.42, 2.4],
      ],
      8,
      { at: O },
    );
    add('yoke', 'black', 'hub');
    // Two cheeks stand on the block, one before and one behind the root of the horn.
    for (const z of [az - 0.62, az + 0.62])
      b.plate(
        [
          [2.14, 3.3],
          [3.1, 3.3],
          [3.16, 4.1],
          ...Array.from({ length: 4 }, (_, i) => {
            const q = (i / 3) * PI;
            return [PIN[0] + cos(q) * 0.44, PIN[1] + sin(q) * 0.44];
          }),
          [2.32, 4.0],
          [2.14, 3.75],
        ].map(([x, y]) => [x * s, y]),
        z - 0.11,
        z + 0.11,
        { bevel: 0.045, band: 0.06 },
      );
    b.block(
      [
        [2.13, 2.62],
        [2.9, 2.62],
        [3.1, 2.86],
        [3.14, 3.42],
        [2.13, 3.42],
      ].flatMap(([x, y]) => [
        [x * s, y, az - 0.5],
        [x * s, y, az + 0.5],
      ]),
      { bevel: 0.06, band: 0.08 },
    );
    for (const z of [-0.27, 0.27])
      b.plate(
        [
          [2.9, 2.68],
          [3.35, 2.72],
          ...Array.from({ length: 4 }, (_, i) => {
            const q = -PI / 2 + (i / 3) * PI;
            return [CYL[0] + cos(q) * 0.25, CYL[1] + sin(q) * 0.25];
          }),
          [2.9, 3.36],
        ].map(([x, y]) => [x * s, y]),
        az + z - 0.06,
        az + z + 0.06,
        { bevel: 0.02 },
      );
    add('yoke', 'red', 'yoke');
    put(pin, 'yoke', {
      from: [PIN[0] * s, PIN[1], az - 0.73],
      to: [PIN[0] * s, PIN[1], az + 0.73],
      r: 0.17,
      caps: 0.3,
      kind: 'brass',
      n: 8,
    });
    put(pin, 'yoke', {
      from: [CYL[0] * s, CYL[1], az - 0.33],
      to: [CYL[0] * s, CYL[1], az + 0.33],
      r: 0.08,
      caps: 0.13,
      n: 6,
      bare: true,
    });

    // ---- a horn: a heavy cast beam with deep panels, a massive steel tip on a brass collar
    const H = 'horn' + n,
      z = PIN[2],
      fl = (l) => l.map(([x, y]) => [x * s, y]),
      I = [0, 1, 2, 3],
      root = [3.7, 4.3, 5.0].map((q) => [PIN[0] + 0.46 * cos(q), PIN[1] + 0.46 * sin(q)]);
    const hole = (i, a, c, w) => fl([on(i, a, w), on(i, c, w), on(i, c, -w), on(i, a, -w)]),
      holes = [
        [0, 0.4, 0.84, 0.23],
        [1, 0.12, 0.88, 0.27],
        [2, 0.16, 0.74, 0.21],
      ];
    b.plate(
      fl([...I.map((i) => beside(i, -WIDE[i])), ...I.toReversed().map((i) => beside(i, WIDE[i])), ...root]),
      z - THICK,
      z + THICK,
      { bevel: 0.055, band: 0.035 },
      holes.map((h) => hole(...h)),
    );
    for (const [i, a, c, w] of holes)
      b.plate(hole(i, a - 0.03, c + 0.03, w + 0.04), z - 0.27, z + 0.27, { bevel: 0.02, band: 0.03, bareSides: true });
    // A lug outside for the piston.
    b.plate(
      fl([
        on(0, 0.62, -0.3),
        ...Array.from({ length: 4 }, (_, i) => {
          const q = -2.2 + (i / 3) * PI;
          return [LUG[0] + cos(q) * 0.24, LUG[1] + sin(q) * 0.24];
        }),
        on(0, 1.0, -0.35),
      ]),
      z - 0.13,
      z + 0.13,
      { bevel: 0.03 },
    );
    add(H, 'red', 'horn');
    const sec = (i, t, w, d) => {
      const e = dir(i);
      return [
        [w, d - 0.12],
        [w - 0.12, d],
        [0.12 - w, d],
        [-w, d - 0.12],
        [-w, 0.12 - d],
        [0.12 - w, -d],
        [w - 0.12, -d],
        [w, 0.12 - d],
      ].map(([a, c]) => {
        const p = on(i, t, a);
        return V(p[0] * s, p[1], z + c);
      });
    };
    b.block([...sec(2, 0.86, 0.56, 0.55), ...sec(2, 1.0, 0.56, 0.55)], { bevel: 0.04 });
    add(H, 'brass', 'collar');
    b.block(
      [
        ...sec(2, 0.98, 0.46, 0.46),
        ...[
          [0.08, 0.08],
          [-0.08, 0.08],
          [-0.08, -0.08],
          [0.08, -0.08],
        ].map(([a, c]) => V((TIP[0] + a * 0.4) * s, TIP[1] + a, z + c)),
      ],
      { bevel: 0.03 },
    );
    add(H, 'steel', 'tip');
    W['tip' + n] = local(H, [TIP[0] * s, TIP[1], z]);
    put(pin, H, {
      from: [LUG[0] * s, LUG[1], z - 0.3],
      to: [LUG[0] * s, LUG[1], z + 0.3],
      r: 0.08,
      caps: 0.13,
      n: 6,
      bare: true,
    });

    // ---- the piston: drawn upright over its foot, the rod upright under its eye
    const [cx, cy, cz] = W['cyl' + n],
      [lx, ly, lz] = W['rod' + n];
    b.turned(
      [
        [0.12, 0.12],
        [0.2, 0.16, 1],
        [0.2, 0.96, 1],
        [0.24, 0.98, 1],
        [0.24, 1.08, 1],
        [0.2, 1.11, 1],
        [0.1, 1.11],
      ],
      9,
      { at: at(cx, cy, cz) },
    );
    b.turned(
      [
        [0.1, -0.16],
        [0.17, -0.16, 1],
        [0.17, 0.16, 1],
        [0.1, 0.16],
      ],
      8,
      { at: at(cx, cy, cz, PI / 2, 0, 0) },
    );
    add('cyl' + n, 'brass', 'cylinder', {
      axis: [
        [cx, cy, cz],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0, -1.16],
        [0.095, -1.16, 1],
        [0.095, -0.1],
      ],
      8,
      { at: at(lx, ly, lz) },
    );
    for (const w of [-0.2, 0.2])
      b.turned(
        [
          [0.07, w - 0.05],
          [0.17, w - 0.05, 1],
          [0.17, w + 0.05, 1],
          [0.07, w + 0.05],
        ],
        7,
        { at: at(lx, ly, lz, PI / 2, 0, 0) },
      );
    b.box(lx, ly - 0.23, lz, 0.2, 0.14, 0.5, { bevel: 0.025 });
    add('rod' + n, 'steel', 'rod', {
      axis: [
        [lx, ly, lz],
        [0, 1, 0],
      ],
    });
  }

  // ---- legs. Bones stand along y, z is the way he looks, x is outside.
  for (const [n, s, front] of LEGS) {
    const th = 'thigh' + n,
      sh = 'shin' + n,
      fo = 'foot' + n,
      [hx, hy, hz] = W[th],
      [, ky] = W[sh],
      [fx, , fz] = W[fo];
    void front;
    const slab = (x, z, y, w, d, w1, d1, y1, c = 0.16, more) => {
      const f = (w, d, y) =>
        [
          [1, 1 - (2 * c) / d],
          [1 - (2 * c) / w, 1],
          [(2 * c) / w - 1, 1],
          [-1, 1 - (2 * c) / d],
          [-1, (2 * c) / d - 1],
          [(2 * c) / w - 1, -1],
          [1 - (2 * c) / w, -1],
          [1, (2 * c) / d - 1],
        ].map(([i, j]) => [x + (i * w) / 2, y, z + (j * d) / 2]);
      b.block([...f(w, d, y), ...f(w1, d1, y1), ...(more ? f(...more) : [])], { bevel: 0.05, band: 0.08 });
    };
    slab(hx, hz, hy + 0.1, 0.82, 0.92, 1.06, 1.2, hy + 0.52, 0.16, [0.94, 1.06, hy + 1.06]);
    add(th, 'blue', 'thigh');
    const rod = (y, z0, r, w) =>
      b.turned(
        [
          [r * 0.8, -w],
          [r, 0.06 - w, 1],
          [r, w - 0.06, 1],
          [r * 0.8, w],
        ],
        8,
        { at: at(hx, y, z0, PI / 2, 0, 0) },
      );
    rod(hy, hz, 0.42, 0.47);
    rod(ky, hz, 0.42, 0.4);
    add(th, 'black', 'knuckles');
    // The knee: two round blue cheeks over a brass pin.
    for (const e of [-1, 1])
      b.plate(circle(0.54, 8, hx, ky, PI / 8), hz + e * 0.55 - 0.13, hz + e * 0.55 + 0.13, { bevel: 0.055 });
    slab(hx, hz, ky + 0.3, 1.0, 1.34, 1.32, 1.5, ky + 0.62, 0.18, [0.94, 1.06, ky + 1.16]);
    add(sh, 'blue', 'shin');
    b.turned(
      [
        [0.2, -0.38],
        [0.3, -0.36, 1],
        [0.3, 0.36, 1],
        [0.2, 0.38],
      ],
      8,
      { at: at(hx, ky + L2, hz, 0, 0, PI / 2) },
    );
    add(sh, 'black', 'ankle');
    put(pin, sh, {
      from: [hx, ky, hz - 0.67],
      to: [hx, ky, hz + 0.67],
      r: 0.12,
      caps: 0.3,
      kind: 'brass',
      n: 8,
      bare: true,
    });
    // The boot: flat black sole, a wide block with cut corners, a step, a fork with the ankle pin, a steel toe.
    slab(fx, fz, 0, 2.0, 2.24, 2.06, 2.3, 0.24, 0.36);
    add(fo, 'black', 'sole');
    slab(fx, fz, 0.22, 1.98, 2.22, 1.7, 1.86, 0.6, 0.36);
    b.block(
      [1, -1].flatMap((i) =>
        [1, -1].flatMap((j) => [
          [fx + i * 0.72, 0.58, fz - 0.06 + j * 0.74],
          [fx + i * 0.62, 0.82, fz - 0.06 + j * 0.56],
        ]),
      ),
      { bevel: 0.05, band: 0.08 },
    );
    for (const e of [-1, 1])
      b.plate(
        [
          [-0.36, 0.74],
          [0.36, 0.74],
          ...[0.5, 1.57, 2.64].map((q) => [0.33 * cos(q), ANKLE + 0.02 + 0.28 * sin(q)]),
        ].map(([a, y]) => [-a - fz, y]),
        -0.1,
        0.1,
        { at: side(fx + e * 0.5), bevel: 0.035 },
      );
    add(fo, 'blue', 'boot');
    b.block(
      [
        [-0.5, 0.2, 1.14],
        [0.5, 0.2, 1.14],
        [-0.5, 0.2, 0.9],
        [0.5, 0.2, 0.9],
        [-0.42, 0.66, 0.93],
        [0.42, 0.66, 0.93],
        [-0.42, 0.66, 0.66],
        [0.42, 0.66, 0.66],
      ].map(([x, y, z]) => [fx + x, y, fz + z]),
      { bevel: 0.03 },
    );
    add(fo, 'steel', 'toe plate');
    put(pin, fo, { from: [fx - 0.6, ANKLE, fz], to: [fx + 0.6, ANKLE, fz], r: 0.1, caps: 0.2, n: 6, bare: true });
  }

  // ---- props of Helps, painted by hand: a beam, a small friend, saddles and repairs on the horns
  const wood = new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.58,
      clearcoat: 0.3,
      clearcoatRoughness: 0.4,
    }),
    bits = [],
    hue = new T.Color(),
    WORN = new T.Color('#d8cdbb');
  const bit = (f) => {
    const g = b.take('beam', 'red').geometry,
      P = g.attributes.position,
      E = g.attributes.edge,
      c = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const [x, y, z] = [P.getX(i), P.getY(i), P.getZ(i)];
      hue.set(typeof f === 'string' ? f : f(x, y, z));
      if (E.getX(i) > 0.9 && rnd(x * 3 + y * 7 + z * 5) > 0.72) hue.lerp(WORN, 0.55);
      hue.toArray(c, i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3));
    bits.push(g);
  };
  const prop = (node, name) => {
    const g = new T.BufferGeometry(),
      idx = [];
    let k = 0;
    for (const x of bits) {
      for (const i of x.index.array) idx.push(i + k);
      k += x.attributes.position.count;
    }
    for (const a of ['position', 'normal', 'color'])
      g.setAttribute(a, new T.BufferAttribute(Float32Array.from(bits.flatMap((x) => [...x.attributes[a].array])), 3));
    g.setIndex(idx);
    bits.length = 0;
    const m = own(node, new T.Mesh(g, wood), name);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const SEAT = V(0, on(1, 0.5, 0)[1] - 0.12, PIN[2] - 0.72),
    B = new T.Matrix4().makeTranslation(...SEAT.toArray()).multiply(at(0, 0, 0, -CARRY, 0, 0));
  // The beam: three thick planks side by side, blue end caps, a steel band in the middle.
  for (const [i, z] of [
    [0, -0.33],
    [1, 0],
    [2, 0.33],
  ]) {
    b.box(0, 0.012 * (i % 2), z, 8.3, 0.5, 0.32, { at: B, bevel: 0.05 });
    bit(['#b5702f', '#c98440', '#a9652a'][i]);
  }
  for (const [x, y, z, l] of [
    [1.4, 0.27, 0.04, 1.6],
    [-0.9, 0.258, 0.38, 1.0],
    [1.7, -0.02, 0.485, 1.6],
    [-1.6, 0.08, 0.485, 1.9],
  ]) {
    y > 0.2
      ? face(
          b,
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([i, j]) => V(x + (i * l) / 2, y + 0.004, z + j * 0.016)),
          V(0, 1, 0),
          [0, 0, 0, 0],
          { at: B },
        )
      : face(
          b,
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ].map(([i, j]) => V(x + (i * l) / 2, y + j * 0.016, z + 0.009)),
          V(0, 0, 1),
          [0, 0, 0, 0],
          { at: B },
        );
    bit('#6e3c17');
  }
  for (const s of [1, -1]) {
    b.box(4.1 * s, 0, 0, 0.56, 0.66, 1.16, { at: B, bevel: 0.06 });
    bit('#1a3a86');
  }
  // Saddles stand on the backs of the horns, turned so that the beam lies level when he holds them out. A strap of blue rubber and a bolt that does not fit hold the left one, a patch the right one.
  for (const [, s] of SIDE) {
    const [x] = on(1, 0.5, 0),
      T0 = at(PIN[0] * s, PIN[1], 0, 0, 0, -s * GRIP).multiply(at(-PIN[0] * s, -PIN[1], 0)),
      M = at((x + 0.25) * s, 0, 0).multiply(B),
      o = { at: M, bevel: 0.05 },
      on3 = (X, Y, z, a = 0) => T0.clone().multiply(at(X * s, Y, z, 0, 0, a));
    b.block(
      [
        [-0.42, -0.25, -0.86],
        [0.42, -0.25, -0.86],
        [-0.42, -0.25, 0.86],
        [0.42, -0.25, 0.86],
        [-0.42, -0.5, -0.86],
        [0.42, -0.5, -0.86],
        [-0.42, -0.62, 0.86],
        [0.42, -0.62, 0.86],
        [-0.42, -1.3, 0.1],
        [0.42, -1.3, 0.1],
      ],
      o,
    );
    for (const e of [1, -1]) b.box(0, 0, e * 0.73, 0.84, 0.7, 0.24, o);
    bit('#1a3a86');
    if (s > 0) {
      for (const [a, k] of [
        [0.42, 0],
        [0.62, 0],
      ]) {
        const [X, Y] = on(0, a, 0),
          e = dir(0);
        b.box(0, 0, k, 1.24, 0.22, 1.12, { at: on3(X, Y, PIN[2], Math.atan2(-e[0] * s, e[1])), bevel: 0.05 });
      }
      bit('#2450b4');
      const [X, Y] = on(0, 0.52, 0.1);
      b.turned(
        [
          [0.36, 0],
          [0.36, 0.2, 1],
          [0.3, 0.26, 1],
          [0, 0.26],
        ],
        6,
        { at: on3(X, Y, PIN[2] + 0.5).multiply(at(0, 0, 0, PI / 2, 0, 0)) },
      );
      bit('#d2cdc6');
    } else {
      const [X, Y] = on(1, 0.35, 0);
      b.box(0, 0, 0, 0.86, 0.66, 0.12, { at: on3(X, Y, PIN[2] + 0.5, 0.3), bevel: 0.04 });
      bit('#c79a3e');
      for (const [i, j] of [
        [-0.3, 0],
        [0.3, 0],
      ])
        b.turned(
          [
            [0.09, 0],
            [0.09, 0.05, 1],
            [0, 0.09],
          ],
          7,
          { at: on3(X, Y, PIN[2] + 0.56, 0.3).multiply(at(i, j, 0, PI / 2, 0, 0)) },
        );
      bit('#d2cdc6');
    }
  }
  prop('beam', 'beam');
  // The friend: red body, yellow face, blue boots and mitts. His arms are the points beyond x .47; acting.js turns them.
  b.box(0, 0.72, 0, 0.86, 0.84, 0.72, { bevel: 0.08 });
  b.box(0, 1.17, 0, 0.44, 0.14, 0.4, { bevel: 0.04 });
  bit('#b3110f');
  b.box(0, 0.78, 0.37, 0.62, 0.58, 0.1, { bevel: 0.04 });
  bit('#efac12');
  for (const [x, y, w, h] of [
    [0.15, 0.87, 0.055, 0.09],
    [-0.15, 0.87, 0.055, 0.09],
    [0, 0.66, 0.15, 0.055],
  ])
    face(
      b,
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => V(x + i * w, y + j * h, 0.424)),
      V(0, 0, 1),
      [0, 0, 0, 0],
    );
  bit('#0b0a0c');
  for (const s of [1, -1]) {
    b.box(0.23 * s, 0.16, 0.05, 0.38, 0.24, 0.56, { bevel: 0.05 });
    b.block(
      [
        [0.48, 0.09],
        [0.96, 0.17],
      ].flatMap(([x, w]) => [
        [x * s, 0.86 - w, -w],
        [x * s, 0.86 + w, -w],
        [x * s, 0.86 - w, w],
        [x * s, 0.86 + w, w],
      ]),
      { bevel: 0.04 },
    );
  }
  bit('#1a3a86');
  prop('pal', 'pal');
  const at3 = (z, v, s) => {
    const i = z < ROOF[1][0] ? 1 : 0,
      k = (z - ROOF[i][0]) / (ROOF[i + 1][0] - ROOF[i][0]),
      j = v < 0.5 ? 0 : v < 0.75 ? 1 : 2,
      u = j === 0 ? v * 2 : (v - 0.25 * (j + 1)) * 4,
      q = (r) => [0, 1].map((c) => r[j + 1][c] * (1 - u) + r[j + 2][c] * u),
      a = q(ROOF[i]),
      c = q(ROOF[i + 1]);
    return [(a[0] * (1 - k) + c[0] * k) * s, a[1] * (1 - k) + c[1] * k, z];
  };
  const placed = marks(nodes, parts, {
    local,
    dome: at3,
    horn: (t, u, s) => {
      const i = min(2, Math.floor(t * 3)),
        [x, y] = on(i, t * 3 - i, -u * WIDE[1]);
      return [x * s, y, PIN[2] + THICK * (abs(u) > 0.9 ? 0.2 : 1)];
    },
  });
  rub(parts); // after the marks: they look for corners by the same edge values
  return {
    nodes,
    parts,
    face: look,
    deck: local('yoke', SEAT.toArray()),
    tip: { L: W.tipL, R: W.tipR },
    mounts: SIDE.map(([n, s]) => ({
      node: 'yoke',
      at: local('yoke', [PIN[0] * s, PIN[1], PIN[2] + 0.6]),
      r: 0.85,
      tool: 'horn' + n,
    })),
    core: { node: 'head', at: local('head', [0, HEAD[1], Z]), r: 1.5 },
    marks: placed,
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: [0, 3.1, 1.2], r: 1.9, size: 0.42, n: 5 } }],
  };
}
