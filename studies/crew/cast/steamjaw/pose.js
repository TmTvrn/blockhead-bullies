// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the few words the clips use to write it.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
const { PI, cos, exp, max, sin } = Math;

// Names that end in 0 or 1 belong to his right or left boot: x y z, p = pitch, w = heading, r = roll.
export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  sit: 0,
  hop: 0,
  turn: 0,
  gape: 0, // how far the mouth is open, and how much of that is the jaw's part
  share: 0.27,
  cx: 0, // the jaw out of line
  cy: 0,
  cr: 0,
  nod: 0,
  press: 0.12,
  lid: 0,
  shake: 0,
  heat: 0,
  cig: 1, // the bolt hangs out of the corner of his mouth
  key: 0,
  tip: 0,
  dizzy: 0,
  valve: 0,
  side: 0,
  crack: 0,
  roll: 0,
  lift: 0,
  fat: 0,
  rat: 0,
  x0: 0,
  y0: 0,
  z0: 0,
  p0: 0,
  w0: -0.14,
  r0: 0,
  x1: 0,
  y1: 0,
  z1: 0,
  p1: 0,
  w1: 0.14,
  r1: 0,
  // From here on nothing is blended from one clip into the next, see SOLID.
  t: 0,
  calm: 1,
  m: 1, // which cap goes first: 1 his left one, -1 his right one
  sk: 0, // the bolt out in the world: how much, where and how turned
  ox: 0,
  oy: 0,
  oz: 0,
  oa: 0,
  ob: 0,
  throat: 0,
  jam: 0, // the bolt between his tusks
  jy: 0,
  jr: 0,
  jz: 0,
  ride: 0, // the bolt on his lip, and on its way back in
  toss: 0,
  stuck: 0, // the nut beside his tusk, and where it flies
  cx1: 0,
  cy1: -9,
  cz1: 0,
  ring: 0,
  ringX: 0,
  ringY: 0,
  ringZ: 0,
  ringR: 1,
  play: 0, // the little ones are there with their rope, and at which second of their round
  second: 0,
  off: 0, // the jaw is off its hinge
  loose: 0, // one side of it hangs: 1 his left, -1 his right
  hk: 1, // how much a side without its cap lags behind
  crook: 1, // how askew the jaw lies
  dent: 0, // seconds since his upper teeth came out
  chat: 0, // they chatter on without him
  dead: 0,
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face
  on: {}, // what happens now, see cues.js
  fl: [], // what flies, see fling()
});
export const SOLID = new Set(
  't calm m sk ox oy oz oa ob throat jam jy jr jz ride toss stuck cx1 cy1 cz1 ring ringX ringY ringZ ringR play second off loose hk crook dent chat dead'.split(
    ' ',
  ),
);

// A blow has taken this cap.
export const off = ({ J }, n) => !!J[n].userData.off;

// ---- the words. P = the pose, i = which boot
export function put(P, i, z, y = 0, pitch = 0, x = 0, yaw = sides[i] * 0.14, roll = 0) {
  P['x' + i] = x;
  P['y' + i] = max(0, y);
  P['z' + i] = z;
  P['p' + i] = pitch;
  P['w' + i] = yaw;
  P['r' + i] = roll;
}

export function both(P, z, y = 0, pitch = 0, wide = 0, yaw = 0.14) {
  for (const i of [0, 1]) put(P, i, z, y, pitch, sides[i] * wide, sides[i] * yaw);
}

export function shift(P, x, z) {
  P.x += x;
  P.z += z;
  P.x0 += x;
  P.x1 += x;
  P.z0 += z;
  P.z1 += z;
}

// A step of one boot from a to b while k goes 0..1.
export function step(P, i, a, b, k, up = 0.35) {
  const s = ease(k);
  P['z' + i] = mix(a, b, s);
  P['y' + i] = up * sin(PI * clamp01(k));
  P['p' + i] = 0.35 * sin(2 * PI * clamp01(k));
}

export function cue(P, name, when) {
  if (when) P.on[name] = true;
}

// Throws a joint off him, t = seconds since: where it ends, how it lies there, how high it goes. Then, if it is so: { quick: a blow, that many seconds; e: how much it bounces; jaw: it is the jaw, which only drops }.
export function fling(P, n, t, to, lie, up = 14, how) {
  if (t > 0) P.fl.push({ n, t, to, lie, up, ...how });
}
// Puts the bolt out into the world: where, how it is turned, and how much (0 = still in his mouth).
export function bolt(P, x, y, z, a = 0, b = 0, k = 1) {
  P.sk = k;
  P.ox = x;
  P.oy = y;
  P.oz = z;
  P.oa = a;
  P.ob = b;
}

export function seat(P, w, z = 0, kick = 0) {
  P.sit = w;
  for (const i of [0, 1])
    put(
      P,
      i,
      mix(P['z' + i], z + 2.45, w),
      mix(P['y' + i], 0.1 + 0.2 * max(0, kick * sides[i]), w) + 1.4 * w * (1 - w),
      mix(P['p' + i], -1.0 + 0.16 * kick * sides[i], w),
      sides[i] * 0.45 * w,
      sides[i] * mix(0.14, 0.75, w),
    );
}

// Chewing: round and round, sideways like something that lives on grass.
export function chew(P, t, w, pace = 1.25) {
  const q = t * pace * 2 * PI,
    o = max(0, sin(q));
  P.gape += 0.2 * o * w;
  P.cx += 0.13 * cos(q) * w;
  P.cr += 0.05 * cos(q) * w;
  P.roll += 0.8 * sin(q) * w;
  P.nod += -0.02 * o * w;
}

// He sucks the bolt in over the corner of his mouth with a jerk of the jaw; clack. Or chews it out again, and it wobbles once.
export function suck(P, s) {
  P.cig = 1 - ease((s - 0.06) / 0.13);
  P.gape += 0.34 * beat(s, 0, 0.07, 0.15, 0.21);
  P.cx += 0.45 * beat(s, 0.03, 0.12, 0.16, 0.27);
  P.cr += 0.05 * beat(s, 0.03, 0.12, 0.16, 0.27);
  P.rz += 0.06 * beat(s, 0.03, 0.12, 0.16, 0.3);
  cue(P, 'suck', s > 0.2 && s < 0.5);
}

export function push(P, s) {
  P.cig = ease((s - 0.07) / 0.15);
  P.gape += 0.34 * beat(s, 0, 0.08, 0.18, 0.27);
  P.cx -= 0.4 * beat(s, 0.02, 0.12, 0.2, 0.32);
  P.rz -= 0.05 * beat(s, 0.02, 0.12, 0.2, 0.32);
  if (s > 0.18) P.roll += 1.1 * sin((s - 0.18) * 22) * exp(-(s - 0.18) * 7);
  cue(P, 'suck', s > 0.26 && s < 0.5);
}

// How crooked the bolt keeps his jaw: a side without its cap is the low one.
export const askew = (him) => (off(him, 'capL') ? -0.15 : 0.15);
export function jam(P, give, twist = 0) {
  P.jam = 1;
  P.jy = 0.5 * give;
  P.jr = twist;
  P.jz = 0.12 * give;
}

// The blow of his own bite lifts all of him off the floor, twice.
export function shock(P, s) {
  P.hop = s < 0.24 ? 0.5 * hop(s / 0.24) : s < 0.38 ? 0.14 * hop((s - 0.24) / 0.14) : 0;
  const r = exp(-s * 7);
  P.rz += 0.11 * sin(s * 46) * r;
  P.nod += 0.05 * sin(s * 60) * r;
}

// From the corner of his mouth to the floor in front of him, s seconds after the jaw let go of it.
export function drop(P, s) {
  const [h, k, n] = thrown(s, 2.3, 11);
  P.cig = 1;
  bolt(P, mix(-2.0, -1.6, k), h, mix(2.9, 5.2, k), 1.3 + 7 * (1 - k), 1.9 * k, ease(s / 0.07));
  if (n) cue(P, 'clang' + n, n < 3 && s < 1.34);
}
