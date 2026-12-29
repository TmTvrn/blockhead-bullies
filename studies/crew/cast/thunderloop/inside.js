import * as T from 'three';
const ONE = new T.Vector3(1, 1, 1),
  e = new T.Euler(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  M = new T.Matrix4(); // only for the length of one call
// out = a place and a turn inside another one.
export const inside = (out, base, x, y, z, rx = 0, ry = 0, rz = 0) =>
  out.multiplyMatrices(base, M.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), ONE));
