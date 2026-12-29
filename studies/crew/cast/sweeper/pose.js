// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the few words the clips use to write it.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { track } from './clockwork.js';
import { REST, RING } from './model.js';

export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  rz: 0,
  ry: 0,
  fx: null,
  fz: null,
  fy: 0,
  sit: 0,
  hang: 0,
  s: RING,
  Y: 0,
  tx: 0,
  tz: 0,
  ox: 0,
  oz: 0,
  lv: 0.4,
  AL: REST,
  AR: REST,
  RL: 0,
  RR: 0,
  uL: 0,
  uR: 0,
  dL: 0,
  dR: 0,
  lid: 0,
  lt: 0,
  plate: 0,
  split: 0,
  key: 0,
  shake: 0,
  x0: 0,
  y0: 0,
  z0: 0,
  p0: 0,
  w0: 0.1,
  x1: 0,
  y1: 0,
  z1: 0,
  p1: 0,
  w1: 0.1,
  t: 0,
  calm: 1,
  boom: -1,
  offL: 0,
  offR: 0,
  dizzy: 0,
});
// The face. k: how strong; nut, L, R, pinL, pinR: where the nut, his logs and their pins lie when they are not on him; garden: its second in the round of Helps (-1: put away).
export const freshFace = () => ({
  mood: 'idle',
  look: 0,
  up: 0,
  brow: 0,
  glow: 0,
  flinch: 0,
  k: 1,
  nut: null,
  L: null,
  R: null,
  pinL: null,
  pinR: null,
  garden: -1,
});
export const go = (P, t, list) => track(P, t, list);
export const both = (P, o) => {
  for (const n in o) P[n + 0] = P[n + 1] = o[n];
};
export const arms = (P, a) => {
  P.AL = P.AR = a;
};
export const face = (F, list, t) => {
  for (const [a, mood, look = F.look, up = F.up, k = 1] of list)
    if (t >= a) {
      F.mood = mood;
      F.look = look;
      F.up = up;
      F.k = k;
    }
};
export const lidPop = (P, s) => {
  const b = beat(s, 0, 0.07, 0.1, 0.24);
  P.lid += 0.42 * b;
  P.lt -= 0.16 * b;
};
