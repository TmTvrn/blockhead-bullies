// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the few words the clips use to write it.
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { BALL } from './model.js';
import { ALL, HIGH } from './numbers.js';
import { OPEN, fist } from './shapes.js';
const { max } = Math;

// Names that end in 0..3 belong to a finger. Where it stands: x y z from its place, p = pitch of the tip. u = how free it is of that; free it goes by its angles: q = yaw, a b c = bone, shank, tip.
export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  rest: 0, // his belly lies on the floor
  level: 0,
  turn: 0,
  nod: 0, // of the mast
  jig: 0,
  spin: 1.2,
  grip: 0,
  sq: 0, // the box squeezed
  held: 0,
  sad: 0, // see mouth.js
  tight: 0,
  air: 0, // he flies: fingers trail behind
  key: 0,
  shake: 0,
  dizzy: 0,
  rx1: 0,
  rz1: 0,
  x0: 0,
  y0: 0,
  z0: 0,
  p0: 0,
  u0: 0,
  q0: 0,
  a0: 1,
  b0: 0,
  c0: 0,
  x1: 0,
  y1: 0,
  z1: 0,
  p1: 0,
  u1: 0,
  q1: 0,
  a1: 1,
  b1: 0,
  c1: 0,
  x2: 0,
  y2: 0,
  z2: 0,
  p2: 0,
  u2: 0,
  q2: 0,
  a2: 1,
  b2: 0,
  c2: 0,
  x3: 0,
  y3: 0,
  z3: 0,
  p3: 0,
  u3: 0,
  q3: 0,
  a3: 1,
  b3: 0,
  c3: 0,
  // From here on nothing is blended from one clip into the next, see SOLID.
  t: 0,
  calm: 1,
  hand: 0, // he rests on the closed hand
  dead: 0,
  rot: 0, // the rotor, besides what its spin makes
  crack: 0,
  ring: 0, // the mark on the floor before the drop, and how far it has closed
  ringK: 0,
  ball: 0, // is it there, where, how far rolled, how much it is held
  bx: 0,
  by: 0,
  bz: -2.9,
  br: 0,
  bhold: 0,
  hut: 0, // is it there, how squeezed
  hsq: 0,
  rox: 0, // its roof
  ry1: 0,
  rt: 0,
  play: 0, // the second of the round of its two little ones, see guests.js
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face
  on: {}, // what happens now, see cues.js
  fl: [], // what flies, see pieces.js
});
export const SOLID = new Set(
  't calm hand dead rot crack ring ringK ball bx by bz br bhold hut hsq rox ry1 rt play'.split(' '),
);

// ---- the words. P = the pose, i = which finger
const names = (...parts) => ALL.map((i) => parts.map((n) => n + i)),
  PLACE = names('x', 'y', 'z', 'p'),
  SHAPE = names('q', 'a', 'b', 'c'),
  FREE = ALL.map((i) => 'u' + i);
export function plant(P, i, x, z, y = 0, p = 0) {
  const [nx, ny, nz, np] = PLACE[i];
  P[nx] = x;
  P[ny] = max(0, y);
  P[nz] = z;
  P[np] = p;
}
// Off the floor, u how much, into this shape. What a finger that still stands had for a shape does not count.
export function free(P, i, u, shape) {
  u = clamp01(u);
  if (u <= 0) return;
  const w = P[FREE[i]] <= 0 ? 1 : u;
  for (let n = 0; n < 4; n++) P[SHAPE[i][n]] = mix(P[SHAPE[i][n]], shape[n], w);
  P[FREE[i]] = max(P[FREE[i]], u);
}
// All four, in one shape or each in its own.
export function every(P, u, l) {
  for (const i of ALL) free(P, i, u, Array.isArray(l[0]) ? l[i] : l);
}

export function clench(P, k) {
  for (const i of ALL) free(P, i, 1, fist(i, typeof k === 'function' ? k(i) : k));
}

// Adds to the angles.
export function bend(P, i, a, b = a, c = b) {
  P['a' + i] += a;
  P['b' + i] += b;
  P['c' + i] += c;
}

export function lift(P, h) {
  P.y += h;
  for (const i of ALL) P['y' + i] += h;
}

export function shift(P, x, z) {
  P.x += x;
  P.z += z;
  for (const i of ALL) {
    P['x' + i] += x;
    P['z' + i] += z;
  }
}

export function cue(P, name, when) {
  if (when) P.on[name] = true;
}

// Throws a joint off him, t = seconds since: where it ends, how it lies there, how high it goes, about which axis and how often it turns on the way.
export function fling(P, n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) {
  if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
}

export function ball(P, x, z, y = 0, roll = z / BALL) {
  P.ball = 1;
  P.bx = x;
  P.bz = z;
  P.by = y;
  P.br = roll;
}

// Is the grip pin still in his belly?
export const hasPin = (P) => !P.fl.some((f) => f.n === 'pin');
// What a blow has really taken: without the collar the blades slip and he only gets as far as a hop; without the pin the hand does not close, it plops.
export const slips = ({ J }) => !!J.nut.userData.off;
export const limp = ({ J }) => !!J.pin.userData.off;
export const high = (him) => (slips(him) ? 0.75 : HIGH);
export function sagging(him, k) {
  const { P } = him;
  if (limp(him)) for (const i of ALL) free(P, i, 0.42 * k, OPEN);
}
