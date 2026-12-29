// Boots, stilts and hips. The boots stand where the pose wants them; how high he is follows from how far they are apart.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { lowPoint, soleCorners } from '../../kit/hull.js';
import { ANKLE, HIP, LEG, SOLE } from './model.js';
import { LONG, SHORT } from './numbers.js';
import { HALF } from './pose.js';
import { Q, V, stand } from './tools.js';
const { hypot, max, min, sqrt } = Math;

const UNDER = soleCorners(SOLE, 0.76),
  UP = V(0, 1, 0);
// Only for the length of one call.
const e = new T.Euler(),
  q = Q(),
  stilt = V(),
  ahead = V(),
  ankles = [V(), V()],
  hipAt = [V(), V()];

// Each boot on whichever edge of its sole is lowest.
function boots({ P, J }) {
  for (const i of [0, 1]) {
    const n = HALF[i],
      boot = J[n.boot],
      g = sides[i];
    boot.quaternion.setFromEuler(e.set(P[n.p], g * P[n.w], P[n.r], 'YXZ'));
    const low = lowPoint(UNDER, boot.quaternion, 9);
    boot.position.set(g * HIP[0] + P[n.x], P[n.y] - low, P[n.z]);
    ankles[i].set(0, ANKLE, 0).applyQuaternion(boot.quaternion).add(boot.position);
  }
}
// As high as the stilts allow, on whichever boot carries him.
function hipsHigh({ P, springs }) {
  const ground = min(P.y0, P.y1),
    away = [0, 0];
  let sum = 0,
    lift = 0;
  for (const i of [0, 1]) {
    const r = (away[i] = hypot(P.x + hipAt[i].x - ankles[i].x, P.z + hipAt[i].z - ankles[i].z)),
      y = ankles[i].y + sqrt(max(0.04, LEG * LEG - r * r)) - hipAt[i].y,
      k = 0.0001 + (1 - ease((P[HALF[i].y] - ground) / 0.14));
    sum += k;
    lift += k * y;
  }
  let high = lift / sum + P.y + springs.y.x;
  const stands = (i) => P[HALF[i].y] <= ground + 0.02,
    reach = (i, long, least) => ankles[i].y - hipAt[i].y + sqrt(max(least, long * long - away[i] * away[i]));
  for (const i of [0, 1]) if (stands(i)) high = min(high, reach(i, LONG, 0.01));
  for (const i of [0, 1]) if (stands(i)) high = max(high, reach(i, SHORT, 0));
  return mix(max(high, 0.62), max(0.5, 0.5 + P.S.bump + 0.3 * springs.y.x), P.S.sit);
}
// A stilt that is too long or too short takes its boot along.
function takesAlong(i, boot) {
  const l = stilt.length();
  if (l <= LONG && l >= SHORT) return;
  stilt.multiplyScalar((l - min(LONG, max(SHORT, l))) / l);
  if (l < SHORT) stilt.y = 0;
  ankles[i].add(stilt);
  boot.position.add(stilt);
  if (boot.position.y < 0) {
    ankles[i].y -= boot.position.y;
    boot.position.y = 0;
  }
  stilt.subVectors(hipAt[i], ankles[i]);
}
export function standUp(him, rx, ry, rz) {
  const { P, J } = him,
    { hips } = J;
  boots(him);
  hips.quaternion.setFromEuler(e.set(0.25 * rx, 0.45 * ry, 0.3 * rz, 'YXZ'));
  for (const i of [0, 1]) hipAt[i].set(sides[i] * HIP[0], 0, 0).applyQuaternion(hips.quaternion);
  hips.position.set(P.x, hipsHigh(him), P.z);
  for (const i of [0, 1]) {
    const n = HALF[i];
    hipAt[i].add(hips.position);
    stilt.subVectors(hipAt[i], ankles[i]);
    takesAlong(i, J[n.boot]);
    ahead
      .set(0, 0, 1)
      .applyQuaternion(hips.quaternion)
      .applyAxisAngle(UP, 0.4 * sides[i] * min(0.6, P[n.w]));
    stand(q, stilt, ahead);
    J[n.leg].position.copy(hipAt[i]);
    J[n.leg].quaternion.copy(q);
    J[n.rod].position.copy(ankles[i]);
    J[n.rod].quaternion.copy(q);
  }
}
