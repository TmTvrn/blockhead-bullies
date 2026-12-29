// Sizes and places that several files need, in his own units.
import { SCALE } from '../../../bullies-v2/rig.js';
import { SHIN } from './model.js';
const { PI, floor } = Math;

export const TAU = 2 * PI,
  frac = (x) => x - floor(x),
  sideOf = ['R', 'L']; // i = 0 his right, 1 his left

// Walking is hopping: so many hops a second, for this part of each he stands, so far he gets in a second.
export const PACE = 1.45,
  STAND = 0.5,
  WALK = 1.9 / SCALE;

// How far the rod is out of its cylinder. The clips count the shin without its knee: that is MORE.
export const MORE = 0.2,
  [SHORT, REST, LONG] = SHIN.map((x) => x - MORE);
export const BELLY = 1.4, // so high is his middle when he lies on his belly
  WIDE = 0.32, // boots apart, for the big jump
  LAND = [0, 2.7], // where he comes down
  SEAT = 0.38; // without legs he sits so far to the side
