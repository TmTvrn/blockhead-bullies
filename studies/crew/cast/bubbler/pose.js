// The pose: plain numbers, new for every picture. The clips write them, joints.js, arms.js, slime.js and burst.js turn them into what one sees. Here: what is in it, and the few words the clips use to write it.
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { CHEEK } from './model.js';
import { long } from './numbers.js';
const { PI, max, sin } = Math;

// Names that end in 0 belong to his right half, in 1 to his left; of a hand x is always outwards.
// fx fy fz fp fw fr = the boot; hx hy hz = where the palm goes, as seen from his tub, ax ay az = where the fingers point, bx by bz = where the palm
// looks, cu = curled, sp = spread; c = air in the cheek, q = it is pressed, g = it hangs.
export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  lift: 0, // both boots are off the floor
  sit: 0,
  s1: 0, // how far the hood stands out of the tub, and the crown out of the hood
  s2: 0,
  c0: 0,
  c1: 0,
  q0: 0,
  q1: 0,
  g0: 0,
  g1: 0,
  spin: 0, // the ring on his head
  rise: 0,
  tip: 0,
  nod: 0,
  shake: 0,
  goo: 0.16, // the slime in its throat
  dome: 1, // the small bubble that always sits there
  elbow: 0, // his left elbow comes forward
  wing: 0, // both elbows stand out
  fx0: -0.92,
  fy0: 0,
  fz0: 0,
  fp0: 0,
  fw0: -0.14,
  fr0: 0,
  hx0: 2.55,
  hy0: -0.34,
  hz0: 0.72,
  ax0: -0.1,
  ay0: -0.35,
  az0: 0.9,
  bx0: -1,
  by0: 0,
  bz0: 0,
  cu0: 0.95,
  sp0: 0,
  fx1: 0.92,
  fy1: 0,
  fz1: 0,
  fp1: 0,
  fw1: 0.14,
  fr1: 0,
  hx1: 2.55,
  hy1: -0.34,
  hz1: 0.72,
  ax1: -0.1,
  ay1: -0.35,
  az1: 0.9,
  bx1: -1,
  by1: 0,
  bz1: 0,
  cu1: 0.95,
  sp1: 0,
  // From here on nothing is blended from one clip into the next, see SOLID.
  t: 0,
  calm: 1,
  light: 0, // in the gaps
  flip: 0, // head over heels in the bubble
  coat: 0, // slime that sticks to him, and how far it has run down
  wet: 0,
  solo: 0, // his left hand holds up one finger
  puffed: 0, // he is about to burst
  dizzy: 0,
  steam: 0,
  leak: 0,
  F: { mood: 'idle', k: 1, look: 0, up: 0, brow: 0, glow: 0 }, // the face
  ball: null, // what he blows, see bubble.js
  dots: [], // small bubbles and drops, see drops.js
  blobs: [],
  bath: null, // the little one, its mud and the clear bubble, see bath.js
  ringOff: -1, // seconds since the ring came off in this clip, and the cheek
  cheekOff: -1,
  burst: -1, // seconds since he burst
});
const SOLID = new Set(
  't calm light flip coat wet solo puffed dizzy steam leak F ball dots blobs bath ringOff cheekOff burst'.split(' '),
);
const BLEND = Object.keys(fresh()).filter((n) => !SOLID.has(n));
// `left` = how much of the other pose still counts.
export function fade(P, from, left) {
  for (const n of BLEND) P[n] = mix(P[n], from[n], left);
}

// ---- words for the poses
// What the numbers and the joints of each half are called: HALF[1].fx is 'fx1', HALF[1].foot is 'footL'.
export const HALF = [0, 1].map((i) =>
  Object.fromEntries([
    ...'fx fy fz fp fw fr hx hy hz ax ay az bx by bz cu sp c q g'.split(' ').map((n) => [n, n + i]),
    ...'foot shin thigh arm fore rod hand fA fB cheek cap'.split(' ').map((n) => [n, n + 'RL'[i]]),
  ]),
);
export function put(P, i, x, z, y = 0, pitch = 0, yaw = 0.14, roll = 0) {
  const { fx, fy, fz, fp, fw, fr } = HALF[i],
    s = sides[i];
  P[fx] = s * (0.92 + x);
  P[fy] = max(0, y);
  P[fz] = z;
  P[fp] = pitch;
  P[fw] = s * yaw;
  P[fr] = s * roll;
}
// `w` = how much of it: the palm goes to `at`, the fingers point along `finger`, the palm looks along `palm`.
export function hand(P, i, w, at, finger, palm, curl = 0.3, spread = 0) {
  const { hx, hy, hz, ax, ay, az, bx, by, bz, cu, sp } = HALF[i];
  P[hx] = mix(P[hx], at[0], w);
  P[hy] = mix(P[hy], at[1], w);
  P[hz] = mix(P[hz], at[2], w);
  P[ax] = mix(P[ax], finger[0], w);
  P[ay] = mix(P[ay], finger[1], w);
  P[az] = mix(P[az], finger[2], w);
  P[bx] = mix(P[bx], palm[0], w);
  P[by] = mix(P[by], palm[1], w);
  P[bz] = mix(P[bz], palm[2], w);
  P[cu] = mix(P[cu], curl, w);
  P[sp] = mix(P[sp], spread, w);
}
export function both(P, w, at, finger, palm, curl, spread) {
  hand(P, 0, w, at, finger, palm, curl, spread);
  hand(P, 1, w, at, finger, palm, curl, spread);
}
export function cheeks(P, a, b = a) {
  P.c0 = a;
  P.c1 = b;
}
// Where a palm lies on a cheek: on its cap, however far that stands out.
export const grip = (P, i) => CHEEK[0] + long(P[HALF[i].c], P[HALF[i].q]) + 0.36;
// A foot that goes from place to place: [from, to, x, z] in seconds and units; it lifts while it goes.
export function step(P, i, u, x, z, list, up = 0.3, pitch = 0) {
  let y = 0,
    p = pitch;
  for (const [a, b, X, Z] of list) {
    if (u >= b) {
      x = X;
      z = Z;
    } else {
      if (u > a) {
        const k = (u - a) / (b - a);
        x = mix(x, X, ease(k));
        z = mix(z, Z, ease(k));
        y = up * sin(PI * k);
        p += 0.35 * sin(PI * 2 * k) * up;
      }
      break;
    }
  }
  put(P, i, x * sides[i], z, y, p);
}
// The ring on his head is gone.
export const ringless = ({ J }) => !!J.nozzle.userData.off;
