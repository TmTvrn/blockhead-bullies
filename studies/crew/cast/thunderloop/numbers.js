// Places and sizes that several files need. Those of his parts stand in model.js, the paths of the hoop in rolling.js.
import { SCALE } from '../../../bullies-v2/rig.js';
import { flatTurn } from './rolling.js';
const { PI, floor, round, sin } = Math;

const U = 1 / SCALE;
export const frac = (x) => x - floor(x);
export const rnd = (i, k = 0) => frac(sin(i * 127.1 + k * 311.7 + 7.7) * 43758.5453);
export const TAU = 2 * PI;
export const RAD = PI / 180;
// How he walks: speed, seconds from one hop to the next, how far he rolls to each side.
export const WALK = 1.25 * U,
  TACK = 0.92,
  REACH = 1.5;
export const SIDE = 1.7, // where he ends up sitting beside his fallen hoop
  FLUSH = 0.7, // slid so far forward that his back is level with the hoop
  F0 = TAU * round((-15.5 + flatTurn) / TAU) - flatTurn, // how far the hoop has spun when he bolts
  FETCH = 0.95; // how far he turns to throw it
export const PADAT = -22 * RAD, // where he looks at a pad
  MUD = 2; // which one is dirty

// Boots. On the floor (x, z); in the air, as seen from the leg's own side (x, y, z, pitch, turn).
export const STAND = [1.9, 1.1],
  CARRY = [2.2, -2.1, 1.15, -0.25],
  IN_AIR = [...CARRY, 0];
// The right boot folded up behind his back, sole backwards: the hoop can pass. And beside the block, inside the hoop: he can lie flat.
export const BEHIND = [0.7, -0.5, 2.5, -PI / 2, PI / 2],
  FOLDED = [2.1, -0.45, 0.76, -PI / 2, 0];
// Where the third piece of the hoop rolls when he bursts: x, z, heading.
export const OVER = [-4.85, 0.1, 0.3];
