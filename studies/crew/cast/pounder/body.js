// Feet, saddle, barrel, legs and head.
import { ease } from '../../../../game/src/core/math.js';
import { lean, reach } from './bend.js';
import { lowest } from './floor.js';
import { ANKLE, BIG, HIP, K, NECK, OUT, SHIN, SLEEVE, SMALL, THIGH, WAIST } from './model.js';
import { E, FISTHIGH, Q, UPPERARM, V } from './numbers.js';
import { FOOT } from './pose.js';
import { POP } from './times.js';
const { max, min, sin } = Math;
// Only for the length of one call.
const e = E(),
  q = Q(),
  headQ = Q(),
  v = V(),
  w = V(),
  N = V(),
  hip = V(),
  ankle = V(),
  knee = V(),
  want = V(),
  bottom = V(),
  under = [0, 0]; // how far the lowest corner of each sole is below its middle
const LEGS = [
    { foot: 'footL', thigh: 'thighL', shin: 'shinL', bent: 'L', side: 1, ...FOOT[0] },
    { foot: 'footR', thigh: 'thighR', shin: 'shinR', bent: 'R', side: -1, ...FOOT[1] },
  ],
  SOLE = [
    [-0.56, -0.7],
    [0.56, -0.7],
    [-0.56, 1.08],
    [0.56, 1.08],
  ],
  LONG = THIGH + SHIN - 0.012, // so far a leg reaches, and the big arm
  FAR = UPPERARM + (SLEEVE + OUT[1]) * K - 0.02;
// He shakes: f = how fast, a = how much.
export const jit = (P, f, a) => a * P.shake * sin(P.t * f);
// A place on the chest, into the world.
export const onChest = ({ J }, o) => o.applyQuaternion(J.chest.quaternion).add(J.chest.position);

// Turned, and with the lowest corner where it should be.
function feet({ J, P }) {
  LEGS.forEach(({ foot, x, y, z, p, w: yaw, r }, i) => {
    const f = J[foot],
      high = P[y];
    f.rotation.set(P[p], P[yaw], P[r], 'YXZ');
    let low = 0;
    if (P[p] || P[r]) for (const [cx, cz] of SOLE) low = min(low, v.set(cx, 0, cz).applyQuaternion(f.quaternion).y);
    under[i] = -low;
    f.position.set(P[x], max(high - low * (1 - ease((high - 0.2) / 0.8)), -low), P[z]);
  });
}
const hipAt = (pelvis, side, bot) =>
    v
      .set(side * HIP, -0.08, 0)
      .applyQuaternion(pelvis.quaternion)
      .add(bot),
  ankleAt = (foot) => ankle.set(0, ANKLE, 0).applyQuaternion(foot.quaternion).add(foot.position),
  chestAt = (pelvis, P, bot, out) =>
    out
      .set(0, WAIST - P.ch, 0)
      .applyQuaternion(pelvis.quaternion)
      .add(bot);
// The saddle goes down until both standing legs reach; a foot in the air comes after him.
function saddle({ J, P }, bot) {
  const { pelvis, chest } = J,
    recovers = P.name === 'recover',
    stuck = recovers && P.s < POP;
  for (let k = 0; k < 4; k++) {
    // A stuck fist does not give way: when the arm is at its end, it is he who is held.
    if (stuck) {
      chestAt(pelvis, P, bot, v).add(w.set(...BIG).applyQuaternion(chest.quaternion));
      w.set(P.wx, P.wy + FISTHIGH, P.wz).sub(v);
      const L = w.length();
      if (L > FAR) bot.addScaledVector(w, (L - FAR) / L);
    }
    LEGS.forEach(({ foot, side, y }, i) => {
      const f = J[foot];
      w.subVectors(ankleAt(f), hipAt(pelvis, side, bot));
      const L = w.length();
      if (L <= LONG) return;
      w.multiplyScalar((L - LONG) / L);
      const hold = recovers ? 1 : 1 - ease(P[y] / 0.3);
      bot.addScaledVector(w, hold);
      if (hold < 1) {
        f.position.addScaledVector(w, hold - 1);
        f.position.y = max(f.position.y, under[i]);
      }
    });
  }
}
// The barrel is never lower than what it lies on: tank, key, shoulder, saddle.
function barrel(him, bot) {
  const { J, P } = him,
    { chest, pelvis } = J;
  if (P.br < 0)
    for (let k = 0; k < 2; k++) {
      chestAt(pelvis, P, bot, chest.position);
      pelvis.position.copy(bot);
      chest.updateMatrix();
      pelvis.updateMatrix();
      const sunk = min(
        lowest(him, chest, chest.matrix),
        lowest(him, pelvis, pelvis.matrix),
        v.set(...SMALL).applyMatrix4(chest.matrix).y - 0.48,
      );
      if (sunk < 0) bot.y -= sunk;
      else break;
    }
  pelvis.position.copy(bot);
  chestAt(pelvis, P, bot, chest.position);
}
// The knees go out over the toes.
function legs(him, bot) {
  const { J } = him;
  for (const { foot, thigh, shin, bent, side } of LEGS) {
    const f = J[foot],
      a = J[thigh],
      b = J[shin];
    hip.copy(hipAt(J.pelvis, side, bot));
    ankleAt(f);
    N.set(1, 0, side * -0.35)
      .applyQuaternion(J.pelvis.quaternion)
      .add(v.set(1, 0, 0).applyQuaternion(f.quaternion));
    reach(hip, ankle, THIGH, SHIN, N, knee, a.quaternion, b.quaternion);
    const hinge = lean(him, bent, hip, ankle, want.subVectors(knee, hip), 30);
    reach(hip, ankle, THIGH, SHIN, hinge, knee, a.quaternion, b.quaternion);
    a.position.copy(hip);
    b.position.copy(knee);
  }
}
// The head turns by itself; the neck only gives so much.
function head(him) {
  const { J, G, P } = him,
    chest = J.chest.quaternion;
  J.head.position.copy(onChest(him, v.set(...NECK).add(w.set(P.tx, P.ty, P.tz))));
  headQ.setFromEuler(e.set(P.hx + G.hx.x + jit(P, 77, 0.012), P.hy + G.hy.x, P.hz + G.hz.x));
  const far = chest.angleTo(headQ);
  if (far > 1.05) J.head.quaternion.copy(chest).slerp(headQ, 1.05 / far);
  else J.head.quaternion.copy(headQ);
}

export function body(him) {
  const { J, G, P } = him,
    { pelvis, chest } = J,
    bot = bottom.set(P.bx + jit(P, 71, 0.02), P.by + G.by.x + jit(P, 83, 0.015), P.bz);
  feet(him);
  pelvis.rotation.set(P.brx, P.bry, P.brz + jit(P, 61, 0.012), 'YXZ');
  chest.quaternion.copy(pelvis.quaternion).multiply(q.setFromEuler(e.set(P.crx + G.cx.x, P.cry, P.crz + G.cz.x)));
  saddle(him, bot);
  barrel(him, bot);
  legs(him, bot);
  head(him);
}
