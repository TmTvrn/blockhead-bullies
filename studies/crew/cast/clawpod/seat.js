// Where his belly, his wrists and his tips are in the room, worked out before a joint has moved: for clips in which he sits and touches something.
import * as T from 'three';
import { lowPoint } from '../../kit/hull.js';
import { DEG, FOOT, L1, L2, OFF, OUT, ROOT, SX, SZ, TIP } from './hand.js';
import { BODY } from './model.js';
import { INNER, OUTER } from './numbers.js';
import { hasPin, plant } from './pose.js';
import { touch } from './shapes.js';
const { PI, cos, max, min, sin } = Math;

const spot = new T.Vector3(),
  lean = new T.Quaternion(),
  angles = new T.Euler(); // only for the length of one call

// The height of the box when he sits on his belly and leans like this. Afterwards `lean` is how he leans.
function seat(him) {
  const { P, corners, pinAt } = him;
  lean.setFromEuler(angles.set(P.rx, P.ry, P.rz));
  let y = lowPoint(corners.body, lean);
  if (hasPin(P))
    for (const p of corners.pin) {
      spot.copy(p).add(pinAt);
      spot.y += 0.5 * P.grip;
      y = min(y, spot.applyQuaternion(lean).y);
    }
  return 0.03 - y + max(0, P.y);
}

// A wrist brought to a place in the room while he sits.
function sitting(him, i, x, y, z, c) {
  const { P } = him;
  const h = seat(him);
  lean.invert();
  spot.set(x - P.x, y - h, z - P.z).applyQuaternion(lean);
  return touch(i, spot.x + BODY[0], spot.y + BODY[1], spot.z + BODY[2], c);
}

// Where the wrist is if this shape is laid down while he sits in the middle and looks straight ahead (leaning `rx`); laid = the shape that keeps it there while he turns.
export function lies(him, i, l, rx = him.P.rx) {
  const { P } = him;
  const ry = P.ry,
    x = P.rx;
  P.ry = 0;
  P.rx = rx;
  const h = seat(him),
    way = OUT[i] + l[0],
    d = OFF + L1 * sin(l[1]) + L2 * sin(l[2]);
  spot
    .set(
      SX[i] * ROOT[0] + d * sin(way) - BODY[0],
      ROOT[1] - L1 * cos(l[1]) - L2 * cos(l[2]) - BODY[1],
      SZ[i] * ROOT[2] + d * cos(way) - BODY[2],
    )
    .applyQuaternion(lean);
  P.ry = ry;
  P.rx = x;
  return [spot.x, spot.y + h, spot.z];
}

export const laid = (him, i, l, rx) => sitting(him, i, ...lies(him, i, l, rx), l[3] / DEG);
// How far the hook reaches below its wrist when it is pitched.
export function lowTip(him, p) {
  const { corners } = him;
  let y = 1e9;
  for (const q of corners.tip0) y = min(y, q.y * cos(p) + q.z * sin(p));
  return y;
}

// One clean step to the standing place, from where the wrist is now with the tip pitched by `p0`: up, over and down. k 0..1.
export function stepIn(him, i, [x, y, z], p0, k, high) {
  const { P } = him;
  const z0 = p0 > 0 ? INNER : OUTER,
    o = z0 - (TIP * sin(p0) + z0 * cos(p0));
  plant(
    P,
    i,
    (x - SX[i] * FOOT[0] - o * sin(OUT[i])) * (1 - k),
    (z - SZ[i] * FOOT[1] - o * cos(OUT[i])) * (1 - k),
    max(0, y + lowTip(him, p0)) * (1 - k) + high * sin(PI * k),
    p0 * (1 - k),
  );
}

// A wrist brought to a place in the room, whatever the body does (its numbers must be set before).
export function reach(P, i, x, y, z, c) {
  lean.setFromEuler(angles.set(P.rx, P.ry, P.rz)).invert();
  spot.set(x - P.x, y - BODY[1] - P.y, z - P.z).applyQuaternion(lean);
  return touch(i, spot.x + BODY[0], spot.y + BODY[1], spot.z + BODY[2], c);
}
