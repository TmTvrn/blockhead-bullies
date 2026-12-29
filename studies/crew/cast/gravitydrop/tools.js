// Small mathematics for acting.js: springs, keyframes, falling parts.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
const { min, max, abs, sin, exp, sqrt } = Math;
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
// Keyframes [[time, value, way?], ...]: s slow in and out (default), i falls into it, o shoots off and settles, l straight, b overshoots.
const WAY = {
  s: (u) => u * u * (3 - 2 * u),
  i: (u) => u * u,
  o: (u) => 1 - (1 - u) ** 2,
  l: (u) => u,
  b: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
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
// Something that snaps into place and rings a little. s = seconds since.
export const snap = (s, quick = 0.08, ring = 0.2) =>
  s <= 0 ? 0 : ease(s / quick) + (s > quick ? ring * sin((s - quick) * 40) * exp(-(s - quick) * 12) : 0);
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
export function thrown(t, h, up, g = 62) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g;
  if (t <= 0) return [h, 0, 0];
  if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.86 * t) / t1, 0];
  let v = (g * t1 - up) * 0.34,
    s = t - t1,
    n = 1;
  const far = 0.86 + 0.14 * (1 - exp(-s * 5));
  while (n < 4) {
    const d = (2 * v) / g;
    if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n];
    s -= d;
    v *= 0.36;
    n++;
  }
  return [0, far, n];
}
// Outermost points of joints in many directions, in the joint's own space.
const DIRS = [];
for (let x = -4; x < 5; x++)
  for (let y = -4; y < 5; y++)
    for (let z = -4; z < 5; z++) if (max(abs(x), abs(y), abs(z)) === 4) DIRS.push(V(x, y, z).normalize());
export function corners(J, root, more = [], skip = new Set(['cracks', 'face', 'chain', 'fruit'])) {
  J[root].updateWorldMatrix(true, true);
  const best = DIRS.map(() => [-1e9, null]),
    known = new Set(),
    back = J[root].matrixWorld.clone().invert(),
    M = new T.Matrix4(),
    v = V();
  for (const n of [root, ...more])
    for (const m of J[n].children) {
      if (!m.isMesh || skip.has(m.name)) continue;
      M.multiplyMatrices(back, m.matrixWorld);
      const A = m.geometry.attributes.position;
      for (let i = 0; i < A.count; i++) {
        v.fromBufferAttribute(A, i).applyMatrix4(M);
        const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
        if (known.has(id)) continue;
        known.add(id);
        DIRS.forEach((d, k) => {
          const s = d.dot(v);
          if (s > best[k][0]) best[k] = [s, v.clone()];
        });
      }
    }
  return [...new Set(best.map((b) => b[1]).filter(Boolean))];
}
const w = V();
export const lowOf = (pts, q) => {
  let y = 1e9;
  for (const p of pts) y = min(y, w.copy(p).applyQuaternion(q).y);
  return y;
};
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
export { mix, ease };
