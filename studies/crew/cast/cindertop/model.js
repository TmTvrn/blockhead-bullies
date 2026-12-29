// Cinder Top: a red cube in a stiff steel skirt. The face stands still, the skirt turns, and what he stands on is one steel point.
// Drawn standing at rest in his own space (soles on y = 0, facing +z) and moved into the space of its joint by `add`.
//
// Joints: all > body (middle of the skirt, on his axis) > head (turns on the bearing collar) > key, face;
//   body > skirt (turns on y) > halfL, halfR (hooked together at the back, closed in front by the buckle) ; halfL > buckle, bladeA (left front), bladeC (back); halfR > bladeB (right front).
//   The blades hang on upright brass pins: the spin throws them out, by hand they fold round the rim. That is all there is to his "fire".
//   body > point (origin at its tip; it slides 1.3 out of the core), hipL, hipR (blocks on brass pins, each with a hole for its leg). all > legL, legR (origin at the ankle, each slides through its hip into the hollow head), footL, footR, kid > kidL, kidR (its hands).
import * as T from 'three';
import { Board, at, circle } from '../../../bullies-v2/kit/solid.js';
import { screw, key } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { Tube } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { sin, cos, PI, hypot, max, min, sign, abs } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
export const MID = 2.28,
  HIP = [0.92, 1.84, 0],
  ANKLE = 0.44,
  REACH = 1.86,
  OUT = 1.3; // OUT: how far the point still slides from where it rests to where it carries him
export const FOOTX = 0.98,
  SOLE = [0.5, -0.56, 0.32, 0.92]; // half width, heel, where the nose begins, tip (from the ankle)
export const RIM = 2.42,
  PIN = 2.8,
  BLADES = { A: PI / 3, C: PI, B: -PI / 3 };
const flat = at(0, 0, 0, -PI / 2, 0, 0); // plates drawn in [x, -z], lying down

// One flat side of a turned ring, from angle a0 to a1; `am` = where that side faces. `line` = closed outline [r, y, worn], up the outside and in over the top. (After sector() of the drum.)
function sector(b, line, a0, a1, am = (a0 + a1) / 2, cut = 0.03, seam = 0.8) {
  const m = line.length,
    o = {},
    mid = line.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m], [0, 0]),
    small = line.map(([r, y]) => {
      const l = hypot(r - mid[0], y - mid[1]) || 1;
      return [r - ((r - mid[0]) / l) * cut * 1.1, y - sign(y - mid[1]) * min(cut * 0.6, abs(y - mid[1]))];
    });
  const P = (l, i, a) => {
      const r = l[i][0] / cos(a - am);
      return V(sin(a) * r, l[i][1], cos(a) * r);
    },
    d = cut / line[0][0];
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m,
      [r0, y0, w0 = 0] = line[i],
      [r1, y1, w1 = 0] = line[j],
      l = hypot(r1 - r0, y1 - y0),
      nr = (y1 - y0) / l,
      ny = (r0 - r1) / l;
    const N = () => V(sin(am) * nr, ny, cos(am) * nr),
      A = [a0 + d, a0 + d * 2.6, a1 - d * 2.6, a1 - d];
    const rows = A.map((a, k) => {
      const end = k === 0 || k === 3;
      return [b.put(P(line, i, a), N(), o, end ? seam : w0), b.put(P(line, j, a), N(), o, end ? seam : w1)];
    });
    for (let k = 1; k < 4; k++) {
      const [p, q] = rows[k - 1],
        [s, t] = rows[k];
      b.tri(p, s, t);
      b.tri(p, t, q);
    }
    for (const [a, c, s] of [
      [a0, a0 + d, -1],
      [a1, a1 - d, 1],
    ]) {
      const g = V(cos(a) * s, 0, -sin(a) * s),
        nn = N().add(g).normalize(),
        q = [
          b.put(P(small, i, a), nn, o, 0.7),
          b.put(P(small, j, a), nn, o, 0.7),
          b.put(P(line, i, c), nn, o, 0.8),
          b.put(P(line, j, c), nn, o, 0.8),
        ];
      if (s < 0) {
        b.tri(q[0], q[2], q[3]);
        b.tri(q[0], q[3], q[1]);
      } else {
        b.tri(q[2], q[0], q[1]);
        b.tri(q[2], q[1], q[3]);
      }
    }
  }
  for (const [a, s] of [
    [a0, -1],
    [a1, 1],
  ]) {
    const g = V(cos(a) * s, 0, -sin(a) * s),
      v = small.map((_, i) => b.put(P(small, i, a), g, o, 0));
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(
      small.map(([r, y]) => new T.Vector2(r, y)),
      [],
    ))
      s < 0 ? b.tri(v[i], v[j], v[k]) : b.tri(v[i], v[k], v[j]);
  }
}
// Ground steel: the grindstone went one way over the whole piece; only the honed edge shines.
const ground = (part, dir) => {
  const g = part.geometry,
    n = g.attributes.position.count,
    a = new Float32Array(n * 3),
    d = V(...dir).normalize();
  for (let i = 0; i < n; i++) d.toArray(a, i * 3);
  g.setAttribute('axisdir', new T.BufferAttribute(a, 3));
  return part;
};

// A curved blade, sharp on the outside: for each station along it [inner edge, ridge, cutting edge] in [out, along]. It hangs outwards by `droop` from `from` on, so that its broad side faces whoever stands before him.
function scythe(b, rows, at, droop, from, thick = 0.19, fine = 0.022) {
  const o = { at },
    P = ([u, v], w) => {
      const d = max(0, u - from);
      return V(
        min(u, from) + d * cos(droop) - w * sin(droop) * -1 * (d > 0 ? 1 : 0),
        v,
        -d * sin(droop) + w * cos(droop),
      );
    };
  const face = (l, e) => {
    const n = V(0, 0, 0),
      a = V(0, 0, 0),
      c = V(0, 0, 0);
    for (let i = 2; i < l.length; i++)
      n.add(
        a
          .subVectors(l[i - 1], l[0])
          .clone()
          .cross(c.subVectors(l[i], l[0])),
      );
    if (n.lengthSq() < 1e-10) return;
    n.normalize();
    const q = l.map((p, i) => b.put(p, n, o, e[i]));
    for (let i = 2; i < l.length; i++) b.tri(q[0], q[i - 1], q[i]);
  };
  const quad = (p, q, s, t, e) =>
    face(
      [p, q, s, t].filter((x, i, l) => l.findIndex((y) => y.distanceTo(x) < 1e-4) === i),
      e,
    );
  for (let k = 0; k < rows.length - 1; k++) {
    const [I, R, E] = rows[k],
      [i, r, e] = rows[k + 1];
    for (const s of [1, -1]) {
      const T0 = P(I, s * thick),
        T1 = P(R, s * thick),
        T2 = P(E, s * fine),
        t0 = P(i, s * thick * (i === e ? 0.2 : 1)),
        t1 = P(r, s * thick * (i === e ? 0.2 : 1)),
        t2 = P(e, s * fine);
      if (s > 0) {
        quad(T0, T1, t1, t0, [0.45, 0.5, 0.5, 0.45]);
        quad(T1, T2, t2, t1, [0.6, 1, 1, 0.6]);
      } else {
        quad(t0, t1, T1, T0, [0.45, 0.5, 0.5, 0.45]);
        quad(t1, t2, T2, T1, [0.6, 1, 1, 0.6]);
      }
    }
    quad(P(E, fine), P(E, -fine), P(e, -fine), P(e, fine), [1, 1, 1, 1]);
    const h = i === e ? 0.2 : 1;
    quad(P(I, -thick), P(I, thick), P(i, thick * h), P(i, -thick * h), [0.1, 0.1, 0.1, 0.1]);
  }
  const [I, R, E] = rows[0];
  face([P(I, -thick), P(R, -thick), P(E, -fine), P(E, fine), P(R, thick), P(I, thick)], [0.1, 0.2, 0.6, 0.6, 0.2, 0.1]);
}

export function makeModel() {
  const W = {
    all: [0, 0, 0],
    body: [0, MID, 0],
    head: [0, 2.74, 0],
    skirt: [0, MID, 0],
    halfL: [0, MID, 0],
    halfR: [0, MID, 0],
    buckle: [0, MID, RIM + 0.02],
    point: [0, OUT, 0],
    kid: [0, 0, 0],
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
  for (const [k, a] of Object.entries(BLADES)) W['blade' + k] = [sin(a) * PIN, MID, cos(a) * PIN];
  // The place of a joint in this list seeds its paint: in this order cube and skirt are calmest.
  node('all');
  node('body', 'all');
  node('head', 'body');
  node('skirt', 'body');
  node('halfR', 'skirt');
  node('halfL', 'skirt');
  node('buckle', 'halfL');
  node('bladeA', 'halfL');
  node('bladeC', 'halfL');
  node('bladeB', 'halfR');
  node('point', 'body');
  const slab = (lines, o) =>
      b.block(
        lines.flatMap(([l, y]) => l.map(([x, z]) => [x, y, z])),
        o,
      ),
    lie = (l) => l.map(([x, z]) => [x, -z]);
  const cut = (w, z0, z1, c) => [
      [-w, z0 + c],
      [-w + c, z0],
      [w - c, z0],
      [w, z0 + c],
      [w, z1 - c],
      [w - c, z1],
      [-w + c, z1],
      [-w, z1 - c],
    ],
    up = [
      [0, 0, 0],
      [0, 1, 0],
    ];

  // ---- the cube: one heavy casting with a lid on a black gasket
  slab(
    [
      [cut(1.4, -1.3, 1.3, 0.24), 2.74],
      [cut(1.5, -1.4, 1.4, 0.24), 2.88],
      [cut(1.5, -1.4, 1.4, 0.24), 5.14],
    ],
    { bevel: 0.055, band: 0.1 },
  );
  add('head', 'red', 'cube');
  b.plate(lie(cut(1.4, -1.3, 1.3, 0.22)), 5.1, 5.24, { at: flat, bevel: 0.02 });
  add('head', 'black', 'gasket');
  slab(
    [
      [cut(1.5, -1.4, 1.4, 0.24), 5.21],
      [cut(1.5, -1.4, 1.4, 0.24), 5.36],
      [cut(1.3, -1.2, 1.2, 0.2), 5.52],
    ],
    { bevel: 0.05, band: 0.1 },
  );
  add('head', 'red', 'lid');
  for (const [x, z] of [
    [-1.0, 0.86],
    [1.0, 0.86],
    [-1.0, -0.86],
    [1.0, -0.86],
  ])
    fix(screw, 'head', [x, 5.52, z], { out: [0, 1, 0], r: 0.105, spin: x * 2 + z, n: 14 });
  // Cheeks: thick doors, a black shadow gap round each. Behind: the door to the spring that the key winds, with two hinges, a latch and a deep window.
  const door = (w, h, c) => [
    [-w + c, -h],
    [w - c, -h],
    [w, -h + c],
    [w, h - c],
    [w - c, h],
    [-w + c, h],
    [-w, h - c],
    [-w, -h + c],
  ];
  for (const [ry, d, w] of [
    [PI / 2, 1.5, 0.92],
    [-PI / 2, 1.5, 0.92],
    [PI, 1.4, 1.0],
  ]) {
    const M = at(0, 4.02, 0, 0, ry, 0);
    b.plate(door(w + 0.05, 0.93, 0.2), d - 0.04, d + 0.02, { at: M, bevel: 0.015 });
    add('head', 'black', 'door gap');
    if (ry === PI) {
      const round8 = (r) =>
        circle(r, 8, 0, 0).map(([i, j]) => [i * cos(PI / 8) - j * sin(PI / 8), i * sin(PI / 8) + j * cos(PI / 8)]);
      b.plate(door(w, 0.88, 0.2), d, d + 0.13, { at: M, bevel: 0.045, band: 0.08 }, [round8(0.6)]);
      add('head', 'red', 'door');
      b.plate(round8(0.74), d + 0.1, d + 0.34, { at: M, bevel: 0.025, band: 0.03 }, [round8(0.56)]);
      add('head', 'blue', 'window frame');
      b.hose(
        Array.from({ length: 34 }, (_, i) => {
          const a = i * 0.56,
            r = 0.5 - i * 0.0108;
          return V(cos(a) * r, sin(a) * r, d + 0.1).applyMatrix4(M);
        }),
        0.042,
        6,
        { steps: 44 },
      );
      add('head', 'steel', 'spring');
      b.turned(
        [
          [0.13, 0.02],
          [0.13, 0.2, 1],
          [0.09, 0.24, 1],
          [0, 0.24],
        ],
        6,
        { at: M.clone().multiply(at(0, 0, d, PI / 2, 0, 0)) },
      );
      for (const y of [-0.5, 0.5])
        b.turned(
          [
            [0, -0.2],
            [0.09, -0.2, 1],
            [0.1, -0.17, 1],
            [0.1, 0.17, 1],
            [0.09, 0.2, 1],
            [0, 0.2],
          ],
          10,
          { at: M.clone().multiply(at(w + 0.02, y, d + 0.09)) },
        );
      b.box(-w + 0.06, 0, d + 0.16, 0.34, 0.2, 0.12, { at: M, bevel: 0.03 });
      add('head', 'brass', 'hinges and latch');
      continue;
    }
    b.plate(door(w, 0.88, 0.2), d, d + 0.13, { at: M, bevel: 0.045, band: 0.08 });
    add('head', 'red', 'door');
    for (const [x, y] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      const p = V(x * (w - 0.2), y * 0.68, d + 0.13).applyMatrix4(M),
        n = V(0, 0, 1).transformDirection(M);
      fix(screw, 'head', p.toArray(), { out: n.toArray(), r: 0.095, spin: x + y * 2 + ry, n: 12 });
    }
  }
  // The key is his handle, on top where a top has it.
  {
    const k = key('bomb', { parent: 'head', at: local('head', [0, 5.5, 0]), out: [0, 1, 0], size: 1.55 });
    nodes.push(k.node);
    parts.push(...k.parts);
  }

  // ---- the face
  const S = 1.06,
    c = 0.24,
    Fy = 4.02,
    F = at(0, Fy, 1.4),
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
  b.plate(plate(S * 1.055), -0.04, 0.08, { at: F, bevel: 0.03 });
  add('head', 'black', 'mount');
  b.plate(plate(S), 0.05, 0.25, { at: F, bevel: 0.06, band: 0.09 });
  add('head', 'yellow', 'face plate');
  const on = (x, y, z) => [x, Fy + y, 1.4 + z];
  [
    [-0.83, 0.83],
    [0.83, 0.83],
    [-0.83, -0.82],
    [0.83, -0.82],
  ].forEach(([x, y], i) => fix(screw, 'head', on(x, y, 0.25), { out: [0, 0, 1], r: 0.1, spin: 0.7 + i * 1.3, n: 16 }));
  W.face = on(0, 0.03, 0);
  nodes.push({ name: 'face', parent: 'head', at: local('head', W.face), shade: 'head' });
  const f0 = nodes.at(-1).at,
    face = makeFace('walker', { node: 'head', size: 2.04, x: f0[0], y: f0[1], z: f0[2] + 0.25 });
  parts.push(...face.parts); // in the space of the plate's own joint: burst.js throws one piece per joint, and eyes and mouth must stay in their plate. The joint 'face' only marks the core.

  // ---- the core that stands still in the middle of the skirt: bearing collar, black drum, two hips and the gland of the point
  b.turned(
    [
      [1.1, 2.5],
      [1.37, 2.52, 1],
      [1.37, 2.64, 1],
      [1.28, 2.67],
      [1.28, 2.75],
    ],
    32,
  );
  add('body', 'steel', 'bearing collar', { axis: up });
  b.turned(
    [
      [0.4, 1.98],
      [1.24, 1.98, 1],
      [1.34, 2.06, 1],
      [1.34, 2.6],
    ],
    24,
  );
  add('body', 'black', 'core');
  // Hips: a lug before and behind on the core, a brass pin through both, and on it the blue block through which the leg slides.
  for (const s of [1, -1]) {
    const x = s * HIP[0],
      y = HIP[1];
    for (const e of [-1, 1])
      b.plate(
        [
          [x - 0.24, 2.04],
          [x - 0.24, y],
          [x - 0.13, y - 0.19],
          [x + 0.13, y - 0.19],
          [x + 0.24, y],
          [x + 0.24, 2.04],
        ],
        e > 0 ? 0.54 : -0.7,
        e > 0 ? 0.7 : -0.54,
        { bevel: 0.03 },
      );
  }
  add('body', 'blue', 'hip lugs');
  for (const [s, n] of [
    [1, 'hipL'],
    [-1, 'hipR'],
  ]) {
    const x = s * HIP[0],
      y = HIP[1];
    W[n] = [x, y, 0];
    node(n, 'body', 'body');
    const oct = (r) =>
      circle(r, 8, 0, 0).map(([i, j]) => [x + i * cos(PI / 8) - j * sin(PI / 8), i * sin(PI / 8) + j * cos(PI / 8)]);
    slab(
      [
        [oct(0.3), y - 0.27],
        [oct(0.37), y - 0.2],
        [oct(0.37), y + 0.16],
      ],
      { bevel: 0.03 },
    );
    add(n, 'blue', 'hip block');
  }
  for (const s of [-1, 1])
    for (const e of [-1, 1])
      b.turned(
        [
          [0.13, 0],
          [0.13, 0.05, 1],
          [0.09, 0.09, 1],
          [0, 0.09],
        ],
        12,
        { at: at(s * HIP[0], HIP[1], e * 0.7, (e * PI) / 2, 0, 0) },
      );
  add('body', 'brass', 'hip pins');
  b.turned(
    [
      [0.44, 1.86],
      [0.5, 1.88, 1],
      [0.5, 2.0],
    ],
    20,
  );
  add('body', 'brass', 'gland', { axis: up });

  // ---- the point: drawn slid in, only its tip looks out between the boots
  {
    const y = OUT;
    b.turned(
      [
        [0, y],
        [0.07, y + 0.015, 1],
        [0.13, y + 0.07, 1],
        [0.38, y + 0.52, 0.6],
        [0.42, y + 0.6, 1],
        [0.42, y + 0.92, 1],
        [0.36, y + 0.96, 0.4],
        [0.36, y + 1.04, 0.4],
        [0.42, y + 1.08, 1],
        [0.42, y + 2.5, 1],
        [0.36, y + 2.6, 1],
        [0.25, y + 2.6, 0.9],
        [0.22, y + 2.57, 0.4],
        [0.22, y + 2.36, 0.2],
        [0, y + 2.36],
      ],
      24,
    );
    add('point', 'steel', 'point', { axis: up });
    b.turned(
      [
        [0.22, y + 2.38],
        [0, y + 2.381],
      ],
      16,
    );
    add('point', 'black', 'point hole');
  }

  // ---- the skirt: two half hoops, twelve flat sides, red with a narrow blue hem
  const deck = [
      [2.36, 2.14, 0.3],
      [2.36, 2.5, 0.9],
      [2.28, 2.59, 0.6],
      [2.0, 2.6, 0],
      [1.56, 2.6, 0],
      [1.5, 2.6, 0.3],
      [1.42, 2.55, 0.3],
      [1.42, 1.98, 0.4],
      [2.2, 1.98, 0],
    ],
    rim = [
      [2.35, 1.95, 0.9],
      [RIM, 2.01, 1],
      [RIM, 2.13, 1],
      [2.37, 2.18, 0.9],
      [2.2, 2.18, 0],
      [2.14, 1.95, 0.5],
    ],
    U = PI / 6,
    g = 0.012;
  for (const [n, s] of [
    ['halfL', 1],
    ['halfR', -1],
  ])
    for (const [line, kind] of [
      [deck, 'red'],
      [rim, 'blue'],
    ]) {
      for (let k = 0; k < 7; k++) {
        const a0 = k ? (k - 0.5) * U : g,
          a1 = k < 6 ? (k + 0.5) * U : PI - g;
        s > 0 ? sector(b, line, a0, a1, k * U, 0.016, 0.3) : sector(b, line, -a1, -a0, -k * U, 0.016, 0.3);
      }
      add(n, kind, kind === 'red' ? 'deck' : 'rim');
    }
  // Behind, a steel hook of the left half grips an eye of the right one. In front the buckle.
  b.box(-0.06, 2.6, -1.8, 0.62, 0.09, 0.3, { bevel: 0.03 });
  add('halfL', 'steel', 'hook');
  b.box(-0.42, 2.58, -1.8, 0.14, 0.16, 0.44, { bevel: 0.03 });
  add('halfR', 'steel', 'eye');
  for (const [n, s] of [
    ['halfL', 1],
    ['halfR', -1],
  ]) {
    b.box(s * 0.36, MID, RIM + 0.01, 0.16, 0.3, 0.12, { bevel: 0.03 });
    add(n, 'steel', 'stud');
  }
  b.plate(
    [
      [-0.47, -0.2],
      [-0.37, -0.31],
      [0.37, -0.31],
      [0.47, -0.2],
      [0.47, 0.2],
      [0.37, 0.31],
      [-0.37, 0.31],
      [-0.47, 0.2],
    ],
    0.0,
    0.14,
    { at: at(0, MID, RIM), bevel: 0.035 },
  );
  b.box(0, MID, RIM + 0.2, 0.3, 0.5, 0.14, { bevel: 0.04 });
  b.box(0, MID + 0.2, RIM + 0.3, 0.44, 0.16, 0.14, { bevel: 0.04 });
  add('buckle', 'brass', 'buckle');

  // ---- three curved blades on upright pins, held between two blue ears
  const TIP = [0.92, 1.72],
    BLADE = [
      [
        [0.2, -0.46],
        [0.44, -0.6],
        [0.52, -0.66],
      ],
      [
        [0.22, 0.02],
        [0.84, -0.4],
        [1.02, -0.48],
      ],
      [
        [0.28, 0.46],
        [1.06, 0.0],
        [1.3, -0.04],
      ],
      [
        [0.6, 0.74],
        [1.14, 0.46],
        [1.42, 0.48],
      ],
      [
        [0.76, 1.06],
        [1.08, 0.94],
        [1.32, 1.04],
      ],
      [TIP, TIP, TIP],
    ],
    DROOP = 0.56;
  for (const [k, a] of Object.entries(BLADES)) {
    const n = 'blade' + k,
      h = k === 'B' ? 'halfR' : 'halfL',
      [x, y, z] = W[n],
      M = new T.Matrix4().makeBasis(V(sin(a), 0, cos(a)), V(cos(a), 0, -sin(a)), V(0, 1, 0)).setPosition(x, y, z),
      L = (u, v, w) => V(u, v, w).applyMatrix4(M).toArray();
    for (const s of [-1, 1])
      b.plate(
        [
          [-0.62, -0.42],
          [-0.1, -0.33],
          [0.13, -0.2],
          [0.2, 0],
          [0.13, 0.2],
          [-0.1, 0.33],
          [-0.62, 0.42],
        ],
        s > 0 ? 0.2 : -0.32,
        s > 0 ? 0.32 : -0.2,
        { at: M, bevel: 0.03 },
      );
    add(h, 'blue', 'ear');
    scythe(b, BLADE, M, DROOP, 0.26);
    ground(add(n, 'steel', 'blade'), [cos(a), 0.2, -sin(a)]);
    // Blue root: a round eye on the pin, and a clamp that follows the blade outwards and down.
    b.plate(circle(0.3, 8, 0, 0), -0.195, 0.195, { at: M, bevel: 0.04, band: 0.07 });
    {
      const c = cos(DROOP),
        q = sin(DROOP),
        S = (u, w, v) => [v, 0.26 + (u - 0.26) * c + w * q, -(u - 0.26) * q + w * c];
      b.block(
        [
          [0.06, 0.18, -0.36],
          [0.06, 0.18, 0.34],
          [0.06, -0.18, -0.36],
          [0.06, -0.18, 0.34],
        ]
          .map(([u, w, v]) => [u, v, w])
          .concat(
            [
              [0.62, -0.42],
              [0.62, 0.14],
              [0.44, -0.52],
              [0.4, 0.4],
            ].flatMap(([u, v]) =>
              [0.215, -0.215].map((w) => {
                const [t, x, y] = S(u, w, v);
                return [x, t, y];
              }),
            ),
          ),
        { at: M, bevel: 0.04, band: 0.07 },
      );
      fix(screw, n, L(...((x) => [x[1], x[0], x[2]])(S(0.42, 0.215, -0.12))), {
        out: V(q, 0, c).transformDirection(M).toArray(),
        r: 0.085,
        spin: a,
        n: 12,
      });
    }
    add(n, 'blue', 'blade root');
    b.turned(
      [
        [0.13, -0.4],
        [0.2, -0.38, 1],
        [0.2, -0.33, 1],
        [0.12, -0.32],
        [0.12, 0.32],
        [0.21, 0.33, 1],
        [0.21, 0.42, 1],
        [0.16, 0.47, 1],
        [0, 0.48],
      ],
      16,
      { at: at(x, y, z) },
    );
    add(n, 'brass', 'blade pin', {
      axis: [
        [x, 0, z],
        [0, 1, 0],
      ],
    });
  }

  // ---- legs: a thick blue sleeve with a red knee guard on a steel shaft that slides up through the hip, and two small heavy boots, toes out, that hold it in a fork
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const A = 'leg' + n,
      B = 'foot' + n,
      x = s * HIP[0],
      X = s * FOOTX;
    W[A] = [x, ANKLE, 0];
    W[B] = [X, 0, 0];
    node(A, 'all');
    node(B, 'all');
    const oct = (r) =>
      circle(r, 8, 0, 0).map(([i, j]) => [x + i * cos(PI / 8) - j * sin(PI / 8), i * sin(PI / 8) + j * cos(PI / 8)]);
    slab(
      [
        [oct(0.24), ANKLE + 0.2],
        [oct(0.4), ANKLE + 0.42],
        [oct(0.43), ANKLE + 0.92],
        [oct(0.38), ANKLE + 1.06],
      ],
      { bevel: 0.035, band: 0.07 },
    );
    add(A, 'blue', 'leg');
    b.block(
      [
        [-0.17, 0.4, 0.3],
        [0.17, 0.4, 0.3],
        [0.3, 0.6, 0.3],
        [0.3, 0.92, 0.3],
        [0.2, 1.04, 0.3],
        [-0.2, 1.04, 0.3],
        [-0.3, 0.92, 0.3],
        [-0.3, 0.6, 0.3],
        [-0.13, 0.46, 0.46],
        [0.13, 0.46, 0.46],
        [0.22, 0.64, 0.55],
        [0.22, 0.88, 0.55],
        [0.15, 0.97, 0.52],
        [-0.15, 0.97, 0.52],
        [-0.22, 0.88, 0.55],
        [-0.22, 0.64, 0.55],
      ].map(([i, y, z]) => [x + i, ANKLE + y, z]),
      { bevel: 0.03, band: 0.06 },
    );
    add(A, 'red', 'knee guard');
    fix(screw, A, [x, ANKLE + 0.76, 0.55], { out: [0, 0, 1], r: 0.085, spin: s + 0.4, n: 12 });
    b.turned(
      [
        [0.3, 1.04],
        [0.4, 1.06, 1],
        [0.4, 1.14, 1],
        [0.33, 1.18, 1],
        [0.24, 1.18, 0.4],
      ],
      16,
      { at: at(x, ANKLE, 0) },
    );
    b.turned(
      [
        [0.23, 1.1],
        [0.23, 1.98, 1],
        [0, 2.0],
      ],
      14,
      { at: at(x, ANKLE, 0) },
    );
    add(A, 'chrome', 'shaft', {
      axis: [
        [x, 0, 0],
        [0, 1, 0],
      ],
    });
    b.turned(
      [
        [0, -0.2],
        [0.17, -0.14],
        [0.21, 0],
        [0.17, 0.14],
        [0.17, 0.26],
      ],
      14,
      { at: at(x, ANKLE, 0) },
    );
    add(A, 'black', 'ankle ball');
    const [w, heel, mid, toe] = SOLE,
      line = (g, nose = 0.7, f = 0) =>
        [
          [-w + g, heel + g],
          [w - g, heel + g],
          [w - g, mid],
          [(w - g) * nose, toe - g - f],
          [-(w - g) * nose, toe - g - f],
          [-w + g, mid],
        ].map(([a, z]) => [X + a, z]);
    b.plate(lie(line(0)), 0, 0.12, { at: flat, bevel: 0.022 });
    add(B, 'black', 'sole');
    slab(
      [
        [line(0.02), 0.11],
        [line(0.03), 0.27],
        [line(0.12, 0.68, 0.36), 0.46],
      ],
      { bevel: 0.045, band: 0.08 },
    );
    add(B, 'blue', 'boot');
    for (const e of [-1, 1]) {
      const c = X + e * 0.31;
      b.block(
        [
          [-0.3, 0.38],
          [0.24, 0.38],
          [-0.15, 0.6],
          [0.12, 0.6],
          [-0.2, 0.52],
          [0.18, 0.52],
        ].flatMap(([z, y]) => [-0.075, 0.075].map((q) => [c + q, y, z])),
        { bevel: 0.025, band: 0.05 },
      );
    }
    add(B, 'blue', 'ankle fork');
    for (const e of [-1, 1])
      b.turned(
        [
          [0.1, 0],
          [0.1, 0.04, 1],
          [0.07, 0.07, 1],
          [0, 0.07],
        ],
        12,
        { at: at(X + e * 0.385, ANKLE, 0, 0, 0, (-e * PI) / 2) },
      );
    add(B, 'brass', 'ankle pin');
  }

  // ---- for later: a little one, and his long rope
  node('kid', 'all');
  W.kidL = W.kidR = [0, 0, 0];
  node('kidL', 'kid', 'kid');
  node('kidR', 'kid', 'kid');
  {
    const k = KID_SIZE,
      kid = (n, kind, label) => {
        for (let i = 0; i < b.kind.length; i += 4) b.kind[i] *= 0.2;
        add(n, kind, label).geometry.scale(k, k, k);
      };
    b.block(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].flatMap(([i, j]) => [
        [i * 0.4, 0.2, j * 0.34],
        [i * 0.5, 0.34, j * 0.43],
        [i * 0.48, 0.96, j * 0.41],
        [i * 0.36, 1.08, j * 0.3],
      ]),
      { bevel: 0.05 },
    );
    kid('kid', 'red', 'little one');
    b.plate(
      [
        [-0.34, -0.22],
        [-0.26, -0.3],
        [0.26, -0.3],
        [0.34, -0.22],
        [0.34, 0.2],
        [0.26, 0.28],
        [-0.26, 0.28],
        [-0.34, 0.2],
      ],
      0.36,
      0.48,
      { at: at(0, 0.68, 0), bevel: 0.025 },
    );
    kid('kid', 'yellow', 'little face');
    for (const s of [-1, 1]) {
      b.block(
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].flatMap(([i, j]) => [
          [s * 0.25 + i * 0.17, 0, 0.08 + j * 0.25],
          [s * 0.25 + i * 0.13, 0.24, 0.02 + j * 0.16],
        ]),
        { bevel: 0.04 },
      );
      b.box(s * 0.52, 0.6, 0.02, 0.18, 0.26, 0.26, { bevel: 0.04 });
    }
    b.turned(
      [
        [0.1, 1.05],
        [0.1, 1.2, 1],
        [0.05, 1.24, 1],
        [0, 1.24],
      ],
      10,
    );
    kid('kid', 'blue', 'little feet');
    for (const s of [-1, 1]) {
      b.plate(
        [
          [-0.08, -0.08],
          [0.08, -0.08],
          [0.06, 0.1],
          [-0.02 * s - 0.04, 0.1],
        ].map(([i, j]) => [i + s * 0.16, 0.76 + j]),
        0.45,
        0.492,
        { bevel: 0.004 },
      );
    }
    b.plate(
      [
        [-0.14, 0.53],
        [0.14, 0.53],
        [0.09, 0.46],
        [-0.09, 0.46],
      ],
      0.45,
      0.492,
      { bevel: 0.004 },
    );
    kid('kid', 'black', 'little eyes');
    for (const [s, n] of [
      [1, 'kidL'],
      [-1, 'kidR'],
    ]) {
      const z = s > 0 ? 0.8 : 0.64;
      b.block(
        [
          [0.6, 0.02],
          [0.46, 0.02],
          [0.23, z - 0.1],
          [0.12, z - 0.02],
        ].flatMap(([i, q]) => [-0.08, 0.08].map((y) => [s * i, 0.5 + (q > 0.1 ? -0.14 : 0.1) + y, q])),
        { bevel: 0.03 },
      );
      b.box(0, 0.36, z, 0.3, 0.27, 0.2, { bevel: 0.04 });
      kid(n, 'blue', 'little hand');
    }
  }
  const rope = makeRopes(own);
  const cracks = crackLight(local);
  own('head', cracks, 'cracks');
  const fans = Object.fromEntries(Object.entries(bladeFans()).map(([k, m]) => [k, own('skirt', m, 'fan ' + k)]));
  const worn = marks(nodes, parts, { local, on });
  rub(parts); // after the marks: wearOf looks for corners on the untouched edges
  // What broke off his skirt leaves a bent bracket; at the seam a stud leans out with it.
  for (const s of [-1, 1])
    broke.stump(
      { nodes, parts },
      {
        after: s > 0 ? 'bladeA' : 'bladeB',
        parent: s > 0 ? 'halfL' : 'halfR',
        at: [s * 2.18, 0, 1.26],
        turn: broke.facing([s * 0.87, 0, 0.5]),
      },
      (b, take) => {
        broke.strap(
          b,
          [
            [-0.15, -0.05],
            [0.45, -0.05],
            [0.72, -0.42],
          ],
          0.44,
          0.11,
          { tear: 0.14 },
        );
        take('steel', 'bent bracket');
      },
    );
  broke.stump(
    { nodes, parts },
    { after: 'buckle', parent: 'halfL', at: [0.34, 0, 2.4], turn: broke.facing([0.1, 0, 1]) },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.1, -0.05],
          [0.35, -0.02],
          [0.55, 0.4],
        ],
        0.4,
        0.1,
        { tear: 0.12 },
      );
      b.turned(
        [
          [0.07, -0.1],
          [0.07, 0.3],
          [0.14, 0.3, 1],
          [0.14, 0.4, 1],
          [0, 0.42],
        ],
        8,
        { at: at(-0.12, 0, -0.18, -0.4, 0, 0.3) },
      );
      take('brass', 'bent hasp');
    },
  );
  return {
    nodes,
    parts,
    face,
    W,
    marks: worn,
    rope,
    fans,
    lights: { cracks },
    mounts: [
      { node: 'bladeA', at: [0, 0.35, 0], r: 0.45 },
      { node: 'buckle', at: [0, 0, 0.2], r: 0.5 },
      { node: 'bladeB', at: [0, 0.35, 0], r: 0.45 },
    ],
    core: { node: 'face', at: [0, 0, 0.25], r: 1.08 },
    sockets: [
      {
        fx: 'swish',
        node: 'skirt',
        live: 'spin',
        o: { r: 4.0, r0: 2.75, teeth: 3, hook: 0.3, thick: 0.3, axis: [0, 1, 0], ghost: 0.7, color: '#d9dde2' },
      },
      { fx: 'stars', node: 'head', live: 'dizzy', o: { at: [0, 4.3, 0], r: 1.5, size: 0.38 } },
    ],
  };
}

// ---- rope: one twisted cord, the twist painted on the corners. Part of it lies on the skirt, part hangs in the air, the rest waits in a heap: acting.js says how much of each.
export const CORD = 0.115,
  TWIST = 6,
  STEP = (6 * PI) / 250,
  ROPE = Math.round((2.6 * 2 * PI) / STEP),
  KID_SIZE = 1.5; // STEP: how far the skirt turns while one piece of rope runs in; ROPE: pieces
function makeRopes(own) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    hide = (n, sides, where, label) => {
      const t = new Tube(n, CORD, m, sides),
        C = new Float32Array((n + 1) * sides * 3);
      for (let i = 0; i <= n; i++)
        for (let j = 0; j < sides; j++) {
          const q = (((i / TWIST - (3 * j) / sides) % 1) + 1) % 1,
            k = q < 0.18 ? 0.3 : 0.62 + 0.38 * sin(q * PI);
          C.set([0.74 * k, 0.53 * k, 0.27 * k], (i * sides + j) * 3);
        }
      t.g.setAttribute('color', new T.BufferAttribute(C, 3));
      own(where, t.mesh, label);
      t.mesh.visible = false;
      t.mesh.frustumCulled = false;
      return t;
    };
  return { cord: hide(ROPE, 6, 'all', 'rope') };
}
// The blur of one single blade, for when not all three are left (then the swish of the whole ring would lie): a fan that hangs down as the blade does and trails behind it, with a few thin strokes from its tip.
function bladeFans() {
  const P = [],
    C = [],
    I = [],
    steel = new T.Color('#d9dde2'),
    cream = new T.Color('#fff3d6'),
    drop = (r) => -max(0, r - PIN - 0.26) * 0.63,
    band = (r0, r1, long, c, al, lift = 0) => {
      const n = 22,
        from = P.length / 3;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          a = 0.1 - u * long,
          k = r1 - r0 < 0.2 ? 1 - u : 1;
        for (const [r, q] of [
          [r1 - (r1 - r0) * k, al[0]],
          [r1, al[1]],
        ]) {
          P.push(sin(a) * r, drop(r) + lift, cos(a) * r);
          C.push(c.r, c.g, c.b, q * (1 - u) ** 1.3 * min(1, i / 2 + 0.3));
        }
        if (i < n) {
          const j = from + i * 2;
          I.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
        }
      }
    };
  band(2.55, 3.1, 1.9, steel, [0.05, 0.3]);
  band(3.1, 4.1, 1.7, steel, [0.3, 0.6]);
  for (const [r, l, w] of [
    [4.14, 1.75, 0.07],
    [3.86, 1.2, 0.045],
    [3.5, 1.45, 0.035],
  ])
    band(r - w, r, l, cream, [0.95, 0.95], 0.03);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 4));
  g.setIndex(I);
  const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide });
  return Object.fromEntries(
    Object.entries(BLADES).map(([k, a]) => {
      const m = new T.Mesh(g, mat);
      m.rotation.y = a;
      m.castShadow = m.receiveShadow = false;
      m.visible = false;
      return [k, m];
    }),
  );
}
// Light breaking out of the cube just before he bursts: ragged lines on front and cheeks, unseen until then.
function crackLight(local) {
  const P = [],
    run = (l, place, w = 0.05) => {
      for (let i = 0; i < l.length - 1; i++) {
        const [a, b] = [l[i], l[i + 1]],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          L = hypot(dx, dy),
          wa = i ? w : 0.004,
          wb = i < l.length - 2 ? w : 0.004,
          n = [-dy / L, dx / L],
          c = [
            [a[0] + n[0] * wa, a[1] + n[1] * wa],
            [a[0] - n[0] * wa, a[1] - n[1] * wa],
            [b[0] - n[0] * wb, b[1] - n[1] * wb],
            [b[0] + n[0] * wb, b[1] + n[1] * wb],
          ].map(place);
        for (const k of [0, 1, 2, 0, 2, 3]) P.push(...local('head', c[k]));
      }
    };
  const plate = ([x, y]) => [x, y, 1.656];
  run(
    [
      [-1.04, 4.5],
      [-0.74, 4.72],
      [-0.58, 4.56],
      [-0.28, 5.02],
    ],
    plate,
  );
  run(
    [
      [1.02, 3.42],
      [0.66, 3.3],
      [0.52, 3.1],
      [0.22, 3.02],
    ],
    plate,
  );
  for (const s of [-1, 1]) {
    const cheek = ([z, y]) => [s * 1.636, y, z];
    run(
      [
        [0.85, 4.5],
        [0.4, 4.2],
        [0.5, 3.8],
        [0.0, 3.5],
        [-0.2, 3.2],
      ],
      cheek,
    );
    run(
      [
        [0.4, 4.2],
        [0.0, 4.4],
        [-0.3, 4.2],
        [-0.8, 4.6],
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
