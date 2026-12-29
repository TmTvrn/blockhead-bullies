// What flies off him: thrown up from where it was, it turns over, bounces and comes to lie.
import { PI, max, min } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { lowPoint } from '../../kit/hull.js';
import { L1, L2, MID, SHIN, THIGH } from './model.js';
import { Q, V } from './numbers.js';
// Only for the length of one call.
const q = Q(),
  q2 = Q(),
  v = V(),
  w = V(),
  axis = V(),
  pa = V(),
  qa = Q(),
  home = V(),
  v0 = V();

// The middle of a part, seen from its joint: a flying part turns about it.
const HEART = {
    head: V(0, 0, MID),
    arm1: V(0, -L1 / 2, 0),
    arm2: V(0, -L2 / 2, 0),
    thighL: V(0, -THIGH / 2, 0),
    thighR: V(0, -THIGH / 2, 0),
    shinL: V(0, -SHIN / 2, 0),
    shinR: V(0, -SHIN / 2, 0),
  },
  ZERO = V();
// The lowest point of a part when it is turned by q.
export const lowOf = ({ corners }, n, q) => lowPoint(corners[n], q);
export function flung(him, { n, t, to, lie, up, spin, turns, start, q0 }) {
  const { J, rest } = him,
    j = J[n],
    c = HEART[n] ?? ZERO;
  qa.copy(j.quaternion);
  pa.copy(j.position).add(v.copy(c).applyQuaternion(qa));
  const a = start ?? home.copy(rest[n] ?? pa).add(c);
  if (q0) q2.copy(q0);
  else q2.identity();
  const under = (q) => lowOf(him, n, q) - v0.copy(c).applyQuaternion(q).y,
    [h, k] = thrown(t, max(0, a.y + under(q2)), up);
  q.copy(q2).slerp(lie, ease(k));
  q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96)));
  q.premultiply(q2);
  v.set(mix(a.x, to.x, k), h - under(q), mix(a.z, to.z, k));
  const stay = q0 ? 0 : 1 - ease(t / 0.14);
  if (stay > 0) {
    v.lerp(pa, stay);
    q.slerp(qa, stay);
    v.y = max(v.y, -under(q));
  }
  j.position.copy(v).sub(w.copy(c).applyQuaternion(q));
  j.quaternion.copy(q);
}
