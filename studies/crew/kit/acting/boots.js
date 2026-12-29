// Two boots on sliding legs, a move as a list of stations, what touches the floor, and how he goes to pieces.
import * as T from 'three';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { Board as Plain, at } from '../../../bullies-v2/kit/solid.js';
import { Farthest, spiral } from '../hull.js';
import { screw } from '../../../bullies-v2/kit/hardware.js';
const { min, max, PI } = Math,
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
const HOW = { in: (u) => u * u, out: (u) => 1 - (1 - u) ** 2, lin: (u) => u, slam: (u) => u ** 3 };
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
        const u = t > ta ? clamp01((p - ta) / (t - ta)) : 1;
        v = a + (b - a) * (HOW[how] ?? ease)(u);
        break;
      }
      a = b;
      ta = t;
    }
    P[n] = v ?? a;
  }
}
const ROUND = spiral(160);
// The outermost corners of the meshes of a joint in 160 directions: enough to lay it on a floor exactly.
export function hulls(J, skip = () => false) {
  const kept = {};
  return (n) =>
    (kept[n] ??= (() => {
      const far = new Farthest(ROUND);
      for (const o of J[n].children)
        if (o.isMesh && !skip(o)) {
          o.updateMatrix();
          far.addMesh(o, o.matrix);
        }
      return far.corners();
    })());
}
// How far down such corners reach when they are turned by q.
export const lowest = (pts, q, v = V()) => {
  let y = 9;
  for (const p of pts) y = min(y, v.copy(p).applyQuaternion(q).y);
  return pts.length ? y : 0;
};
const q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  e = new T.Euler(),
  v = V(),
  w = V(),
  A = V(),
  B = V(),
  D = V();
// Places both boots and their legs under `body`. P has per side i (0 right, 1 left): x out, y up, z, p pitch, w yaw,
// h 1 = it dangles. `soles` are the corners of the right and of the left sole.
export function stand({ J, P, hip, ankle, rod, soles }) {
  const body = J.body;
  for (const [i, s, n] of [
    [0, -1, 'R'],
    [1, 1, 'L'],
  ]) {
    const boot = J['boot' + n],
      leg = J['leg' + n];
    q.setFromEuler(e.set(P['p' + i], s * P['w' + i], 0, 'YXZ'));
    boot.position.set(
      (P.fx ?? P.x) + s * (hip[0] + P['x' + i]),
      P['y' + i] - lowest(soles[i], q, v),
      (P.fz ?? P.z) + P['z' + i],
    );
    boot.quaternion.copy(q);
    const h = clamp01(P['h' + i]);
    if (h > 0) {
      q2.setFromEuler(e.set(P['p' + i] * 0.7, s * 0.2, s * 0.1, 'YXZ')).premultiply(body.quaternion);
      v.set(s * (hip[0] + 0.06), hip[1] - 0.4, 0.05 - 0.35 * P['p' + i]).applyMatrix4(body.matrix);
      w.set(0, ankle, 0).applyQuaternion(q2);
      v.sub(w);
      v.y = max(v.y, -lowest(soles[i], q2, w));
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
const pose = new T.Matrix4(),
  back = new T.Matrix4(),
  size = V(),
  ONE = V(1, 1, 1);
// He goes to pieces. `move(name, way, i, p, q)` gets where piece i is and how it is turned, in the space of `all`, and
// changes both. pieces: { joint: its way }
export function scatter(J, pieces, move) {
  const root = J.all;
  root.updateWorldMatrix(true, true);
  const inv = new T.Matrix4().copy(root.matrixWorld).invert(),
    list = Object.entries(pieces),
    was = list.map(([n]) => new T.Matrix4().multiplyMatrices(inv, J[n].matrixWorld));
  list.forEach(([n, way], i) => {
    const p = V(),
      q = new T.Quaternion(),
      j = J[n];
    was[i].decompose(p, q, size);
    move(n, way, i, p, q);
    j.parent.updateWorldMatrix(true, false);
    back
      .multiplyMatrices(inv, j.parent.matrixWorld)
      .invert()
      .multiply(pose.compose(p, q, ONE))
      .decompose(j.position, j.quaternion, size);
    j.updateWorldMatrix(false, true);
  });
}
// How piece i lies after turning for `t` seconds, `turn` rad/s, from r0. Neighbours turn different ways.
export const tumble = (r0, turn, t, i, to = new T.Quaternion()) =>
  to
    .setFromEuler(e.set(turn * t, 0.5 * turn * t * (i % 2 ? 1 : -1), 0.7 * turn * t * (i % 3 ? 1 : -1), 'XYZ'))
    .multiply(r0);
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
// The height of a thrown piece after `time`, how long it has turned, and when it first touched the floor.
function fall(y, speed, time) {
  let turned = 0,
    hit = 9,
    at = 0;
  for (let left = time; left > 0; left -= 1 / 60) {
    const h = min(left, 1 / 60);
    at += h;
    speed -= 26 * h;
    y += speed * h;
    if (y < 0.3) {
      y = 0.3;
      hit = min(hit, at);
      speed = speed < -3 ? -0.34 * speed : 0;
    }
    if (speed !== 0) turned += h;
  }
  return { y, turned, hit };
}
// Every piece flies from where it is now, turns, bounces and lies on the floor. pieces: { node: [vx, vy, vz, turns] }
export function burst(J, pieces, a, hull) {
  scatter(J, pieces, (n, [vx, vy, vz, turn = 5], i, p, q) => {
    const r0 = q.clone(),
      last = fall(p.y, vy, 2.5),
      now = fall(p.y, vy, a),
      rest = flat(hull(n), tumble(r0, turn, last.turned, i)),
      slow = (1 - Math.exp(-a * 2.2)) / 1.5;
    tumble(r0, turn, now.turned, i, q).slerp(rest, ease((a - min(last.hit, now.hit) + 0.08) / 0.3));
    p.set(p.x + vx * slow, now.y, p.z + vz * slow);
    p.y -= min(0, p.y + lowest(hull(n), q));
  });
}
