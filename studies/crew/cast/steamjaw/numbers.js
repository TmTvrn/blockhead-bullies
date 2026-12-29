// Where things are on him and how far they go, in numbers.
import * as T from 'three';
import { SCALE } from '../../../bullies-v2/rig.js';
import { H } from './model.js';
const { PI } = Math;

const U = 1 / SCALE;
export const WALK = 1.35 * U,
  STAND = 0.56, // how much of a step a boot stands
  PACE = 1.7,
  FAR = 1.7, // his leap
  WIDE = 1.16, // how far he opens his mouth
  LOWER = 0.58, // the jaw does its half of that and he leans over you, so that the face goes on looking at you over the open mouth
  JAM = 0.56; // how far the bolt keeps it open
export const CRUMB = [1.42, 2.25, 2.16]; // the nut that sticks beside his left tusk
// The jaw stays where it falls: under him. The teeth end up beside it.
export const JAW = { x: 0.25, z: H[2] + 0.35, yaw: 0.32 };
export const TEETH = {
  to: new T.Vector3(3.9, 0, 2.3),
  lie: new T.Quaternion().setFromEuler(new T.Euler(PI, 0.5, 0, 'YXZ')),
};
export const CAPL = {
  to: new T.Vector3(5.5, 0, -1.2),
  lie: new T.Quaternion().setFromEuler(new T.Euler(0, 0.5, 0.41)),
};
export const CAPR = {
  to: new T.Vector3(-5.3, 0, 1.6),
  lie: new T.Quaternion().setFromEuler(new T.Euler(0, -0.7, -0.41)),
};
