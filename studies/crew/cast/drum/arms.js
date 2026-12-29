// His arms: from where the beater wants to be to the four joints of an arm. Also a stick that is not in his hand, and an arm that has come off.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { BALL, L1, L2, LS, RS, SHOULDER, SKIN } from './model.js';
import { GRAV, HANG0, SLIP, SLIPTH, TAU, WAY, side } from './numbers.js';
import { HAND, HANGS, ROOT } from './pose.js';
import { DROP, dropAt } from './times.js';
const { PI, abs, cos, exp, hypot, max, min, sin, sqrt } = Math,
  V = () => new T.Vector3();
const BONES = ['upper', 'fore', 'hand', 'stick'];
export const bonesOf = (J) => ['R', 'L'].map((n) => BONES.map((b) => J[b + n]));

// Only for the length of one call.
const X = V(),
  Y = V(),
  Z = V(),
  M = new T.Matrix4(),
  v = V(),
  w = V(),
  shoulder = V(),
  elbow = V(),
  hand = V(),
  beater = V(),
  along = V(), // the stick
  hinge = V(),
  drumBeater = V(),
  drumAlong = V();

// Puts a joint at a place, its y along `y`, its z as near to `n` as it can.
function basis(joint, place, y, n) {
  Y.copy(y).normalize();
  Z.copy(n).addScaledVector(Y, -n.dot(Y));
  if (Z.lengthSq() < 1e-8) Z.set(0.3, 0.2, 1).addScaledVector(Y, -(0.3 * Y.x + 0.2 * Y.y + Y.z));
  Z.normalize();
  X.crossVectors(Y, Z);
  joint.position.copy(place);
  joint.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
function aimBeater(s, x, y, z, slope, turn) {
  beater.set(x, y, z);
  along.set(-s * cos(slope) * cos(turn), sin(slope), cos(slope) * sin(turn));
}
// A ball that touches his skin or is about to: skin.js pushes it down there.
export function onSkin(him, place, r) {
  v.copy(place).applyMatrix4(him.toDrum);
  if (hypot(v.x, v.z) < RS && v.y - SKIN < 1.5) him.skin.press.push([v.x, v.y - SKIN, v.z, r]);
}

export function placeArms(him) {
  const { P, bones } = him,
    gone = P.burst >= 0;
  for (let i = 0; i < 2; i++) {
    for (const joint of bones[i]) joint.visible = !!P.arms;
    if (!P.arms) continue;
    const lost = gone ? P.burst : P.loose[i];
    if (lost < 0.12) {
      wish(him, i);
      reach(him, i);
      const [, , palm, stick] = bones[i];
      if (P.free[i]) freeStick(him, palm, stick, P.free[i]);
      if (lost < 0 && !stick.userData.off) onSkin(him, stick.position, BALL);
    }
    if (lost >= 0) looseArm(him, i, lost, ease(lost / 0.12));
  }
}
// Where the beater wants to be: somewhere between hanging and the place the clip gave.
function wish(him, i) {
  const { P, G, J } = him,
    s = side[i],
    hang = P[HANGS[i]],
    g = 1 - hang,
    swing = P['sw' + i] + G.swing[i].x + 0.8 * (J.body.rotation.x - 0.12),
    hy = HANG0[1] + SKIN + BALL - SHOULDER[1],
    hz = HANG0[2],
    between = (j, low) => hang * hang * low + 2 * hang * g * WAY[j] + g * g * P[HAND[i][j]];
  aimBeater(
    s,
    s * between(0, HANG0[0]),
    SKIN + BALL + between(1, hy * cos(swing) + hz * sin(swing) + SHOULDER[1] - SKIN - BALL),
    between(2, hz * cos(swing) - hy * sin(swing)),
    between(3, HANG0[3] + swing) + G.swing[i].x * 0.3 * g,
    between(4, HANG0[4]),
  );
  beater.applyMatrix4(him.fromDrum);
  if (hang > 0) beater.y = max(beater.y, BALL + 0.03);
  along.transformDirection(him.fromDrum);
  const k = P['k' + i];
  if (k > 0) {
    drumBeater.copy(beater);
    drumAlong.copy(along);
    const [x, y, z, slope, turn] = ROOT[i];
    aimBeater(s, s * P[x], P[y], P[z], P[slope], P[turn]);
    beater.lerpVectors(drumBeater, beater, k);
    along.lerpVectors(drumAlong, along, k).normalize();
  }
}
// The hand behind the beater, then two bones to the hand.
function reach(him, i) {
  const { P, bones, fromDrum } = him,
    s = side[i],
    most = L1 + L2 - 0.02,
    least = 0.75;
  shoulder.set(s * SHOULDER[0], SHOULDER[1], 0).applyMatrix4(fromDrum);
  hand.copy(beater).addScaledVector(along, -LS);
  v.subVectors(hand, shoulder);
  let far = v.length();
  if (far > most || far < least) {
    const long = far > most ? most : least;
    hand.copy(shoulder).addScaledVector(v, long / max(1e-4, far));
    beater.copy(hand).addScaledVector(along, LS);
    far = long;
  }
  v.subVectors(hand, shoulder).normalize();
  const a = (L1 * L1 - L2 * L2 + far * far) / (2 * far),
    h = sqrt(max(0, L1 * L1 - a * a)),
    hang = P[HANGS[i]],
    wide = 4 * hang * (1 - hang); // half way down the elbows go out, round the hood
  w.set(s * (1 - 0.9 * wide), 0.1, -0.35 - 0.8 * wide).transformDirection(fromDrum);
  w.addScaledVector(v, -w.dot(v)).normalize();
  elbow.copy(shoulder).addScaledVector(v, a).addScaledVector(w, h);
  hinge.crossVectors(v, w).multiplyScalar(-1);
  const [upper, fore, palm, stick] = bones[i];
  basis(upper, shoulder, w.subVectors(elbow, shoulder), hinge);
  basis(fore, elbow, w.subVectors(hand, elbow), hinge);
  basis(palm, hand, along, hinge);
  basis(stick, beater, along, hinge);
}

// A stick that is not in his hand: it turns round it, has slipped out of it, or lies and flies in the space of the drum.
function freeStick(him, palm, stick, free) {
  if (free.twirl !== undefined) {
    along.set(cos(free.twirl), sin(free.twirl), mix(0.2, -0.9 * sin(free.twirl), free.k)).normalize();
    basis(stick, v.copy(hand).addScaledVector(along, LS), along, hinge.set(0, 0, 1));
    palm.quaternion.copy(stick.quaternion);
  } else if (free.slip !== undefined) slipped(stick, free);
  else {
    along.set(cos(free.th), sin(free.th), 0).transformDirection(him.fromDrum);
    beater.set(free.x, free.y, free.z).applyMatrix4(him.fromDrum);
    basis(stick, beater, along, hinge.set(0, 0, 1));
  }
}
// How the stick lies in his hand at the moment it slips, from the hand to its middle.
const FROMHAND = V()
  .set(cos(SLIPTH), sin(SLIPTH), -0.9 * sin(SLIPTH))
  .normalize()
  .multiplyScalar(LS * 0.5)
  .sub(w.set(0.83, 0.27, -0.24));
function slipped(stick, { th, flat, end, c, slip }) {
  along.set(cos(th), sin(th), -0.9 * sin(th)).normalize();
  if (flat > 0) {
    along.lerp(w.set(...end), flat);
    if (along.lengthSq() < 1e-3) along.set(0.3, 0.1, 1);
    along.normalize();
  }
  beater.set(...c).addScaledVector(along, LS * 0.5);
  // At first it is still where his hand really is.
  const off = 1 - ease(slip / 0.2);
  if (off > 0)
    beater.addScaledVector(
      v
        .copy(hand)
        .sub(w.set(...SLIP))
        .add(FROMHAND),
      off,
    );
  beater.y = max(beater.y, BALL, 0.16 + along.y * (LS + 0.6));
  basis(stick, beater, along, hinge.set(0.1 * flat, 0.2 * flat, 1));
}

// An arm that has left: up and out, once over in a plane beside him (never through his tread), down on the shoulder end, then the rest topples over, the stick away from him.
// i = which one, u = seconds since, k = how much of it already counts. The right one leaves with a jerk upwards, unless he bursts.
const angle = new T.Euler(),
  turn = new T.Quaternion(),
  was = new T.Quaternion(),
  place = [V(), V(), V(), V()],
  point = [V(), V(), V()];
function looseArm({ P, bones }, i, u, k) {
  const s = side[i],
    whole = P.burst >= 0,
    d = whole ? 0.7 : 0,
    jerk = !i && !whole,
    [x1, z1, v0] = DROP[i],
    lands = dropAt(i),
    fly = clamp01(u / lands),
    a = u - lands,
    h = 1 - (1 - fly) ** 1.5,
    over = clamp01(a / 0.3) ** 1.8,
    slap = a - 0.3,
    hop = a > 0 && a < 0.2 ? (GRAV * a * (0.2 - a)) / 2 : 0,
    topple =
      a < 0
        ? TAU * (1 - (1 - fly) ** 1.35)
        : TAU + (PI / 2) * over - (slap > 0 && slap < 0.18 ? 1.1 * slap * (0.18 - slap) * 14 : 0),
    flop = 0.2 * sin(max(0, slap) * 22) * exp(-max(0, slap) * 9),
    open = ease(u / (jerk ? 0.3 : lands * 0.55)),
    bend = [
      mix(jerk ? -1.2 : 1.2, mix(1.35, 0.75, over), open),
      mix(jerk ? -1.4 : 1.75, mix(1.6, 1.85, over), open),
      mix(jerk ? -1.0 : 3.5, mix(1.3, 0.98, over), jerk ? ease((u - 0.12) / 0.36) : open) + flop,
    ];
  turn.setFromEuler(angle.set(topple, s * 0.2 * h, 0, 'YXZ'));
  hinge.set(0, 0, s).applyQuaternion(turn);
  place[0].set(
    s * mix(SHOULDER[0], x1 + d, h),
    a < 0 ? SHOULDER[1] + v0 * u - (GRAV * u * u) / 2 : 0.36 + hop,
    mix(0, z1 - d, h),
  );
  [L1, L2, LS].forEach((long, j) => {
    point[j].set(s * cos(bend[j]), sin(bend[j]), 0).applyQuaternion(turn);
    place[j + 1].copy(place[j]).addScaledVector(point[j], long);
  });
  // Nothing of it goes under the floor.
  const thick = [0.31, 0.44 * abs(hinge.y) + 0.27 * (1 - abs(hinge.y)), 0.36, BALL];
  let low = 0;
  place.forEach((p, j) => (low = min(low, p.y - thick[j])));
  for (const p of place) p.y -= low;
  bones[i].forEach((joint, j) => {
    v.copy(joint.position);
    was.copy(joint.quaternion);
    basis(joint, place[j], point[min(j, 2)], hinge);
    if (k < 1) {
      joint.position.lerpVectors(v, joint.position, k);
      turn.copy(joint.quaternion);
      joint.quaternion.copy(was.slerp(turn, k));
    }
  });
}
