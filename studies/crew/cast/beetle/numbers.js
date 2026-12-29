// Sizes, and small helpers for places and turns.
import * as T from 'three';
import { SCALE } from '../../../bullies-v2/rig.js';
import { BODY } from './model.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const TOUCH = -0.195; // horns closed until the tips meet
export const WALK = 1.2 * (1 / SCALE); // walking speed
export const GRAVITY = 34; // of toys
export const Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
export const AT = V(...BODY); // the middle of his body
// Where joint n stands, seen from the floor and not from its parent: kept in him.placed.
export function place({ J, placed }, n, parent) {
  J[n].updateMatrix();
  if (parent) placed[n].multiplyMatrices(placed[parent], J[n].matrix);
  else placed[n].copy(J[n].matrix);
}
