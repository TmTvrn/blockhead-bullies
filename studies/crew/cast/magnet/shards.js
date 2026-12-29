// Knocked out: he bursts into toy parts.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { bounce, clatter } from './flight.js';
import { boxLow } from './limbs.js';
import { E, G, Q, V, ring } from './numbers.js';
const { PI, cos, max, min, sin, sqrt } = Math;
// Only for the length of one call.
const e = E(),
  w = V(),
  q2 = Q(),
  pos = V(),
  quat = Q(),
  q0 = Q(),
  spin = Q(),
  Y = V(0, 1, 0);

// Each flies from where it was, bounces, and comes to rest on a side that can carry it: [x, z, how high its middle lies, turn].
export const REST = {
  hub: [0.6, -3.4, 0.66, [PI / 2, 0.4, 0]],
  yoke: [-2.6, 3.0, 0.32, [-PI / 2, 0, 0.6]],
  block: [0.3, 1.2, 0.98, [-PI / 2, 0, 0]],
  upperL: [4.0, 1.2, 0.63, [PI / 2, 0, 0.5]],
  upperR: [-4.6, 0.6, 0.63, [PI / 2, 0, 2.4]],
  lowerL: [3.4, 4.4, 0.66, [PI / 2, 0, 1.3]],
  lowerR: [-5.0, 3.4, 0.66, [-PI / 2, 0, 0.5]],
  collarL: [2.4, -2.4, 0.47, [PI / 2, 0, 1]],
  collarR: [-2.6, -2.2, 0.47, [PI / 2, 0, 2]],
  footL: [2.6, 3.0, 0, [0, 0.8, 0]],
  footR: [-1.4, 5.4, 0, [0, 2.2, 0]],
  pin: [1.5, 5.6, 0.34, [0, 1.2, 0]],
  screw: [-0.8, 4.4, 0.13, [0.25, 2.2, 0]],
};

// [long side in its own space, length, where on it the joint sits, how high the far end is at the first touch, how high the near end springs], and what rolls: [axis, how far it still turns]
const LONG = {
    hub: [[1, 0, 0], 1.7, 0.5, 0.75, 0.3],
    yoke: [[1, 0, 0], 4, 0.5, 1.5, 0.45],
    block: [[1, 0, 0], 2.2, 0.5, 0.45, 0.07],
    upperL: [[0.75, -0.66, 0], 2.4, 0.12, 1.0, 0.4],
    upperR: [[-0.75, -0.66, 0], 2.4, 0.12, 0.9, 0.36],
    lowerL: [[0.12, -0.99, 0], 3.3, 0.1, 1.2, 0.42],
    lowerR: [[-0.12, -0.99, 0], 3.3, 0.1, 1.3, 0.4],
    footL: [[1, 0, 0], 1.5, 0.5, 0.55, 0.22],
    footR: [[1, 0, 0], 1.5, 0.5, 0.6, 0.18],
  },
  ROLL = { collarL: [[1, 0, 0], 1.7], collarR: [[1, 0, 0], -1.4], pin: [[0, 0, 1], 2.4] };
export function shards(him, u) {
  const { J, launch } = him;
  let i = 0;
  for (const n in REST) {
    const [x, z, h, r] = REST[n],
      j = J[n],
      M = launch.parts[n];
    i++;
    pos.setFromMatrixPosition(M);
    quat.setFromRotationMatrix(M);
    const life = 0.95 + 0.1 * (i % 3),
      k = 1 - (1 - clamp01(u / life)) ** 2.2,
      vy = 8 + ((i * 5) % 7) * 1.1 + (n === 'block' ? 3 : 0),
      y0 = pos.y;
    q0.setFromEuler(e.set(...r));
    pos.x = mix(pos.x, x, k);
    pos.z = mix(pos.z, z, k);
    const L = LONG[n],
      R = ROLL[n],
      base = h + (L ? L[2] * L[3] : 0),
      land = (vy + sqrt(vy * vy + 2 * G * max(0, y0 - base))) / G,
      d = u - land,
      c = clamp01(u / land),
      tumble = spin.setFromAxisAngle(w.set(sin(i * 2), cos(i * 3), sin(i)).normalize(), (1 - c) * c * 9);
    if (L) {
      // on one end, then the other
      const [ha, hb] = clatter(d, L[3], 0.1, L[4]);
      w.set(...L[0]).applyQuaternion(q0);
      w.set(w.z, 0, -w.x).normalize();
      q0.premultiply(q2.setFromAxisAngle(w, -Math.asin(max(-1, min(1, (hb - ha) / L[1])))));
      pos.y = d < 0 ? base + max(0, y0 - base) + vy * u - 0.5 * G * u * u : h + ha * (1 - L[2]) + hb * L[2];
    } else pos.y = h + bounce(max(0, y0 - h), vy, u, 0.26);
    if (R) {
      const left = R[1] * (1 - clamp01(d / 0.95)) ** 2;
      w.set(...R[0]).applyQuaternion(q0);
      w.set(w.x, 0, w.z).normalize();
      q0.premultiply(q2.setFromAxisAngle(w, left));
      pos.x -= w.z * left * h;
      pos.z += w.x * left * h;
    }
    quat.slerp(q0, ease(c)).multiply(tumble);
    if (d > 0) quat.copy(q0).premultiply(q2.setFromAxisAngle(Y, 0.2 * ring(d, 13, 5)));
    j.position.copy(pos);
    j.quaternion.copy(quat);
    const low = boxLow(him, n);
    if (low < 0 && !(R && d > 0)) j.position.y -= low;
  }
}
