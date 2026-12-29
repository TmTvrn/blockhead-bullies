// The pose: plain numbers, new for every picture. The clips write them, joints.js and legs.js turn them into joints. Here: what is in it, and the few words the clips use to write it.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { HIGH } from './model.js';
import { REST, TAU } from './numbers.js';
const { PI, round, sin } = Math;

// Names that end in 0 or 1 belong to his right or left leg, x is outwards:
// fx fy fz fp fw fr = the boot; fk: a boot in the air goes over in one arc, although heel and tip change places. L = how far the rod is out, jet = steam.
// po = 1: the boot hangs `re` from the axle at angle `al` (0 down, PI/2 forward, PI up).
// aw = how much the thigh points where ax, ay, az say (the stump that is left), sl = the hip slides out on its axle.
export const fresh = () => ({
  x: 0,
  h: HIGH, // how high the body hangs
  z: 0,
  rx: 0, // round its axle, may go all the way
  ry: 0,
  rz: 0,
  tz: 0, // a shiver between his hips
  gx: 0, // all of him over the ground
  gy: 0,
  gz: 0,
  gw: 0,
  shake: 0,
  pad: 0, // the pad on his lid is pressed down
  seam: 0,
  rat: 0, // he rattles
  swell: 0,
  kn: 0, // knees turned outwards
  fx0: 0,
  fy0: 0,
  fz0: 0,
  fp0: 0,
  fw0: 0.12,
  fr0: 0,
  fk0: 0,
  L0: REST,
  po0: 0,
  al0: 0,
  re0: 3,
  jet0: 0,
  sl0: 0,
  fx1: 0,
  fy1: 0,
  fz1: 0,
  fp1: 0,
  fw1: 0.12,
  fr1: 0,
  fk1: 0,
  L1: REST,
  po1: 0,
  al1: 0,
  re1: 3,
  jet1: 0,
  sl1: 0,
  // From here on nothing is blended from one clip into the next, see SOLID.
  aw0: 0,
  ax0: 0.3,
  ay0: 0.7,
  az0: 0.6,
  aw1: 0,
  ax1: 0.3,
  ay1: 0.7,
  az1: 0.6,
  sx: 0, // the shadow that comes first: where, how wide, how dark
  sz: 0,
  sr: 0,
  sk: 0,
  t: 0,
  calm: 1,
  dizzy: 0,
  sad: 0,
  help: 0, // the lift: the lamp is lit, and the little one hops, tilts and trembles
  lit: 0,
  py: 0,
  pt: 0,
  pd: 0,
  fly: 0, // he has burst
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face
  off: [-1, -1], // seconds since the leg came off (-1: on)
  ft: [-1, -1], // seconds since it began to topple
  nudge: [0, 0], // how far his stump pushes it over
  pin: [0, 0], // 1: the pin flies by itself
  fl: [], // what flies: [seconds, piece], see `fling`
});
const SOLID = new Set('aw0 ax0 ay0 az0 aw1 ax1 ay1 az1 sx sz sr sk t calm dizzy sad help lit py pt pd fly'.split(' ')),
  BLEND = Object.entries(fresh()).flatMap(([n, x]) => (typeof x === 'number' && !SOLID.has(n) ? [n] : [])),
  ROUND = new Set(['rx', 'gw', 'al0', 'al1']); // a full turn more or less does not matter
export function fade(P, from, left) {
  for (const n of BLEND) {
    let f = from[n];
    if (ROUND.has(n)) f -= TAU * round((f - P[n]) / TAU);
    P[n] = mix(P[n], f, left);
  }
}

// ---- words for the poses
// Of each leg, what its numbers are called: LEG[1].x is 'fx1'.
export const LEG = [0, 1].map((i) =>
  Object.fromEntries([
    ...['x', 'y', 'z', 'p', 'w', 'r', 'k'].map((n) => [n, `f${n}${i}`]),
    ...['L', 'po', 'al', 're', 'jet', 'aw', 'ax', 'ay', 'az', 'sl'].map((n) => [n, n + i]),
  ]),
);
export function put(P, i, what) {
  const names = LEG[i];
  if (!names) return; // a bad number is no leg
  for (const k in what) P[names[k]] = what[k];
}
export function both(P, what) {
  put(P, 0, what);
  put(P, 1, what);
}
export function jets(P, k) {
  P.jet0 = P.jet1 = k;
}
// The stump that is left on a hip points there.
export function arm(P, i, k, x, y, z, slide = 0) {
  const { aw, ax, ay, az, sl } = LEG[i];
  P[aw] = 1;
  P[ax] = mix(P[ax], x, k);
  P[ay] = mix(P[ay], y, k);
  P[az] = mix(P[az], z, k);
  P[sl] = mix(P[sl], slide, k);
}
export function lost(P, i, off, topples) {
  P.off[i] = off;
  P.ft[i] = topples;
}
// piece = { n: which joint, to: [x, z], lie: how it lies there, up: speed, spin: axis, turns }
export function fling(P, t, piece) {
  if (t > 0) P.fl.push([t, piece]);
}
// The shiver of the whole family: ten a second, what hangs on him a little later.
export const buzz = (u, late = 0, f = 10) => sin((u - late) * f * TAU);
// 0..1 that starts and stops gently: a boot leaves the floor and comes back without a jerk of the knee.
export const soft = (k, by) => k - (by * sin(TAU * k)) / TAU;
export function step(P, i, u, a, b, [x0, z0], [x1, z1], up = 0.35) {
  const n = LEG[i],
    k = clamp01((u - a) / (b - a)),
    j = soft(k, 0.6);
  P[n.x] = mix(x0, x1, ease(k));
  P[n.z] = mix(z0, z1, ease(k));
  P[n.y] = up * sin(PI * j);
  P[n.k] = 1.2 * P[n.y];
  P[n.p] = 0.3 * sin(TAU * j);
}
// Which leg is gone: 0 or 1, or -1 for none (and for both).
export const lame = ({ J }) => (J.shinL.userData.off ? (J.shinR.userData.off ? -1 : 1) : J.shinR.userData.off ? 0 : -1);
