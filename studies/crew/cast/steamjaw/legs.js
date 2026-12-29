// Boots, legs and pistons: whatever reaches from one point to another.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { lowPoint, soleCorners } from '../../kit/hull.js';
import { matrixIn } from '../../kit/joints.js';
import { ANKLE, EYE, FOOTX, FOOTZ, H, HIP, ROD, SHIN, SOLE, THIGH } from './model.js';
const { acos, atan2, cos, max, min, sin, sqrt } = Math;
const REACH = THIGH + SHIN - 0.02,
  UNDER = soleCorners(SOLE),
  DOWN = new T.Vector3(0, -1, 0),
  SKY = new T.Vector3(0, 1, 0);
// Only for the length of one call.
const v = new T.Vector3(),
  hip = new T.Vector3(),
  knee = new T.Vector3(),
  ankle = new T.Vector3(),
  pole = new T.Vector3(), // where the knee points
  way = new T.Vector3(), // the same, square to the leg
  X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3(),
  M = new T.Matrix4(),
  back = new T.Matrix4(),
  rod = new T.Vector3(),
  free = new T.Vector3(),
  turned = new T.Quaternion(),
  unturned = new T.Quaternion();

// [his right leg, his left one]
export const legsOf = (J) =>
  sides.map((s, i) => {
    const n = 'RL'[i];
    return {
      foot: J['foot' + n],
      thigh: J['thigh' + n],
      shin: J['shin' + n],
      socket: new T.Vector3(s * HIP[0], HIP[1], HIP[2]).sub(new T.Vector3(...H)), // in the brick
      hip: new T.Vector3(), // where that is now
    };
  });
export const pistonsOf = (J) =>
  ['L', 'R'].map((n) => ({
    cyl: J['cyl' + n],
    rod: J['rod' + n],
    eye: new T.Vector3((n === 'L' ? 1 : -1) * EYE[0], EYE[1], EYE[2]).sub(new T.Vector3(...H)),
  }));

// Boots: turned about toe or heel, whichever stays down.
export function standBoots({ legs, P }) {
  legs.forEach(({ foot }, i) => {
    const pitch = P['p' + i],
      yaw = P['w' + i],
      tip = pitch > 0 ? SOLE[3] : SOLE[1];
    foot.rotation.set(pitch, yaw, P['r' + i], 'YXZ');
    foot.position
      .set(sides[i] * FOOTX + P['x' + i], P['y' + i] - lowPoint(UNDER, foot.quaternion, 9), FOOTZ + P['z' + i])
      .add(v.set(0, 0, tip * (1 - cos(pitch))).applyAxisAngle(SKY, yaw));
  });
}
// The hips sit on the brick.
export function placeHips({ J, legs }) {
  matrixIn(J.all, J.upper, M);
  for (const leg of legs) leg.hip.copy(leg.socket).applyMatrix4(M);
}
// How long this leg has to be. Afterwards hip and ankle are where they are, and v goes from the ankle to the hip.
function reach(leg) {
  ankle.set(0, ANKLE, 0).applyQuaternion(leg.foot.quaternion).add(leg.foot.position);
  hip.copy(leg.hip);
  return v.subVectors(hip, ankle).length();
}
// Legs too short for the wish? A standing boot pulls him down to it, one in the air comes along (bendLegs).
export function pullDown(him) {
  const { J, P, legs } = him;
  if (!(P.sit < 0.5)) return;
  for (let n = 0; n < 4; n++)
    for (let i = 0; i < 2; i++) {
      const d = reach(legs[i]);
      if (d > REACH && P['y' + i] < 0.001) {
        J.body.position.sub(v.multiplyScalar((d - REACH) / d));
        placeHips(him);
      }
    }
}
// The knee when it points `up` higher than the pole: a along the leg, h away from it. Answers with its height.
function kneeAt(up, a, h) {
  way.copy(pole);
  way.y += up;
  way.addScaledVector(Y, -way.dot(Y)).normalize();
  return knee.copy(hip).addScaledVector(Y, a).addScaledVector(way, h).y;
}
// Two bones; the knees point back and a little outwards: bowed. When he sits down they go round the outside until they point up.
export function bendLegs({ P, legs }) {
  legs.forEach((leg, i) => {
    const { foot, thigh, shin } = leg;
    let d = reach(leg);
    if (d > REACH) {
      foot.position.add(v.multiplyScalar((d - REACH) / d));
      foot.position.y = max(foot.position.y, 0);
      d = reach(leg);
    }
    d = min(d, THIGH + SHIN - 0.001);
    Y.subVectors(ankle, hip).normalize();
    const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d),
      h = sqrt(max(0, THIGH * THIGH - a * a));
    pole
      .set(sides[i] * (0.42 * (1 - P.sit) + 4.8 * P.sit * (1 - P.sit)), P.sit, P.sit - 1)
      .applyAxisAngle(SKY, 0.6 * P.ry);
    // Never through the floor.
    if (kneeAt(0, a, h) < 0.7) {
      let lo = 0,
        hi = 3;
      for (let n = 0; n < 9; n++) {
        const c = (lo + hi) / 2;
        if (kneeAt(c, a, h) < 0.7) lo = c;
        else hi = c;
      }
      kneeAt(hi, a, h);
    }
    bone(thigh, hip, knee);
    bone(shin, knee, ankle);
  });
}
// A bone drawn hanging down from its joint; its pins lie across the plane the leg bends in.
function bone(j, a, b) {
  j.position.copy(a);
  Y.subVectors(a, b).normalize();
  X.crossVectors(way, Y).normalize();
  if (X.x < 0) X.negate();
  Z.crossVectors(X, Y);
  j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}

// Pistons hang between their pegs; without a jaw they dangle.
export function hangPistons({ J, G, P, pistons }) {
  J.upper.updateMatrix();
  J.lower.updateMatrix();
  back.copy(J.upper.matrix).invert();
  let loose = 0; // 0 still on the jaw, 1 hanging free
  if (P.off) {
    turned.copy(J.body.quaternion).multiply(J.upper.quaternion);
    unturned.copy(turned).invert();
    free.set(G.swing2.x * 0.4, -1, G.swing.x).normalize();
    loose = clamp01((P.fl.find((f) => f.n === 'lower')?.t ?? 9) / 0.15);
    matrixIn(J.all, J.upper, M);
  }
  for (const piston of pistons) {
    const { cyl } = piston;
    rod.copy(piston.eye).applyMatrix4(J.lower.matrix).applyMatrix4(back).sub(cyl.position);
    const d = rod.length();
    rod.normalize();
    if (P.off) {
      rod.applyQuaternion(turned).lerp(free, loose).normalize();
      // Too low to hang: the eye rests on the floor in front of him.
      const room = v.copy(cyl.position).applyMatrix4(M).y + P.hop,
        a = acos(min(1, max(0.2, (room - 0.32) / (ROD - 0.3)))),
        has = atan2(rod.z, -rod.y),
        near = min(1, a * 5) * loose,
        g = mix(has, max(has, a), near);
      rod
        .set(rod.x * (1 - near), -cos(g), sin(g))
        .normalize()
        .applyQuaternion(unturned);
    }
    cyl.quaternion.setFromUnitVectors(DOWN, rod);
    piston.rod.position.y = mix(min(0.3, ROD - d), 0.3, loose) * (1 - ease(P.dead));
  }
}
