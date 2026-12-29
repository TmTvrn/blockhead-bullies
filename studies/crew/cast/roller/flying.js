// Pieces that fly and come to rest on the floor.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { cornersOf, lowPoint } from '../../kit/hull.js';
import { matrixIn } from '../../kit/joints.js';
const { PI, max, min } = Math;

// Which joints one piece takes along, and what never counts for its corners.
const WITH = {
    body: [],
    cap: [],
    stack: [],
    tray: [],
    drum: ['discs'],
    wheelL: [],
    wheelR: [],
    armL: ['ramL'],
    armR: ['ramR'],
    pinL: [],
    pinR: [],
    cylL: [],
    cylR: [],
    rodL: [],
    rodR: [],
  },
  SKIP = new Set(['cracks', 'face', 'road', 'drops', 'paint']);
/** The outermost points of each piece in 386 directions. */
export const cornersOfAll = (J) =>
  Object.fromEntries(Object.entries(WITH).map(([n, more]) => [n, cornersOf(J, [n, ...more], SKIP)]));

// Only for the length of one call.
const M = new T.Matrix4(),
  into = new T.Matrix4(),
  at = new T.Vector3(),
  size = new T.Vector3(),
  axis = new T.Vector3(),
  was = new T.Vector3(),
  wasQ = new T.Quaternion(),
  q = new T.Quaternion(),
  about = new T.Quaternion(),
  ONE = new T.Vector3(1, 1, 1);
// `t` seconds after it went, on its way to `to`, where it lies turned like `lie`.
export function fly({ J, corners, rests }, { n, t, to, lie, up, spin, turns }) {
  const j = J[n],
    rest = rests[n],
    [h, k] = thrown(t, max(0, rest.y - 0.3), up);
  matrixIn(J.all, j, M).decompose(was, wasQ, size);
  q.identity().slerp(lie, ease(k));
  q.premultiply(about.setFromAxisAngle(axis.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96))));
  at.set(mix(rest.x, to.x, k), h - lowPoint(corners[n], q), mix(rest.z, to.z, k));
  const stay = 1 - ease(t / 0.14);
  if (stay > 0) {
    at.lerp(was, stay);
    q.slerp(wasQ, stay);
    at.y = max(at.y, -lowPoint(corners[n], q));
  }
  into.compose(at, q, ONE);
  if (j.parent !== J.all) into.premultiply(matrixIn(J.all, j.parent, M).invert());
  into.decompose(j.position, j.quaternion, size);
}
