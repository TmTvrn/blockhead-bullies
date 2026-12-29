// The little arm: where its hand has to be, how it gets there without going through him, and the padded glove, on or off.
import { ease } from '../../../../game/src/core/math.js';
import { onChest } from './body.js';
import { around } from './elbow.js';
import { lowest, rest } from './floor.js';
import { BARE, CRANK, GRIP, HEAD, K, MITT, SMALL } from './model.js';
import { E, Q, V } from './numbers.js';
import { SOLID, clear, turnBack } from './shapes.js';
import { GLOVE } from './times.js';
const { acos, exp, hypot, max, min, sin } = Math;
// Only for the length of one call.
const e = E(),
  q = Q(),
  v = V(),
  w = V(),
  d = V(),
  N = V(),
  shoulder = V(),
  goal = V(),
  hand = V(),
  handWas = V(),
  wrist = V(),
  elbow = V();
// From a to b, always the same way round: slerp() takes the shorter one, and that changes while the glove tumbles.
function turned(a, b, k) {
  const dot = max(-0.999, min(0.999, a.dot(b))),
    o = acos(dot),
    x = sin((1 - k) * o) / sin(o),
    y = sin(k * o) / sin(o);
  return a.set(a.x * x + b.x * y, a.y * x + b.y * y, a.z * x + b.z * y, a.w * x + b.w * y).normalize();
}
const inFore = ({ J }, o) => o.multiplyScalar(K).applyQuaternion(J.fore.quaternion).add(J.fore.position);
// Where the palm has to be: on the chest, in the world, on the forearm, on the fist, on the crank, on his own face.
function goalOf(him) {
  const { J, G, P } = him;
  onChest(him, goal.set(P.sx + G.sx.x, P.sy + G.sy.x, P.sz));
  goal.lerp(v.set(P.ux, P.uy, P.uz), P.su);
  if (P.so > 0) goal.lerp(inFore(him, v.set(P.ox, P.oy, P.oz)), P.so);
  if (P.sf > 0) {
    v.set(P.qx, P.qy, P.qz).applyQuaternion(J.fist.quaternion);
    v.y += J.rod.position.y;
    goal.lerp(inFore(him, v), P.sf);
  }
  if (P.sk > 0) {
    v.set(...GRIP)
      .applyQuaternion(J.crank.quaternion)
      .add(w.set(...CRANK));
    goal.lerp(inFore(him, v), P.sk);
  }
  if (P.hs > 0) {
    v.set(P.px, P.py, P.pz).multiplyScalar(HEAD).applyQuaternion(J.head.quaternion).add(J.head.position);
    goal.lerp(v, P.hs);
  }
}
// Neither glove nor wrist goes through him on the way. What lies between goal and wrist (him.shove) changes softly, so the hand never leaps.
function keepOut(him, joint, palm, thick) {
  const { shove } = him;
  w.copy(hand);
  clear(him, w, 0.36);
  d.set(0, palm, 0).applyQuaternion(joint.quaternion);
  w.add(d);
  clear(him, w, thick);
  w.sub(d).sub(goal);
  if (him.cut) shove.next.copy(w);
  else shove.next.lerpVectors(shove.now, w, 1 - exp(-him.past * 26));
  hand.copy(goal).add(shove.next);
}

export function littleArm(him) {
  const { me, J, P } = him,
    joint = P.g ? J.hand : J.glove,
    palm = P.g ? 0.24 * BARE : 0.42 * MITT,
    thick = P.g ? 0.24 : 0.48;
  J.arm.position.copy(onChest(him, shoulder.set(...SMALL)));
  goalOf(him);
  N.set(P.mx, P.my, P.mz).applyQuaternion(J.chest.quaternion);
  q.setFromEuler(e.set(P.gp, P.gy, P.gr));
  hand.copy(goal);
  if (!him.cut) hand.add(him.shove.now);
  for (const n of SOLID) turnBack[n].copy(J[n].quaternion).invert();
  let deep = 0;
  for (let k = 0; k < 4 || (k < 12 && deep < -0.03); k++) {
    hand.y = max(hand.y, 0.36);
    if (k > 1 && handWas.distanceToSquared(hand) < 1e-9) break;
    handWas.copy(hand);
    wrist.copy(hand);
    around(him, shoulder, wrist, N, elbow);
    joint.quaternion.copy(J.wrist.quaternion).multiply(q);
    hand.copy(goal).sub(v.set(0, palm, 0).applyQuaternion(joint.quaternion));
    keepOut(him, joint, palm, thick);
    if (!k) continue;
    joint.position.copy(hand);
    joint.updateMatrix();
    deep = lowest(him, joint, joint.matrix);
    hand.y -= min(0, deep - 0.02);
  }
  J.wrist.position.copy(elbow);
  joint.position.copy(wrist);
  me.miss = hypot(wrist.x - hand.x, wrist.y - hand.y, wrist.z - hand.z);
  J.hand.visible = !!P.g;
  J.glove.visible = true;
  J.mitt.rotation.x = -P.gc * 1.75 + 0.1;
  J.digits.rotation.x = -P.dg * 1.7;
  if (P.g) gloveOff(him);
}
// The glove lies on the floor, or tumbles there from the hand.
function gloveOff(him) {
  const { J, P, gripped } = him,
    { glove } = J,
    h = J.hand.quaternion;
  glove.quaternion.setFromEuler(e.set(P.la, P.lb, P.lc));
  glove.position.set(P.lx, 0, P.lz);
  rest(him, glove, P.ly);
  const on = P.name === 'disarmed' ? 1 - ease((P.s - GLOVE) / 0.2) : 0;
  if (on <= 0) return;
  if (gripped.dot(h) < 0) gripped.set(-h.x, -h.y, -h.z, -h.w);
  else gripped.copy(h);
  glove.quaternion.copy(turned(glove.quaternion, gripped, on));
  glove.position.lerp(wrist, on);
}
