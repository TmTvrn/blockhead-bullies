// The pose: plain numbers that a clip writes and joints.js puts onto his joints. And the small tools for writing it.
import * as T from 'three';
import { cos, max, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { BLADES, HIP } from './model.js';
import { Q, V } from './numbers.js';
const { atan2 } = Math;

// Only for the length of one call.
const v0 = V(),
  qa = Q(),
  qb = Q(),
  m0 = new T.Matrix4(),
  X = V(),
  Y = V(),
  Z = V();

// What the pose calls the fields of boot i: x0, y0 .. or x1, y1 ..
export const FOOT = [0, 1].map((i) =>
  Object.fromEntries(['x', 'y', 'z', 'p', 'w', 'a', 'ax', 'ay', 'az', 'qx', 'qy', 'qz', 'qw'].map((n) => [n, n + i])),
);
// A boot on the floor: x, y, z, pitch p, turned out by w. In the air by a (0..1): there its ankle is at ax, ay, az, turned by q, seen from his body.
const footOf = (i) => {
  const o = {};
  for (const n in FOOT[i]) o[n + i] = 0;
  return Object.assign(o, { ['w' + i]: sides[i] * 0.3, ['ax' + i]: sides[i] * 0.98, ['ay' + i]: 1.77, ['qw' + i]: 1 });
};
const BLANK = {
  x: 0,
  z: 0,
  y: 0,
  dy: 0,
  lx: 0,
  lz: 0,
  yaw: 0,
  tip: 0,
  ext: 0,
  flat: 0,
  spin: 0,
  w: 0,
  tx: 0,
  tz: 0,
  drop: 0,
  open: 1,
  oA: 0,
  oB: 0,
  oC: 0,
  hy: 0,
  nod: 0,
  roll: 0,
  bx: 0,
  bz: 0,
  key: 0,
  shake: 0,
  dizzy: 0,
  crack: 0,
  sad: 0,
  gap: 0,
  ...footOf(0),
  ...footOf(1),
  t: 0,
  calm: 1,
};
export const fresh = () => ({
  ...BLANK,
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face
  on: {}, // what has happened by now, see cues.js
  fl: [], // what flies, see flights.js
});
// ---- wishes
export const put = (P, i, x, z, y = 0, pitch = 0, yaw = sides[i] * 0.3) => {
  P['x' + i] = x;
  P['z' + i] = z;
  P['y' + i] = max(0, y);
  P['p' + i] = pitch;
  P['w' + i] = yaw;
};
// First position: heels together, toes out.
export const first = (P, k = 1) => {
  for (const i of [0, 1]) {
    P['x' + i] = mix(P['x' + i], -sides[i] * 0.23, k);
    P['w' + i] = mix(P['w' + i], sides[i] * 0.5, k);
  }
};
export const air = (P, i, k, x, y, z, q) => {
  const f = FOOT[i],
    a = P[f.a],
    u = a > 0 ? k : 1;
  P[f.ax] = mix(P[f.ax], x, u);
  P[f.ay] = mix(P[f.ay], y, u);
  P[f.az] = mix(P[f.az], z, u);
  P[f.qx] = mix(P[f.qx], q.x, u);
  P[f.qy] = mix(P[f.qy], q.y, u);
  P[f.qz] = mix(P[f.qz], q.z, u);
  P[f.qw] = mix(P[f.qw], q.w, u);
  P[f.a] = a + (1 - a) * clamp01(k);
};
export const tuck = (P, k, only) => {
  for (const i of [0, 1])
    if (only === undefined || only === i)
      air(P, i, k, sides[i] * 0.98, 1.79, -0.08, qa.setFromAxisAngle(Y.set(0, 1, 0), sides[i] * 0.12));
};
// A leg stretched out: way = where to (0 front, PI/2 out to its own side), up = angle from hanging down, point = how far the toe is pointed.
export const kick = (P, i, k, way, up, long = 1.7, point = 0.8) => {
  const a = way * sides[i],
    dir = v0.set(sin(up) * sin(a), -cos(up), sin(up) * cos(a));
  Y.copy(dir).negate();
  Z.set(0, sin(up) * cos(a), 1 - (1 - cos(up)) * cos(a));
  Z.addScaledVector(Y, -Z.dot(Y)).normalize();
  X.crossVectors(Y, Z);
  qa.setFromRotationMatrix(m0.makeBasis(X, Y, Z)).multiply(qb.setFromAxisAngle(X.set(1, 0, 0), point));
  air(P, i, k, sides[i] * HIP[0] + dir.x * long, HIP[1] + dir.y * long, dir.z * long, qa);
};
export const cue = (P, name, when) => {
  if (when) P.on[name] = true;
};
export const fling = (P, n, t, to, lie, up = 14, turnAxis = [1, 0, 0], turns = 1, w = false) => {
  if (t > 0) P.fl.push({ n, t, to, lie, up, spin: turnAxis, turns, w });
};
export const lean = (P, size, way) => {
  P.lx += size * sin(way);
  P.lz += size * cos(way);
};
// Up on the point: clack, boots off the floor. k 0..1
export const rise = (P, k) => {
  P.ext = ease(k / 0.35);
  P.tip = ease((k - 0.25) / 0.2);
  tuck(P, ease((k - 0.35) / 0.6));
};
// ---- what he has lost. Blades hang on their half; the heavy side is where the others still are.
export const off = ({ J }, n) => !!J[n].userData.off;
const HALFOF = { A: 'halfL', C: 'halfL', B: 'halfR' };
export const noBlade = (him, k) =>
  off(him, 'blade' + k) || off(him, HALFOF[k]) || him.P.fl.some((f) => f.n === 'blade' + k || f.n === HALFOF[k]);
export const left = (him) => Object.keys(BLADES).filter((k) => !noBlade(him, k));
// The side that is still heavy pulls him over and goes round with the skirt. The answer is how much it weighs.
export const lame = (him, k) => {
  const { P } = him,
    blades = left(him),
    size = blades.length === 2 ? 0.045 : blades.length === 1 ? 0.07 : 0;
  if (!size) return 0;
  let x = 0,
    z = 0;
  for (const b of blades) {
    x += sin(BLADES[b]);
    z += cos(BLADES[b]);
  }
  lean(P, size * k, P.spin + atan2(x, z));
  return size;
};
