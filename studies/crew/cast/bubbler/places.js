// Two words for all files that put a part somewhere.
import * as T from 'three';
// Only for the length of one call.
const local = new T.Matrix4(),
  place = new T.Vector3(),
  turn = new T.Quaternion(),
  angles = new T.Euler(0, 0, 0, 'YXZ');
const ONE = new T.Vector3(1, 1, 1);
// A part in the space of another.
export const inOf = (out, base, x, y, z, rx = 0, ry = 0, rz = 0) =>
  out.multiplyMatrices(base, local.compose(place.set(x, y, z), turn.setFromEuler(angles.set(rx, ry, rz)), ONE));
// How far a loose part is off the pose right now. Nothing is loose any more once he has burst.
export const loose = ({ P, springs }, n) => (P.burst >= 0 ? 0 : springs[n].x);
