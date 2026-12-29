// Numbers and places several files share.
import * as T from 'three';
import { SCALE } from '../../../bullies-v2/rig.js';
import { BALL, BODY, DIMPLE } from './model.js';
const { PI, abs, cos, sin } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const U = 1 / SCALE;
export const TAU = 2 * PI;
export const mod = (a, n) => ((a % n) + n) % n;
export const WALK = 1.5 * U,
  PACE = 0.8, // idle turns a second
  INTO = 0.25, // how far into a turn the screw stands when he is loaded
  SPLAY = 0.85, // how far two balls on one turn lie apart
  OPEN = 1.85; // the lid of the tube, all the way
// The tube at the shot: 8 degrees down, so that the herd dives under his face; body at the shot; turned to the side of the tube, tube held off: the face stays free, seen from there, too.
export const LEVEL = 1.36, // added to its rest
  LOW = -0.36,
  SLID = -0.9,
  SIDE = 0.3,
  WIDE = 0.28,
  SWING = 0.16,
  KICKUP = 1.1;
// Where each ball of the herd comes to rest: a fan; and where they run when the tube falls.
export const FAN = [2, 0, 4, 1, 5, 3].map((k, j) => {
  const a = -0.42 + 0.168 * k,
    l = 6.9 + 0.5 * sin(j * 2.4 + 0.5);
  return V(sin(a) * l + 0.4, BALL, cos(a) * l);
});
export const LOST = [2, 0, 4, 1, 5, 3].map((k, j) => {
  const a = -2.0 + 0.8 * k + 0.12 * sin(j * 5),
    l = 5.6 + 1.5 * abs(sin(j * 1.7 + 1));
  return V(sin(a) * l + 0.4, BALL, cos(a) * l + 0.3);
});
export const FAR = V(0.35, BALL, 5.8); // where his great throw ends
// Slots of the full tube from below: [turn, side]. The gap in the middle, in front, belongs to the gold one.
export const SLOT = [
    [0, -1],
    [0, 1],
    [1, -1],
    [2, -1],
    [2, 1],
    [3, -1],
  ],
  ALL = SLOT.length;
export const B0 = V(...BODY), // his middle
  DIM = V(...DIMPLE); // the dimple on his head, where the gold one lies
