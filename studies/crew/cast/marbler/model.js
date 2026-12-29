// Marbler: a red hopper of a body on two three-cornered blue treads, one big hand on a crank, and a slanted glass tube on his shoulder in which a real screw lifts steel balls.
// The balls leave the tube at the top through a spout, roll over his brow in an open red gutter, round his back and into the foot of the tube again. The tube is his launcher, too.
// Six are steel. The seventh is gold and lies where he never looks: on the knob on his head.
// Drawn standing at rest in his own space (belts on y = 0, facing +z); tube, screw, arm and hand are drawn in their own space, y along the part.
//
// Joints: all > body (middle of his floor) > crown (gutter), crank, tube (turns on the trunnion T) > screw (flight, shaft, gear), pinion, gate (lid on the muzzle)
//   all > latch (brass pin of the trunnion: the mount), slide L/R (hip block), shank L/R (rod), tread L/R > wheel L/R 0..1, upper, fore, hand > f0 f1 f2 (fingers), thumb, balls (instanced, in the space of `all`), kids (instanced)
import * as T from 'three';
import { Board, at, circle, cog } from '../../../bullies-v2/kit/solid.js';
import { screw, rivet, bolt } from '../../../bullies-v2/kit/hardware.js';
import { makeFace } from '../../../bullies-v2/kit/face.js';
import { Tread, Coil, glass, steelSkin } from '../../kit/stuff.js';
import { marks, rub } from './marks.js';
import * as broke from '../../kit/broken.js';
const { sin, cos, PI, abs, hypot, max, min, atan2 } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const BODY = [0, 2.2, 0],
  PIV = [3.0, 4.35, 0],
  LEAN = 0.12,
  REST = 0.35,
  BALL = 0.4,
  N = 7,
  GOLD = 0;
export const PITCH = 1.36,
  S0 = -0.98,
  RB = 0.56,
  TOP = 3.7,
  FOOT = -1.62,
  HOME = 0.5; // screw; where a ball rides; ends of the tube; how far the screw can back out
export const TREAD = 1.72,
  HIP = [0.6, 2.12],
  ANKLE = [1.12, 1.36]; // legs: x, y at rest
export const SHOULDER = [-2.16, 4.6, -0.05],
  L1 = 1.42,
  L2 = 1.36,
  CRANK = [-1.5, 3.12, 0.3],
  ARM = 0.5,
  GRIP = -2.72; // crank: axle, radius, x of the middle of its handle
export const roof = (x, z) => 5.5 + 0.08 * x + 0.09 * z,
  DIMPLE = [0.05, roof(0.05, -0.3) + 0.62 + BALL, -0.3]; // where a ball can lie on his head
export const GEARS = [15, 8],
  KIDS = 3,
  side = [-1, 1];
const wide = (y) => 1.15 + ((y - 2.2) / 3.1) * 0.66,
  FRONT = 1.35,
  BACK = -1.2,
  brim = (y) => 1.6 + ((y - 2.3) / 3.1) * 0.12; // brim: half the width of the frame round his face
// Two smooth blue pieces that catch the lamp, lid and clamp, have a joint of their own that never moves. It only gives them another place in the noise of the paint
// (found by search: no dull patch, no dust), else the highlight on them looks cloudy.
const LAY = { cap: ['gate', [-4.3, 14.9, 13.95]], cuff: ['tube', [22.3, 21.95, -12.55]] },
  FLAT = new T.Matrix4().makeRotationX(-PI / 2),
  laid = (n) => new T.Matrix4().makeTranslation(...LAY[n][1]).multiply(FLAT.clone().invert());

// ---- the way of the balls round his head: middle of a ball, evenly sampled
export const WAY = (() => {
  const P = [],
    over = (x, z) => [x, roof(x, z) + 0.05 + 0.13 + BALL, z],
    bend = (cx, cz, r, a0, a1, y0, y1) => {
      for (let i = 1; i <= 5; i++) {
        const a = a0 + ((a1 - a0) * i) / 5;
        P.push([cx + r * cos(a), y0 + ((y1 - y0) * i) / 5, cz + r * sin(a)]);
      }
    };
  const X = -1.42,
    Z = 1.02,
    B = -1.72,
    r = 0.55;
  P.push(over(1.72, Z));
  P.push(over(0.6, Z));
  P.push(over(X + r, Z));
  bend(X + r, Z - r, r, PI / 2, PI, over(X + r, Z)[1], over(X, Z - r)[1]);
  P.push(over(X, B + r + 0.35));
  const yb = over(X, B + r + 0.35)[1];
  P.push([X, yb - 0.04, B + r]);
  bend(X + r, B + r, r, PI, 1.5 * PI, yb - 0.04, yb - 0.3);
  const e = P.at(-1);
  P.push([0.6, (e[1] + 4.42) / 2 + 0.12, B]);
  P.push([2.02, 4.36, B]);
  const Q = P.map((p) => V(...p)),
    L = [0];
  for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Q[i].distanceTo(Q[i - 1]));
  return { P: Q, L, long: L.at(-1) };
})();
export function onWay(d, out) {
  const { P, L, long } = WAY;
  d = max(0, min(long, d));
  let i = 1;
  while (i < L.length - 1 && L[i] < d) i++;
  return out.lerpVectors(P[i - 1], P[i], (d - L[i - 1]) / (L[i] - L[i - 1]));
}

// Two triangles that look along n, whatever the order of the corners round the quad.
function quad(b, p, n, e, o = {}) {
  const v = p.map((q, i) => b.put(q, Array.isArray(n) ? n[i] : n, o, e[i] ?? 0)),
    a = V().subVectors(p[1], p[0]),
    c = V().subVectors(p[2], p[0]),
    m = Array.isArray(n) ? n[0] : n;
  if (a.cross(c).dot(m) > 0) {
    b.tri(v[0], v[1], v[2]);
    b.tri(v[0], v[2], v[3]);
  } else {
    b.tri(v[0], v[2], v[1]);
    b.tri(v[0], v[3], v[2]);
  }
}
// A profile [across, up, worn] (closed, counterclockwise) pulled along the way.
function gutter(b, line) {
  const P = WAY.P,
    S = P.map((p, i) => {
      const d = (u, v) => V(v.x - u.x, 0, v.z - u.z).normalize(),
        a = i ? d(P[i - 1], p) : d(p, P[1]),
        c = i < P.length - 1 ? d(p, P[i + 1]) : a,
        n = V(-(a.z + c.z), 0, a.x + c.x),
        k = n.length();
      return n.multiplyScalar(2 / (k * k));
    }),
    at3 = (i, [a, u]) => V(P[i].x + S[i].x * a, P[i].y + u, P[i].z + S[i].z * a);
  for (let j = 0; j < line.length; j++) {
    const p = line[j],
      q = line[(j + 1) % line.length],
      l = hypot(q[0] - p[0], q[1] - p[1]),
      na = (q[1] - p[1]) / l,
      nu = (p[0] - q[0]) / l;
    for (let i = 1; i < P.length; i++) {
      const n = (k) =>
        S[k]
          .clone()
          .normalize()
          .multiplyScalar(na)
          .add(V(0, nu, 0))
          .normalize();
      quad(
        b,
        [at3(i - 1, p), at3(i - 1, q), at3(i, q), at3(i, p)],
        [n(i - 1), n(i - 1), n(i), n(i)],
        [p[2], q[2], q[2], p[2]],
      );
    }
  }
  for (const i of [0, P.length - 1]) {
    const d = V()
        .subVectors(P[i ? i : 1], P[i ? i - 1 : 0])
        .multiplyScalar(i ? 1 : -1)
        .normalize(),
      tri = T.ShapeUtils.triangulateShape(
        line.map(([a, u]) => new T.Vector2(a, u)),
        [],
      );
    for (const t of tri) {
      const p = t.map((k) => at3(i, line[k]));
      quad(b, [p[0], p[1], p[2], p[2]], d, [0.6, 0.6, 0.6, 0.6]);
    }
  }
}

export function makeModel() {
  const turn = new T.Euler()
    .setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(REST, 0, -LEAN, 'ZXY')))
    .toArray()
    .slice(0, 3);
  const W = { all: [0, 0, 0], body: BODY, crown: BODY, crank: CRANK, latch: [1.98, 5.02, 0] },
    nodes = [],
    parts = [],
    b = new Board();
  const node = (name, parent, o = {}) => {
    const w = W[name] ?? [0, 0, 0],
      p = o.free ? [0, 0, 0] : (W[parent] ?? [0, 0, 0]);
    nodes.push({ name, parent, at: o.at ?? w.map((v, i) => v - p[i]), turn: o.turn, shade: o.shade ?? name });
  };
  const local = (name, p) =>
    LAY[name]
      ? V(...p)
          .applyMatrix4(laid(name))
          .toArray()
      : W[name]
        ? p.map((v, i) => v - W[name][i])
        : p;
  const add = (name, kind, label, o = {}) => {
    const p = b.take(name, kind, label, o.axis ? { ...o, axis: [local(name, o.axis[0]), o.axis[1]] } : o);
    if (LAY[name]) p.geometry.applyMatrix4(laid(name));
    else if (W[name]) p.geometry.translate(...W[name].map((v) => -v));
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
  node('crown', 'body', { shade: 'body' });
  node('crank', 'body', { shade: 'body' });
  node('tube', 'body', { at: PIV.map((v, i) => v - BODY[i]), turn });
  node('screw', 'tube');
  node('pinion', 'tube');
  node('gate', 'tube', { at: [1.36, TOP + 0.06, 0], turn: [0, -PI / 2, 0] });
  node('latch', 'body', { shade: 'body' });

  // ---- the body: a hopper, wide above, narrow below, cut corners; the roof falls to the right and to the back
  const ring = (y, c = 0.42, g = 0) => {
    const w = wide(y) - g;
    return [
      [-w + c, FRONT - g],
      [w - c, FRONT - g],
      [w, FRONT - c - g],
      [w, BACK + c + g],
      [w - c, BACK + g],
      [-w + c, BACK + g],
      [-w, BACK + c + g],
      [-w, FRONT - c - g],
    ].map(([x, z]) => [x, z]);
  };
  b.block(
    [...ring(2.42, 0.24).map(([x, z]) => [x, 2.42, z]), ...ring(5.4).map(([x, z]) => [x, roof(x, z) - 0.02, z])],
    { bevel: 0.055, band: 0.11 },
  );
  add('body', 'red', 'hopper');
  // His brow, cheeks and chin: one cast frame, as big as his face, that grows out of the hopper.
  {
    const oct = (g, z, q) =>
      [
        [-1, 0],
        [1, 0],
      ].flatMap(([m]) =>
        [
          [brim(5.4) - g, 5.2],
          [brim(5.4) - g - 0.22, 5.48],
          [brim(2.3) - g, 2.52],
          [brim(2.3) - g - 0.24, 2.3],
        ].map(([x, y]) => [m * x, y > 5.3 ? min(5.62, roof(m * x, z)) - 0.03 - q : y + (y < 2.4 ? q * 0.6 : 0), z]),
      );
    b.block([...oct(0, FRONT + 0.02, 0), ...oct(0, 1.02, 0), ...oct(0.3, 0.62, 0.02)], { bevel: 0.055, band: 0.11 });
    add('body', 'red', 'frame');
  }
  b.block(
    [...ring(2.42, 0.24, 0.1).map(([x, z]) => [x, 2.46, z]), ...ring(2.2, 0.3, 0.32).map(([x, z]) => [x, 2.08, z])],
    { bevel: 0.045 },
  );
  add('body', 'black', 'belly pan');
  // The knob on his cap: a steel cup, just the size of a ball.
  {
    const [x, , z] = DIMPLE,
      y = roof(x, z),
      M = at(x, y, z);
    b.turned(
      [
        [0.62, -0.06],
        [0.62, 0.05, 1],
        [0.56, 0.1, 1],
        [0.36, 0.13],
        [0.24, 0.24],
        [0.22, 0.42],
        [0.31, 0.56, 0.5],
        [0.36, 0.63, 1],
        [0.36, 0.72, 1],
        [0.32, 0.74, 1],
        [0.26, 0.7, 0.4],
        [0.12, 0.62],
        [0, 0.61],
      ],
      20,
      { at: M },
    );
    add('body', 'steel', 'ball rest', {
      axis: [
        [x, 5.5, z],
        [0, 1, 0],
      ],
    });
  }
  // Back: a bolted service plate, set into a frame, and two cast brackets with feet that carry the gutter.
  {
    const oct = (x, y, c, g = 0) =>
        [
          [-x + c, -y],
          [x - c, -y],
          [x, -y + c],
          [x, y - c],
          [x - c, y],
          [-x + c, y],
          [-x, y - c],
          [-x, -y + c],
        ].map(([p, q]) => [p + 0.15, q + 3.16]),
      M = at(0, 0, BACK + 0.01, 0, PI, 0);
    b.plate(oct(0.8, 0.66, 0.2), 0, 0.15, { at: M, bevel: 0.035, band: 0.05 }, [oct(0.54, 0.4, 0.12)]);
    b.plate(oct(0.57, 0.43, 0.12), 0, 0.05, { at: M, bevel: 0 });
    b.plate(oct(0.36, 0.22, 0.08), 0.03, 0.1, { at: M, bevel: 0.025 });
    add('body', 'red', 'service plate');
  }
  for (const x of [-0.81, 0.51])
    for (const y of [2.66, 3.66]) fix(bolt, 'body', [x, y, BACK - 0.14], { out: [0, 0, -1], r: 0.085, gap: false });
  for (const [x, h] of [
    [-0.55, 0.78],
    [1.1, 0.72],
  ]) {
    const p = onWay(WAY.long - (2.02 - x) * 1.1, V()),
      y = p.y - BALL - 0.12,
      w = 0.15;
    b.plate(
      [
        [-0.34, y - h - 0.1],
        [0.34, y - h - 0.1],
        [0.4, y - h],
        [0.4, y + 0.06],
        [-0.4, y + 0.06],
        [-0.4, y - h],
      ],
      0,
      0.12,
      { at: at(x, 0, BACK + 0.01, 0, PI, 0), bevel: 0.03 },
    );
    b.block(
      [
        [y - h + 0.06, BACK],
        [y - h + 0.06, BACK - 0.2],
        [y - 0.16, -2.14],
        [y + 0.02, -2.14],
        [y + 0.02, BACK],
      ].flatMap(([q, z]) => [
        [x - w, q, z],
        [x + w, q, z],
      ]),
      { bevel: 0.035 },
    );
    for (const m of [-1, 1])
      fix(bolt, 'body', [x + m * 0.27, y - h + 0.1, BACK - 0.11], { out: [0, 0, -1], r: 0.075, gap: false });
  }
  add('body', 'red', 'gutter brackets');
  // Hips: two blue blocks, screwed to the belly pan from the front.
  for (const s of side) {
    b.block(
      [
        [0.44, 0.62, 2.32],
        [0.5, 0.56, 2.16],
        [0.4, 0.42, 1.9],
      ].flatMap(([w, d, y]) =>
        [
          [-w, -d],
          [w, -d],
          [w, d],
          [-w, d],
        ].map(([x, z]) => [s * 0.64 + x, y, z]),
      ),
      { bevel: 0.045 },
    );
    fix(bolt, 'body', [s * 0.64, 2.12, 0.55], { out: [0, 0, 1], r: 0.1, gap: false });
  }
  add('body', 'blue', 'hip block');

  // ---- the face
  const FY = 3.92,
    H = 1.45,
    c = 0.31,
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
      ].map(([x, y]) => [x, y + FY]);
  b.plate(plate(H * 1.045), FRONT - 0.03, FRONT + 0.1, { bevel: 0.035 });
  add('body', 'black', 'mount');
  b.plate(plate(H), FRONT + 0.06, FRONT + 0.26, { bevel: 0.06, band: 0.09 });
  add('body', 'yellow', 'face plate');
  [
    [-1.14, 1.14],
    [1.14, 1.14],
    [-1.14, -1.12],
    [1.14, -1.12],
  ].forEach(([x, y], i) => fix(screw, 'body', [x, FY + y, FRONT + 0.26], { r: 0.11, spin: 0.4 + i * 1.3, n: 12 }));
  const face = makeFace('saw', { node: 'body', size: 2.76, y: FY - BODY[1] + 0.02, z: FRONT + 0.26 });
  parts.push(...face.parts);

  // ---- the gutter over his brow
  gutter(b, [
    [-0.46, -0.54, 0.5],
    [0.46, -0.54, 0.5],
    [0.56, -0.43, 0.6],
    [0.56, -0.02, 0.82],
    [0.52, 0.03, 1],
    [0.45, 0.03, 0.9],
    [0.43, -0.02],
    [0.42, -0.26],
    [0.26, -0.43],
    [-0.26, -0.43],
    [-0.42, -0.26],
    [-0.43, -0.02],
    [-0.45, 0.03, 0.9],
    [-0.52, 0.03, 1],
    [-0.56, -0.02, 0.82],
    [-0.56, -0.43, 0.6],
  ]);
  add('crown', 'red', 'gutter');
  // Two steel rails on which the balls run; the paint would not last a day.
  for (const m of [-1, 1])
    gutter(
      b,
      [
        [-0.06, 0.0, 0.3],
        [0.06, 0.0, 0.3],
        [0.05, 0.11, 0.5],
        [-0.05, 0.11, 0.5],
      ].map(([a, u, e]) => [m * 0.21 + a, u - 0.45, e]),
    );
  add('crown', 'steel', 'rails');

  // ---- trunnion: red boss on the body, steel axle, brass latch pin from above
  {
    const M = at(wide(PIV[1]) - 0.12, PIV[1], 0, 0, 0, -PI / 2),
      y = PIV[1];
    b.plate(circle(0.74, 8, 0, 0, PI / 8), 0, 0.2, { at: at(wide(y) - 0.1, y, 0, 0, PI / 2, 0), bevel: 0.05 });
    add('body', 'red', 'trunnion boss');
    b.turned(
      [
        [0.5, 0.18],
        [0.5, 0.27, 1],
        [0.46, 0.3, 1],
        [0.3, 0.3, 1],
        [0.3, 0.55, 1],
        [0, 0.56],
      ],
      20,
      { at: M },
    );
    add('body', 'steel', 'trunnion', {
      axis: [
        [0, y, 0],
        [1, 0, 0],
      ],
    });
    b.box(1.86, y + 0.62, 0, 0.44, 0.24, 0.5, { bevel: 0.04 });
    add('body', 'blue', 'latch block');
    b.turned(
      [
        [0.1, -0.5],
        [0.1, 0.08],
        [0.19, 0.1, 1],
        [0.21, 0.13, 1],
        [0.21, 0.22, 1],
        [0.15, 0.27, 1],
        [0.08, 0.28],
        [0.08, 0.34],
        [0.15, 0.37, 1],
        [0.15, 0.47, 1],
        [0, 0.5],
      ],
      16,
      { at: at(1.9, y + 0.68, 0) },
    );
    add('latch', 'brass', 'latch pin', {
      axis: [
        [1.9, 0, 0],
        [0, 1, 0],
      ],
    });
  }

  // ---- crank on his right side
  {
    const [x, y, z] = CRANK,
      M = at(x, y, z, 0, 0, PI / 2);
    b.plate(circle(0.42, 8, 0, 0, PI / 8), 0, 0.26, { at: at(-wide(y) + 0.06, y, z, 0, -PI / 2, 0), bevel: 0.045 });
    add('body', 'red', 'crank boss');
    b.turned(
      [
        [0.2, -0.1],
        [0.2, 0.14],
        [0.26, 0.16, 1],
        [0.26, 0.38, 1],
        [0.2, 0.43, 1],
        [0, 0.44],
      ],
      16,
      { at: M },
    );
    add('crank', 'brass', 'crank hub', { axis: [CRANK, [1, 0, 0]] });
    b.plate(
      [
        [-0.17, -0.2],
        [0.17, -0.2],
        [0.2, 0],
        [0.16, ARM],
        [0.1, ARM + 0.17],
        [-0.1, ARM + 0.17],
        [-0.16, ARM],
        [-0.2, 0],
      ],
      0.17,
      0.33,
      { at: at(x, y, z, 0, -PI / 2, 0), bevel: 0.03 },
    );
    b.turned(
      [
        [0.1, 0.3],
        [0.1, 1.76, 1],
        [0, 1.78],
      ],
      12,
      { at: at(x, y + ARM, z, 0, 0, PI / 2) },
    );
    add('crank', 'steel', 'crank arm', {
      axis: [
        [0, y + ARM, z],
        [1, 0, 0],
      ],
    });
    b.turned(
      [
        [0.13, 0.56, 1],
        [0.18, 0.6, 1],
        [0.16, 0.9],
        [0.18, 1.16],
        [0.16, 1.42],
        [0.18, 1.7, 1],
        [0.12, 1.76, 1],
      ],
      12,
      { at: at(x, y + ARM, z, 0, 0, PI / 2) },
    );
    add('crank', 'blue', 'crank grip');
  }

  // ---- the tube, in its own space
  const upY = {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    },
    oct = (r, y0, y1, o) =>
      b.plate(circle(r, 8, 0, 0, PI / 8), y0, y1, { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.05, ...o }),
    bore = (r) => [circle(r, 24)],
    flat = at(0, 0, 0, -PI / 2, 0, 0);
  // Rings, not lids: the wear of rim and bore must not overlap, or the plate closes over the hole.
  b.plate(circle(1.25, 8, 0, 0, PI / 8), -1.6, -0.86, { at: flat, bevel: 0.04, band: 0.02 }, bore(0.99));
  b.plate(circle(1.08, 8, 0, 0, PI / 8), -1.62, -1.48, { at: flat, bevel: 0.03 }, bore(0.24));
  b.plate(circle(1.25, 8, 0, 0, PI / 8), -0.2, 0.2, { at: flat, bevel: 0.03, band: 0.02 }, bore(1.02));
  b.block(
    [
      [-1.24, 0.4],
      [-0.98, 0.4],
      [-0.98, -0.4],
      [-1.24, -0.4],
    ].flatMap(([x, y]) => [
      [x, y, -0.42],
      [x, y, 0.42],
    ]),
    { bevel: 0.05 },
  );
  add('cuff', 'blue', 'foot and clamp');
  b.turned(
    [
      [0.985, -1.46],
      [0.985, -0.9],
    ].reverse(),
    20,
  );
  add('tube', 'dark', 'foot bore');
  // Muzzle: an open red collar round the end of the glass, a steel mouth with a wall you can see.
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      h = Math.tan(PI / 8),
      M = at(0, 0, 0, 0, a, 0);
    b.block(
      [
        [2.6, 1.0],
        [2.6, 1.14],
        [3.4, 1.14],
        [3.4, 1.0],
      ].flatMap(([y, z]) => [
        [-h * z, y, z],
        [h * z, y, z],
      ]),
      { at: M, bevel: 0.03, wear: 0.95 },
    );
  }
  add('tube', 'red', 'collar');
  b.turned(
    [
      [1.0, 3.36],
      [1.12, 3.36],
      [1.12, 3.44, 0.4],
      [1.24, 3.5, 0.6],
      [1.27, 3.56, 0.6],
      [1.27, TOP - 0.05, 0.8],
      [1.22, TOP, 0.8],
      [1.02, TOP, 0.8],
      [0.98, TOP - 0.05, 0.5],
      [0.98, 2.62],
      [1.02, 2.6],
    ],
    28,
  );
  add('tube', 'steel', 'muzzle', upY);
  // Spout to his head, inlet behind.
  {
    const trough = (M) => {
      b.block(
        [
          [-0.5, -0.52],
          [0.5, -0.52],
          [-0.5, -0.4],
          [0.5, -0.4],
        ].flatMap(([x, y]) => [
          [x, y, -0.06],
          [x, y, 0.42],
        ]),
        { at: M, bevel: 0.025 },
      );
      for (const s of [-1, 1])
        b.block(
          [
            [0.42, -0.5],
            [0.53, -0.5],
            [0.42, 0.3],
            [0.53, 0.3],
          ].flatMap(([x, y]) => [
            [s * x, y, -0.06],
            [s * x, y > 0 ? 0.02 : y, 0.42],
          ]),
          { at: M, bevel: 0.025 },
        );
    };
    trough(
      at(-1.1, 2.98, 0, 0.32, 0, 0)
        .premultiply(at(0, 0, 0))
        .multiply(at(0, 0, 0, 0, -PI / 2, 0)),
    );
  }
  b.plate(
    [
      [-0.56, -0.5],
      [0.56, -0.5],
      [0.56, 0.4],
      [0.4, 0.56],
      [-0.4, 0.56],
      [-0.56, 0.4],
    ],
    1.02,
    1.5,
    { at: at(0, -1.0, 0, 0, PI, 0), bevel: 0.03, band: 0.02 },
    [circle(0.43, 14)],
  );
  add('tube', 'red', 'spout and inlet');
  b.turned(
    [
      [0.43, 1.03],
      [0, 1.03],
    ],
    14,
    { at: at(0, -1.0, 0, -PI / 2, 0, 0) },
  );
  b.turned(
    [
      [0.36, 1.155],
      [0, 1.155],
    ],
    14,
    { at: at(0, 3.0, 0, 0, 0, PI / 2) },
  );
  add('tube', 'dark', 'holes');
  // One rod behind and the shaft hold foot and collar together: the window in front stays free.
  for (const a of [2.3, -2.36]) {
    const x = sin(a) * 1.1,
      z = cos(a) * 1.1;
    b.turned(
      [
        [0.1, a > 0 ? -0.9 : 0.2],
        [0.1, 2.66],
      ],
      10,
      { at: at(x, 0, z) },
    );
  }
  add('tube', 'chrome', 'tie rods', upY);
  // Gear case on the clamp and the shaft that brings the turning of the crank down to the foot.
  const PX = [-0.83, -0.83];
  b.block(
    [
      [-0.3, -0.34],
      [0.3, -0.34],
      [0.3, 0.34],
      [-0.3, 0.34],
    ].flatMap(([x, y]) => [
      [PX[0] + x, y, PX[1] - 0.3],
      [PX[0] + x, y, PX[1] + 0.3],
    ]),
    { bevel: 0.05 },
  );
  add('tube', 'blue', 'gear case');
  for (const y of [-1.24]) b.box(PX[0] * 0.98, y, PX[1] * 0.98, 0.46, 0.36, 0.46, { at: at(0, 0, 0), bevel: 0.04 });
  add('tube', 'blue', 'shaft bearing');
  parts.push(...bolt('tube', { at: [PX[0], 0.33, PX[1]], out: [0, 1, 0], r: 0.13, gap: false }));
  b.turned(
    [
      [0.11, -2.2],
      [0.11, -0.3],
    ],
    12,
    { at: at(PX[0], 0, PX[1]) },
  );
  add('pinion', 'steel', 'shaft', {
    axis: [
      [PX[0], 0, PX[1]],
      [0, 1, 0],
    ],
  });
  b.plate(cog(GEARS[1], 0.33, 0.47, 0.6, 0.34), -2.5, -1.74, { at: at(PX[0], 0, PX[1], -PI / 2, 0, 0), bevel: 0.025 });
  b.turned(
    [
      [0, -2.56],
      [0.2, -2.56, 1],
      [0.22, -2.5, 1],
    ],
    12,
    { at: at(PX[0], 0, PX[1]) },
  );
  add('pinion', 'brass', 'pinion', {
    axis: [
      [PX[0], 0, PX[1]],
      [0, 1, 0],
    ],
  });
  for (const p of parts) if (p.node === 'pinion') p.geometry.translate(-PX[0], 0, -PX[1]);
  nodes.find((n) => n.name === 'pinion').at = [PX[0], 0, PX[1]];
  own(
    'tube',
    glass(
      new T.LatheGeometry(
        [
          [1.01, -0.92],
          [1.01, 2.64],
        ].map((p) => new T.Vector2(...p)),
        32,
      ),
      { tint: '#d8f0ff', strength: 0.13 },
    ),
    'glass',
  );

  // ---- the screw: one red flight on a steel shaft; gear under the foot
  {
    const y0 = S0 - 0.485,
      turns = 3.15,
      n = Math.round(turns * 18),
      r0 = 0.13,
      r1 = 0.94,
      h = 0.055,
      P = (i, r, u) => {
        const a = (i / 18) * 2 * PI;
        return V(sin(a) * r, y0 + (PITCH * i) / 18 + u, cos(a) * r);
      },
      up = (i, r) => {
        const a = (i / 18) * 2 * PI,
          k = PITCH / (2 * PI * r);
        return V(-cos(a) * k, 1, sin(a) * k).normalize();
      };
    for (let i = 0; i < n; i++) {
      const j = i + 1,
        m = 0.82;
      for (const s of [1, -1])
        for (const [a, c2, e] of [
          [r0, m, 0],
          [m, r1 - 0.03, 1],
        ])
          quad(
            b,
            [P(i, a, s * h), P(i, c2, s * h), P(j, c2, s * h), P(j, a, s * h)],
            [up(i, a), up(i, c2), up(j, c2), up(j, a)].map((v) => v.multiplyScalar(s)),
            [0, e, e, 0],
          );
      const o = (k) => {
        const a = (k / 18) * 2 * PI;
        return V(sin(a), 0, cos(a));
      };
      quad(
        b,
        [P(i, r1 - 0.03, h), P(j, r1 - 0.03, h), P(j, r1 - 0.03, -h), P(i, r1 - 0.03, -h)],
        [o(i), o(j), o(j), o(i)],
        [1, 1, 1, 1],
      );
    }
    for (const i of [0, n]) {
      const a = (i / 18) * 2 * PI,
        d = V(cos(a), 0, -sin(a)).multiplyScalar(i ? 1 : -1);
      quad(b, [P(i, r0, h), P(i, r1 - 0.03, h), P(i, r1 - 0.03, -h), P(i, r0, -h)], d, [1, 1, 1, 1]);
    }
    add('screw', 'red', 'flight');
    b.turned(
      [
        [0.155, -2.4],
        [0.155, 3.02, 0.6],
        [0.11, 3.08, 0.6],
        [0, 3.1],
      ],
      14,
    );
    add('screw', 'steel', 'screw shaft', upY);
    b.plate(cog(GEARS[0], 0.62, 0.76, 0.6, 0.34), -2.2, -1.92, { at: flat, bevel: 0.025 });
    b.turned(
      [
        [0, -2.5],
        [0.24, -2.5, 1],
        [0.28, -2.46, 1],
        [0.28, -2.2],
      ],
      16,
    );
    add('screw', 'brass', 'gear', upY);
  }
  // A spring between foot and gear: the screw stretches it when it backs out.
  const coil = new Coil({ r: 0.4, wire: 0.05, turns: 3, h: 0.32, fine: 9, material: steelSkin() });
  own('tube', coil.mesh, 'spring');

  // ---- the lid on the muzzle; hinge on the outer side: it opens like a porthole and is never in the way
  {
    const o = { at: at(0, 0, 1.36, -PI / 2, 0, 0) };
    {
      const rim = circle(1.2, 8, 0, 0, PI / 8);
      b.block(
        [
          [1, 0],
          [1, 0.13],
          [0.52, 0.27],
        ].flatMap(([k, y]) => rim.map(([x, z]) => [x * k, y, 1.36 - z * k])),
        { bevel: 0.045, band: 0.05 },
      );
    }
    for (const s of [-1, 1]) b.box(s * 0.16, 0.08, 0.2, 0.16, 0.16, 0.5, { bevel: 0.03 });
    add('cap', 'blue', 'lid');
    b.plate(circle(0.56, 8, 0, 0, PI / 8), 0.2, 0.35, { ...o, bevel: 0.03 });
    b.turned(
      [
        [0.14, -0.62],
        [0.14, 0.62],
      ],
      12,
      { at: at(0, 0.02, 0, 0, 0, PI / 2) },
    );
    add('cap', 'red', 'lid plate');
    for (const s of [-1, 1])
      b.box(s * 0.44, -0.16, 0.02, 0.22, 0.42, 0.3, { at: at(1.36, TOP + 0.06, 0, 0, -PI / 2, 0), bevel: 0.035 });
    add('tube', 'steel', 'lid hinge');
  }

  // ---- treads: three-cornered, one wheel up, two on the floor
  const WH = [
      [1.12, 0.6, 0.44],
      [-1.12, 0.6, 0.44],
      [0, 1.4, 0.34],
    ],
    belts = {};
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const G = 'tread' + n,
      X = (x) => s * (TREAD + x);
    W[G] = [s * TREAD, 0, 0];
    node(G, 'all');
    const tri = (d) => [
      [1.12 + d, 0.42],
      [1.12 + d, 0.82],
      [0.3 + d * 0.6, 1.5 + d],
      [-0.3 - d * 0.6, 1.5 + d],
      [-1.12 - d, 0.82],
      [-1.12 - d, 0.42],
    ];
    b.plate(tri(0.12), -0.07, 0.07, { at: at(X(-0.56), 0, 0, 0, -PI / 2, 0), bevel: 0.035 });
    b.plate(
      [
        [-0.62, 0.5],
        [0.62, 0.5],
        [0.56, 0.84],
        [0.24, 1.22],
        [-0.24, 1.22],
        [-0.56, 0.84],
      ],
      -0.42,
      0.44,
      { at: at(X(0), 0, 0, 0, -PI / 2, 0), bevel: 0.05 },
    );
    add(G, 'blue', 'tread frame');
    b.turned(
      [
        [0.36, -0.42],
        [0.36, 0.42, 1],
        [0.32, 0.46, 1],
        [0.24, 0.46],
        [0.2, 0.4],
      ],
      14,
      { at: at(X(0), 1.4, 0, 0, 0, (-s * PI) / 2) },
    );
    for (const z of [-1.12, 1.12])
      b.turned(
        [
          [0.14, -0.6],
          [0.14, 0.3],
        ],
        10,
        { at: at(X(0), 0.6, z, 0, 0, (-s * PI) / 2) },
      );
    add(G, 'steel', 'axles');
    b.turned(
      [
        [0.2, 0.38],
        [0.26, 0.4, 1],
        [0.26, 0.5, 1],
        [0.18, 0.55, 1],
        [0, 0.56],
      ],
      14,
      { at: at(X(0), 1.4, 0, 0, 0, (-s * PI) / 2) },
    );
    b.turned(
      [
        [0, 0.5],
        [0.36, 0.52, 1],
        [0.4, 0.56, 1],
        [0.4, 0.68, 1],
        [0.34, 0.72],
      ]
        .map(([r, y, e]) => [r, y, e])
        .reverse()
        .map(([r, y, e]) => [r, -y, e]),
      14,
      { at: at(X(0), ANKLE[1], 0, 0, 0, (-s * PI) / 2) },
    );
    add(G, 'brass', 'tread caps', {
      axis: [
        [0, 1.4, 0],
        [1, 0, 0],
      ],
    });
    for (const z of [-0.36, 0.36]) fix(bolt, G, [X(0.44), 0.68, z], { out: [s, 0, 0], r: 0.1, gap: false });
    [1.12, -1.12].forEach((z, i) => {
      const w = `wheel${n}${i}`;
      W[w] = [X(0), 0.6, z];
      node(w, G, { shade: G });
      const M = at(X(0), 0.6, z, 0, 0, (-s * PI) / 2);
      b.turned(
        [
          [0.4, -0.42],
          [0.4, 0.44, 1],
          [0.37, 0.47, 1],
          [0.3, 0.47, 1],
          [0.27, 0.36],
          [0.18, 0.38],
          [0.17, 0.5, 1],
          [0.13, 0.53, 1],
          [0, 0.53],
        ],
        16,
        { at: M },
      );
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * 2 * PI;
        b.box(0, 0.4, 0.225, 0.11, 0.12, 0.16, { at: M.clone().multiply(at(0, 0, 0, 0, a, 0)), bevel: 0 });
      }
      add(w, 'red', 'wheel');
    });
    const t = new Tread({ wheels: WH, width: 0.92, link: 0.4, thick: 0.14 });
    belts[n] = t; // lugs outwards: he stands on them
    own(G, t.mesh, 'belt');
    // Leg: a thick blue shank stands on the bearing of the tread and slides in a blue sleeve that hangs in the hip. Stretched, it shows a hand of steel.
    const A = 'slide' + n,
      B = 'shank' + n;
    node(A, 'all', { at: [s * HIP[0], HIP[1], 0] });
    node(B, 'all', { at: [s * ANKLE[0], ANKLE[1], 0] });
    b.block(
      [
        [0.31, 0.2],
        [0.33, 0.04],
        [0.33, -0.36],
        [0.29, -0.44],
      ].flatMap(([w, y]) => [
        [-w, y, -w],
        [w, y, -w],
        [w, y, w],
        [-w, y, w],
      ]),
      { bevel: 0.045 },
    );
    add(A, 'blue', 'sleeve');
    b.block(
      [
        [0.27, 0.0],
        [0.27, 0.64],
      ].flatMap(([w, y]) => [
        [-w, y, -w],
        [w, y, -w],
        [w, y, w],
        [-w, y, w],
      ]),
      { bevel: 0.04 },
    );
    b.turned(
      [
        [0, -0.36],
        [0.28, -0.36, 1],
        [0.34, -0.3, 1],
        [0.34, 0.3, 1],
        [0.28, 0.36, 1],
        [0, 0.36],
      ],
      12,
      { at: at(0, 0, 0, 0, 0, PI / 2) },
    );
    add(B, 'blue', 'shank');
    b.turned(
      [
        [0.2, 0.4],
        [0.2, 1.02, 0.5],
        [0, 1.04],
      ],
      16,
    );
    add(B, 'steel', 'piston', upY);
  }

  // ---- one arm, one big hand. Bones run along +y; the hinge of the elbow along x.
  b.plate(circle(0.5, 8, 0, 0, PI / 8), 0, 0.2, {
    at: at(-wide(SHOULDER[1]) + 0.08, SHOULDER[1], SHOULDER[2], 0, -PI / 2, 0),
    bevel: 0.05,
  });
  b.turned(
    [
      [0.36, 0.1],
      [0.36, 0.34, 0.8],
      [0.3, 0.4, 0.8],
      [0, 0.42],
    ],
    16,
    { at: at(-wide(SHOULDER[1]) + 0.08, SHOULDER[1], SHOULDER[2], 0, 0, PI / 2) },
  );
  add('body', 'red', 'shoulder boss');
  node('upper', 'all', { at: SHOULDER });
  node('fore', 'all', { at: [SHOULDER[0] - 0.9, SHOULDER[1] - 0.8, -0.5] });
  node('hand', 'all', { at: [-3, 2.4, 0.4] });
  const beam = (l) =>
    b.block(
      l.flatMap(([w, y, d = w]) => [
        [-w, y, -d],
        [w, y, -d],
        [w, y, d],
        [-w, y, d],
      ]),
      { bevel: 0.045, band: 0.07 },
    );
  // Two plain blocks, a cap over the shoulder, one pin through the elbow.
  beam([
    [0.3, 0.1, 0.3],
    [0.37, 0.3, 0.37],
    [0.36, L1 - 0.34, 0.35],
    [0.33, L1 - 0.2, 0.31],
  ]);
  b.turned(
    [
      [0.3, -0.38],
      [0.41, -0.32, 0.5],
      [0.43, 0, 0.3],
      [0.41, 0.32, 0.5],
      [0.3, 0.38],
    ],
    8,
    { at: at(0, L1, 0, 0, 0, PI / 2) },
  );
  b.turned(
    [
      [0.24, -0.34],
      [0.36, -0.3, 0.4],
      [0.46, -0.1, 0.3],
      [0.46, 0.18, 0.3],
      [0.38, 0.32, 0.4],
      [0.2, 0.38],
    ],
    8,
    { at: at(0, 0, 0, 0, 0, 0) },
  );
  add('upper', 'blue', 'upper arm');
  b.turned(
    [
      [0, -0.44],
      [0.17, -0.44, 1],
      [0.21, -0.4, 1],
      [0.21, 0.4, 1],
      [0.17, 0.44, 1],
      [0, 0.44],
    ],
    12,
    { at: at(0, L1, 0, 0, 0, PI / 2) },
  );
  add('upper', 'brass', 'elbow pin', {
    axis: [
      [0, L1, 0],
      [1, 0, 0],
    ],
  });
  beam([
    [0.27, 0.1, 0.27],
    [0.35, 0.44, 0.35],
    [0.38, L2 - 0.42, 0.37],
    [0.32, L2 - 0.24, 0.31],
  ]);
  add('fore', 'blue', 'forearm');
  b.turned(
    [
      [0.2, L2 - 0.3],
      [0.2, L2 - 0.02],
      [0.14, L2],
    ],
    14,
  );
  add('fore', 'blue', 'wrist');
  // Hand: fingers along +y, back of the hand +z.
  b.block(
    [
      [0.42, 0.0, 0.23],
      [0.66, 0.24, 0.28],
      [0.68, 0.82, 0.26],
    ].flatMap(([w, y, d]) => [
      [-w, y, -d],
      [w, y, -d],
      [w, y, d],
      [-w, y, d],
    ]),
    { bevel: 0.055, band: 0.09 },
  );
  add('hand', 'blue', 'palm');
  b.turned(
    [
      [0, -0.12],
      [0.16, -0.08],
      [0.22, 0.02],
      [0.18, 0.12],
    ],
    12,
  );
  add('hand', 'steel', 'wrist ball', upY);
  b.box(0, 0.84, 0.0, 1.24, 0.14, 0.26, { bevel: 0.03 });
  add('hand', 'steel', 'knuckle bar');
  for (let i = 0; i < 3; i++) {
    const F = 'f' + i;
    node(F, 'hand', { at: [(i - 1) * 0.45, 0.92, 0], shade: F });
    b.block(
      [
        [0.205, -0.02, 0.2],
        [0.215, 0.56, 0.21],
        [0.18, 0.94, 0.17],
      ].flatMap(([w, y, d]) => [
        [-w, y, -d],
        [w, y, -d],
        [w, y, d],
        [-w, y, d],
      ]),
      { bevel: 0.05 },
    );
    add(F, 'blue', 'finger');
  }
  node('thumb', 'hand', { at: [-0.58, 0.32, -0.06], turn: [0, 0, 0.9] });
  b.block(
    [
      [0.19, -0.02, 0.2],
      [0.21, 0.44, 0.2],
      [0.17, 0.78, 0.16],
    ].flatMap(([w, y, d]) => [
      [-w, y, -d],
      [w, y, -d],
      [w, y, d],
      [-w, y, d],
    ]),
    { bevel: 0.05 },
  );
  add('thumb', 'blue', 'thumb');

  // ---- balls: bright steel with a turned groove, so that you see them roll. One is gold.
  node('balls', 'all');
  const bg = new T.SphereGeometry(BALL, 16, 10),
    balls = new T.InstancedMesh(bg, ballSkin(), N),
    col = new T.Color();
  for (let i = 0; i < N; i++) balls.setColorAt(i, col.set(i === GOLD ? '#ff9d14' : '#d3d7dc'));
  balls.castShadow = balls.receiveShadow = true;
  balls.frustumCulled = false;
  own('balls', balls, 'balls');

  // Blocks without a bevel still carry its empty triangles: leave those out.
  const lean = (g) => {
    const p = g.attributes.position,
      at = (i) => (g.index ? g.index.getX(i) : i),
      keep = [],
      A = new T.Vector3(),
      B = new T.Vector3(),
      C = new T.Vector3();
    for (let i = 0; i < (g.index?.count ?? p.count); i += 3) {
      const [x, y, z] = [at(i), at(i + 1), at(i + 2)];
      A.fromBufferAttribute(p, x);
      B.fromBufferAttribute(p, y).sub(A);
      C.fromBufferAttribute(p, z).sub(A);
      if (B.cross(C).length() > 1e-7) keep.push(x, y, z);
    }
    g.setIndex(keep);
    return g;
  };
  // ---- the little ones who slide down him later. Soles at 0.
  node('kids', 'all');
  const kid = [],
    paint = (hex) => {
      const g = b.take('kids', 'red').geometry,
        k = new T.Color(hex),
        e = g.attributes.edge,
        C = new Float32Array(e.count * 3);
      for (let i = 0; i < e.count; i++)
        for (let j = 0; j < 3; j++) C[i * 3 + j] = min(1, k.toArray()[j] * (1 + 0.35 * e.getX(i)) + 0.05 * e.getX(i));
      g.setAttribute('color', new T.BufferAttribute(C, 3));
      kid.push(g);
    };
  const sq = (w, y, d = w) => [
    [-w, y, -d],
    [w, y, -d],
    [w, y, d],
    [-w, y, d],
  ];
  b.block([...sq(0.2, 0.12), ...sq(0.3, 0.26), ...sq(0.27, 0.62), ...sq(0.16, 0.74)], { bevel: 0.035 });
  paint('#c01b10');
  for (const s of [-1, 1]) {
    b.box(s * 0.15, 0.07, 0.05, 0.2, 0.14, 0.3, { bevel: 0 });
    b.box(s * 0.34, 0.42, 0.04, 0.1, 0.26, 0.14, { bevel: 0 });
  }
  paint('#1b46b8');
  b.plate(
    [
      [-0.2, 0.24],
      [0.2, 0.24],
      [0.22, 0.28],
      [0.22, 0.56],
      [0.17, 0.61],
      [-0.17, 0.61],
      [-0.22, 0.56],
      [-0.22, 0.28],
    ],
    0.27,
    0.32,
    { bevel: 0 },
  );
  paint('#f2ae12');
  for (const s of [-1, 1]) b.box(s * 0.095, 0.47, 0.322, 0.07, 0.09, 0.012, { bevel: 0 });
  b.block(
    [
      [-0.12, 0.36],
      [0.12, 0.36],
      [0.07, 0.29],
      [-0.07, 0.29],
    ].flatMap(([x, y]) => [
      [x, y, 0.316],
      [x, y, 0.328],
    ]),
    { bevel: 0 },
  );
  paint('#0b0a0c');
  const kg = lean(merge(kid)),
    kids = new T.InstancedMesh(
      kg,
      new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.25 }),
      KIDS,
    );
  kids.castShadow = kids.receiveShadow = true;
  kids.frustumCulled = false;
  kids.visible = false;
  own('kids', kids, 'little ones');

  for (const n in LAY)
    node(n, LAY[n][0], {
      at: V(...LAY[n][1])
        .applyMatrix4(FLAT)
        .negate()
        .toArray(),
      turn: [-PI / 2, 0, 0],
      shade: LAY[n][0],
    }); // last: the paint of a joint depends on its number
  const cracks = crackLight();
  own('body', cracks, 'cracks');
  cracks.geometry.translate(...BODY.map((v) => -v));
  // The marks find the corners by their edges; after that every painted edge is told how much of its paint it keeps: RUB where he works, `keep` elsewhere.
  // Where he really hits something (his own knocks) the edge is bare in any case.
  const scars = marks(nodes, parts, { local }),
    keep = { red: 0.6, blue: 0.54, yellow: 0.5, black: 0.6 },
    hits = scars.filter((m) => m.kind === 6),
    q = V();
  for (const p of parts)
    if (p.geometry && keep[p.kind]) {
      const E = p.geometry.attributes.edge?.array,
        A = p.geometry.attributes.position,
        n = nodes.findIndex((x) => x.name === p.node) + 100,
        l = hits.filter((m) => m.node === n);
      if (E)
        for (let i = 0; i < E.length; i++) {
          q.fromBufferAttribute(A, i);
          const near = l.some((m) =>
            [m.a, m.b, m.m].some((c) => hypot(c[0] - q.x, c[1] - q.y, c[2] - q.z) < 0.1 + m.w),
          );
          const r = rub(p, A, i) ?? keep[p.kind];
          E[i] *= near ? max(0.95, r) : r;
        }
    }
  const back = laid('cuff').invert(),
    cuffs = (v) => (v.applyMatrix4(back).y > -0.5 ? 1 : 0); // the foot and the clamp of the tube, for the burst
  // The latch pin is gone: its strap points at the sky, half a pin still sits in the hole.
  broke.stump(
    { nodes, parts },
    {
      after: 'latch',
      parent: 'body',
      at: local('body', [2.0, 4.6, 0.75]),
      turn: broke.facing([-0.1, 0.8, 0.6], [0, -0.6, 0.8]),
    },
    (b, take) => {
      broke.strap(
        b,
        [
          [-0.1, 0.05],
          [0.6, 0.02],
          [0.95, 0.42],
        ],
        0.42,
        0.1,
        { tear: 0.12 },
      );
      take('steel', 'bent strap');
    },
  );
  return {
    nodes,
    parts,
    face,
    marks: scars,
    belts,
    coil,
    balls,
    cuffs,
    kids,
    cracks,
    mounts: [{ node: 'body', at: local('body', [2.6, PIV[1] - 0.85, 0.35]), r: 0.85, tool: 'latch', hits: 7 }],
    core: { node: 'body', at: local('body', [0, FY, FRONT + 0.26]), r: 1.5 },
    sockets: [{ fx: 'stars', node: 'body', live: 'dizzy', o: { at: local('body', [0, 7.3, 0]), r: 1.5, size: 0.36 } }],
  };
}
function merge(list) {
  const P = [],
    Nn = [],
    C = [],
    I = [];
  for (const g of list) {
    const o = P.length / 3;
    P.push(...g.attributes.position.array);
    Nn.push(...g.attributes.normal.array);
    C.push(...g.attributes.color.array);
    for (const i of g.index.array) I.push(i + o);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}
const ballSkin = () => {
  const m = new T.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.92, roughness: 0.16, envMapIntensity: 1.35 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vQ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vQ;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nfloat gv=smoothstep(.034,.024,abs(vQ.y))+smoothstep(.085,.07,length(vQ.xz));diffuseColor.rgb*=1.-.86*min(1.,gv);',
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+.4*min(1.,gv);');
  };
  return m;
};
// Light that breaks out of him just before he bursts.
function crackLight() {
  const P = [],
    C = [],
    strip = (l, place, w, tone) => {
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
        for (const k of [0, 1, 2, 0, 2, 3]) {
          P.push(...c[k]);
          C.push(tone, tone, tone);
        }
      }
    },
    run = (l, place) => {
      strip(l, place(0), 0.085, 0.02);
      strip(l, place(0.008), 0.042, 1);
    }; // light in a dark, torn slit: seen on yellow, too
  const front =
      (e) =>
      ([x, y]) => [x, y, FRONT + 0.27 + e],
    left =
      (e) =>
      ([z, y]) => [wide(y) + 0.012 + e, y, z],
    right =
      (e) =>
      ([z, y]) => [-wide(y) - 0.012 - e, y, z];
  run(
    [
      [-1.44, 4.75],
      [-1.2, 4.86],
      [-0.98, 4.72],
      [-0.5, 5.25],
    ],
    front,
  );
  run(
    [
      [1.44, 3.3],
      [1.1, 3.16],
      [0.95, 2.9],
      [0.45, 2.72],
    ],
    front,
  );
  for (const f of [left, right]) {
    run(
      [
        [0.55, 5.2],
        [0.3, 4.8],
        [0.5, 4.4],
        [0.12, 3.9],
        [0.25, 3.4],
      ],
      f,
    );
    run(
      [
        [0.12, 3.9],
        [-0.2, 4.0],
        [-0.5, 3.5],
        [-0.8, 3.6],
      ],
      f,
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, vertexColors: true, side: T.DoubleSide }));
  m.castShadow = false;
  m.visible = false;
  return m;
}
