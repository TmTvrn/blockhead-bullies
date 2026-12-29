// The little cart: stuck, pushed, free, once round for joy, and into the mud again.
// It leaves in the line of the push, turns right round and comes back into the hole from the side.
import * as T from 'three';
import { PI, abs, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { MUD, PUSH, TAU, TOUCH, V } from './numbers.js';
import { RIDE, rideAt } from './times.js';
const { atan2, hypot } = Math;
// Only for the length of one call.
const v = V(),
  u = V();

const loop = new T.CatmullRomCurve3(
    [
      [0, MUD + PUSH],
      [0.1, 6.8],
      [0.5, 6.92],
      [1.25, 6.82],
      [2.1, 6.4],
      [2.55, 5.65],
      [2.0, 4.85],
      [0.95, 4.95],
      [0, MUD],
    ].map(([x, z]) => V(x, 0, z)),
    false,
    'centripetal',
  ),
  LEN = loop.getLength(),
  ROLLS = (Math.round((LEN + PUSH) / 0.36 / TAU) * TAU) / (LEN + PUSH); // whole turns: the wheels end as they began

// How high a wheel stands: on the floor in the hole, over its soft rim, on the floor again.
function rim(x, z) {
  const r = hypot(x / 1.18, z - MUD);
  return 0.17 * max(0, 1 - abs(r - 1.0) / 0.3);
}
export function ride({ me, J, P }) {
  const on = !!P.cart;
  for (const m of me.cart) m.visible = on;
  if (!on) return;
  const s = P.cu;
  me.cart[3].position.set(0, 0, MUD);
  let yaw = 0,
    roll = 0,
    dist,
    jump = 0,
    tip;
  const g = rideAt(s);
  // Off with the speed of the push, slower and slower, a turn on the last bit.
  if (g >= 0) {
    const d = 1 - (1 - min(1, g)) ** 1.7;
    loop.getPointAt(d, u);
    loop.getTangentAt(d, v);
    yaw = atan2(v.x, v.z);
    if (d > 0.35 && yaw < 0.5) yaw += TAU;
    if (d > 0.8) yaw = mix(yaw, TAU, ease((d - 0.8) / 0.2));
    dist = LEN * d + PUSH;
    roll = -0.09 * sin(d * PI) * ease((d - 0.1) / 0.1);
    jump = 0.3 * hop(clamp01((g * RIDE) / 0.26));
    tip = 0.16 * (1 - ease((g * RIDE) / 0.2));
  } else {
    const old = P.hold < 1 ? 0 : clamp01((P.want - MUD + TOUCH) / PUSH);
    u.set(0, 0, MUD + PUSH * old);
    dist = PUSH * old;
    tip = 0.16 * ease(old / 0.5);
  }
  const nose = rim(u.x + sin(yaw) * 0.5, u.z + cos(yaw) * 0.5),
    tail = rim(u.x - sin(yaw) * 0.5, u.z - cos(yaw) * 0.5),
    stuck = max(0, 1 - hypot(u.x, u.z - MUD) / 0.5) * (g > 0 && g < 0.5 ? 0 : 1),
    more = 0.13 * stuck * (1 - tip / 0.16) - tip,
    tilt = -(nose - tail) + more;
  J.cart.position.set(u.x, 0.36 + (nose + tail) / 2 + 0.5 * abs(sin(more)) + 0.7 * abs(sin(roll)) + jump, u.z);
  J.cart.rotation.set(tilt, yaw, roll, 'YXZ');
  for (const n of ['axleA', 'axleB']) J[n].rotation.set(dist * ROLLS, 0, 0);
}
