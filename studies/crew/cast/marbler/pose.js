// The pose of one moment: plain numbers, and the words the clips write them with.
import * as T from 'three';
import { DIM } from './numbers.js';
const { min } = Math;

// A new pose: he stands.
export const fresh = () => ({
  x: 0,
  y: 0,
  z: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  hop: 0,
  turn: 0,
  aim: 0,
  tip: 0,
  swing: 0,
  out: 0,
  scoop: 0,
  lid: 0,
  back: 0,
  turns: 0,
  rattle: 0,
  bump: 0,
  shake: 0,
  dizzy: 0,
  crack: 0,
  dead: 0,
  jump: 0,
  stance: 0, // 1: he stands broad
  x0: 0,
  y0: 0,
  z0: 0,
  p0: 0,
  w0: 0,
  x1: 0,
  y1: 0,
  z1: 0,
  p1: 0,
  w1: 0,
  // His face, what happens now (cues.js), what flies (flying.js), where his hand is sent (arm.js), which moment of their slide the little ones are at, and what time it is.
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 },
  on: {},
  fl: [],
  h: [],
  kids: -1,
  t: 0,
  calm: 1,
  // The balls: balls(i, out) says where ball i is, in the space of `all`; ball 0 is the gold one, and without `gold` it lies on his head whatever the clip says. gi: which ball is the first one.
  balls: null,
  gold: 0,
  gi: 0,
  seam: 0.35, // so long they take from the last clip into this one
  spin: 0,
  off: 0, // the tube has gone
  armDown: 0, // no crank: the arm hangs
});

// Something happens; a piece flies.
export const cue = (P, name, when) => {
  if (when) P.on[name] = true;
};
export const fling = (P, n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => {
  if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
};
// Hand: where (b = goes with the body, a = stands in the room), its wrist or what it holds (`hold`), where the fingers point, where the back of the hand looks.
export const hand = (P, k, w, p, f, n, curl = 0.3, o = {}) => {
  if (w > 0) P.h.push({ k, w: min(1, w), p, f, n, curl, spread: 0, thumb: 0.2, ...o });
};
export const hang = (P, w = 1) => hand(P, 'b', w, [-2.75, 2.75, 0.25], [-0.12, -1, 0.12], [-1, 0.1, 0.2], 0.35);
export const hip = (P, w = 1) => hand(P, 'b', w, [-2.35, 2.62, 0.35], [0.75, -0.6, 0.2], [-0.5, -0.3, 0.9], 0.5);
// Off to the gold one on his head, and to the crank.
export const toHead = (P, w, curl) =>
  hand(P, 'b', w, [DIM.x, DIM.y, DIM.z], [0.75, 0.1, -0.05], [-0.1, 1, 0.1], curl, { hold: 1, thumb: 0.7 });
export const toCrank = (P, w) => {
  if (w > 0) P.h.push({ k: 'crank', w: min(1, w), curl: 1.6, spread: 0, thumb: 0.2 });
};
// Lifts a tread and lets it down: k 0..1, up and forward.
export const lift = (P, i, y, pitch = 0, z = 0) => {
  P['y' + i] += y;
  P['p' + i] += pitch;
  P['z' + i] += z;
};
export const roll = (P, z) => {
  P.z += z;
  P.z0 += z;
  P.z1 += z;
};
/** Lying on the floor, turned like this. */
export const lies = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
// Numbers that may not fade: switches, and places in the world.
export const SOLID = new Set([
  't',
  'turns',
  'gi',
  'dead',
  'kids',
  'scoop',
  'calm',
  'off',
  'spin',
  'seam',
  'armDown',
  'crack',
  'gold',
  'jump',
]);
