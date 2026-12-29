// Pieces that fly and come to rest on the floor.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { Farthest, WAYS, lowPoint } from '../../kit/hull.js';
import { matrixIn } from '../../kit/joints.js';
import { LEAN, REST } from './model.js';
import { TAU } from './numbers.js';
const { PI, cos, max, min, sin } = Math;

// ---- the corners of each piece: the outermost points in 386 directions
const SKIP = new Set(['cracks', 'face', 'balls', 'little ones', 'belt']),
  BELT = [
    [1.12, 0.6],
    [-1.12, 0.6],
    [0, 1.4],
  ].flatMap(([z, y]) =>
    Array.from({ length: 24 }, (_, n) => {
      const a = ((n >> 1) * PI) / 6;
      return new T.Vector3(n % 2 ? 0.48 : -0.48, y + 0.6 * cos(a) * (y > 1 ? 0.83 : 1), z + 0.6 * sin(a));
    }),
  );
// Of corners closer than a thousandth the last one is kept.
function corners(J, joints, extra = []) {
  const best = new Farthest(WAYS).addJoints(J, joints, SKIP).best(),
    key = ({ x, y, z }) => [x, y, z].map((c) => c.toFixed(3)).join();
  return [...new Map(best.map((p) => [key(p), p])).values(), ...extra];
}
export function cornersOf(J) {
  const all = {
    body: corners(J, ['body']),
    crown: corners(J, ['crown']),
    crank: corners(J, ['crank']),
    latch: corners(J, ['latch']),
    tube: corners(J, ['tube', 'screw', 'pinion', 'gate', 'cap', 'cuff']),
    upper: corners(J, ['upper']),
    fore: corners(J, ['fore']),
    hand: corners(J, ['hand', 'f0', 'f1', 'f2', 'thumb']),
  };
  for (const n of ['L', 'R']) {
    all['slide' + n] = corners(J, ['slide' + n]);
    all['shank' + n] = corners(J, ['shank' + n]);
    all['tread' + n] = corners(J, ['tread' + n, 'wheel' + n + 0, 'wheel' + n + 1], BELT);
  }
  return all;
}

// Only for the length of one call.
const e = new T.Euler(),
  M = new T.Matrix4(),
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
export function fly({ P, J, corners: all, rests }, { n, t, to, lie, up, spin, turns }) {
  const j = J[n],
    rest = rests[n];
  matrixIn(J.all, j, M).decompose(was, wasQ, size);
  q.identity();
  const [h, k] = thrown(t, max(0, rest.y + lowPoint(all[n], q)), up);
  if (n === 'tube') q.setFromEuler(P.dead ? e.set(REST, 0, -LEAN, 'ZXY') : e.set(REST + 0.7, 0, -LEAN - 0.3, 'ZXY'));
  q.slerp(lie, ease(k * 1.1));
  q.premultiply(
    about.setFromAxisAngle(axis.set(...spin).normalize(), turns ? turns * TAU * (1 - min(1, k / 0.96)) : 0),
  );
  at.set(mix(rest.x, to.x, k), h - lowPoint(all[n], q), mix(rest.z, to.z, k));
  const stay = 1 - ease(t / 0.14);
  if (stay > 0) {
    at.lerp(was, stay);
    q.slerp(wasQ, stay);
    at.y = max(at.y, -lowPoint(all[n], q));
  }
  into.compose(at, q, ONE);
  if (j.parent !== J.all) into.premultiply(matrixIn(J.all, j.parent, M).invert());
  into.decompose(j.position, j.quaternion, size);
}
