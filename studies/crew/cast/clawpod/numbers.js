// Places and sizes that several files need. The sizes of his fingers stand in hand.js.
import * as T from 'three';
import { SCALE } from '../../../bullies-v2/rig.js';
const { PI } = Math;

const U = 1 / SCALE;
export const ALL = [0, 1, 2, 3], // his fingers
  FAR = 2.06, // his flight
  HIGH = 2.9,
  WALK = 1.15 * U,
  PACE = 1.55,
  STAND = 0.7, // how much of a step a finger stands
  INNER = -0.76, // the ends of the pad, as seen from the wrist
  OUTER = -0.42;
// The hut of Helps: how much wider and lower it is than drawn.
export const ROOMY = 1.4,
  LOW = 0.75;
// Where the pieces lie: [place, turn].
export const eu = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
export const NUTL = [new T.Vector3(-3.7, 0, 1.5), eu(0.05, 0.4, 0)];
export const PINL = [new T.Vector3(-1.5, 0, 4.4), eu(PI / 2 - 0.22, 0.9, 0)];
export const ROTL = [new T.Vector3(4.6, 0, -1.6), eu(0, 0.5, 0)];
