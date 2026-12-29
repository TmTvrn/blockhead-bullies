// Small mathematics for acting.js: springs, keyframes, falling parts.
import * as T from 'three';
import { cornersOf } from '../../kit/hull.js';
import { snap as snapOf, thrown as thrownOf } from '../../kit/fall.js';
const { min, max, abs } = Math;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
// One loose thing: how far it is behind where the pose wants it. `lag` = how much of a sudden move it misses.
export const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
export function run(s, dt, want = 0, push = 0) {
  if (!Number.isFinite(s.x + s.v + (s.was ?? 0) + want + push)) {
    s.x = s.v = 0;
    s.was = null;
    return;
  } // one bad picture must not stay in him
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
// Keyframes [[time, value, way?], ...]: s slow in and out (default), i falls into it, o shoots off and settles, l straight.
const WAY = {
  s: (u) => u * u * (3 - 2 * u),
  i: (u) => u * u,
  o: (u) => 1 - (1 - u) ** 2,
  l: (u) => u,
};
export function keys(t, l) {
  if (t <= l[0][0]) return l[0][1];
  for (let i = 1; i < l.length; i++)
    if (t < l[i][0]) {
      const [a, x] = l[i - 1],
        [b, y, w = 's'] = l[i];
      return x + (y - x) * WAY[w]((t - a) / (b - a));
    }
  return l.at(-1)[1];
}
// His parts ring slower and longer than those of the others, and bounce less.
export const snap = (s, quick = 0.08, ring = 0.2) => snapOf(s, quick, ring, 40, 12);
export const thrown = (t, h, up) => thrownOf(t, h, up, 62, 0.34, 0.36);
const SKIP = new Set(['cracks', 'face', 'chain', 'fruit']);
export const corners = (J, root, more = []) => cornersOf(J, [root, ...more], SKIP);
// Turns a joint so that its y points along `up` and its z as near to `fwd` as it can.
const X = V(),
  Y = V(),
  Z = V(),
  B = new T.Matrix4();
export function stand(q, up, fwd) {
  Y.copy(up).normalize();
  Z.copy(fwd).addScaledVector(Y, -Y.dot(fwd));
  if (Z.lengthSq() < 1e-8) Z.set(Y.y, Y.z, Y.x);
  Z.normalize();
  X.crossVectors(Y, Z);
  return q.setFromRotationMatrix(B.makeBasis(X, Y, Z));
}
