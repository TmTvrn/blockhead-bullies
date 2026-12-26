// Two boots on sliding legs: the parts and the mathematics. `sole` is [right, left]: this one has two very different feet. A rod stands on a ball in each boot and slides up into the hips.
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
const foot = (w, back, mid, tip, y, nose = 0.82) => [
  [-w, y, back],
  [w, y, back],
  [w, y, mid],
  [w * nose, y, tip],
  [-w * nose, y, tip],
  [-w, y, mid],
];
export const SOLE = [
  [-1, 0],
  [1, 0],
  [1, 1],
  [-1, 1],
];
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
export const soleOf = (k) =>
  [
    [-0.6, -0.66],
    [0.6, -0.66],
    [0.6, 0.86],
    [-0.6, 0.86],
    [0.49, 1.06],
    [-0.49, 1.06],
  ].map(([x, z]) => V(x * k, 0, z * k));
// Places both boots and their legs under `body`. P has per side i: x out, y up, z, p pitch, w yaw, h 1 = it dangles.
export function stand({ J, P, hip, ankle, rod, sole }) {
  const q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    e = new T.Euler(),
    v = V(),
    w = V(),
    A = V(),
    B = V(),
    D = V(),
    body = J.body;
  for (const [i, s, n] of [
    [0, -1, 'R'],
    [1, 1, 'L'],
  ]) {
    const boot = J['boot' + n],
      leg = J['leg' + n];
    q.setFromEuler(e.set(P['p' + i], s * P['w' + i], 0, 'YXZ'));
    const S = sole[i];
    let low = 9;
    for (const c of S) low = min(low, v.copy(c).applyQuaternion(q).y);
    boot.position.set((P.fx ?? P.x) + s * (hip[0] + P['x' + i]), P['y' + i] - low, (P.fz ?? P.z) + P['z' + i]);
    boot.quaternion.copy(q);
    const h = min(1, max(0, P['h' + i]));
    if (h > 0) {
      q2.setFromEuler(e.set(P['p' + i] * 0.7, s * 0.2, s * 0.1, 'YXZ')).premultiply(body.quaternion);
      v.set(s * (hip[0] + 0.06), hip[1] - 0.4, 0.05 - 0.35 * P['p' + i]).applyMatrix4(body.matrix);
      w.set(0, ankle, 0).applyQuaternion(q2);
      v.sub(w);
      let down = 9;
      for (const c of S) down = min(down, w.copy(c).applyQuaternion(q2).y);
      v.y = max(v.y, -down);
      boot.position.lerp(v, h);
      boot.quaternion.slerp(q2, h);
    }
    A.set(0, ankle, 0).applyQuaternion(boot.quaternion).add(boot.position);
    B.set(s * hip[0], hip[1], 0).applyMatrix4(body.matrix);
    D.subVectors(B, A);
    const far = D.length();
    if (far > rod - 0.1) {
      v.copy(D).multiplyScalar((far - rod + 0.1) / far);
      boot.position.add(v);
      A.add(v);
      D.subVectors(B, A);
    }
    D.y = max(D.y, 0.05 + 0.7 * Math.hypot(D.x, D.z));
    leg.position.copy(A); // folded deep, the rod still points up into him
    leg.quaternion.setFromUnitVectors(v.set(0, 1, 0), D.lengthSq() > 1e-6 ? D.normalize() : v);
  }
}
// A move as a list of stations: [when, { numbers }, how]. A number not named keeps its last value; null = what it was before.
const HOW = { in: (u) => u * u, out: (u) => 1 - (1 - u) ** 2, lin: (u) => u, slam: (u) => u ** 3 },
  soft = (u) => u * u * (3 - 2 * u);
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
export const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
export function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (Math.abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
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
export const lowest = (pts, q, v = V()) => {
  let y = 9;
  for (const p of pts) y = min(y, v.copy(p).applyQuaternion(q).y);
  return pts.length ? y : 0;
};
// Turn q the short way until the piece lies on one of its broad sides.
function flat(pts, q) {
  const size = ['x', 'y', 'z'].map((k) =>
      pts.length ? max(...pts.map((p) => p[k])) - min(...pts.map((p) => p[k])) : 1,
    ),
    least = min(...size);
  let best = null,
    most = -1;
  size.forEach((s, i) => {
    if (s > least * 1.2) return;
    const n = V().setComponent(i, 1).applyQuaternion(q);
    if (Math.abs(n.y) > most) {
      most = Math.abs(n.y);
      best = n;
    }
  });
  return new T.Quaternion().setFromUnitVectors(best, V(0, Math.sign(best.y) || 1, 0)).multiply(q);
}
// Every piece flies from where it is now, turns, bounces and lies on the floor. pieces: { node: [vx, vy, vz, turns] }
export function burst(J, pieces, a, hull) {
  const root = J.all;
  root.updateWorldMatrix(true, true);
  const inv = new T.Matrix4().copy(root.matrixWorld).invert(),
    list = Object.entries(pieces),
    done = list.map(([n]) => new T.Matrix4().multiplyMatrices(inv, J[n].matrixWorld)),
    e = new T.Euler(),
    q = new T.Quaternion(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    one = V(1, 1, 1);
  list.forEach(([n, [vx, vy, vz, turn = 5]], i) => {
    const p0 = V(),
      r0 = new T.Quaternion(),
      s0 = V();
    done[i].decompose(p0, r0, s0);
    let y = 0,
      sp = 0,
      turned = 0,
      hit = 9;
    const fall = (time) => {
        y = p0.y;
        sp = vy;
        turned = 0;
        let at = 0;
        for (let left = time; left > 0; left -= 1 / 60) {
          const h = min(left, 1 / 60);
          at += h;
          sp -= 26 * h;
          y += sp * h;
          if (y < 0.3) {
            y = 0.3;
            hit = min(hit, at);
            sp = sp < -3 ? -0.34 * sp : 0;
          }
          if (sp !== 0) turned += h;
        }
      },
      spun = (o) =>
        o
          .setFromEuler(
            e.set(turn * turned, 0.5 * turn * turned * (i % 2 ? 1 : -1), 0.7 * turn * turned * (i % 3 ? 1 : -1)),
          )
          .multiply(r0);
    fall(2.5);
    const rest = flat(hull(n), spun(new T.Quaternion()));
    fall(a);
    const slow = (1 - Math.exp(-a * 2.2)) / 1.5;
    spun(q).slerp(rest, soft(min(1, max(0, (a - hit + 0.08) / 0.3))));
    p0.set(p0.x + vx * slow, y, p0.z + vz * slow);
    p0.y -= min(0, p0.y + lowest(hull(n), q));
    const j = J[n];
    j.parent.updateWorldMatrix(true, false);
    M.multiplyMatrices(inv, j.parent.matrixWorld)
      .invert()
      .multiply(M2.compose(p0, q, one))
      .decompose(j.position, j.quaternion, s0);
    j.updateWorldMatrix(false, true);
  });
}
