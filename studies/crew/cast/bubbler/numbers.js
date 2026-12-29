// Sizes, places and small mathematics that several files need. A length is one of his own, `U` of them are one of the world.
import { SCALE } from '../../../bullies-v2/rig.js';
import { BODY, CROWN, HOOD, MOUTH, NOZZLE } from './model.js';
const { PI, floor, max, sin } = Math;

export const U = 1 / SCALE,
  TAU = 2 * PI,
  G = 9.8 * U,
  TOP = BODY + HOOD + CROWN + NOZZLE + MOUTH, // the edge of his ring
  BIG = 2.05, // the big bubble, and how big it is with him inside
  GULP = 3.72,
  END = [-3.7, 0, 4.1], // there it hits the floor
  SIDE = 1.75, // so far he sneaks away from it
  PLOP = 1.9; // so far before him lies the one that would not fly

export const frac = (x) => x - floor(x);
export const rnd = (i, k = 0) => frac(sin(i * 127.1 + k * 311.7 + 7.7) * 43758.5453); // always the same for the same i and k
// The highest answer that a list of moments gives.
export function most(list, how) {
  let high = -Infinity;
  for (const a of list) high = max(high, how(a));
  return high;
}

// Air in a cheek: the first .15 do not show, so that it lies flat in its seat until he really holds his breath.
export function air(c) {
  const x = max(0, c - 0.15);
  return (1.288 * x * x) / (x + 0.12);
}
// How far a cheek stands out, `q` = how hard it is pressed.
export const long = (c, q) => 0.06 + 1.1 * air(c) * (1 - 0.5 * q);
