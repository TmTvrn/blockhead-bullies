// Boots and legs: the boots stand where the pose wants them, the legs reach from his hips to them.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { lowPoint, soleCorners } from '../../kit/hull.js';
import { ANKLE, FOOTX, HIP, LEG, SHIN, SOLE, THIGH } from './model.js';
import { inBody, lowOf } from './spaces.js';
const { cos, max, min, sqrt } = Math,
  V = () => new T.Vector3(),
  SIDE = [-1, 1],
  UNDER = soleCorners(SOLE),
  REACH = THIGH + SHIN - 0.015;
// Only for the length of one call: where boots, ankles and hips are.
const footQ = [new T.Quaternion(), new T.Quaternion()],
  footAt = [V(), V()],
  ankle = [V(), V()],
  hip = V(),
  knee = V(),
  leg = V(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  q = new T.Quaternion(),
  M = new T.Matrix4(),
  X = V(),
  Y = V(),
  Z = V(),
  u = V(),
  v = V();

// Turned about toe or heel, whichever stays down; in the air they go with him.
export function placeFeet(him) {
  const { P, bodyQ, bodyAt } = him;
  for (const i of [0, 1]) {
    const pitch = P['p' + i],
      Q = footQ[i].setFromEuler(e.set(pitch, P['w' + i], P['r' + i])),
      at = footAt[i],
      tilt = pitch > 0 ? SOLE[3] : SOLE[1],
      y = P['y' + i];
    at.set(
      SIDE[i] * FOOTX + P['x' + i],
      y - lowPoint(UNDER, Q, 9) * (1 - ease((y - 0.15) / 0.8)),
      P['z' + i] + tilt * (1 - cos(pitch)),
    );
    if (P.air > 0) {
      q.setFromEuler(e.set(P['ap' + i], SIDE[i] * 0.12, 0)).premultiply(bodyQ);
      v.set(SIDE[i] * (HIP[0] + 0.14 + P['ax' + i]), P['ay' + i] * LEG, P['az' + i] * LEG)
        .applyQuaternion(bodyQ)
        .add(bodyAt);
      at.lerp(v.sub(u.set(0, ANKLE, 0).applyQuaternion(q)), P.air);
      Q.slerp(q, P.air);
      at.y = max(at.y, -lowOf(him, 'footL', Q) - P.hop);
    }
  }
}
// From ankle to hip, into `leg`; gives back how long that is.
function stretch(him, i) {
  ankle[i].set(0, ANKLE, 0).applyQuaternion(footQ[i]).add(footAt[i]);
  inBody(him, hip, SIDE[i] * (HIP[0] + 0.12), HIP[1], HIP[2]);
  return leg.subVectors(hip, ankle[i]).length();
}
/** A boot that stands does not let him go further than the leg is long. */
export function staysOnFeet(him) {
  const { P, bodyAt } = him;
  if (P.sit < 0.5 && P.air < 0.5 && P.hook < 0.5)
    for (let n = 0; n < 4; n++)
      for (const i of [0, 1]) {
        const l = stretch(him, i);
        if (l > REACH && P['y' + i] < 0.001) bodyAt.sub(leg.multiplyScalar((l - REACH) / l));
      }
}
export function placeLegs(him) {
  const { P, J, bodyQ } = him;
  for (const i of [0, 1]) {
    const n = 'RL'[i],
      at = footAt[i];
    let l = stretch(him, i);
    if (l > REACH) {
      at.add(leg.multiplyScalar((l - REACH) / l));
      at.y = max(at.y, -lowOf(him, 'footL', footQ[i]) - P.hop);
      l = stretch(him, i);
    }
    bendKnee(him, i, min(l, REACH));
    J['foot' + n].position.copy(at);
    J['foot' + n].quaternion.copy(footQ[i]);
    bone(J['thigh' + n], hip, knee, bodyQ);
    bone(J['shin' + n], knee, ankle[i], bodyQ);
  }
}
function bendKnee({ P, bodyQ }, i, l) {
  Y.subVectors(ankle[i], hip).normalize();
  const m = (THIGH * THIGH - SHIN * SHIN + l * l) / (2 * l),
    h = sqrt(max(0, THIGH * THIGH - m * m));
  u.set(SIDE[i] * (0.32 + P.knees), P.sit * 1.2, 1).applyQuaternion(bodyQ);
  const place = () => {
    u.addScaledVector(Y, -u.dot(Y)).normalize();
    knee.copy(hip).addScaledVector(Y, m).addScaledVector(u, h);
  };
  place();
  // no knee through the floor
  for (let j = 0; j < 12 && knee.y < 0.43 - P.hop; j++) {
    u.y += 0.25;
    place();
  }
}
function bone(joint, from, to, bodyQ) {
  joint.position.copy(from);
  Y.subVectors(from, to).normalize();
  X.set(1, 0, 0).applyQuaternion(bodyQ);
  X.addScaledVector(Y, -X.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  joint.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
