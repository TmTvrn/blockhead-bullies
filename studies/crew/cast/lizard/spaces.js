// From his body, his head and the drum in his chin out into the room, and how low a piece hangs.
import * as T from 'three';
import { lowPoint } from '../../kit/hull.js';

export const inBody = (him, out, x, y, z) => out.set(x, y, z).applyQuaternion(him.bodyQ).add(him.bodyAt);
export const inHead = (him, out, x, y, z) => out.set(x, y, z).applyQuaternion(him.headQ).add(him.headAt);
/** The lowest corner of a joint's piece when it is turned like this. */
export const lowOf = (him, name, turn) => lowPoint(him.corners[name], turn);

// Only for the length of one call.
const M = new T.Matrix4(),
  X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3();
/** The turn of a ring whose bar runs along D and is wide along W. */
export function frame(out, D, W) {
  Y.copy(D).normalize();
  X.copy(W).addScaledVector(Y, -W.dot(Y)).normalize();
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z.crossVectors(X, Y)));
}
