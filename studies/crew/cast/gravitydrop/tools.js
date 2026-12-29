// Small mathematics of his own: keyframes, falling parts, a joint between two points.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { snap as snapOf, thrown as thrownOf } from '../../kit/fall.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
// Keyframes [[time, value, way?], ...]: s slow in and out (default), i falls into it, o shoots off and settles, l straight.
const WAY = {
  s: ease,
  i: (u) => u * u,
  o: (u) => 1 - (1 - u) ** 2,
  l: (u) => u,
};
export function keys(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++)
    if (t < list[i][0]) {
      const [a, x] = list[i - 1],
        [b, y, way = 's'] = list[i];
      return x + (y - x) * WAY[way]((t - a) / (b - a));
    }
  return list.at(-1)[1];
}
// His parts ring slower and longer than those of the others, and bounce less.
export const snap = (s, quick = 0.08, ring = 0.2) => snapOf(s, quick, ring, 40, 12),
  thrown = (t, h, up) => thrownOf(t, h, up, 62, 0.34, 0.36);
// Turns a joint so that its y points along `up` and its z as near to `fwd` as it can.
const X = V(),
  Y = V(),
  Z = V(),
  M = new T.Matrix4(); // only for the length of one call
export function stand(q, up, fwd) {
  Y.copy(up).normalize();
  Z.copy(fwd).addScaledVector(Y, -Y.dot(fwd));
  if (Z.lengthSq() < 1e-8) Z.set(Y.y, Y.z, Y.x);
  Z.normalize();
  X.crossVectors(Y, Z);
  return q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
