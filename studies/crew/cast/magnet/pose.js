// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the few words the clips use to write it.
import { mix } from '../../../../game/src/core/math.js';
import { ANKLE, HUB, RAD, SIT } from './model.js';
import { sides } from './numbers.js';
import { CUES } from './times.js';
const { cos, sin } = Math;

// Names that end in 0 or 1 belong to his right or left pole, see put().
export const fresh = () => ({
  hx: 0, // the hub: where, and how it is turned
  hy: HUB,
  hz: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  sx: 0, // the yoke swings, the block nods in it (bp)
  sz: 0,
  sy: 0,
  bp: 0,
  hang: 1, // 1: the yoke hangs straight down, 0: it is fast in the hub
  lever: 0.55,
  hum: 0, // the rings at his soles
  buzz: 0, // he trembles
  w0: RAD,
  y0: 0,
  z0: 0,
  p0: 0,
  q0: 0,
  r0: 0,
  l0: 0,
  w1: RAD,
  y1: 0,
  z1: 0,
  p1: 0,
  q1: 0,
  r1: 0,
  l1: 0,
  air0: 0, // 1: the sole is not on the floor, its place is that of the ankle
  air1: 0,
  // From here on nothing is blended from one clip into the next, see SOLID.
  t: 0,
  calm: 1,
  u: 0, // what effects need: how far the clip is, and its cues
  cue: CUES.none,
  F: { mood: 'smug', x: 0, y: 0, brow: 0, glow: 0 }, // the face
  loot: [], // what each piece does, see loot.js
  jingle: 0, // the loot on him shakes
  only: null, // only this pole hums
  dizzy: 0,
  free: null, // seconds since the arm came off
  pinned: 'pin', // which pin holds it: pin, spare, fly, none
  pin: null, // seconds since the pin was hit out
  screw: null, // the wandering one
  meadow: null, // seconds into the round in which he combs the grass
  stuck: 0, // 1: the crate sticks to his left shoe
  burst: null, // seconds since he burst
  cracks: 0, // how many seams light up
  fix: 0, // the shoes turn as far as they like
  own: 0, // the clip lifts the soles itself
  loosen: 0, // the ball of the ankle gives further
  nail0: 0, // the floor holds the shoe fast
  nail1: 0,
  tip: 0, // he lies on a corner of the block
});
export const SOLID = new Set([
  't',
  'u',
  'calm',
  'burst',
  'jingle',
  'dizzy',
  'only',
  'cracks',
  'fix',
  'own',
  'loosen',
  'meadow',
  'stuck',
  'nail0',
  'nail1',
  'tip',
]);

// ---- wishes. A sole: how far out to his side, how high its lowest point is, how far to the front; pitch, yaw, roll; loose = 1: it hangs from the arm like a hand, y counts from the ankle.
const SOLE = [0, 1].map((i) => ['w', 'y', 'z', 'p', 'q', 'r', 'l'].map((n) => n + i));
export function put(P, i, w, y = 0, z = 0, p = 0, q = 0, r = 0, l = 0) {
  const [nw, ny, nz, np, nq, nr, nl] = SOLE[i];
  P[nw] = w;
  P[ny] = y;
  P[nz] = z;
  P[np] = p;
  P[nq] = q;
  P[nr] = r;
  P[nl] = l;
}
// The same, but only by k of the way.
export function to(P, i, k, w, y = 0, z = 0, p = 0, q = 0, r = 0, l = 0) {
  const [nw, ny, nz, np, nq, nr, nl] = SOLE[i];
  P[nw] = mix(P[nw], w, k);
  P[ny] = mix(P[ny], y, k);
  P[nz] = mix(P[nz], z, k);
  P[np] = mix(P[np], p, k);
  P[nq] = mix(P[nq], q, k);
  P[nr] = mix(P[nr], r, k);
  P[nl] = mix(P[nl], l, k);
}

// A hand on the circle round the hub: a = 0 hangs down, PI/2 points back, PI up, 3/2 PI to the front.
export const swing = (P, i, k, w, long, a, l = 1) =>
  to(P, i, k, w, P.hy - long * cos(a) - ANKLE, P.hz - long * sin(a), 0, 0, 0, l);

// Down on his chin: the arch folds, his poles stand wide.
export function squat(P, k, w = 3.7, z = 0) {
  P.hy = mix(P.hy, SIT, k);
  for (const i of [0, 1]) to(P, i, k, w, 0, z, 0, sides[i] * 0.25);
}

// Which effects belong to this clip, and how far it is.
export function tell(P, u, cue) {
  P.u = u;
  P.cue = cue;
}
