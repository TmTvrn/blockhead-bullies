// The joints: from the numbers of the pose to where every part of him stands. Body first, then the wrist, the boots, legs and arm in between.
// The arm is solved: axle in the hip block, elbow, wrist. The elbow always stands out up and back; `es` < 1 stretches the arm.
// The head may never sink into hips, knees or boots: clear() pushes the wrist outwards when it leans.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { clock } from '../../kit/stuff.js';
import { flung, lowOf } from './flight.js';
import {
  ANKLE,
  BODY,
  BOTTOM,
  CELL,
  CHIN,
  FOOTX,
  FOOTZ,
  HEAD,
  HIPX,
  HIPY,
  HIPZ,
  L1,
  L2,
  MID,
  PATHZ,
  PAVED,
  SHIN,
  SLAB,
  SLABAT,
  SOLE,
  THIGH,
  WEDGE,
} from './model.js';
import { ARM, E, Q, REACH, RIGHT, UNDER, V, YUP, ZUP } from './numbers.js';
const { PI, abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;

// Only for the length of one call.
const e = E(),
  q = Q(),
  bodyQ = Q(),
  headQ = Q(),
  neckQ = Q(),
  slabQ = Q(),
  mastQ = Q(),
  slabAt = V(), // seen from the wrist
  wrist = V(),
  shoulder = V(),
  elbow = V(),
  hip = V(),
  knee = V(),
  ankle = V(),
  side = V(),
  out = V(),
  hang = V(),
  v = V(),
  w = V(),
  X = V(),
  Y = V(),
  Z = V(),
  M = new T.Matrix4();
const FOOT = ['footR', 'footL'],
  LEGS = [
    ['thighR', 'shinR'],
    ['thighL', 'shinL'],
  ],
  MOST = ARM - 0.04; // so far the arm reaches

// A bone drawn hanging down from its joint; `side` is the way its pin lies.
function bone(j, a, b, side) {
  j.position.copy(a);
  Y.subVectors(a, b).normalize();
  X.copy(side).addScaledVector(Y, -side.dot(Y)).normalize();
  Z.crossVectors(X, Y);
  j.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
}
// Everything rings and trembles: `a` = how much, `f` = how fast.
const buzz = (P, a, f, d = 0) => a * P.calm * sin(P.t * f + d);

// Returns how low its lowest corner is.
function body({ J, G, P, corners }) {
  const b = J.body,
    t = P.t,
    wob = P.shake * P.calm;
  b.rotation.set(
    P.rx + G.rx.x + 0.014 * wob * sin(t * 97) + buzz(P, 0.02 * P.ringBody, 88),
    P.ry + 0.012 * wob * sin(t * 71),
    P.rz + G.rz.x + 0.016 * wob * sin(t * 83) + buzz(P, 0.055 * P.ringBody, 79),
    'YXZ',
  );
  bodyQ.setFromEuler(b.rotation);
  const low = lowPoint(corners.body, bodyQ, 0),
    y = BODY[1] + P.y + max(-0.1, G.y.x);
  b.position.set(
    P.x + BODY[2] * sin(P.ry) + buzz(P, 0.05 * P.ringBody, 79),
    mix(max(y, 0.01 - low), -low + max(0, P.y), P.sit),
    P.z + BODY[2] * cos(P.ry),
  );
  return low;
}

// ---- head and slab
// Where the slab hangs, seen from the wrist: set in its groove, buzzing, or swinging on its one wedge.
const PIVOT = V(-WEDGE[0], SLABAT[1] + WEDGE[1], MID),
  AT = V(...SLABAT);
function slabIn({ G, P }) {
  const a = P.hum * P.calm;
  slabQ.setFromAxisAngle(ZUP, -max(0, P.skew + (P.skew > 0.05 ? G.skew.x : 0)));
  slabAt.copy(AT).sub(PIVOT).applyQuaternion(slabQ).add(PIVOT);
  slabAt.y -= abs(0.02 * a * sin(P.t * 83)) + max(0, G.slab.x);
  slabAt.x += 0.03 * a * sin(P.t * 101);
}
// How the head stands. Returns how far its lowest point, or that of the slab, is above the wrist.
function headTurns(him) {
  const { G, P } = him,
    wob = P.shake * P.calm;
  neckQ.setFromEuler(e.set(P.hp + G.hp.x + 0.012 * wob * sin(P.t * 89), P.ry + P.hy, 0));
  if (P.tipx || P.tipz) neckQ.premultiply(q.setFromEuler(TIP.set(P.tipx, 0, P.tipz)));
  headQ
    .copy(neckQ)
    .multiply(q.setFromAxisAngle(ZUP, P.tw + P.hr + G.hr.x + 0.016 * wob * sin(P.t * 77) + buzz(P, 0.06 * P.ring, 92)));
  slabIn(him);
  const deep = lowOf(him, 'head', headQ);
  if (P.bare) return deep;
  q.copy(headQ).multiply(slabQ);
  return min(deep, v.copy(slabAt).applyQuaternion(headQ).y + lowOf(him, 'slab', q));
}
const TIP = new T.Euler();
// Where the wrist has to be, so that the head stands as low as it should.
function placeWrist({ G, P }, deep) {
  const c = cos(P.ry),
    n = sin(P.ry);
  wrist.set(P.wx * c + P.wz * n, P.wy + G.wy.x, -P.wx * n + P.wz * c);
  wrist.x += P.tie * P.x;
  wrist.z += P.tie * P.z;
  wrist.y += P.tie * P.y;
  wrist.x += buzz(P, 0.17 * P.ring * c, 92);
  wrist.z -= buzz(P, 0.17 * P.ring * n, 92);
  wrist.y = mix(wrist.y, P.gap - deep, P.touch);
  wrist.y = max(wrist.y, -deep);
}
// The corners of the head, then those of the slab.
const box = (x, y0, y1, d) =>
    [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [y0, y1].map((y) => V(i * x, y, MID + j * d)))),
  HEADBOX = box(HEAD[0], -HEAD[1], HEAD[1], 1.4),
  BOX = [...HEADBOX, ...box(SLAB[0], -BOTTOM, -CHIN, SLAB[2])];
// Keep block and slab out of hips, knees and boots.
function clear({ J, P }) {
  const at = J.body.position,
    c = cos(P.ry),
    n = sin(P.ry);
  v.set(0, 0, MID).applyQuaternion(headQ).add(wrist).sub(at);
  if (v.x * n + v.z * c < 0.4) return;
  let push = 0;
  for (const corner of P.bare ? HEADBOX : BOX) {
    v.copy(corner).applyQuaternion(headQ).add(wrist);
    const { y } = v;
    v.sub(at);
    const x = v.x * c - v.z * n,
      z = v.x * n + v.z * c;
    if (y < at.y + 0.62) push = max(push, (0.85 - z) * min(1, (at.y + 0.62 - y) / 0.3));
    if (y < 1.75 && P.near < 0.5)
      for (const k of [0, 1])
        if (sides[k] * x > FOOTX - 0.8)
          push = max(push, (P['z' + k] - P.z + FOOTZ - BODY[2] + SOLE[3] + 0.1 - z) * min(1, (1.75 - y) / 0.6));
  }
  if (push > 0) {
    wrist.x += push * n;
    wrist.z += push * c;
  }
}
// The arm is only so long: the wrist comes nearer, or with the head on the floor the body goes along.
function reachWrist({ J, P }, deep) {
  const at = J.body.position,
    least = min(max(1.3, ARM * sqrt(max(0, 1 - P.es * P.es))), MOST);
  for (let i = 0; i < 2; i++) {
    v.subVectors(wrist, at);
    const d = v.length();
    if (d > MOST) {
      v.multiplyScalar((d - MOST) / d);
      if (P.touch > 0.5) at.add(v);
      else wrist.sub(v);
    } else if (d < least && P.touch < 0.5) wrist.copy(at).addScaledVector(v, least / (d || 1));
    wrist.y = max(wrist.y, -deep);
  }
}

// ---- boots and legs
const soleLow = (foot) => lowPoint(UNDER, foot.quaternion, 9);
// Turned about toe or heel, whichever stays down.
function boots({ J, P }) {
  for (const i of [0, 1]) {
    const foot = J[FOOT[i]],
      pitch = P['p' + i],
      yaw = P['w' + i];
    foot.rotation.set(pitch, yaw, P['r' + i], 'YXZ');
    const z = (pitch > 0 ? SOLE[3] : SOLE[1]) * (1 - cos(pitch)),
      lift = 0.07 * P.ringFeet * P.calm * max(0, sin(P.t * 61 + i * PI));
    foot.position.set(
      sides[i] * FOOTX + P['x' + i] + z * sin(yaw),
      P['y' + i] + lift - soleLow(foot),
      FOOTZ + P['z' + i] + z * cos(yaw),
    );
  }
}
// From ankle to hip of leg i, into v. Returns how long that is.
function leg({ J }, i) {
  const foot = J[FOOT[i]];
  ankle.set(0, ANKLE, -0.08).applyQuaternion(foot.quaternion).add(foot.position);
  hip
    .set(sides[i] * HIPX, HIPY, HIPZ)
    .applyQuaternion(bodyQ)
    .add(J.body.position);
  return v.subVectors(hip, ankle).length();
}
// Boots that stand hold him back: the body only goes as far as his legs reach.
function holdBack(him, low, deep) {
  const { J, P } = him,
    at = J.body.position;
  for (let n = 0; n < 4; n++)
    for (const i of [0, 1]) {
      const d = leg(him, i);
      if (d > REACH && P['y' + i] < 0.001) at.sub(v.multiplyScalar((d - REACH) / d));
    }
  at.y = max(at.y, 0.01 - low);
  v.subVectors(wrist, at);
  const d = v.length();
  if (d > MOST) wrist.sub(v.multiplyScalar((d - MOST) / d));
  wrist.y = max(wrist.y, -deep);
}
function legs(him) {
  const { J, P } = him,
    facing = e.set(0, P.ry, 0);
  side.copy(RIGHT).applyEuler(facing);
  for (const i of [0, 1]) {
    const foot = J[FOOT[i]],
      [thigh, shin] = LEGS[i];
    let d = leg(him, i);
    if (d > REACH) {
      foot.position.add(v.multiplyScalar((d - REACH) / d));
      foot.position.y = max(foot.position.y, -soleLow(foot));
      d = leg(him, i);
    }
    d = min(d, THIGH + SHIN - 0.001);
    Y.subVectors(ankle, hip).normalize();
    const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d),
      h = sqrt(max(0, THIGH * THIGH - a * a));
    out.set(sides[i] * mix(0.55, 0.15, P.sit), mix(0.1, 1.4, P.sit), mix(1, 0.2, P.sit)).applyEuler(facing);
    out.addScaledVector(Y, -out.dot(Y)).normalize();
    knee.copy(hip).addScaledVector(Y, a).addScaledVector(out, h);
    bone(J[thigh], hip, knee, side);
    bone(J[shin], knee, ankle, side);
  }
}

// The fork turns towards the wrist; the elbow stands out up and back.
function arm({ J, P }) {
  shoulder.copy(J.body.position);
  v.subVectors(wrist, shoulder);
  w.copy(v).applyQuaternion(q.copy(bodyQ).invert());
  const back = w.z < 0 ? -1 : 1,
    yaw = atan2(w.x * back, abs(w.z)) * ease(hypot(w.x, w.z) / 0.9);
  mastQ.copy(bodyQ).multiply(q.setFromAxisAngle(YUP, yaw));
  J.mast.position.copy(shoulder);
  J.mast.quaternion.copy(mastQ);
  side.copy(RIGHT).applyQuaternion(mastQ);
  // The wrist exactly in the shoulder has no direction: then it is a hair in front of it. No upper arm is longer than L1.
  if (!v.lengthSq()) v.set(0, 0, 1e-4).applyQuaternion(mastQ);
  const D = v.length(),
    along = max(-L1, min(L1, (L1 * L1 - L2 * L2 + D * D) / (2 * D)));
  out.crossVectors(v, side).normalize();
  elbow
    .copy(shoulder)
    .addScaledVector(v, along / D)
    .addScaledVector(out, sqrt(max(0, L1 * L1 - along * along)))
    .addScaledVector(side, buzz(P, 0.12 * P.ringArm, 85));
  bone(J.arm1, shoulder, elbow, side);
  bone(J.arm2, elbow, wrist, side);
}
function head(him) {
  const { J, G, P } = him;
  J.neck.position.copy(wrist);
  J.neck.quaternion.copy(neckQ);
  J.head.position.copy(wrist);
  J.head.quaternion.copy(headQ);
  J.slab.position.copy(slabAt).applyQuaternion(headQ).add(wrist);
  J.slab.quaternion.copy(headQ).multiply(slabQ);
  // Its last wedge is out: the side that still hung falls flat, the head has not moved yet.
  if (P.drop > 0) {
    J.slab.quaternion.slerp(q.identity(), P.drop * P.drop);
    J.slab.position.y = -lowOf(him, 'slab', J.slab.quaternion);
  }
  // The wedges stick in head and lug; with the slab askew the right one still holds.
  for (const s of [1, -1]) {
    const j = s > 0 ? J.wedgeL : J.wedgeR;
    hang.set(s * (WEDGE[0] + max(0, G.wedge.x) + (s > 0 ? P.creep : 0)), SLABAT[1] + WEDGE[1], MID);
    j.position.copy(hang).applyQuaternion(headQ).add(wrist);
    j.quaternion.copy(headQ);
  }
}
// While he rings one sees his head twice more, to the left and right of it.
function ghosts(him) {
  const { me, J, P } = him,
    a = P.ring * P.calm;
  for (const s of [1, -1]) {
    const g = s > 0 ? J.ghostA : J.ghostB;
    g.visible = a > 0.12 && !P.bare;
    if (!g.visible) continue;
    g.position.copy(wrist).add(v.set(cos(P.ry), 0, -sin(P.ry)).multiplyScalar(s * (0.36 * a)));
    g.quaternion.copy(neckQ).multiply(q.setFromAxisAngle(ZUP, P.tw + P.hr - s * 0.09 * a));
    g.position.add(v.set(0, 0, -0.3).applyQuaternion(g.quaternion));
    const low = v.copy(AT).applyQuaternion(g.quaternion).y + lowOf(him, 'slab', g.quaternion) + g.position.y;
    if (low < 0) g.position.y -= low;
  }
  me.thin.opacity = 0.34 * clamp01(P.ring * 1.6);
}

// The path he tamps, and the small one on it.
const PROPS = ['tile0', 'tile1', 'loose0', 'loose1', 'loose2', 'kid'];
function path({ J, P }) {
  for (const n of PROPS) J[n].visible = !!P.props;
  if (!P.props) return;
  const s = P.sc,
    set = (n, x, k) => {
      J[n].position.set(x, 0.002, PATHZ);
      J[n].scale.set(1, max(0.01, k), 1);
      J[n].visible = k > 0.02;
    };
  set('tile0', -CELL * (1 + s), 1 - s);
  set('tile1', -CELL * s, clamp01((1 - P.heap) / 0.8));
  set('loose0', 0, s > 0 || P.heap < 0.21 ? 0 : P.heap);
  set('loose1', CELL * (1 - s), 1);
  set('loose2', CELL * (2 - s), s);
  J.kid.position.set(P.kx, PAVED + P.ky, PATHZ);
  J.kid.rotation.y = 0.7;
}
function face({ me, P, asked }) {
  const { face: f } = me,
    { F } = P,
    flash = clamp01(asked.flash ?? 0),
    paint = me.paint?.shared?.uFlash;
  f.express(F.mood);
  f.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  f.brow = F.brow;
  f.glow = F.glow;
  f.flash = flash;
  f.reduce = !!asked.reduce;
  if (paint) paint.value = flash * (asked.reduce ? 0.02 : 0.1);
}

export function apply(him) {
  const { J, P, live } = him;
  J.all.rotation.y = P.turn;
  clock.value = P.t;
  const low = body(him),
    deep = headTurns(him);
  placeWrist(him, deep);
  clear(him);
  reachWrist(him, deep);
  boots(him);
  if (P.sit < 0.5) holdBack(him, low, deep);
  legs(him);
  arm(him);
  head(him);
  ghosts(him);
  for (const f of P.fl) flung(him, f);
  path(him);
  face(him);
  live.dizzy = P.dizzy;
}
