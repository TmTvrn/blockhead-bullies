// His legs: a boot stands on the floor or goes with the hub, the knee follows from hip and ankle.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { lowPoint, soleCorners } from '../../kit/hull.js';
import { bend, bone } from '../../kit/joints.js';
import { ANKLE, HIP, SHIN, SOLE, THIGH } from './model.js';
import { inside } from './inside.js';
const { PI, abs, max, min } = Math;
const SOLES = soleCorners(SOLE),
  ONE = new T.Vector3(1, 1, 1),
  REACH = THIGH + SHIN - 0.01;
// Only for the length of one placeLeg().
const boot = new T.Vector3(), // the boot in hand, and how it is turned
  turned = new T.Quaternion(),
  carried = new T.Vector3(), // the same if the hub carried it
  carriedTurned = new T.Quaternion(),
  hip = new T.Vector3(),
  knee = new T.Vector3(),
  ankle = new T.Vector3(),
  pole = new T.Vector3(), // where the knee points
  hinge = new T.Vector3(),
  e = new T.Euler(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  size = new T.Vector3(),
  M = new T.Matrix4();

// flat = how much the hoop lies, loose = how much the springs count.
export function placeLeg(him, i, flat, loose) {
  const { P, at } = him,
    { hub } = at,
    s = sides[i],
    side = i ? 'L' : 'R',
    foot = at['foot' + side],
    c = clamp01(P['t' + i]);
  turned.setFromEuler(e.set(P['fp' + i], P['fw' + i], P['fr' + i], 'YXZ'));
  const low = lowPoint(SOLES, turned, 9);
  boot.set(P['fx' + i], P['fy' + i] - low * (1 - ease((P['fy' + i] - 0.2) / 0.8)), P['fz' + i]);
  if (c > 0) carry(him, i, c, flat, loose);
  foot.compose(boot, turned, ONE);
  hip.set(s * HIP[0], HIP[1], s * HIP[2]).applyMatrix4(hub);
  ankle.set(0, ANKLE, 0).applyMatrix4(foot);
  // Too far: then the boot comes along.
  const far = hip.distanceTo(ankle);
  if (far > REACH) {
    v.subVectors(hip, ankle).multiplyScalar((far - REACH) / far);
    foot.setPosition(boot.add(v));
    ankle.add(v);
  }
  aimKnee(P, i, c, flat);
  pole.x *= s;
  pole.z *= s;
  pole.transformDirection(hub);
  bend(knee, hip, ankle, THIGH, SHIN, pole);
  v.subVectors(ankle, hip).normalize();
  w.copy(pole).addScaledVector(v, -pole.dot(v));
  hinge.crossVectors(w, v).normalize();
  bone(at['thigh' + side], hip, knee, hinge);
  bone(at['shin' + side], knee, ankle, hinge);
}
// The hub takes the boot along, c how much. It dangles on its springs.
function carry({ P, G, at: { hub } }, i, c, flat, loose) {
  const s = sides[i],
    out = G['s' + i].x,
    up = G['k' + i].x,
    d = loose * (1 - ease((abs(P['tp' + i]) - 0.9) / 0.4));
  inside(
    M,
    hub,
    s * P['tx' + i] + d * 0.45 * out,
    P['ty' + i] + d * 0.4 * up,
    s * P['tz' + i],
    P['tp' + i] - d * (up + s * 0.5 * out),
    (s * PI) / 2 - P['tw' + i],
    P['tr' + i],
  );
  M.decompose(carried, carriedTurned, size);
  if (c < 1) {
    boot.lerp(carried, c);
    turned.slerp(carriedTurned, c);
  } else {
    boot.copy(carried);
    turned.copy(carriedTurned);
  }
  const low = lowPoint(SOLES, turned, 9),
    round = 3.2 * c * (1 - c) * P['un' + i] * flat;
  // A boot that goes in or out while he lies passes round the hip, not through it.
  if (round > 0) boot.add(v.set(0, -1, -s).transformDirection(hub).multiplyScalar(round));
  boot.y = max(boot.y, 0.04 * min(1, 2 * c) - low);
}
// Knees out over the toes; straight up when he sits (kn 1).
function aimKnee(P, i, c, flat) {
  pole.set(mix(0.75, 0.3, P.kn), mix(0.66, 1, P.kn), 0.12 * (1 - P.kn));
  const un = P['un' + i],
    o = 1 - un;
  if (un <= 0) return;
  // Folded in: it bends outwards and down, clear of the floor when he lies. On its way there it swings round behind the hoop, on its way to the floor round the outside: never through the line from hip to ankle.
  w.set(mix(0.25, 0.7, flat), mix(-0.2, -0.36, flat), mix(1, -0.7, flat));
  if (c < 1 && flat > 0.5) {
    const p = 1 - c;
    w.multiplyScalar(c * c)
      .add(v.set(2, 0, 0.5).multiplyScalar(2 * p * c))
      .add(v.set(0.9, 0.34, -0.27).multiplyScalar(p * p));
  }
  pole
    .multiplyScalar(o * o)
    .add(v.set(0, 0, 1.2).multiplyScalar(2 * o * un))
    .addScaledVector(w, un * un);
}
