// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the few words the clips use to write it.
// Everything hangs on where the wrist axle is (wx, wy, wz) and how the head stands on it: `hp` pitches bracket and head, `hy` turns them, `hr` and `tw` turn the head on the bearing behind it.
import { PI, cos, max, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { FOOTX, FOOTZ, WRIST } from './model.js';
const { exp } = Math;

export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  sit: 0, // down on his hip block
  turn: 0,
  wx: WRIST[0],
  wy: WRIST[1],
  wz: WRIST[2],
  tie: 1, // the wrist goes along with the body
  es: 1, // below 1 the arm is stretched
  hp: 0.05,
  hy: 0,
  hr: 0,
  tw: 0,
  tipx: 0, // the head tips on its lower edge
  tipz: 0,
  touch: 0, // the head stands on the floor, `gap` above it
  gap: 0,
  near: 0, // it may come close to the boots
  ring: 0, // how much head, arm, body and boots ring
  ringArm: 0,
  ringBody: 0,
  ringFeet: 0,
  hum: 0, // the slab rattles in its groove
  shake: 0,
  skew: 0, // it hangs askew on one wedge
  dizzy: 0,
  bare: 0, // no slab under his chin
  props: 0, // the path and the small one: how far it has come, how much of the heap is left, where he stands
  sad: 0,
  sc: 0,
  heap: 1,
  kx: 0,
  ky: 0,
  drop: 0, // the slab falls flat, 0..1
  creep: 0, // a wedge works itself out
  dead: 0,
  t: 0,
  calm: 1,
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face
  on: {}, // what is happening just now, see cues.js
  fl: [], // what flies about, see flight.js
  // His right boot (0) and his left (1): place, pitch, where it points, roll.
  x0: 0,
  y0: 0,
  z0: 0,
  p0: 0,
  w0: -0.16,
  r0: 0,
  x1: 0,
  y1: 0,
  z1: 0,
  p1: 0,
  w1: 0.16,
  r1: 0,
});

// Not blended from one clip into the next, and what goes the short way round.
export const SOLID = new Set(['t', 'calm', 'bare', 'props', 'dead', 'sc', 'heap', 'kx', 'ky', 'near']),
  ROUND = new Set(['tw', 'turn', 'hp']);

// A boot: where it is, how high, how it is turned.
export function put(P, i, z, y = 0, pitch = 0, x = 0, yaw = sides[i] * 0.16, roll = 0) {
  P['x' + i] = x;
  P['y' + i] = max(0, y);
  P['z' + i] = z;
  P['p' + i] = pitch;
  P['w' + i] = yaw;
  P['r' + i] = roll;
}

// A stance is [x, z, facing, wider]. `go` steps from one to the next, one boot after the other, and takes body and head along.
function place(i, [x, z, w, wide = 0]) {
  const d = sides[i] * (FOOTX + wide);
  return [
    x + d * cos(w) + FOOTZ * sin(w) - sides[i] * FOOTX,
    z - d * sin(w) + FOOTZ * cos(w) - FOOTZ,
    w + sides[i] * 0.16,
  ];
}
export function go(P, A, B, k, first = 0, up = 0.34) {
  for (const i of [0, 1]) {
    const u = clamp01((k - (i === first ? 0 : 0.48)) / 0.52),
      s = ease(u),
      a = place(i, A),
      b = place(i, B);
    put(P, i, mix(a[1], b[1], s), up * sin(PI * u), 0.25 * sin(2 * PI * u), mix(a[0], b[0], s), mix(a[2], b[2], s));
    cue(P, 'step' + i + B.join(), u >= 1 && k < 1);
  }
  const s = ease(k);
  P.x += mix(A[0], B[0], s);
  P.z += mix(A[1], B[1], s);
  P.ry += mix(A[2], B[2], s);
}
// Something happens as long as `when` is true; it is heard once, when it begins. The figure at the end of a name says which one.
export function cue(P, name, when) {
  if (when) P.on[name] = true;
}
// A part flies off, t seconds ago, and comes to lie at `to`.
export function fling(P, n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1, start = null, q0 = null) {
  if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns, start, q0 });
}
export function wrist(P, x, y, z) {
  P.wx = x;
  P.wy = y;
  P.wz = z;
}
export const toWrist = (P, x, y, z, k) => wrist(P, mix(P.wx, x, k), mix(P.wy, y, k), mix(P.wz, z, k));

// Down on the hip block, legs out in front and apart, on the heels.
export function seat(P, w) {
  P.sit = w;
  for (const i of [0, 1])
    put(P, i, 1.45 * w, 1.6 * w * (1 - w), -0.52 * w, sides[i] * 0.1 * w, sides[i] * mix(0.16, 0.42, w));
}

// He rings like a bell: strongest in the head, and the same wave arrives in arm, body and boots a little later each time.
export function bell(P, s, last, a = 1) {
  const k = (d) =>
    s - d <= 0
      ? 0
      : a * ease((s - d) / 0.06) * (0.35 + 0.65 * exp(-(s - d) * 0.9)) * (1 - ease((s - last - d * 0.5) / 0.12));
  P.ring = k(0);
  P.ringArm = k(0.16);
  P.ringBody = k(0.36);
  P.ringFeet = k(0.56);
}
