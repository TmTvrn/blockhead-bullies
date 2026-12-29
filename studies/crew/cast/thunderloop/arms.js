// His spring arms with the blue wheels: they hold the hoop, stand out, or hide his eyes.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { bend, bone } from '../../kit/joints.js';
import { AL, ARM, BL, REST, WHEEL } from './model.js';
const { PI, max, min, sin } = Math;
const ONE = new T.Vector3(1, 1, 1),
  ACROSS = new T.Vector3(1, 0, 0),
  QUARTER = new T.Matrix4().makeRotationY(PI / 2);
// Only for the length of one placeArm().
const shoulder = new T.Vector3(),
  elbow = new T.Vector3(),
  hand = new T.Vector3(),
  pole = new T.Vector3(), // where the elbow points
  axle = new T.Vector3(),
  hinge = new T.Vector3(),
  v = new T.Vector3(),
  q = new T.Quaternion(),
  M = new T.Matrix4();

// ahead = how far the hoop has turned past the hub: its teeth drive the wheels.
export function placeArm({ P, at }, i, ahead) {
  const { hub } = at,
    s = sides[i],
    side = i ? 'L' : 'R',
    fork = at['fork' + side],
    wheel = at['wheel' + side],
    f = max(0, P['fold' + i]),
    out = min(1, f),
    over = clamp01(f - 1); // over the eye
  shoulder.set(s * ARM[0], ARM[1], ARM[2]);
  reach(P, i, s, out, over);
  // The elbow goes down and out on the way, never through the line to the wheel.
  const o = 1 - over,
    h = 2 * o * over * P.cover;
  pole.set(
    s * (0.6 * (1 - h) + 1.2 * h),
    mix(-0.85, -0.1, out) * (1 - h) - 1.2 * h,
    (out * 0.3 + over) * (1 - h) - 0.5 * h,
  );
  bend(elbow, shoulder, hand, AL, BL, pole);
  for (const p of [shoulder, elbow, hand]) p.applyMatrix4(hub);
  axle.set(0, 0, 1).transformDirection(hub);
  hinge.copy(axle).addScaledVector(v.copy(ACROSS).transformDirection(hub), 0.3 * s);
  bone(at['arm' + side], shoulder, elbow, hinge);
  bone(fork, elbow, hand, axle);
  // The wheel sits in the fork: its axle is the fork's x.
  q.setFromAxisAngle(ACROSS, P.free ? 3.2 * P['aside' + i] + 0.3 * P.whirr : (ahead * 2.18) / WHEEL);
  wheel.multiplyMatrices(fork, M.compose(v.set(0, -BL, 0), q, ONE)).multiply(QUARTER);
}
// Where the wheel is, seen from the hub. Out of the groove first, then forward; round the corner first, then in over the eye.
function reach(P, i, s, out, over) {
  const aside = P['aside' + i],
    x =
      mix(mix(REST[0], 2.3, ease(out / 0.55)), 0.47 + 0.62 * aside - 0.05 * P.press, ease((over - 0.25) / 0.75)) +
      0.03 * s * P.quiver * over,
    y = mix(mix(REST[1], 0.95, out), 0.36 + 0.1 * aside, ease(over)) + 0.045 * P.quiver * over - 0.05 * P.press * over,
    z =
      mix(mix(REST[2], 0.95, ease((out - 0.3) / 0.7)), 1.62 + 0.03 * aside - 0.06 * P.press, ease(over / 0.6)) +
      0.15 * sin(PI * over);
  // down: from the eye past the mouth to the edge of the chin, and there it hangs.
  const down = P['down' + i],
    a = (1 - down) ** 2,
    b = 2 * down * (1 - down),
    c = down * down;
  hand.set(s * (x * a + 0.95 * b + 1.62 * c), y * a - 0.5 * b - 0.62 * c, z * a + 1.75 * b + 1.5 * c);
}
