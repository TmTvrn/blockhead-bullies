// The fork works: tell it where the drum is and it finds its angle, how far its rams stand out and how the steam cylinders on the tail have to lie.
import * as T from 'three';
import { ARM, AXLE, CAP, HUB, LEAN, LEVER, PEG, S, SHUT, SIDE, STROKE, STUD } from './model.js';
import { FRONT, R } from './numbers.js';
const { PI, abs, cos, max, min, sin, sqrt } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

/** Everything there is twice, once for each side: joints, springs, the names of its numbers in the pose, and where shoulder and peg are in his body. */
export const sidesOf = (J, G) =>
  SIDE.map(([n, s], i) => ({
    s,
    wheel: J['wheel' + n],
    arm: J['arm' + n],
    ram: J['ram' + n],
    cyl: J['cyl' + n],
    rod: J['rod' + n],
    hang: i ? G.hang2 : G.hang,
    slip: 'sl' + n,
    angle: 'a' + n,
    length: 'l' + n,
    inward: 'i' + n,
    off: 'off' + n,
    shoulder: V(S[0] * s, S[1] - AXLE[1], S[2] - AXLE[2]),
    peg: V(PEG[0] * s, PEG[1] - AXLE[1], PEG[2] - AXLE[2]),
  }));

// Only for the length of one call.
const M = new T.Matrix4(),
  X = V(),
  Y = V(),
  Z = V(),
  v = V(),
  w = V(),
  u = V(),
  drumAt = V(), // the middle of the drum, in the space of the car
  axis = V(), // its axle
  shift = V(), // how far it has to come along because the fork is too short or too long
  turned = new T.Quaternion(), // his body
  back = new T.Quaternion();
// Turns a thing drawn along +z to point along d, its x kept across him.
function point(quat, d) {
  Z.copy(d).normalize();
  X.set(1, 0, 0).addScaledVector(Z, -Z.x).normalize();
  Y.crossVectors(Z, X);
  return quat.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}

/** Drum and fork; the body is in its place. `cap` = how far his cap is shut: the ring of the left arm may hold on to it. Gives back where the drum is. */
export function placeFork(him, cap) {
  const { P, G, sides } = him,
    { body } = him.J,
    { tilt, turn } = P;
  turned.setFromEuler(body.rotation);
  back.copy(turned).invert();
  drumAt.set(0, R + max(P.dy, -0.42), FRONT + P.dz);
  if (P.hold > 0) {
    v.set(0, S[1] - AXLE[1] + sin(P.ha + 0.4 * G.hang.x) * P.hl, S[2] - AXLE[2] + cos(P.ha) * P.hl)
      .applyQuaternion(turned)
      .add(body.position);
    drumAt.lerp(v, P.hold);
  }
  drumAt.y = max(drumAt.y, 0.86 + 1.5 * abs(sin(tilt)));
  axis.set(cos(tilt) * cos(turn), sin(tilt), -cos(tilt) * sin(turn));
  shift.set(0, 0, 0);
  for (const side of sides) {
    placeArm(him, side, cap);
    placeCylinder(him, side);
  }
  return drumAt.add(shift);
}
function placeArm({ P, J: { body } }, { s, arm, ram, hang, angle, length, inward, shoulder }, cap) {
  // From shoulder to eye, in his own space.
  w.copy(drumAt)
    .addScaledVector(axis, s * S[0])
    .sub(body.position)
    .applyQuaternion(back)
    .sub(shoulder);
  if (P.free) {
    const a = P[angle] + hang.x,
      l = P[length];
    w.lerp(v.set(P[inward] * l, sin(a) * l, cos(a) * l), P.free);
  }
  if (s > 0 && P.grip > 0) holdCap(P, cap);
  const len = w.length(),
    L = max(2.12, min(ARM + STROKE, len));
  if (len !== L) {
    if (!P.free) {
      v.copy(w)
        .multiplyScalar(L / len - 1)
        .applyQuaternion(turned);
      shift.addScaledVector(v, 0.5);
    }
    w.multiplyScalar(L / len);
  }
  point(arm.quaternion, w);
  arm.position.copy(shoulder);
  ram.position.set(0, 0, L - ARM);
  if (P.free) offTheFloor(body, arm, shoulder, L);
}
function holdCap(P, cap) {
  const a = STUD.a - (cap - P.lead) * SHUT;
  w.lerp(v.set(0.11, CAP[1] + sin(a) * STUD.r - S[1], CAP[2] + cos(a) * STUD.r - S[2]), P.grip);
  w.x += 0.6 * sin(PI * P.grip);
}
// The empty fork may not go through the floor.
function offTheFloor(body, arm, shoulder, L) {
  u.copy(shoulder).applyQuaternion(turned);
  if (v.copy(w).applyQuaternion(turned).add(u).add(body.position).y >= 0.46) return;
  const drop = u.add(body.position).y - 0.46;
  v.set(0, -drop, sqrt(max(0.01, L * L - drop * drop))).applyQuaternion(back);
  v.x += w.x * 0.5;
  point(arm.quaternion, v);
}
function placeCylinder({ P, G }, { s, arm, cyl, rod, off, shoulder, peg }) {
  v.set(0, sin(LEAN) * LEVER, cos(LEAN) * LEVER)
    .applyQuaternion(arm.quaternion)
    .add(shoulder);
  if (P[off]) {
    const a = -0.4 + 0.12 * max(0, G.droop.x) + (s < 0 ? P.offA : 0);
    v.lerp(u.set(peg.x, peg.y + sin(a) * 2.2, peg.z + cos(a) * 2.2), P[off]);
  }
  point(cyl.quaternion, w.copy(v).sub(peg));
  cyl.position.copy(peg);
  rod.quaternion.copy(cyl.quaternion);
  rod.position.copy(v);
}
/** Where a drum on the run is, and how it lies, once it is off the fork: in the space of the car, like the rest. */
export function placeLostDrum({ J: { car, drum } }, k, { x, z, yaw }, soft) {
  drum.position.set(k * x, R - 0.03, HUB[2] + k * (z - HUB[2]));
  drum.rotation.set(0, yaw * soft, 0, 'YZX');
  car.updateMatrix();
  drum.updateMatrix();
  M.copy(car.matrix).invert().multiply(drum.matrix).decompose(drum.position, drum.quaternion, w);
}
