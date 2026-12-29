// The big arm: the piston rod slides out when it needs it, the crank turns with the rod. With the latch open the forearm lies on the floor and a stump is left.
import { ease, mix } from '../../../../game/src/core/math.js';
import { along, lean, reach } from './bend.js';
import { jit, onChest } from './body.js';
import { lowest, rest } from './floor.js';
import { BIG, K, OUT, PINION, SLEEVE, THUMB } from './model.js';
import { E, FISTHIGH, Q, UP, UPPERARM, V } from './numbers.js';
import { LATCH } from './times.js';
import { noArm } from './walk.js';
const { PI, max, min, round, sin } = Math;
// Only for the length of one call.
const e = E(),
  q = Q(),
  q2 = Q(),
  lev = Q(),
  one = Q(),
  v = V(),
  w = V(),
  d = V(),
  N = V(),
  N0 = V(),
  want = V(),
  shoulder = V(),
  wrist = V(),
  elbow = V(),
  held = { up: Q(), fore: Q(), fist: Q(), at: V() }; // the arm as he held it, while it leaves
const [SHUT, THUMBUP] = ['shut', 'up'].map((k) => THUMB[k].map((l) => V(...l).normalize()));
function fingers({ J, G, P }) {
  const relax = P.off * (P.name === 'die' ? 0 : 0.42);
  for (let i = 0; i < 3; i++) {
    const c = P['c' + (i > 1 ? 3 : i)] * (1 - relax * (0.8 + 0.15 * i)) - G.fan.x * (0.5 + 0.25 * i);
    J['finger' + i].rotation.x = 0.2 - 0.2 * min(1.02, c);
    J['tip' + i].rotation.x = (-min(1.0, c) * PI) / 2;
  }
  q.setFromUnitVectors(UP, SHUT[0]);
  q2.setFromUnitVectors(UP, THUMBUP[0]);
  J.thumb0.quaternion.copy(q).slerp(q2, P.th);
  q.invert().multiply(one.setFromUnitVectors(UP, SHUT[1]));
  J.thumb1.quaternion.copy(q).slerp(one.identity(), P.th);
}
// To where the pose wants the wrist, on the chest or in the world. Returns how far the rod is out.
function reachOut(him) {
  const { J, P } = him,
    { upper, fore, fist } = J,
    chest = J.chest.quaternion;
  onChest(him, wrist.set(P.kx, P.ky, P.kz));
  wrist.lerp(v.set(P.wx, P.wy + FISTHIGH, P.wz), P.aw);
  wrist.x += jit(P, 67, 0.03) * (1 - P.fl);
  N0.set(P.nx, P.ny, P.nz);
  if (P.aw < 0.99) N0.lerp(v.copy(N0).applyQuaternion(chest), 1 - P.aw);
  // Too far away: the piston lets some rod go. Too near is no trouble, the elbow bends.
  const ext = min(OUT[1], max(P.e, (wrist.distanceTo(shoulder) - UPPERARM) / K - SLEEVE + 0.03));
  J.rod.position.y = SLEEVE + ext;
  for (let k = 0; k < 6; k++) {
    N.copy(N0);
    const hinge = lean(him, 'big', shoulder, wrist, want.subVectors(wrist, shoulder).cross(N), 20);
    reach(shoulder, wrist, UPPERARM, (SLEEVE + ext) * K, hinge, elbow, upper.quaternion, fore.quaternion);
    fore.position.copy(elbow);
    fingers(him);
    // The fist: level with the floor, or on the arm.
    along(lev, v.set(0, -1, 0), w.set(-1, 0, 0));
    lev.premultiply(q.setFromAxisAngle(v.set(1, 0, 0), P.fd)).premultiply(q.setFromAxisAngle(UP, P.fy));
    lev.premultiply(q2.copy(fore.quaternion).invert());
    fist.quaternion.setFromEuler(e.set(P.fp, P.ft, P.fr)).slerp(lev, P.fl);
    // It is stuck in the floor only when it is meant to be.
    if (P.wy * P.aw < -0.02 && !P.bench) break;
    fore.updateMatrix();
    const low = lowest(him, fore, fore.matrix);
    if (low > -0.004) break;
    wrist.y -= low;
  }
  return ext;
}
// The forearm lies on the floor, the stump points where the pose says.
function comesOff(him) {
  const { J, G, P } = him,
    { upper, fore, fist } = J,
    chest = J.chest.quaternion;
  held.up.copy(upper.quaternion);
  held.fore.copy(fore.quaternion);
  held.fist.copy(fist.quaternion);
  held.at.copy(fore.position);
  N.set(-1, 0, 0.2).applyQuaternion(chest);
  v.set(P.vx + G.vx.x, P.vy, P.vz + G.vz.x).normalize();
  along(upper.quaternion, d.copy(v), N);
  if (noArm(him)) {
    // It never rolls over, wherever it points.
    w.set(-0.35, -1, 0.1).normalize().applyQuaternion(chest);
    along(upper.quaternion, d.copy(w), N);
    upper.quaternion.premultiply(q.setFromUnitVectors(w, v));
  }
  fore.quaternion.setFromEuler(e.set(P.da, P.db, P.dc));
  fist.rotation.set(0.35 * P.off, 0, 0);
  fore.position.set(P.dx, 0, P.dz);
}
function lies(him, lent) {
  const { upper, fore, fist } = him.J;
  rest(him, fore, him.P.dy);
  if (lent <= 0) return;
  upper.quaternion.slerp(held.up, lent);
  fore.quaternion.slerp(held.fore, lent);
  fist.quaternion.slerp(held.fist, lent);
  fore.position.lerp(held.at, lent);
  fore.position.y += 0.3 * sin(PI * lent);
  fore.updateMatrix();
  fore.position.y -= min(0, lowest(him, fore, fore.matrix));
}

export function bigArm(him) {
  const { J, G, P } = him,
    // The moment the latch opens the arm is still where he held it: it leaves from there. The same for the glove.
    lent = !P.d ? 1 : P.name === 'disarmed' ? 1 - ease((P.s - LATCH) / 0.26) : 0;
  J.upper.position.copy(onChest(him, shoulder.set(...BIG)));
  let ext = lent > 0 ? reachOut(him) : P.e;
  if (P.d) {
    comesOff(him);
    ext = mix(OUT[0], ext, lent);
  }
  J.rod.position.y = SLEEVE + ext;
  const c = J.crank.rotation;
  c.x = -(ext - OUT[0]) / PINION + G.ck.x + 0.6;
  if (P.ca) {
    const x = -1.7 + 0.5 * G.ck.x - c.x;
    c.x += P.ca * (x - 2 * PI * round(x / (2 * PI)));
  }
  fingers(him);
  if (P.br > 0) J.fist.quaternion.slerp(one.identity(), ease(P.br / 0.6));
  if (P.d) lies(him, lent);
}
