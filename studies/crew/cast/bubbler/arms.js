// His arms reach for the place the pose wants. If that is far the rod slides out of the forearm, and the hand turns as it was told.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01 } from '../../../../game/src/core/math.js';
import { bend, bone } from '../../kit/joints.js';
import { FORE, PALM, ROD, SHOULDER, UPPER } from './model.js';
import { inOf, loose } from './places.js';
import { HALF } from './pose.js';
const { max, min } = Math;

// Only for the length of one call.
const V = () => new T.Vector3(),
  shoulder = V(),
  elbow = V(),
  want = V(),
  finger = V(),
  palm = V(),
  pole = V(),
  hinge = V(),
  across = V(),
  v = V(),
  w = V();
const SHORT = FORE + 0.13,
  FAR = FORE + ROD - 0.1;

export function reachOut(him, i) {
  const { P, at } = him,
    n = HALF[i],
    s = sides[i];
  shoulder.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]).applyMatrix4(at.body);
  finger
    .set(s * P[n.ax], P[n.ay], P[n.az])
    .normalize()
    .transformDirection(at.body);
  palm.set(s * P[n.bx], P[n.by], P[n.bz]).transformDirection(at.body);
  palm.addScaledVector(finger, -palm.dot(finger)).normalize();
  want
    .set(s * P[n.hx] + s * loose(him, n.hx), P[n.hy] + loose(him, n.hy), P[n.hz] + loose(him, n.hz))
    .applyMatrix4(at.body)
    .addScaledVector(finger, -PALM);
  want.y = max(want.y, 0.47 - min(0, finger.y) * 1.08); // never into the floor
  const d = want.distanceTo(shoulder),
    long = max(SHORT, min(FAR, d - UPPER + 0.03)),
    full = UPPER + long - 0.004;
  if (d > full)
    want
      .sub(shoulder)
      .multiplyScalar(full / d)
      .add(shoulder);
  // Where the elbow goes: out and down, forward if the hand is high up before him.
  pole
    .set(s * 0.95, -0.55, -0.35 + 1.1 * clamp01((P[n.hy] - 1.2) / 0.9) * clamp01((P[n.hz] - 0.3) / 0.8))
    .lerp(w.set(s * 0.2, -0.6, 0.8), i ? P.elbow : 0)
    .lerp(w.set(s * 0.75, 0.25, -0.85), P.wing)
    .transformDirection(at.body);
  bend(elbow, shoulder, want, UPPER, long, pole);
  hinge.crossVectors(w.subVectors(elbow, shoulder), v.subVectors(want, elbow));
  if (hinge.lengthSq() < 1e-5) hinge.set(1, 0, 0).transformDirection(at.body);
  hinge.normalize();
  bone(at[n.arm], shoulder, elbow, hinge);
  bone(at[n.fore], elbow, want, hinge);
  at[n.rod].copy(at[n.fore]).setPosition(want);
  across.crossVectors(finger, palm);
  at[n.hand].makeBasis(across, finger, palm).setPosition(want);
  const spread = 0.04 + P[n.sp] * 0.45,
    alone = i ? P.solo : 0; // one finger of his left hand stays up, the other folds away
  inOf(at[n.fA], at[n.hand], -s * 0.18, 0.58, 0, P[n.cu], 0, s * spread);
  inOf(at[n.fB], at[n.hand], s * 0.18, 0.58, 0, P[n.cu] + 1.3 * alone, 0, -s * spread);
}
