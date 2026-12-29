// His one arm: the hand first, then two bones to it.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { ARM, BALL, BODY, CRANK, GRIP, L1, L2, SHOULDER } from './model.js';
import { B0, TAU } from './numbers.js';
const { abs, cos, max, min, sin, sqrt } = Math,
  V = () => new T.Vector3(),
  Q = () => new T.Quaternion();

/** What one arm remembers. */
export const makeArm = () => ({
  at: V(), // where the hand is, in the space of `all`, and how it is turned
  q: Q(),
  sent: V(), // where the pose sends it
  grip: [0, 0, 0, 0], // curl, spread, thumb, point
  // How far it was off all that when the clip changed.
  off: V(),
  offQ: Q(),
  gripOff: [0, 0, 0, 0],
  // Where it was at the last tick, if anywhere, and how far it may go from there.
  seen: false,
  seenAt: V(),
  seenQ: Q(),
  reach: 1,
  behind: 0,
  slowed: false,
});

// Only for the length of one call.
const M = new T.Matrix4(),
  X = V(),
  Y = V(),
  Z = V(),
  q = Q(),
  v = V(),
  w = V(),
  wrist = V(),
  shoulder = V(),
  elbow = V(),
  hinge = V();

function frame(f, n, out) {
  Y.set(...f).normalize();
  Z.set(...n);
  Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  return out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
/** Lays a bone from a to b. */
export function bone(j, a, b, axis) {
  j.position.copy(a);
  Y.subVectors(b, a).normalize();
  X.copy(axis).addScaledVector(Y, -axis.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
/** The tip of his finger, where a ball can spin. */
export const tipAt = ({ arm }, out) =>
  out
    .set(0.45, 0.92 + 0.94 + BALL, 0)
    .applyQuaternion(arm.q)
    .add(arm.at);

const AT_CRANK = { k: 'crank' },
  HANGS = { k: 'b', p: [-2.75, 2.75, 0.25], f: [-0.12, -1, 0.12], n: [-1, 0.1, 0.2] };
function handPose({ P, J: { body } }, h, outP, outQ) {
  if (h.k === 'crank') {
    const a = P.turns * TAU;
    outP.set(GRIP, CRANK[1] + ARM * cos(a), CRANK[2] + ARM * sin(a)).sub(B0);
    frame([0, -0.55, 0.83], [-0.12, 0.83, 0.55], outQ);
    outP.sub(w.set(0, 0.64, -0.42).applyQuaternion(outQ));
  } else {
    outP.set(...h.p);
    if (h.k === 'b') outP.sub(B0);
    frame(h.f, h.n, outQ);
    if (h.hold) outP.sub(w.set(0, h.palm ? 0.8 : 1.0, h.palm ? -0.28 : -0.6).applyQuaternion(outQ));
  }
  if (h.k === 'a') return;
  outP.applyQuaternion(body.quaternion).add(body.position);
  outQ.premultiply(body.quaternion);
}

// ---- The hand never goes through him: whatever way it is sent, it is led round a rounded box as big as body, face plate and gutter (middle MID, half sizes HALF).
const MID = [0, 4.02, 0.2],
  HALF = [1.84, 1.96, 1.6],
  IB = new T.Matrix4(),
  // Points of the hand that feel for it: palm, knuckles, and two on each finger, which move.
  feel = [
    [0, 0.1, 0],
    [-0.6, 0.3, 0],
    [0.6, 0.3, 0],
    [-0.6, 0.85, 0],
    [0.6, 0.85, 0],
    [-0.45, 0, 0],
    [-0.45, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0.45, 0, 0],
    [0.45, 0, 0],
  ].map((p) => new T.Vector3(...p));
// How far in: 0 in his middle, 1 at the wall or outside.
function inside({ x, y, z }) {
  const a = abs((x - MID[0]) / HALF[0]),
    b = abs((y - MID[1]) / HALF[1]),
    c = abs((z - MID[2]) / HALF[2]);
  if (a >= 1 || b >= 1 || c >= 1) return 1;
  const all = a ** 14 + b ** 14 + c ** 14;
  return all >= 1 ? 1 : all ** (1 / 14);
}
function guard({ arm, J: { body } }) {
  const [curl, , , point] = arm.grip;
  IB.copy(body.matrix).invert();
  for (const i of [0, 1, 2]) {
    const a = i === 2 ? curl * (1 - point) : curl,
      up = cos(a),
      ahead = sin(a);
    feel[5 + 2 * i].y = 0.92 + 0.45 * up;
    feel[5 + 2 * i].z = -0.45 * ahead;
    feel[6 + 2 * i].y = 0.92 + 0.94 * up;
    feel[6 + 2 * i].z = -0.94 * ahead;
  }
  for (let n = 0; n < 4; n++) {
    let deep = 1;
    for (const f of feel) {
      v.copy(f).applyQuaternion(arm.q).add(arm.at).applyMatrix4(IB);
      v.y += BODY[1];
      const far = inside(v);
      if (far < deep) {
        deep = far;
        w.copy(v);
      }
    }
    if (deep === 1) return;
    w.x -= MID[0];
    w.y -= MID[1];
    w.z -= MID[2];
    w.multiplyScalar(min(3, 1 / max(0.05, deep)) - 1).applyQuaternion(body.quaternion);
    arm.at.add(w);
  }
}
// Nor does it leap round his corner in one picture: so many units and so far a turn in a second and no more. Who falls behind may hurry.
function hurry(him) {
  const { arm } = him;
  arm.slowed = false;
  if (!arm.seen) return;
  const step = arm.reach * (1 + 5 * arm.behind);
  if (arm.q.angleTo(arm.seenQ) > 0.62 * step) {
    arm.q.copy(q.copy(arm.seenQ).rotateTowards(arm.q, 0.62 * step));
    arm.slowed = true;
  }
  const d = arm.at.distanceTo(arm.seenAt);
  if (d > step) {
    arm.at.lerp(arm.seenAt, 1 - step / d);
    arm.slowed = true;
  }
  if (arm.slowed) guard(him);
}

// Where the pose wants the hand: from the crank to every place it is sent to, one after the other.
function send(him) {
  const { P, arm } = him,
    { grip } = arm,
    free = P.armDown || P.off;
  handPose(him, free ? HANGS : AT_CRANK, arm.at, arm.q);
  let c = free ? 0.35 : 1.6,
    sp = 0,
    th = free ? 0.2 : 0.6,
    pt = 0;
  for (const h of P.h) {
    handPose(him, h, wrist, q);
    arm.at.lerp(wrist, h.w);
    arm.q.slerp(q, h.w);
    c = mix(c, h.curl, h.w);
    sp = mix(sp, h.spread, h.w);
    th = mix(th, h.thumb, h.w);
    pt = mix(pt, h.point ?? 0, h.w);
  }
  const low = lowPoint(him.corners.hand, arm.q);
  if (arm.at.y + low < 0.02) arm.at.y = 0.02 - low;
  arm.sent.copy(arm.at);
  grip[0] = c;
  grip[1] = sp;
  grip[2] = th;
  grip[3] = pt;
}
export function placeArm(him) {
  const { P, J, arm, seam } = him,
    { body } = J,
    { at, grip } = arm;
  send(him);
  const soft = 1 - ease((P.t - seam.at) / 0.2);
  if (soft > 0 && seam.at > -5) {
    at.addScaledVector(arm.off, soft);
    arm.q.premultiply(q.identity().slerp(arm.offQ, soft));
    for (let i = 0; i < 4; i++) grip[i] += arm.gripOff[i] * soft;
  }
  guard(him);
  hurry(him);
  // As far from his shoulder as two bones reach, and not into it.
  shoulder
    .set(...SHOULDER)
    .sub(B0)
    .applyMatrix4(body.matrix);
  v.subVectors(at, shoulder);
  let d = v.length();
  const most = L1 + L2 - 0.02,
    least = 0.62;
  if (d > most) {
    at.copy(shoulder).addScaledVector(v, most / d);
    d = most;
  }
  if (d < least) {
    at.copy(shoulder).add(v.multiplyScalar(least / max(d, 1e-3)));
    d = least;
  }
  Y.subVectors(at, shoulder).normalize();
  w.set(-1, -0.25, -0.75).applyQuaternion(body.quaternion);
  w.addScaledVector(Y, -w.dot(Y)).normalize();
  const A = (L1 * L1 - L2 * L2 + d * d) / (2 * d),
    H = sqrt(max(0, L1 * L1 - A * A));
  elbow.copy(shoulder).addScaledVector(Y, A).addScaledVector(w, H);
  hinge.crossVectors(w, Y).normalize();
  bone(J.upper, shoulder, elbow, hinge);
  bone(J.fore, elbow, at, hinge);
  J.hand.position.copy(at);
  J.hand.quaternion.copy(arm.q);
  bendFingers(J, grip, him.thumbZ);
  him.grasp.set(0, 1.0, -0.6).applyQuaternion(arm.q).add(at);
}
function bendFingers(J, [curl, spread, thumb, point], thumbZ) {
  for (const i of [0, 1, 2])
    J['f' + i].rotation.set(-mix(curl * (1 + 0.06 * (i - 1)), i === 2 ? 0 : curl, point), 0, -(i - 1) * spread);
  J.thumb.rotation.set(-0.75 * thumb, 0, thumbZ - 0.35 * thumb);
}
