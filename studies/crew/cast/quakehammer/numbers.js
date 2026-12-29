// What he is made of and how far he reaches, in numbers.
import * as T from 'three';
import { SCALE } from '../../../bullies-v2/rig.js';
import { soleCorners } from '../../kit/hull.js';
import { L1, L2, SHIN, SOLE, THIGH } from './model.js';

const U = 1 / SCALE;
export const NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  WALK = 1.45 * U,
  STAND = 0.5, // so much of a step a boot stands
  PACE = 1.0,
  REACH = THIGH + SHIN - 0.02,
  ARM = L1 + L2,
  UNDER = soleCorners(SOLE);

export const E = () => new T.Euler(0, 0, 0, 'YXZ'),
  lie = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')), // how a thing lies on the floor
  YUP = V(0, 1, 0),
  ZUP = V(0, 0, 1),
  RIGHT = V(1, 0, 0);
