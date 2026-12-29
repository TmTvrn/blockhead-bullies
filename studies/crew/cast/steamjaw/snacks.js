// What he has between his teeth: the old bolt, and the nut that sticks there from the start.
import * as T from 'three';
import { ease, hop, mix } from '../../../../game/src/core/math.js';
import { matrixIn } from '../../kit/joints.js';
import { H, MOUTH, RIM } from './model.js';
import { CRUMB } from './numbers.js';
import { lowOf } from './pieces.js';
const { PI, min } = Math;
const AHEAD = new T.Vector3(1, 0, 0),
  HINGE = new T.Vector3(...H),
  SWALLOWED = new T.Vector3(...MOUTH).sub(HINGE),
  CORNER = new T.Vector3(-1.42, 2.13, 2.1).sub(HINGE), // it hangs out of the corner of his mouth like a dog's bone
  LEAN = new T.Quaternion().setFromUnitVectors(AHEAD, new T.Vector3(0.72, -0.42, -0.5).normalize()),
  ALONG = AHEAD.clone().applyQuaternion(LEAN),
  STUCK = new T.Vector3(...CRUMB).sub(HINGE);
// Only for the length of one call.
const q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  q3 = new T.Quaternion(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  size = new T.Vector3(),
  M = new T.Matrix4(),
  N = new T.Matrix4();

// The bolt: on his tongue, or out in the world. First where it is in his jaw, into v and q.
export function placeBolt(him) {
  const { J, P, e } = him,
    bolt = J.snack;
  q.setFromEuler(e.set(0.4 * P.roll, 0.25 * P.roll, 0));
  v.set(0.28 * P.roll, 0.03, -0.95 * P.throat).add(SWALLOWED);
  if (P.cig > 0) hangOut(P);
  if (P.jam) standBetween(P, e);
  if (P.ride) tossIn(P.toss, e);
  N.compose(v, q, size.set(1, 1, 1));
  matrixIn(J.all, J.lower, M).multiply(N).decompose(bolt.position, bolt.quaternion, size);
  bolt.visible = !(P.off && P.sk < 0.5 && !P.fl.length);
  if (P.sk > 0) {
    q.setFromEuler(e.set(P.oa, P.ob, 0, 'YXZ'));
    v.set(P.ox, P.oy - lowOf(him, 'snack', q) - P.hop, P.oz);
    bolt.position.lerp(v, P.sk);
    q2.copy(bolt.quaternion).slerp(q, P.sk);
    bolt.quaternion.copy(q2);
  }
}
// Along its own length, over the lip.
function hangOut(P) {
  const c = 1 - P.cig,
    k = 1 - ease((c - 0.6) / 0.4);
  q2.setFromAxisAngle(AHEAD, 0.9 * P.roll).premultiply(LEAN);
  q.slerp(q2, k);
  w.copy(CORNER).addScaledVector(ALONG, 1.3 * min(1, c / 0.6));
  w.y += 0.05 * P.roll * P.cig;
  v.lerp(w, k);
}
// Rolls out over the tongue, up between the tusks, and there it sticks.
function standBetween({ jam: k, jy, jr, jz }, e) {
  q2.setFromEuler(e.set(PI + 0.8 * jr, PI / 2 + 0.6 * jr, 0.05, 'YXZ')).premultiply(q3.setFromAxisAngle(AHEAD, -0.3));
  q.slerp(q2, k);
  w.set(0, RIM + 0.72 + 0.12 * jy, 2.1 + 0.7 * jz).sub(HINGE);
  v.set(mix(v.x, w.x, k), mix(v.y, w.y, k * k), mix(v.z, w.z, k));
}
// On the lip, a jerk of the head, gone.
function tossIn(c, e) {
  q.setFromEuler(e.set(0, PI / 2, 0, 'YXZ')).premultiply(q2.setFromAxisAngle(AHEAD, -0.25 - 2 * PI * ease(c / 0.8)));
  v.set(0, RIM + 0.3, 2.12)
    .sub(HINGE)
    .lerp(SWALLOWED, ease((c - 0.25) / 0.75));
  v.y += 1.7 * hop(c);
  v.z += 0.7 * hop(c);
}

export function placeCrumb(him) {
  const { J, P, e } = him,
    nut = J.crumb;
  nut.visible = P.cy1 > -1;
  if (P.stuck) {
    q.setFromEuler(e.set(0.2 + P.jr, PI / 2 - 0.3, 0, 'XYZ'));
    N.compose(STUCK, q, size.set(1, 1, 1));
    matrixIn(J.all, J.lower, M).multiply(N).decompose(nut.position, nut.quaternion, size);
  } else if (nut.visible) {
    nut.rotation.set((PI / 2) * ease((P.cx1 - 1.6) / 2.2), 0, P.cx1 * 5);
    nut.position.set(P.cx1, P.cy1 - lowOf(him, 'crumb', nut.quaternion), P.cz1);
  }
}
