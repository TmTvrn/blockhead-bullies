// Sizes and places that several files need, in his own units.
import { SCALE } from '../../../bullies-v2/rig.js';
import { LEG } from './model.js';
const { PI, round } = Math;

export const TAU = 2 * PI,
  near = (a) => a - TAU * round(a / TAU), // the same angle, the short way round
  LR = ['R', 'L']; // i = 0 his right, 1 his left

// Walking: so many steps a second, for this part of each a boot stands, so far he gets in a second.
export const PACE = 0.95,
  STAND = 0.56,
  WALK = 1.2 / SCALE;
// No knees: only the rods in the stilts give, from LONG to SHORT.
export const LONG = LEG + 0.42,
  SHORT = LEG - 0.4;
export const YAW = 0.56, // so far he turns before he lets go
  LAND = [-2.42, 3.62], // and there the tray comes down
  WIDE = 0.55; // how far each boot steps out for it
export const SPOT = [
    [-3.65, 1.95],
    [3.65, 1.95],
  ], // where broken trays lie
  ALL_OUT = -18.6; // `d` when the chain has run off his wheels
