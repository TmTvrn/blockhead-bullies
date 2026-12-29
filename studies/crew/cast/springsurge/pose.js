// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the few words the clips use to write it.
import { beat, cos, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { HOME, IN, OUT, WIDE } from './numbers.js';
const { exp, min } = Math;

// Numbers by the clock: [[second, value], ...], soft from one to the next.
export function keys(s, K) {
  let i = 0;
  while (i < K.length - 2 && s > K[i + 1][0]) i++;
  return mix(K[i][1], K[i + 1][1], ease((s - K[i][0]) / (K[i + 1][0] - K[i][0])));
}
// A click: fast, and it trembles a little.
export function snap(s, at) {
  const u = s - at;
  return u <= 0 ? 0 : ease(u / 0.07) + 0.16 * sin(u * 46) * exp(-u * 13) * ease(u / 0.07);
}
// Names that end in 0 or 1 belong to his right or left boot: f + x (outwards), y, z, p (toes down), w (toes outwards).
export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  h: 0, // he jumps, boots and all
  fr: 0, // his front plate comes out
  shake: 0,
  tight: 0, // the roll
  // The ribbon, see lay() in band.js.
  wind: 0,
  spin: 0,
  out: OUT,
  q: IN,
  zf: 1.0,
  air: 0,
  up: 0,
  wa: 0, // a wave: height and phase
  wp: 0,
  ha: 0, // a hump: height and place
  hz: 0,
  want: 0, // where the roll must stand, and how much that counts (hold)
  hold: 0,
  melt: 0,
  pile: 0,
  fall: 9,
  ring: 0,
  free: 0,
  raise: 0,
  drop: 0,
  tip: 0,
  shiver: 0,
  sit: 0, // he lies on his back
  off: -1, // seconds since the clamp flew off
  dizzy: 0,
  sigh: 0,
  sad: 0, // the mouth, see face.js
  cart: 0, // it is there, and its clock
  cu: 0,
  away: 0, // how far he has stepped back for it, and turned
  aside: 0,
  die: 0, // seconds since he burst
  t: 0,
  calm: 1,
  k: '', // the phase
  F: { mood: 'smug', look: 0, up: 0, brow: 0, glow: 0, k: 1 }, // the face
  on: {}, // what is happening just now, see cues.js
  fx0: 0,
  fy0: 0,
  fz0: 0,
  fp0: 0,
  fw0: 0,
  fx1: 0,
  fy1: 0,
  fz1: 0,
  fp1: 0,
  fw1: 0,
});
// Not blended from one clip into the next.
export const SOLID = new Set([
  't',
  'calm',
  'off',
  'cart',
  'cu',
  'die',
  'spin',
  'free',
  'pile',
  'fall',
  'wp',
  'hz',
  'want',
  'hold',
  'sad',
  'melt',
]);

// One whole empty turn of the key for every stamp: it runs on by itself and catches nothing.
export const whirl = (s, ats, T = 0.6) => ats.reduce((n, at) => n + 1 - (1 - clamp01((s - at) / T)) ** 2.4, 0);
// A boot (or both) goes by k of the way to where `o` says.
export const FOOT = [
  { x: 'fx0', y: 'fy0', z: 'fz0', p: 'fp0', w: 'fw0' },
  { x: 'fx1', y: 'fy1', z: 'fz1', p: 'fp1', w: 'fw1' },
];
export function foot(P, i, o, k = 1) {
  if (!(k > 0)) return;
  k = min(1, k);
  const names = FOOT[i];
  for (const n in o) P[names[n]] = mix(P[names[n]], o[n], k);
}
export function feet(P, o, k) {
  foot(P, 0, o, k);
  foot(P, 1, o, k);
}
// Something happens as long as c is true; it is heard once, when it begins. The figure at the end of a name says which one.
export function cue(P, n, c = true) {
  if (c) P.on[n] = true;
}

// One stamp with foot i (1 = left) that comes down at `at`: he leans off it, lifts it, drops everything on it.
export function stamp(P, s, at, i, size = 1, lead = 0.26) {
  const up = beat(s, at - lead, at - 0.07, at - 0.05, at),
    hit = beat(s, at - 0.01, at + 0.03, at + 0.05, at + 0.2),
    d = i ? 1 : -1;
  P.rz += d * 0.19 * up * size - d * 0.05 * hit;
  P.y += 0.16 * up * size - 0.13 * hit * size;
  P.x -= d * 0.2 * up * size;
  foot(P, i, { y: 0.44 * size, p: -0.16 }, up);
  if (s > at && s < at + 0.5) P.on['stamp' + i + '-' + at] = true;
  return hit;
}

// One small step of foot i from where it is to `o`: first the weight goes over to the other leg, then it lifts, moves and lands.
export function step(P, s, at, i, o, T = 0.12, lift = 0.2, lean = 1) {
  const n = clamp01((s - at) / T),
    d = i ? 1 : -1,
    w = beat(s, at - 0.1, at + 0.02, at + T, at + T + 0.16) * lean;
  foot(P, i, o, ease(n));
  P['fy' + i] += lift * hop(n);
  P.x -= 0.17 * d * w;
  P.rz += 0.1 * d * w;
}
// His legs give way one after the other and come home the same way. Returns how much he may sag: only after the second one has landed.
export function sprawl(P, s, a, b) {
  step(P, s, a, 0, WIDE);
  step(P, s, a + 0.22, 1, WIDE);
  step(P, s, b, 1, HOME);
  step(P, s, b + 0.2, 0, HOME);
  return ease((s - a - 0.32) / 0.22) * (1 - ease((s - b + 0.05) / 0.35));
}

// All tension gone: he hangs on his own legs like washing.
export function limp(P, t, w, w0 = w) {
  const s = sin(t * 2.6),
    c = cos(t * 2.6);
  P.shake *= 1 - w0;
  P.y = mix(P.y, -0.3 + 0.04 * c, w);
  P.rx = mix(P.rx, 0.19 + 0.06 * c, w);
  P.rz += 0.17 * s * w;
  P.x += 0.16 * s * w;
  P.fr = 0.1 * w;
  P.wind = mix(P.wind, 0, w0);
  P.F.look = 0.4 * s * w;
}
