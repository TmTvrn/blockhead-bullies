// The pose of one moment: plain numbers, and the words the clips write them with.
import { sides } from '../../../../game/src/actors/kit/curves.js';
import * as T from 'three';
import { mix } from '../../../../game/src/core/math.js';
import { LEG } from './model.js';
import { CUPY, SPOT, TR, TY } from './numbers.js';
const { PI, max } = Math;

// A new pose: he stands. At rest the snail stands out to his left, leaning away from the hood, so that you see it from the front.
export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0.06,
  ry: 0,
  rz: 0,
  hx: -0.06,
  hy: 0,
  hz: 0,
  sit: 0,
  hop: 0,
  turn: 0,
  shake: 0,
  air: 0,
  knees: 0,
  x0: 0,
  y0: 0,
  z0: 0,
  p0: 0,
  w0: -0.18,
  r0: 0,
  x1: 0,
  y1: 0,
  z1: 0,
  p1: 0,
  w1: 0.18,
  r1: 0,
  ax0: 0,
  ay0: -1.55,
  az0: 0.4,
  ap0: 0.3,
  ax1: 0,
  ay1: -1.55,
  az1: 0.4,
  ap1: 0.3,
  wind: 0,
  ta: 0.3,
  tp: 0,
  ty0: TY,
  tr: TR,
  wag: 0,
  wagf: 5,
  wag2: 0,
  wagf2: 5,
  wrap: 0,
  tdrop: 0,
  peek: 0,
  tap: 0,
  claw: 0,
  dspin: 0,
  seam: 0,
  sad: 0,
  crook: 0,
  hand: 0,
  tx: 0,
  ty: 0,
  tz: 0,
  sit4: 0,
  coil: 3.2,
  limp: 0,
  kink: 1,
  bang: 0,
  whip: 0,
  stiff: 0,
  lead: 0,
  flip: 0,
  roll: 99,
  load: 0,
  rat: 0,
  fly: 0,
  loose: 1,
  out: 0,
  px: 0,
  py: CUPY,
  pz: SPOT,
  pa: PI / 2,
  pb: 0,
  sq: 0,
  poke: 0,
  hang: 0,
  hangL: 1,
  swx: 0,
  swz: 0,
  stuck: 0,
  fx: 0.68,
  fy: 1.4,
  fa: 0,
  fb: 0,
  sag: 0,
  wave: 0,
  waves: 2,
  wavep: 0,
  loop: 0,
  hook: 0,
  off: 0,
  droop: 0,
  away: null,
  run: 0,
  fall: 1,
  dropY: 0,
  well: 0,
  wx: 0,
  wz: 3.9,
  kx: 0,
  ky: 0.1,
  kz: 3.9,
  ka: 0,
  kb: 0,
  kc: 0,
  dizzy: 0,
  // His face, what happens now (cues.js), what flies (burst.js), and what time it is.
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 },
  on: {},
  fl: [],
  t: 0,
  calm: 1,
});
// ---- wishes: boot i (0 right, 1 left) stands there; both do; boot i dangles; something happens; a piece flies; he sits; the plunger is there
export const put = (P, i, z, y = 0, pitch = 0, x = 0, yaw = sides[i] * 0.18, roll = 0) => {
  P['x' + i] = x;
  P['y' + i] = max(0, y);
  P['z' + i] = z;
  P['p' + i] = pitch;
  P['w' + i] = yaw;
  P['r' + i] = roll;
};
export const both = (P, z, y = 0, pitch = 0, wide = 0, yaw = 0.18) => {
  for (const i of [0, 1]) put(P, i, z, y, pitch, sides[i] * wide, sides[i] * yaw);
};
export const dangle = (P, i, x, y, z, p) => {
  P['ax' + i] = x;
  P['ay' + i] = y;
  P['az' + i] = z;
  P['ap' + i] = p;
};
export const cue = (P, name, when = true) => {
  if (when) P.on[name] = true;
};
export const fling = (P, n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => {
  if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
};
export const seat = (P, w, z = 0, kick = 0) => {
  P.sit = w;
  for (const i of [0, 1])
    put(
      P,
      i,
      mix(P['z' + i], z + 1.05 * LEG, w),
      mix(P['y' + i], 0.12 + 0.2 * max(0, kick * sides[i]), w) + 1.2 * w * (1 - w),
      mix(P['p' + i], -1.05 + 0.16 * kick * sides[i], w),
      sides[i] * 0.3 * w,
      sides[i] * mix(0.18, 0.5, w),
    );
};
export const target = (P, x, y, z, pa = PI / 2, pb = 0) => {
  P.px = x;
  P.py = y;
  P.pz = z;
  P.pa = pa;
  P.pb = pb;
};
export const turn = (x, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
// Numbers that may not fade across a seam: switches, and places in the world.
export const SOLID = new Set([
  't',
  'calm',
  'off',
  'run',
  'fall',
  'dropY',
  'bang',
  'well',
  'wx',
  'wz',
  'kx',
  'ky',
  'kz',
  'ka',
  'kb',
  'kc',
  'px',
  'py',
  'pz',
  'pa',
  'pb',
  'waves',
  'wavep',
  'wagf',
  'dspin',
  'sad',
  'crook',
  'ap0',
  'ap1',
  'fly',
  'load',
  'roll',
  'droop',
]);
