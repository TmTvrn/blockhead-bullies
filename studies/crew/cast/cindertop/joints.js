// Puts the pose onto his joints: skirt and head, his axis, the boots on the floor, the legs between, and what is loose.
import * as T from 'three';
import { abs, cos, max, min, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { lowPoint, soleCorners } from '../../kit/hull.js';
import { matrixIn } from '../../kit/joints.js';
import { flung, lastDance } from './flights.js';
import { lowOf } from './hulls.js';
import { ANKLE, BLADES, FOOTX, HIP, MID, OUT, REACH, SOLE } from './model.js';
import { Q, V } from './numbers.js';
import { FOOT, left, noBlade, off } from './pose.js';
import { string } from './rope.js';
const { atan2, hypot } = Math;

// Only for the length of one call.
const m0 = new T.Matrix4(),
  X = V(),
  Y = V(),
  Z = V(),
  q = Q(),
  q2 = Q(),
  v = V(),
  w = V(),
  M = new T.Matrix4(),
  N = new T.Matrix4(),
  ONE = V(1, 1, 1),
  SKY = V(0, 1, 0),
  axis = V(),
  qe = new T.Euler();

const UNDER = soleCorners(SOLE, 0.7);
const qBody = Q(); // how his axis stands
const hip = V();
const ankle = V();
// Skirt, blades, head: first, because they decide how far he can lean.
function skirtAndHead(him) {
  const { P, home, J, G } = him,
    { t } = P,
    wob = P.shake * P.calm;
  for (const n in home) {
    J[n].position.copy(home[n]);
    J[n].quaternion.identity();
  }
  J.skirt.rotation.set(P.tz + G.tz.x, 0, -P.tx - G.tx.x);
  q.setFromEuler(J.skirt.rotation);
  J.skirt.quaternion.copy(q).multiply(q2.setFromAxisAngle(SKY, P.spin + G.spin.x));
  him.skirtTurn = P.spin + G.spin.x;
  J.skirt.position.y = -max(0, min(0.12, P.drop + G.drop.x));
  for (const k in BLADES) {
    const blade = J['blade' + k],
      o = max(0, min(1.12, P.open + P['o' + k] + G[k].x));
    blade.quaternion.setFromAxisAngle(SKY, 1.12 * (1 - o));
    blade.visible = !P.rope;
  }
  if (P.gap > 0.001 && off(him, 'buckle') && !P.off)
    for (const [n, e] of [
      ['halfL', 1],
      ['halfR', -1],
    ]) {
      const a = 0.075 * P.gap;
      J[n].quaternion.setFromAxisAngle(SKY, e * a);
      J[n].position.add(v.set(e * 1.8 * sin(a), 0, 1.8 * (cos(a) - 1)));
    } // they turn on the hook at the back
  J.head.quaternion.setFromEuler(qe.set(P.nod + 0.006 * wob * sin(t * 91), P.hy, -P.roll, 'YXZ'));
  J.head.position.x += P.bx;
  J.head.position.z += P.bz;
  J.head.position.y += 1.2 * (abs(P.nod) + abs(P.roll)) * (P.bz || P.roll ? 1 : 0); // a tilted cube rides up on its collar
  J.point.position.y = home.point.y - OUT * P.ext;
}

// All of him that could touch the floor, in the space of his body, with the skirt as it stands: x, y, z after each other. Only for the length of one call; a piece has at most 1200 corners.
const shell = { at: new Float64Array(3 * 8 * 1200), n: 0 };
function add(points, m) {
  const { at } = shell,
    e = m?.elements;
  let { n } = shell;
  for (const { x, y, z } of points) {
    at[n++] = e ? e[0] * x + e[4] * y + e[8] * z + e[12] : x;
    at[n++] = e ? e[1] * x + e[5] * y + e[9] * z + e[13] : y;
    at[n++] = e ? e[2] * x + e[6] * y + e[10] * z + e[14] : z;
  }
  shell.n = n;
}
const onSkirt = (J, joint) => {
  joint.updateMatrix();
  return M.multiplyMatrices(J.skirt.matrix, joint.matrix);
};
function takeShell(him) {
  const { corners, J, P } = him;
  shell.n = 0;
  J.head.updateMatrix();
  add(corners.head, J.head.matrix);
  if (P.off) {
    add(corners.body);
    return;
  }
  J.skirt.updateMatrix();
  add(him.shell.halfL, onSkirt(J, J.halfL));
  add(him.shell.halfR, onSkirt(J, J.halfR));
  if (P.rope) return;
  for (const k in BLADES) {
    const n = 'blade' + k;
    if (!P.fl.some((f) => f.n === n)) add(corners[n], onSkirt(J, J[n]));
  }
}
// How far his axis can go over to x, z on his point before the shell is on the floor; `high` = how high the middle of his body is.
function roomToLean(x, z, high, th) {
  const { at, n } = shell;
  let least = Infinity;
  for (let i = 0; i < n; i += 3) {
    const r = at[i] * x + at[i + 2] * z;
    if (!(r > 0.5)) continue;
    const steep = (at[i + 1] + high) / r;
    if (steep > least + 1e-9) continue; // the arctangent is dear, and only the lowest corners count
    least = min(least, steep);
    th = min(th, atan2(at[i + 1] + high, r));
  }
  return th;
}
// The lowest corner of the shell when it is turned by q (the sum of Vector3.applyQuaternion) and lifted.
function lowOfShell({ x, y, z, w }, lift) {
  const { at, n } = shell;
  let low = 0;
  for (let i = 0; i < n; i += 3) {
    const a = at[i],
      b = at[i + 1],
      c = at[i + 2],
      tx = 2 * (y * c - z * b),
      ty = 2 * (z * a - x * c),
      tz = 2 * (x * b - y * a);
    low = min(low, b + w * ty + z * tx - x * tz + lift);
  }
  return low;
}

// His axis. On the point it turns about the tip, on his boots about the hips.
function body(him) {
  const { P, J, G, corners } = him,
    { t } = P,
    wob = P.shake * P.calm,
    loose = P.flat ? 0 : 1,
    high = mix(MID + P.dy + max(-0.1, G.y.x), MID - OUT * (1 - P.ext), P.tip);
  let lx = P.lx + G.lx.x * loose + 0.012 * wob * sin(t * 83),
    lz = P.lz + G.lz.x * loose + 0.012 * wob * sin(t * 97),
    th = hypot(lx, lz);
  if (th > 1e-5) {
    lx /= th;
    lz /= th;
  } else {
    lx = 0;
    lz = 1;
  }
  takeShell(him);
  if (P.tip > 0.5 && !P.flat && !P.dead) th = roomToLean(lx, lz, high, th);
  qBody.setFromAxisAngle(axis.set(lz, 0, -lx), th).multiply(q2.setFromAxisAngle(SKY, P.yaw));
  v.set(0, high, 0);
  w.copy(v).applyQuaternion(qBody);
  v.lerp(w, P.tip);
  J.body.position.set(P.x + v.x, P.y + v.y, P.z + v.z);
  J.body.quaternion.copy(qBody);
  let low = lowOfShell(qBody, J.body.position.y);
  if (P.tip > 0.05)
    for (const p of corners.point) {
      v.copy(p).y += J.point.position.y;
      low = min(low, v.applyQuaternion(qBody).y + J.body.position.y);
    }
  if (low < 0) J.body.position.y -= low;
}

// A boot on the floor, turned about toe or heel, or in the air with his body. True if he stands on it.
function boot(him, i) {
  const { P, J } = him,
    n = i ? 'footL' : 'footR',
    f = FOOT[i],
    { position, quaternion } = J[n],
    pitch = P[f.p],
    a = P[f.a];
  quaternion.setFromEuler(qe.set(pitch, P[f.w], 0, 'YXZ'));
  const c = pitch > 0 ? SOLE[3] : SOLE[1];
  position
    .set(sides[i] * FOOTX + P[f.x], P[f.y] - lowPoint(UNDER, quaternion, 9), P[f.z])
    .add(v.set(0, 0, c * (1 - cos(pitch))).applyAxisAngle(SKY, P[f.w]));
  if (a > 0) {
    q.set(P[f.qx], P[f.qy], P[f.qz], P[f.qw]).normalize().premultiply(qBody);
    w.set(P[f.ax], P[f.ay] - MID, P[f.az])
      .applyQuaternion(qBody)
      .add(J.body.position)
      .sub(v.set(0, ANKLE, 0).applyQuaternion(q));
    position.lerp(w, a);
    quaternion.slerp(q, a);
    const l = lowOf(him, n, quaternion) + position.y;
    if (l < 0) position.y -= l;
  }
  return a < 0.02 && P[f.y] < 0.001;
}
// Finds hip and ankle of leg i; the answer is how far they are apart, v the way from one to the other.
function reach({ J }, i) {
  const foot = i ? J.footL : J.footR;
  ankle.set(0, ANKLE, 0).applyQuaternion(foot.quaternion).add(foot.position);
  hip
    .set(sides[i] * HIP[0], HIP[1] - MID, 0)
    .applyQuaternion(qBody)
    .add(J.body.position);
  return v.subVectors(hip, ankle).length();
}
// Legs too short for the wish? A standing boot pulls him down to it, one in the air comes along.
function boots(him) {
  const { P, J } = him,
    standsR = boot(him, 0),
    standsL = boot(him, 1);
  if (P.tip < 0.5 && !P.dead)
    for (let n = 0; n < 4; n++)
      for (let i = 0; i < 2; i++) {
        const d = reach(him, i);
        if (d > REACH && (i ? standsL : standsR)) J.body.position.sub(v.multiplyScalar((d - REACH) / d));
      }
  for (let i = 0; i < 2; i++) {
    const d = reach(him, i);
    if (d > REACH && !P.dead) {
      (i ? J.footL : J.footR).position.add(v.multiplyScalar((d - REACH) / d));
      reach(him, i);
    }
    leg(him, i ? J.legL : J.legR, i ? J.hipL : J.hipR);
  }
}
function leg({ P }, leg, socket) {
  leg.position.copy(ankle);
  Y.set(0, 1, 0).applyQuaternion(qBody).multiplyScalar(0.25).add(hip).sub(ankle).normalize();
  X.set(1, 0, 0).applyQuaternion(qBody);
  X.addScaledVector(Y, -X.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  leg.quaternion.setFromRotationMatrix(m0.makeBasis(X, Y, Z));
  socket.quaternion.copy(qBody).invert().multiply(leg.quaternion);
  if (P.dead) socket.quaternion.identity();
}

// Behind the two halves of his skirt: they stay where his boots hold them.
function holdHalves({ P, J }) {
  J.skirt.updateMatrix();
  M.copy(J.skirt.matrix).invert();
  ['halfR', 'halfL'].forEach((n, i) => {
    const h = P.hold[i];
    if (!h.off) N.compose(h.p, h.q, ONE).premultiply(M).decompose(J[n].position, J[n].quaternion, w);
  });
}
// What has come off flies on its own, from where it would be if it had not.
function flyAway(him) {
  const { P, J, own } = him;
  for (const f of P.fl) {
    own[f.n] ??= { p: V(), q: Q() };
    matrixIn(J.all, J[f.n], M).decompose(own[f.n].p, own[f.n].q, w);
  }
  for (const f of P.fl) flung(him, f);
  if (P.boom) lastDance(him, P.boom);
}
function light(him) {
  const { P, me, lights, live } = him,
    { t } = P;
  lights.cracks.visible = P.crack > 0.02;
  if (lights.cracks.visible) {
    const k = P.crack * (0.8 + 0.3 * sin(t * 51));
    lights.cracks.material.color.setRGB(2.1 * k, 0.62 * k * (0.6 + 0.6 * min(1, k)), 0.03 * k);
  }
  const few = !P.rope && !P.off && left(him).length < 3,
    blur = few ? clamp01((abs(P.w) - 4) / 14) : 0;
  for (const k in BLADES) {
    const m = me.fans[k];
    m.visible = blur > 0.02 && !noBlade(him, k);
    m.scale.x = P.w < 0 ? -1 : 1;
    m.material.opacity = 0.8 * blur;
  }
  Object.assign(live, { spin: P.off || P.rope || few ? 0 : P.w, dizzy: P.dizzy });
}
function showFace({ P, me, asked }) {
  const { F } = P,
    { face } = me,
    flash = clamp01(asked.flash ?? 0);
  face.express(F.mood);
  face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  const shine = me.paint?.shared?.uFlash;
  if (shine) shine.value = flash * (asked.reduce ? 0.02 : 0.1);
}

export function apply(him) {
  const { P, J, G, me } = him;
  skirtAndHead(him);
  body(him);
  boots(him);
  if (P.hold) holdHalves(him);
  J.key.rotation.z = clickKey(P.t, { every: 1.3 }) * (P.rope || P.dead ? 0 : 1) + P.key + (P.keyTurn ?? 0) + G.key.x;
  if (P.fl.length) flyAway(him);
  J.kid.visible = false;
  me.kids.visible = me.rope.cord.mesh.visible = !!P.rope;
  if (P.rope) string(him);
  light(him);
  showFace(him);
}
