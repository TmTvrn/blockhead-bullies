// The pin that holds his left arm, the borrowed bolt, the wandering screw, and the arm when it has come off.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { bounce, clatter } from './flight.js';
import { boxLow, set, shoe, show } from './limbs.js';
import { BLOCK, LOOSE, SHOULDER } from './model.js';
import { KNEE, M4, Q, V, ring } from './numbers.js';
const { PI, cos, exp, max, min, sin } = Math;
// Only for the length of one call.
const v = V(),
  w = V(),
  one = V(1, 1, 1),
  q = Q(),
  q2 = Q(),
  A = M4(),
  B = M4(),
  pos = V(),
  elbow = V(),
  quat = Q(),
  q0 = Q(),
  size = V(),
  X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1);

// ---- the pin is out: an arm falls off, and one pole alone holds nothing
// Where the elbow of the arm on the floor lies.
const LIE = {
  at: [4.35, 0.58, -0.95],
  q: Q()
    .setFromAxisAngle(Y, -0.35)
    .multiply(Q().setFromAxisAngle(X, -PI / 2)),
  bend: 0.12,
};

// ---- pin, spare bolt, wandering screw
export function pins(him) {
  const { J, P } = him;
  show(him, 'pin', P.pinned !== 'spare');
  show(him, 'spare', P.pinned === 'spare');
  for (const n of ['pin', 'spare']) {
    J[n].position.copy(J.upperL.position);
    J[n].quaternion.copy(J.upperL.quaternion);
  }
  if (P.pinned === 'none') placePin(him, P.pin?.u ?? 9);
  placeScrew(him, P.screw);
}
// Hit out of his hub: c = seconds since. It bounces and rolls until it lies.
function placePin(him, c) {
  const { J, launch } = him,
    { pin } = J;
  pos.setFromMatrixPosition(launch.pin);
  quat.setFromRotationMatrix(launch.pin);
  if (launch.torn && c < 0.5) {
    const o = 1 - ease(c / 0.5);
    pos.lerp(v.setFromMatrixPosition(launch.torn.pin), o);
    quat.slerp(q0.setFromRotationMatrix(launch.torn.pin), o);
  }
  const f = 1 - exp(-c * 2.6),
    k = clamp01(c / 1.1);
  pos.x += 1.9 * f;
  pos.z += 4.3 * f;
  pos.y = bounce(pos.y - 0.33, 7, c, 0.36) + 0.33;
  q0.setFromAxisAngle(Y, 0.9 + 0.25 * ring(c - 1.1, 12, 4));
  quat.slerp(q0, k).multiply(q2.setFromAxisAngle(X, 11 * (1 - k) * c));
  pin.position.copy(pos);
  pin.quaternion.copy(quat);
  const low = boxLow(him, 'pin');
  if (low < 0) pin.position.y -= low;
}
// The screw sits in the block, or it turns itself out and jumps to his left pole.
function placeScrew(him, s) {
  const { J } = him;
  A.compose(J.block.position, J.block.quaternion, one).multiply(
    B.makeTranslation(LOOSE[0], LOOSE[1] - BLOCK, LOOSE[2]),
  );
  if (!s) {
    set(him, 'screw', A);
    return;
  }
  A.multiply(B.makeTranslation(0, 0, 0.5 * s.out * (1 - s.home * s.push))).multiply(
    B.makeRotationZ(-s.out * 14 * (1 - s.push)),
  );
  A.decompose(pos, quat, size);
  const foot = J.footL,
    k = s.jump ** 1.8 * (1 - s.home);
  if (k > 0) {
    w.set(0.05, -0.02, 0.1).applyQuaternion(foot.quaternion).add(foot.position);
    pos.lerp(w, k);
    quat.slerp(q0.copy(foot.quaternion).multiply(q2.setFromUnitVectors(Z, v.set(0, -1, 0))), k);
  }
  J.screw.position.copy(pos);
  J.screw.quaternion.copy(quat);
}

// ---- the arm that came off. It is placed by its elbow; the rest follows.
function looseArm(him, elbow, qq, bend) {
  const { J, fromHub, hubQ } = him;
  J.lowerL.position.copy(elbow);
  J.lowerL.quaternion.copy(qq);
  J.upperL.quaternion.copy(qq).multiply(q2.setFromAxisAngle(Z, bend));
  J.upperL.position.copy(elbow).sub(w.set(KNEE.x, KNEE.y, 0).applyQuaternion(J.upperL.quaternion));
  J.collarL.position.set(SHOULDER, 0, 0).applyMatrix4(fromHub);
  J.collarL.quaternion.copy(hubQ);
  shoe(him, 1, qq);
}
function onFloor(him) {
  const { J } = him,
    low = min(boxLow(him, 'lowerL'), boxLow(him, 'upperL'), boxLow(him, 'footL'));
  if (low < 0) for (const n of ['lowerL', 'upperL', 'footL']) J[n].position.y -= low;
}
export function broken(him) {
  const { launch, J } = him,
    since = him.P.free.u;
  // A bar of 5.3: the shoulder end hits first and springs up, the shoe slaps down after it; then one small knock each.
  const u = since - 0.1,
    d = u - 0.52,
    [ha, hb] = clatter(d, 1.5, 0.09, 0.62),
    arm0 = (since < 9 && launch.torn?.arm) || launch.arm,
    from = pos.setFromMatrixPosition(arm0),
    k = clamp01(u / 0.52),
    fall = k * k;
  q.copy(LIE.q).premultiply(q2.setFromAxisAngle(w.set(cos(0.35), 0, sin(0.35)), -Math.atan((hb - ha) / 5.3)));
  q.copy(quat.setFromRotationMatrix(arm0).slerp(q, fall));
  elbow.lerpVectors(from, v.set(...LIE.at), k);
  elbow.y = mix(from.y, LIE.at[1] + 0.59 * ha + 0.41 * hb, fall) + 0.7 * sin(PI * clamp01(k * 1.15));
  // It lands with a push away from him and skids on, one way, until it is worn out.
  const skid = exp(-max(0, d) * 5) * k;
  elbow.x -= 0.42 * skid;
  elbow.z += 0.3 * skid;
  q.premultiply(q2.setFromAxisAngle(Y, 0.16 * skid));
  looseArm(him, elbow, q, mix(0, LIE.bend, fall));
  if (launch.torn && since < 0.16)
    for (const [n, m] of launch.torn.rest) {
      const o = 1 - ease(since / 0.16),
        j = J[n];
      j.position.lerp(v.setFromMatrixPosition(m), o);
      j.quaternion.slerp(q0.setFromRotationMatrix(m), o);
    }
  onFloor(him);
}
