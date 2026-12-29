// The pose: plain numbers that a clip writes and joints.js puts onto his joints. And the small tools for writing it.
import { PI, cos, max, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { LEGS } from './model.js';
const { exp } = Math;

// What the pose calls the fields of foot i (LEGS in model.js): x0, y0 .. x3, y3 ..
export const FOOT = [0, 1, 2, 3].map((i) => ({
  x: 'x' + i,
  y: 'y' + i,
  z: 'z' + i,
  p: 'p' + i,
  w: 'w' + i,
  a: 'a' + i,
}));
// A foot stands x, y, z from its place, pitched by p, turned by w; with a = 1 it hangs on him instead of standing on the floor.
const BLANK = {
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  over: 0,
  hx: 0,
  hrx: 0,
  hry: 0,
  hrz: 0,
  hood: 0,
  k: 0.1,
  qL: 0.02,
  qR: 0.02,
  cL: 0,
  cR: 0,
  fan: 0,
  shake: 0,
  fork: 0,
  tip: 0,
  slide: 0,
  rise: 0,
  palL: 0,
  palR: 0,
  palLean: 0,
  palTurn: 0,
  palHop: 0,
  dL: 0,
  dR: 0,
  knot: 1,
};
for (const f of FOOT) for (const n in f) BLANK[f[n]] = 0;
export const fresh = () => ({ ...BLANK, F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, loose: null });
// From a to b it falls faster and faster.
export const fall = (t, a, b) => clamp01((t - a) / (b - a)) ** 2;
// A struck spring from the moment a.
export const ring = (t, a, w, d) => (t > a ? exp(-(t - a) * d) * sin((t - a) * w) : 0);
// x: outwards
export const foot = (P, i, x, y, z, p = 0, w = 0) => {
  const f = FOOT[i],
    s = LEGS[i][1];
  P[f.x] = x * s;
  P[f.y] = y;
  P[f.z] = z;
  P[f.p] = p;
  P[f.w] = w * s;
};
// A small step from the old place to a new one, k 0..1: it is in the air while it moves.
export const step = (P, i, k, x, z, w = 0) => foot(P, i, x * k, 0.45 * hop(clamp01(k)), z * k, 0, w * k);
// A foot that hangs on him: x, y, z from its place under him, in his own frame. k = how much.
export const hang = (P, i, k, x, y, z, p = 0) => {
  if (k <= 0) return;
  const f = FOOT[i];
  P[f.a] = max(P[f.a], k);
  P[f.x] = mix(P[f.x], x * LEGS[i][1], k);
  P[f.y] = mix(P[f.y], y, k);
  P[f.z] = mix(P[f.z], z, k);
  P[f.p] = mix(P[f.p], p, k);
};
const OUT_OF_STEP = [0, 2.2, 3.4, 5];
// All four paddle in the air.
export const paddle = (P, k, t, pace, big = 1) => {
  for (let i = 0; i < 4; i++) {
    const a = t * pace + OUT_OF_STEP[i],
      s = sin(a);
    hang(P, i, k, -0.35 + 0.3 * cos(a * 0.5) * big, 0.5 + 0.38 * s * big, 0.55 * cos(a) * big, 0.5 * sin(a + 1) * big);
  }
};
// In a fight a horn is really gone. heavy(): the side of the only one left, +1 = left, 0 = both or none.
export const off = ({ J }, n) => !!J['horn' + n].userData.off;
export const heavy = (him) => (off(him, 'L') === off(him, 'R') ? 0 : off(him, 'L') ? -1 : 1);
export const PAIR = [0, 1, 1, 0]; // which feet step together, crosswise
// Steps over the floor: [which feet, from, to, where]. A foot stands dead still between its steps.
export const travel = (P, t, z0, list, lift = 0.55) => {
  for (let i = 0; i < 4; i++) {
    let z = z0,
      x = 0,
      y = 0,
      pitch = 0;
    for (const [pair, a, b, to, side = 0] of list) {
      if (pair !== PAIR[i] || t <= a) continue;
      const k = clamp01((t - a) / (b - a));
      y = k < 1 ? lift * hop(k) : 0;
      pitch = k < 1 ? 0.3 * sin(2 * PI * k) : 0;
      z = mix(z, to, ease(k));
      x = mix(x, side, ease(k));
    }
    foot(P, i, 0, y, z, pitch);
    P[FOOT[i].x] = x;
  }
};
export const horns = (P, q) => {
  P.qL = P.qR = q;
};
export const cases = (P, c) => {
  P.cL = P.cR = c;
};
