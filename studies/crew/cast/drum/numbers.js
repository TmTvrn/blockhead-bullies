// Where his arms go and what he is made of, in numbers. A hand's place = [x outwards, y over the skin, z forward, slope, turn inwards] of the beater, all in the space of the drum.
import { SCALE } from '../../../bullies-v2/rig.js';
export const U = 1 / SCALE,
  TAU = Math.PI * 2,
  GRAV = 9.81 * U,
  WALK = 1.35 * U,
  side = [-1, 1], // hand 0 is his right one, 1 his left one
  PARK = -0.52, // the hood at rest
  HOODTOP = 5.4;
// At rest the arms hang beside him, mallets low before his treads. From there to his skin the way goes round the outside of the hood, over WAY. REST = let them hang.
export const HANG0 = [3.4, -4.43, 1.2, -0.85, 1.75],
  WAY = [4.9, 2.0, 0.9, 0.7, 1.7],
  REST = null,
  HANG = [0.95, 1.85, 0.05, 0.85, 0.08], // over his skin, ready for the first beat
  NEAR = [0.92, 0.52, 0.3, 0.3, 0.12],
  SPLAT = [4.75, 0.53, 1.35, -0.5, 2.45], // flat on the floor
  KNOCK = [0.95, 0.44, 1.87, -0.25, 0.75]; // on his own hood
// The stick that slips out of his twirling hand: where the hand is then, and how far the stick has turned.
export const SLIP = [3.06, 6.76, 0.87],
  SLIPTH = 1.89 - TAU * 3.25;
// On the toes of his treads before the one big BOOM.
export const DIP = { y: 0.48, rx: -0.46, tl: 0.5, tr: 0.46, q: [0.3, 1.75, -1.5, 0.5, -0.75] };
