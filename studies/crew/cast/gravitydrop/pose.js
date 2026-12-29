// The pose: plain numbers, new for every picture. The clips write them, joints.js, legs.js and trays.js turn them into joints. Here: what is in it, and the few words the clips use to write it.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { LR, SPOT } from './numbers.js';
import { Q, V } from './tools.js';
const { PI, max, sin } = Math;

// Names that end in 0 or 1 belong to his right or left half.
export const fresh = () => ({
  x: 0, // the hips
  y: 0,
  z: 0,
  rx: 0, // the red block
  ry: 0,
  rz: 0,
  turn: 0, // all of him
  d: 0, // how far the chain has gone to his left
  key: 0,
  shake: 0,
  crack: 0,
  dizzy: 0,
  a0: 0, // the chain below the wheel: outwards, forwards
  a1: 0,
  f0: 0,
  f1: 0,
  up0: 0, // the tray is lifted off its chain
  up1: 0,
  g0: 0, // the crystal hops and turns on its tray
  g1: 0,
  q0: 0,
  q1: 0,
  hold0: 0, // the tray stands on the floor at hx, hz, turned by hw
  hold1: 0,
  hx0: 0,
  hx1: 0,
  hz0: 0,
  hz1: 0,
  hw0: 0,
  hw1: 0,
  fold0: 0, // the arm is folded in before his face
  fold1: 0,
  wr0: 0, // the wheel turns without the chain
  wr1: 0,
  whip0: 0, // a loose end is bent by its own speed
  whip1: 0,
  low: 0, // his eyes go down behind the wheels
  sad: 0,
  in0: 0, // the pin of the arm comes in
  in1: 0,
  eye: 1, // small eyes, small mouth
  tiny: 0,
  x0: 0, // the boot
  y0: 0,
  z0: 0,
  p0: 0,
  w0: 0.12,
  r0: 0,
  x1: 0,
  y1: 0,
  z1: 0,
  p1: 0,
  w1: 0.12,
  r1: 0,
  // From here on nothing is blended from one clip into the next.
  t: 0,
  calm: 1,
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face
  on: {}, // what happens now, by name: cues.js plays each once
  fl: [], // what flies, see `fling`
  S: {
    off0: false, // the hook is gone
    off1: false,
    drop0: undefined, // seconds since that tray fell
    drop1: undefined,
    whirl: false, // he whirls the right end over his head
    bare: false, // no chain on the wheels
    tight: 0, // the chains do not lag: he spins
    sit: 0, // he sits, and bumps on the floor
    bump: 0,
    nut: false, // the nut of the fidget: in the air (0), on the crystal (1), falling off (2)
    on: 0,
    ny: 0, // how high over the crystal
    no: 0, // seconds since it fell off
    helps: undefined, // seconds: the little ones are there, with fruit instead of crystals
    bareGems: false,
    scatter: 0, // seconds since he burst: the chain, the block
    block: 0,
  },
});
const ALL = Object.entries(fresh()).filter(([, x]) => typeof x === 'number'),
  BLEND = ALL.map(([n]) => n).filter((n) => n !== 't' && n !== 'calm' && n !== 'turn' && !/^h[xzw]/.test(n)),
  LIMB = BLEND.map((n) => /\d$/.test(n));
// One bad number must not stay in him.
export function mend(P) {
  for (const [n, x] of ALL) if (!Number.isFinite(P[n])) P[n] = x;
}
export function fade(P, from, left, limbs) {
  BLEND.forEach((n, i) => {
    P[n] = mix(P[n], from[n], LIMB[i] ? limbs : left);
  });
}

// Of each half, what its numbers and joints are called: HALF[1].x is 'x1', HALF[1].boot is 'bootL'.
export const HALF = [0, 1].map((i) =>
  Object.fromEntries([
    ...'x y z p w r a f up g q hold hx hz hw fold wr whip in off drop'.split(' ').map((n) => [n, n + i]),
    ...'boot leg rod arm wheel hook tray gem'.split(' ').map((n) => [n, n + LR[i]]),
  ]),
);

// ---- words for the poses
export function put(P, i, x = 0, y = 0, z = 0, pitch = 0, roll = 0, yaw = 0.12) {
  const n = HALF[i];
  P[n.x] = x;
  P[n.y] = max(0, y);
  P[n.z] = z;
  P[n.p] = pitch;
  P[n.r] = roll;
  P[n.w] = yaw;
}
// One step of a boot from a to b ([x, z]) while k goes 0..1; stilts swing out a little.
export function step(P, i, a, b, k, up = 0.34) {
  const n = HALF[i],
    s = ease(k),
    h = sin(PI * clamp01(k));
  P[n.x] = mix(a[0], b[0], s) + 0;
  P[n.z] = mix(a[1], b[1], s);
  P[n.y] = up * h;
  P[n.p] = 0.18 * sin(2 * PI * clamp01(k));
}
export function jump(P, h) {
  P.y0 += h;
  P.y1 += h;
}
export function hold(P, i, w, x, z, yaw = 0) {
  const n = HALF[i];
  P[n.hold] = w;
  P[n.hx] = x;
  P[n.hz] = z;
  P[n.hw] = yaw;
}
// The nut or anything on a tray makes him look: -1 right .. 1 left (from him), as he sees it.
export function look(P, x, y = 0) {
  P.F.look = x;
  P.F.up = y;
}
// Something happens now: cues.js plays it in the first picture that names it.
export function cue(P, name, when = true) {
  if (when) P.on[name] = true;
}
// ---- what blows have taken
export const hooked = ({ J }, i) => !J[HALF[i].hook].userData.off;
// One tray left: that side is always the heavy one, whatever the rest of the pose wants; he leans the other way.
export function burden({ P, lone }) {
  if (!lone) return;
  P.d = 1.15 * lone + 0.4 * P.d;
  P.rz += 0.08 * lone;
  P.x -= 0.1 * lone;
}
// piece = { n: which joint, to: [x, z], lie: how it lies there, up: speed, spin: axis, turns }; `t` seconds in the air.
export function fling(P, t, piece) {
  if (t > 0) P.fl.push({ t, ...piece });
}
export const lies = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
const HOOKS = [
  { n: 'hookR', to: V(-1.7, 0, 5.0), lie: lies(PI / 2, 0.6, 0) },
  { n: 'hookL', to: V(5.2, 0, 3.6), lie: lies(PI / 2, 2.2, 0) },
].map((o) => ({ ...o, up: 17, spin: V(0, 0.4, 1).normalize(), turns: 3 }));
// Hooks, trays and chain on the floor: seconds since each side broke.
export function lost(him, ...since) {
  const { P } = him;
  for (const i of [0, 1]) {
    const t = since[i] ?? 9;
    P.S[HALF[i].off] = t > 0;
    if (t > 0) hold(P, i, 1, ...SPOT[i]);
    if (hooked(him, i)) fling(P, t, HOOKS[i]);
  }
}

// ---- The attack is written for the tray on his right. When a blow has taken that one he hauls the other: the same dance in a mirror.
const SWAP = ALL.flatMap(([n]) => (n.endsWith('0') ? [[n, n.slice(0, -1) + 1]] : [])),
  TURNED = ['x', 'turn', 'rz', 'ry', 'd', 'x0', 'x1', 'r0', 'r1', 'hx0', 'hx1', 'hw0', 'hw1', 'q0', 'q1'];
export const who = (him, i) => (him.other ? 1 - i : i);
export function mirror(P) {
  for (const [a, b] of SWAP) [P[a], P[b]] = [P[b], P[a]];
  for (const n of TURNED) P[n] = -P[n];
  P.F.look = -P.F.look;
}
