// Two boots on sliding legs, a move as a list of stations, and what touches the floor.
import * as T from 'three';
import { Board as Plain, at } from '../../../bullies-v2/kit/solid.js';
import { screw } from '../../../bullies-v2/kit/hardware.js';
const { min, max, cos, sin, PI } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// A drawing board that knows how worn each part is: `worn[name]` scales the bare edges.
export class Board extends Plain {
  constructor(worn = {}) {
    super();
    this.worn = worn;
  }
  take(node, kind, name = kind, o) {
    const p = super.take(node, kind, name, o),
      e = p.geometry.attributes.edge,
      k = this.worn[name] ?? 0.86;
    for (let i = 0; i < e.count; i++) e.setX(i, e.getX(i) * k);
    return p;
  }
}
// The outline of a boot at height y: broad, with a blunt nose.
const foot = (w, back, mid, tip, y, nose = 0.82) => [
  [-w, y, back],
  [w, y, back],
  [w, y, mid],
  [w * nose, y, tip],
  [-w * nose, y, tip],
  [-w, y, mid],
];
// Both boots and their legs: a rod stands on a ball in each boot and slides up into the hips.
export function boots({ nodes, parts, board: b, hip, ankle, rod, size: k = 1 }) {
  for (const [s, n] of [
    [1, 'L'],
    [-1, 'R'],
  ]) {
    const B = 'boot' + n,
      L = 'leg' + n,
      add = (node, kind, name, o) => parts.push(b.take(node, kind, name, o)),
      f = (w, a, c, d, y, q) => foot(w * k, a * k, c * k, d * k, y, q);
    nodes.push(
      { name: B, parent: 'all', at: [s * hip[0], 0, 0], shade: B },
      { name: L, parent: 'all', at: [s * hip[0], ankle, 0], shade: B },
    );
    b.plate(
      f(0.6, -0.66, 0.86, 1.06, 0).map(([X, , z]) => [X, -z]),
      0,
      0.09,
      { at: at(0, 0, 0, -PI / 2, 0, 0), bevel: 0.02 },
    );
    add(B, 'black', 'sole');
    b.block(
      [
        ...f(0.62, -0.68, 0.9, 1.1, 0.08),
        ...f(0.615, -0.675, 0.88, 1.07, 0.38),
        ...f(0.5, -0.6, 0.4, 0.52, ankle - 0.17, 0.86),
      ],
      { bevel: 0.05, band: 0.08 },
    );
    b.block(
      [
        [1, ankle - 0.2],
        [0, ankle + 0.05],
      ].flatMap(([u, y]) =>
        [-1, 1].flatMap((d) => [
          [d * (0.4 + 0.045 * u) * k, y, (-0.48 - 0.06 * u) * k],
          [d * (0.4 + 0.045 * u) * k, y, (0.34 + 0.06 * u) * k],
        ]),
      ),
      { bevel: 0.045, band: 0.08 },
    );
    add(B, 'blue', 'boot');
    b.turned(
      [
        [0.29 * k, ankle + 0.04],
        [0.29 * k, ankle + 0.07, 1],
        [0.26 * k, ankle + 0.09, 1],
        [0.17 * k, ankle + 0.09],
      ],
      18,
    );
    add(B, 'black', 'cuff');
    for (const d of [-1, 1])
      parts.push(
        ...screw(B, {
          at: [d * 0.43 * k, ankle - 0.09, -0.06],
          out: [d, 0.1, 0],
          r: 0.07 * k,
          spin: d + s,
          n: 12,
          gap: false,
        }),
      );
    b.turned(
      [
        [0.17 * k, 0],
        [0.17 * k, rod - 0.03, 1],
        [0.14 * k, rod, 1],
        [0, rod],
      ],
      14,
    );
    add(L, 'chrome', 'leg', {
      axis: [
        [0, 0, 0],
        [0, 1, 0],
      ],
    });
  }
}
// The corners of such a sole of size k, for whoever stands on it.
export const soleOf = (k) =>
  [
    [-0.6, -0.66],
    [0.6, -0.66],
    [0.6, 0.86],
    [-0.6, 0.86],
    [0.49, 1.06],
    [-0.49, 1.06],
  ].map(([x, z]) => V(x * k, 0, z * k));
const HOW = { in: (u) => u * u, out: (u) => 1 - (1 - u) ** 2, lin: (u) => u, slam: (u) => u ** 3 },
  soft = (u) => u * u * (3 - 2 * u);
// A move as a list of stations: [when, { numbers }, how]. A number not named keeps its last value; null = what it was
// before.
export function track(P, p, list) {
  const seen = {};
  for (const [, o] of list) for (const n in o) seen[n] = 1;
  for (const n in seen) {
    let a = P[n],
      ta = 0,
      v = null;
    for (const [t, o, how] of list) {
      if (!(n in o)) continue;
      const b = o[n] === null ? P[n] : o[n];
      if (p <= t) {
        const u = t > ta ? min(1, max(0, (p - ta) / (t - ta))) : 1;
        v = a + (b - a) * (HOW[how] ?? soft)(u);
        break;
      }
      a = b;
      ta = t;
    }
    P[n] = v ?? a;
  }
}
// The outermost corners of the meshes of a joint in 160 directions: enough to lay it on a floor exactly.
export function hulls(J, skip = () => false) {
  const kept = {};
  return (n) =>
    (kept[n] ??= (() => {
      const pts = new Set(),
        c = V(),
        all = [];
      for (const o of J[n].children)
        if (o.isMesh && !skip(o)) {
          o.updateMatrix();
          const A = o.geometry.attributes.position;
          for (let i = 0; i < A.count; i++) all.push(c.fromBufferAttribute(A, i).applyMatrix4(o.matrix).clone());
        }
      for (let k = 0; k < 160; k++) {
        const y = 1 - (2 * k + 1) / 160,
          r = Math.sqrt(1 - y * y),
          g = k * 2.39996;
        c.set(r * cos(g), y, r * sin(g));
        let best = null,
          most = -1e9;
        for (const p of all) {
          const d = p.dot(c);
          if (d > most) {
            most = d;
            best = p;
          }
        }
        if (best) pts.add(best);
      }
      return [...pts];
    })());
}
// How far down such corners reach when they are turned by q.
export const lowest = (pts, q, v = V()) => {
  let y = 9;
  for (const p of pts) y = min(y, v.copy(p).applyQuaternion(q).y);
  return pts.length ? y : 0;
};
