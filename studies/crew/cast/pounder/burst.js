// Into toy parts. Each flies, bounces, and lies as it would lie; the great fist comes down last and stands on its knuckles.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { lowest, rest } from './floor.js';
import { Q, V } from './numbers.js';
import { noArm } from './walk.js';
const { PI, exp, max, sin, sqrt } = Math;
const FLY = {
  // part: [x, z where it comes to rest, upward speed, turns, axis, how it lies]
  chest: [0.4, -1.5, 6, 1, [1, 0, 0.3], [-1.45, 0.3, 0]],
  head: [1.7, 1.9, 9, 1, [1, 0.2, 0], [-0.25, 0.25, 0.0]],
  pelvis: [-0.7, -3.4, 7, 2, [0, 0.3, 1], [0.4, 0.5, 1.5]],
  upper: [-3.9, -1.6, 8, 1, [0.4, 0, 1], [1.4, 0.8, 0]],
  fore: [-2.3, 1.4, 15, 1, [1, 0, 0.1], [PI, 0.25, 0]],
  thighL: [3.3, -1.2, 9, 2, [1, 0, 1], [1.5, 1.2, 0]],
  shinL: [4.0, 0.4, 7, 2, [0, 0, 1], [1.5, 2.2, 0]],
  footL: [2.6, 3.4, 10, 1, [1, 0, 0], [0, 0.7, 0]],
  thighR: [-2.6, -3.0, 8, 2, [1, 0, 0], [1.5, -0.7, 0]],
  shinR: [-4.4, 0.6, 10, 1, [0, 1, 1], [1.5, 0.3, 0]],
  footR: [-0.2, 3.6, 8, 1, [1, 0.3, 0], [0, -0.6, 3.1]],
  arm: [3.2, -2.8, 10, 2, [0, 0.3, 1], [1.5, -0.6, 0]],
  wrist: [4.3, 2.3, 9, 2, [1, 0, 0.3], [1.5, 1.9, 0]],
  glove: [0.6, 2.9, 12, 2, [1, 0, 0.5], [-1.5, 0.4, 0]],
};
// When the fist is down, everything near it hops: [how fast up].
const HOP = { head: 4.4, glove: 3.6, footR: 2.8, shinR: 3.2, footL: 2.2, upper: 2.4, thighR: 1.8, chest: 1.6 };
const PARTS = Object.entries(FLY).map(([name, [x, z, up, turns, axis, lie]]) => {
    const heavy = name === 'fore',
      far = heavy ? 1.9 : 3.2;
    return {
      name,
      x,
      z,
      up,
      turns,
      far, // how quickly it gets there
      all: 1 - exp(-2.2 * far),
      long: heavy ? 1.32 : (2 * up) / 24 + 0.45,
      left: heavy ? 0.14 : 0.36, // so much of its speed the first bounce leaves
      hop: HOP[name],
      axis: V(...axis).normalize(),
      lie: Q().setFromEuler(new T.Euler(...lie, 'YXZ')),
    };
  }),
  FALL = 24,
  HOPS = V(1, 0, 0.6).normalize();
// Only for the length of one call.
const q = Q(),
  m4 = new T.Matrix4();
// How high after u seconds: thrown up from h0, then bouncing. t1 = when it lands first.
function height(u, h0, up, t1, left) {
  if (u < t1) return h0 + up * u - (FALL * u * u) / 2;
  u -= t1;
  let v = (FALL * t1 - up) * left;
  for (let b = 0; b < 4; b++) {
    const t = (2 * v) / FALL;
    if (u < t) return v * u - (FALL * u * u) / 2;
    u -= t;
    v *= 0.36;
  }
  return 0;
}
// t = seconds since. him.down = when the fist lands, worked out from its own flight.
export function burst(him, t) {
  const { J } = him;
  for (const { name, x, z, up, turns, far, all, long, left, hop, axis, lie } of PARTS) {
    const j = J[name],
      k = 1 - exp(-t * far),
      done = ease(t / long);
    j.updateMatrix();
    m4.copy(j.matrix).setPosition(0, 0, 0);
    const h0 = max(0, j.position.y + lowest(him, j, m4)),
      t1 = (up + sqrt(up * up + 2 * FALL * h0)) / FALL;
    if (name === 'fore') him.down = t1;
    j.quaternion.slerp(lie, done).premultiply(q.setFromAxisAngle(axis, 2 * PI * turns * (1 - (1 - done) ** 1.4)));
    let h = height(t, h0, up, t1, left);
    j.position.x = t > 2.2 ? x : mix(j.position.x, x, k / all);
    j.position.z = t > 2.2 ? z : mix(j.position.z, z, k / all);
    const a = t - him.down;
    if (hop && !noArm(him) && a > 0 && a < (2 * hop) / FALL) {
      h = max(h, hop * a - (FALL * a * a) / 2);
      j.quaternion.premultiply(q.setFromAxisAngle(HOPS, 0.05 * hop * sin((PI * a * FALL) / (2 * hop))));
    }
    rest(him, j, max(0, h));
  }
}
