// Two bones and the joint between them.
import * as T from 'three';
import { V } from './numbers.js';
const { PI, abs, max, min, sqrt } = Math;
// Only for the length of one call.
const v = V(),
  d = V(),
  n = V(),
  E1 = V(),
  X = V(),
  Z = V(),
  line = V(),
  held = V(),
  hinge = V(),
  m4 = new T.Matrix4();
// Bone along y, hinge line as near to N as it can be.
export function along(out, dir, N) {
  X.copy(N).addScaledVector(dir, -N.dot(dir));
  if (X.lengthSq() < 1e-6)
    X.set(dir.y, dir.z, dir.x).addScaledVector(dir, -(dir.x * dir.y + dir.y * dir.z + dir.z * dir.x));
  X.normalize();
  Z.crossVectors(X, dir);
  return out.setFromRotationMatrix(m4.makeBasis(X, dir, Z));
}
// Two bones from `a` towards `b` (b is moved if it is out of reach). Returns the middle joint in `mid`.
export function reach(a, b, l1, l2, N, mid, qa, qb) {
  d.subVectors(b, a);
  let L = d.length();
  d.divideScalar(L || 1);
  L = min(l1 + l2 - 0.004, max(abs(l1 - l2) + 0.03, L));
  b.copy(a).addScaledVector(d, L);
  const s = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
    h = sqrt(max(0, l1 * l1 - s * s));
  n.copy(N).addScaledVector(d, -N.dot(d)).normalize();
  E1.crossVectors(d, n);
  mid.copy(a).addScaledVector(d, s).addScaledVector(E1, h);
  along(qa, v.subVectors(mid, a).normalize(), N);
  along(qb, v.subVectors(b, mid).normalize(), N);
}
// An elbow or a knee that wants to bend the other way swings there, it does not flip: it gathers speed and slows down again. After a cut it is there at once.
// `want` is where the middle joint should lie, w how eager it is, way = 1 or -1 makes it go round that side. Returns the hinge line for reach(), good till the next call.
export function lean(him, key, a, b, want, w, way = 0) {
  const { bent } = him;
  line.subVectors(b, a).normalize();
  want.addScaledVector(line, -want.dot(line));
  const h = bent[key];
  held.copy(h.now);
  held.addScaledVector(line, -held.dot(line));
  if (want.lengthSq() < 1e-6) want.copy(held);
  if (want.lengthSq() < 1e-6) want.set(0, -1, 0).addScaledVector(line, line.y);
  want.normalize();
  if (him.cut || !(held.lengthSq() >= 1e-4)) {
    h.next.copy(want);
    h.nv = 0;
  } else {
    held.normalize();
    let x = held.angleTo(want) * (hinge.crossVectors(held, want).dot(line) < 0 ? -1 : 1),
      v = h.v;
    if (way && x * way < 0) x += way * 2 * PI;
    const x0 = x;
    for (let l = him.past; l > 1e-6; l -= 1 / 240) {
      const d = min(l, 1 / 240);
      v += (w * w * x - 2 * w * v) * d;
      v = max(-26, min(26, v));
      x -= v * d;
    }
    h.next.copy(held).applyAxisAngle(line, x0 - x);
    h.nv = v;
  }
  return hinge.crossVectors(h.next, line);
}
// Which way each of them bends and how fast it swings, now and after this picture.
export const makeBent = () =>
  Object.fromEntries(['L', 'R', 'big', 'thin'].map((n) => [n, { now: V(), next: V(), v: 0, nv: 0 }]));
