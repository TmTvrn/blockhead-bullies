// Sizes, places and a few small sums that several files need.
import * as T from 'three';
import { PI, sin } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { AXLE, DRUM, HUB } from './model.js';
const { floor } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z),
  lies = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));

export const R = DRUM.r,
  WALK = 1.5 / SCALE,
  FRONT = HUB[2] - AXLE[2]; // from his axle to that of the drum
// His own dice: the same number for the same n, always.
export const rnd = (n) => {
  const v = sin(n * 91.7 + 3.1) * 43758.5453;
  return v - floor(v);
};
// Goes through a list of [time, value] with soft ends.
export const keys = (u, l) => {
  if (u <= l[0][0]) return l[0][1];
  for (let i = 1; i < l.length; i++)
    if (u < l[i][0]) return mix(l[i - 1][1], l[i][1], ease((u - l[i - 1][0]) / (l[i][0] - l[i - 1][0])));
  return l.at(-1)[1];
};
// What is broken off him, where it comes to rest and how it lies: the drum, the pins, the right arm; the last two once more for Helps, out of his way.
export const LOST = { x: -2.35, z: 5.3, yaw: -0.7 },
  PINS = { L: [V(3.7, 0, 1.0), lies(0, 0.4, 0.14)], R: [V(-4.3, 0, 2.6), lies(0, -0.6, -0.14)] },
  ARM_R = [V(-2.3, 0, 3.1), lies(0, 1.3, PI / 2)],
  ASIDE = [V(-2.4, 0, -5.8), lies(0, 1.1, PI / 2)],
  ASIDE_PIN = [V(2.6, 0, -5.6), lies(0, -0.6, -0.14)];
// And when he bursts: [piece, x, z, how it lies, how fast it goes up, about which axis it turns, how often].
export const PIECES = [
  ['body', -0.9, 0.3, lies(0, 0.35, PI), 13, [0.3, 0, 1], 1],
  ['cap', -4.0, 1.4, lies(PI, 0.5, 0), 22, [1, 0, 0], 1],
  ['stack', 2.6, 3.3, lies(PI / 2, 0.9, 0), 24, [1, 0, 0.3], 2],
  ['tray', 3.6, -2.6, lies(0, 0.5, 0), 15, [1, 0, 0], 1],
  ['drum', -2.9, 4.6, lies(0, -0.5, 0), 17, [1, 0, 0], 2],
  ['wheelL', 4.7, 0.9, lies(0, 0, PI / 2), 17, [1, 0, 0], 2],
  ['wheelR', -3.6, -2.2, lies(0, 0, -PI / 2), 19, [1, 0, 0], 2],
  ['armL', 3.0, 6.2, lies(0, 1.25, PI / 2), 19, [0, 1, 0], 1],
  ['armR', -1.8, -5.2, lies(0, 0.5, PI / 2), 18, [1, 0, 0], 1],
  ['pinL', 1.3, 6.9, lies(0, 0.4, 0.14), 14, [0, 1, 0], 2],
  ['pinR', -0.6, 4.4, lies(0, 0.8, -0.14), 16, [0, 1, 0], 2],
  ['cylL', 1.9, -4.0, lies(0, 0.9, 0), 21, [1, 0, 0], 1],
  ['cylR', -1.2, -4.6, lies(0, -0.6, 0), 17, [1, 0, 0], 2],
  ['rodL', 5.6, 2.9, lies(0, 2.4, 0), 20, [0, 1, 0], 1],
  ['rodR', 0.1, 5.4, lies(0, 1.2, 0), 16, [1, 0, 0], 2],
].map(([n, x, z, lie, up, spin, turns]) => ({ n, to: V(x, 0, z), lie, up, spin, turns }));
