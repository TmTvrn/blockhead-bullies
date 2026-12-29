// His legs, solved from positions: thigh and shin close the triangle hip, knee, ankle, and the rod slides in its cylinder by whatever length the pose wishes. A leg without him stands, thinks and topples over.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { lowPoint, soleCorners } from '../../kit/hull.js';
import { ANKLE, FOOT, HIP, OUT, SOLE, THIGH } from './model.js';
import { LONG, MORE, SHORT, sideOf } from './numbers.js';
import { LEG } from './pose.js';
import { FALL } from './times.js';
const { PI, abs, atan2, cos, exp, hypot, max, min, sign, sin, sqrt, tanh } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();

const EX = V(1, 0, 0),
  EY = V(0, 1, 0),
  EZ = V(0, 0, 1),
  ONE = V(1, 1, 1),
  PART = sideOf.map((n) => ({
    axle: 'axle' + n,
    thigh: 'thigh' + n,
    shin: 'shin' + n,
    rod: 'rod' + n,
    foot: 'foot' + n,
    pin: 'pin' + n,
  }));
// Only for the length of one call.
const v = V(),
  w = V(),
  q = Q(),
  qs = Q(),
  e = new T.Euler();
// The leg that is being worked out.
const hip = V(),
  knee = V(),
  ankle = V(),
  along = V(), // from hip to ankle
  across = V(), // out of the plane of the triangle, which holds the far side of the axle; OUT beside the boot
  up = V(), // the way a part points
  footAt = V(),
  footTurn = Q(),
  // as it stood when its pin went
  was = { foot: V(), turn: Q(), knee: V(), across: V() };

const xAxis = V(),
  zAxis = V();
function stand(m, at, x, y) {
  xAxis.copy(x).addScaledVector(y, -x.dot(y)).normalize();
  zAxis.crossVectors(xAxis, y);
  return m.makeBasis(xAxis, y, zAxis).setPosition(at);
}
const hipOf = ({ P, hips, middle }, i, out) =>
  out
    .set(sides[i] * (HIP + P[LEG[i].sl]), 0, 0)
    .applyQuaternion(hips)
    .add(middle);

const UNDER = soleCorners(SOLE);
function placeBoot(him, i) {
  const { P, corners } = him,
    n = LEG[i],
    s = sides[i],
    hangs = P[n.po],
    pitch = P[n.p];
  footTurn.setFromEuler(e.set(pitch, s * P[n.w], s * P[n.r], 'YXZ'));
  const low = lowPoint(UNDER, footTurn, 9),
    c = pitch > 0 ? SOLE[3] : SOLE[1];
  footAt.set(s * (FOOT + P[n.x]), P[n.y] + hypot(low, P[n.k]), P[n.z] + c * (1 - cos(pitch)));
  if (hangs > 0) {
    const a = P[n.al],
      r = max(P[n.re] + 0.25, 0.9);
    hipOf(him, i, hip);
    v.set(s * (FOOT - HIP + P[n.x]), -r * cos(a), r * sin(a)).add(hip);
    qs.setFromAxisAngle(EX, -a);
    v.sub(w.set(0, ANKLE, 0).applyQuaternion(qs));
    footAt.lerp(v, hangs);
    footAt.y += 0.75 * sin(PI * hangs);
    footTurn.slerp(qs, hangs);
  }
  // Never under the floor, however it hangs.
  footAt.y = max(footAt.y, -lowPoint(corners[PART[i].foot], footTurn, 9) - P.gy);
}
const flat = V();
// Hip, ankle and the plane between them; the answer is how far apart they are. The plane may lean only so far:
// when the boot comes close under the hip the shin leans by itself, or the whole leg would fall over sideways.
function reach(him, i) {
  hipOf(him, i, hip);
  ankle.set(0, ANKLE, 0).applyQuaternion(footTurn).add(footAt);
  v.subVectors(ankle, hip);
  const side = v.dot(him.across);
  flat.copy(v).addScaledVector(him.across, -side);
  const f = flat.length() || 1e-4;
  flat.divideScalar(f);
  let lean = atan2(side, f) - atan2(sides[i] * OUT, sqrt(max(0, v.lengthSq() - OUT * OUT)));
  if (abs(lean) > 0.3) lean = sign(lean) * (0.3 + 0.15 * tanh((abs(lean) - 0.3) / 0.15));
  across.copy(him.across).multiplyScalar(cos(lean)).addScaledVector(flat, -sin(lean));
  along.copy(flat).multiplyScalar(cos(lean)).addScaledVector(him.across, sin(lean));
  return max(0.3, v.dot(along));
}
const MOST = THIGH + LONG + MORE;
// Legs too short for the wish? A standing boot pulls him down to it.
export function pullDown(him, i) {
  const { P, middle } = him,
    n = LEG[i];
  if (!(P.off[i] < 0 && P[n.po] < 0.5 && P[n.y] < 0.001)) return;
  placeBoot(him, i);
  const d = reach(him, i);
  if (d > MOST - 0.03) middle.addScaledVector(along, d - (MOST - 0.03));
}
// The knee: how far along the line from hip to ankle, how far beside it, from the cosine c of the angle at the hip.
// Straight or folded flat a real knee whips round; the rod gives way a little before that, so c only creeps towards 1 and -1.
function placeKnee(d, shin) {
  let c = (THIGH * THIGH - shin * shin + d * d) / (2 * d * THIGH);
  if (c < -0.8) c = -1 + 0.2 * exp((c + 0.8) / 0.2);
  else if (c > 0.98) c = 1 - 0.02 * exp((0.98 - c) / 0.02);
  v.crossVectors(across, along).normalize();
  knee
    .copy(hip)
    .addScaledVector(along, THIGH * c)
    .addScaledVector(v, THIGH * sqrt(max(0, 1 - c * c)));
}
// Is the knee under the floor, or its knuckle inside the block of body and face? (Its middle sits a quarter unit inwards.)
function inTheWay({ P, middle, turn }, s) {
  if (knee.y < 0.88 - P.gy) return true;
  if (P.fly) return false;
  v.copy(knee)
    .addScaledVector(across, -s * 0.24)
    .sub(middle)
    .applyQuaternion(q.copy(turn).invert());
  return abs(v.x) < 1.5 + 0.58 && abs(v.y) < 1.36 + 0.66 && v.z < 1.5 + 0.66 && v.z > -1.22 - 0.6;
}
const across0 = V(),
  knee0 = V(),
  line = V();
function turnOut(g) {
  across.copy(across0).applyAxisAngle(line, g);
  knee.copy(knee0).applyAxisAngle(line, g).add(hip);
}
// All of the leg turns about the line from hip to ankle: as far as the pose wishes, and farther where the knee would dig into the floor, or its knuckle go into the body or across the face.
function kneeOut(him, i) {
  const { kn } = him.P,
    s = sides[i];
  if (!(kn > 0 || inTheWay(him, s))) return;
  across0.copy(across);
  knee0.copy(knee).sub(hip);
  line.subVectors(ankle, hip).normalize();
  let g = kn || 0.02;
  if (kn) turnOut(s * g);
  for (; g < 1.3 && inTheWay(him, s); g += 0.02) turnOut(s * g);
  if (g >= 1.3) turnOut(s * kn);
}
// The stump points where the pose says, but not into the floor.
function pointStump({ P, hips }, i) {
  const n = LEG[i],
    k = P[n.aw];
  if (!(k > 0)) return;
  v.set(sides[i] * P[n.ax], P[n.ay], P[n.az])
    .normalize()
    .applyQuaternion(hips);
  w.subVectors(knee, hip).normalize().lerp(v, k).normalize();
  const y = (0.86 - hip.y) / THIGH;
  if (w.y < y) {
    const f = sqrt((1 - y * y) / max(1e-6, w.x * w.x + w.z * w.z));
    w.set(w.x * f, y, w.z * f);
  }
  knee.copy(hip).addScaledVector(w, THIGH);
}
export function placeLeg(him, i) {
  const { P, springs, at, ground, hips } = him,
    { axle, thigh, shin, rod, foot, pin } = PART[i],
    on = P.off[i] < 0,
    L = LEG[i].L;
  placeBoot(him, i);
  let d = reach(him, i);
  const over = d - (MOST - 0.01);
  if (over > 0) {
    footAt.addScaledVector(along, -over);
    ankle.addScaledVector(along, -over);
    d = MOST - 0.01;
  }
  placeKnee(d, MORE + max(SHORT, min(LONG, P[L] + springs[L].x)));
  if (on) kneeOut(him, i);
  else {
    was.foot.copy(footAt);
    was.turn.copy(footTurn);
    was.knee.copy(knee).addScaledVector(across, sides[i] * OUT);
    was.across.copy(across);
  }
  pointStump(him, i);
  up.subVectors(knee, hip).normalize();
  w.copy(on ? across : him.across);
  w.addScaledVector(up, -up.dot(w)).normalize();
  stand(at[thigh], hip, w, up).premultiply(ground);
  if (on) {
    at[foot].compose(footAt, footTurn, ONE).premultiply(ground);
    w.copy(knee).addScaledVector(across, sides[i] * OUT);
    up.subVectors(w, ankle).normalize();
    stand(at[shin], w, across, up).premultiply(ground);
    stand(at[rod], ankle, across, up).premultiply(ground);
    at[pin].copy(at[shin]);
  } else standAlone(him, i);
  at[axle].compose(hipOf(him, i, v), hips, ONE).premultiply(ground);
}
// ---- a leg without him: it stands, thinks, and topples over the outer edge of its boot
const ALONE = [FOOT - 0.75, FOOT];
function lowest({ corners }, n, { elements: a }) {
  let y = 1e9;
  for (const p of corners[n]) y = min(y, a[1] * p.x + a[5] * p.y + a[9] * p.z + a[13]);
  return y;
}
function standAlone(him, i) {
  const { P, at } = him,
    { shin, rod, foot, pin } = PART[i],
    s = sides[i],
    off = P.off[i],
    falls = P.ft[i],
    turn = s * mix(0.12, 0.75, tween(falls, 0.1, 0.5)),
    wobble = 0.09 * sin(off * 9) * tween(off, 0, 0.2) * (falls < 0 ? 1 : exp(-falls * 9)),
    down =
      falls <= 0
        ? 0
        : falls < FALL
          ? (PI / 2) * (falls / FALL) ** 2.4
          : PI / 2 - 0.13 * abs(sin((falls - FALL) * 13)) * exp(-(falls - FALL) * 6),
    a = max(P.nudge[i], down),
    long = mix(SHORT + 0.55, SHORT + 0.12, tween(off, 0.2, 1.4)) + MORE,
    edge = s * SOLE[0];
  qs.setFromAxisAngle(EZ, -s * a);
  footTurn.setFromAxisAngle(EY, turn).multiply(qs);
  w.set(edge, 0, 0).applyQuaternion(qs).negate();
  w.x += edge;
  w.applyAxisAngle(EY, turn);
  footAt.set(s * (ALONE[i] + 0.45 * tween(falls, 0.25, 0.75)), 0, 0).add(w);
  at[foot].compose(footAt, footTurn, ONE);
  footAt.y -= lowest(him, foot, at[foot]);
  at[foot].setPosition(footAt);
  ankle.set(0, ANKLE, 0).applyQuaternion(footTurn).add(footAt);
  const lean = wobble * 0.35 * 2 + mix(i ? 0 : 0.5, 0.085, clamp01(a / (PI / 2)));
  qs.setFromAxisAngle(EZ, -s * lean);
  q.setFromAxisAngle(EX, -0.4 * (1 - tween(off, 0, 0.3)));
  qs.premultiply(q).premultiply(footTurn);
  up.set(0, 1, 0).applyQuaternion(qs);
  across.set(1, 0, 0).applyQuaternion(qs);
  knee.copy(ankle).addScaledVector(up, long);
  if (off < 0.16) {
    const k = 1 - tween(off, 0, 0.16);
    footAt.lerp(was.foot, k);
    footTurn.slerp(was.turn, k);
    knee.lerp(was.knee, k);
    across.lerp(was.across, k).normalize();
    ankle.set(0, ANKLE, 0).applyQuaternion(footTurn).add(footAt);
    up.subVectors(knee, ankle).normalize();
    at[foot].compose(footAt, footTurn, ONE);
  }
  stand(at[shin], knee, across, up);
  stand(at[rod], ankle, across, up);
  const sunk = min(0, lowest(him, shin, at[shin]), lowest(him, rod, at[rod]));
  if (sunk < 0) for (const n of [foot, shin, rod]) at[n].elements[13] -= sunk;
  if (!P.pin[i]) at[pin].copy(at[shin]);
}
