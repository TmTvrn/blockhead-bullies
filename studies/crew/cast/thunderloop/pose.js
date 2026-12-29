// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the words the clips use to write it.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { MID, R, WIDE } from './model.js';
import { CARRY, STAND } from './numbers.js';
const { PI, atan2, cos, max, sin } = Math;

// The hoop: x, z middle, w heading, a lean (+ = onto his back), lift, f its own turn, slip = pushed off backwards. r = the hub's turn inside it.
// Names that end in 0 or 1 belong to his right boot and arm (behind the hoop) or his left ones (before it).
//   Boots: planted (f.., in the space of `all`) or carried by the hub (t..), tN mixes. t.. are seen from the leg's own side: x outwards, z away from the hoop, toe outwards. un = folded in beside or behind the block.
//   Arms: fold 0 = wheel holds the hoop, 1 = stands out, 2 = wheel over the eye; down and aside = the wheel slides off that eye.
export const fresh = () => ({
  x: 0,
  z: 0,
  w: 0,
  a: 0,
  lift: 0,
  f: 0,
  r: 0,
  slip: 0,
  slide: 0, // how far the block has slid forward out of the hoop
  prop: 0, // 1: it leans against the hoop that lies on the floor
  bx: 0, // the hub's own place when it is out of the hoop (free)
  by: MID,
  bz: 0,
  brx: 0,
  bry: 0,
  brz: 0,
  cover: 0, // the arms go round the outside to his eyes
  sag: 0, // how deep the block hangs in its springs
  nod: 0, // it rolls about on the edge of its back
  tilt: 0,
  quiver: 0, // shivers in bouts, wheels a moment later
  shake: 0,
  kn: 0, // knees straight up, he sits
  gape: 0, // the hoop comes apart
  t0: 0,
  fx0: -1.9,
  fy0: 0,
  fz0: -1.1,
  fp0: 0,
  fw0: -PI / 2,
  fr0: 0,
  tx0: 2.2,
  ty0: -2.1,
  tz0: 1.15,
  tp0: -0.25,
  tw0: 0,
  tr0: 0,
  un0: 0,
  down0: 0,
  fold0: 0,
  aside0: 0,
  t1: 0,
  fx1: 1.9,
  fy1: 0,
  fz1: 1.1,
  fp1: 0,
  fw1: PI / 2,
  fr1: 0,
  tx1: 2.2,
  ty1: -2.1,
  tz1: 1.15,
  tp1: -0.25,
  tw1: 0,
  tr1: 0,
  un1: 0,
  down1: 0,
  fold1: 0,
  aside1: 0,
  // From here on nothing is blended from one clip into the next, see SOLID.
  t: 0,
  calm: 1,
  whirr: 0, // his pinion when it is out of the hoop
  bump: 0,
  free: 0, // 1: the hub is out of the hoop
  press: 0, // the wheels on his eyes
  dizzy: 0,
  grind: 0, // the pads burn on the floor; back = forwards or backwards
  back: 0,
  burst: -1, // seconds since: he went to pieces, the pinion popped off, the cap went, he began to help
  pop: -1,
  capoff: -1,
  help: -1,
  mud: -1, // how much dirt is on that pad
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face
});
export const SOLID = new Set('t calm whirr bump free press dizzy grind back burst pop capoff help mud F'.split(' '));
// These are turns: the short way round.
export const TURNS = new Set(['f', 'w', 'r', 'bry', 'fw0', 'fw1']);

export const out = (u, a, b) => 1 - tween(u, a, b);
// From one list of numbers to another; what the second one lacks counts as 0.
export const between = (a, b, k) => a.map((v, i) => mix(v, b[i] ?? 0, k));
// The face at time u: steps = [until when, mood], and the last one.
export const moodAt = (u, steps, last) => steps.find(([until]) => u < until)?.[1] ?? last;
// ---- boots. P = the pose, i = 0 his right one, 1 his left
// On the floor where he stands, x further out.
export function put(P, i, x, z = 0, y = 0, pitch = 0, yaw = 0, roll = 0) {
  P['fx' + i] = sides[i] * (STAND[0] + x);
  P['fz' + i] = sides[i] * (STAND[1] + z);
  P['fy' + i] = max(0, y);
  P['fp' + i] = pitch;
  P['fw' + i] = (sides[i] * PI) / 2 - yaw;
  P['fr' + i] = roll;
}

// Somewhere on the floor.
export function putAt(P, i, x, y, z, pitch = 0, w = 0, roll = 0) {
  P['fx' + i] = x;
  P['fy' + i] = y;
  P['fz' + i] = z;
  P['fp' + i] = pitch;
  P['fw' + i] = w;
  P['fr' + i] = roll;
}

// Up in the air with him, k how much.
export function tuck(P, i, k, x = CARRY[0], y = CARRY[1], z = CARRY[2], pitch = CARRY[3], yaw = 0, roll = 0) {
  P['t' + i] = k;
  P['tx' + i] = x;
  P['ty' + i] = y;
  P['tz' + i] = z;
  P['tp' + i] = pitch;
  P['tw' + i] = yaw;
  P['tr' + i] = roll;
}

export function both(P, ...v) {
  tuck(P, 0, ...v);
  tuck(P, 1, ...v);
}

// The feet stand where they stood before he turned by w round the point (x, z).
export function turnFeet(P, w, x = 0, z = 0, only = -1) {
  for (const i of only < 0 ? [0, 1] : [only]) {
    const X = P['fx' + i],
      Z = P['fz' + i];
    P['fx' + i] = x + X * cos(w) + Z * sin(w);
    P['fz' + i] = z + Z * cos(w) - X * sin(w);
    P['fw' + i] += w;
  }
}

// A hop on both boots that lasts T: his left one leaves first and lands first, each turns with him while it is in the air. The answer: where the body is on its way.
export function hops(P, u, a, T, h, w0 = 0, w1 = 0, wider = 0) {
  const s = clamp01((u - a - 0.03) / (T - 0.05));
  P.w = mix(w0, w1, ease((s - 0.1) / 0.8));
  P.lift = h * sin(PI * s);
  P.sag =
    0.15 * beat(u, a - 0.1, a - 0.02, a, a + 0.07) +
    0.15 * beat(u, a + T - 0.05, a + T + 0.02, a + T + 0.03, a + T + 0.24) -
    0.05 * beat(u, a + T + 0.1, a + T + 0.24, a + T + 0.26, a + T + 0.42);
  for (const i of [0, 1]) {
    const q = clamp01((u - a - (i ? 0 : 0.055)) / (T - 0.055)),
      y = h * sin(PI * q);
    put(P, i, wider, 0, y, i ? 0.5 * y * cos(PI * q) - 0.3 * y : -0.6 * y);
    turnFeet(P, mix(w0, w1, ease((q - 0.1) / 0.8)), 0, 0, i);
  }
  return s;
}

// A boot that dangles: it trails behind the hub's turn (`lag`), drops towards the floor, and always stays outside the face.
export function hang(P, i, k, r, lag, far = 2.75) {
  const s = sides[i],
    a0 = atan2(-2.1, s * 2.2);
  let a = a0 + r - lag;
  a -= 0.42 * sin(a + PI / 2);
  const l = a - r;
  tuck(P, i, k, s * cos(l) * far, sin(l) * far, CARRY[2], -s * (l - a0) - 0.15);
}

// The middle of the hoop when it leans by `a` on the spot where he stands: [x, z].
export const spotOf = (a) => [0, -(R * sin(a) - WIDE * Math.tanh(a * 8) * cos(a))];
