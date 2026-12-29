// What he is made of and where things stand, in numbers. All places in his own units, `all` space: soles on y 0, front +z, his left +x.
import * as T from 'three';
import { FIST, K, UPPER } from './model.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  E = () => new T.Euler(0, 0, 0, 'YXZ'),
  UP = V(0, 1, 0),
  UPPERARM = UPPER * K, // on him, as big as it is
  FISTHIGH = FIST * K,
  HOLE = 3.36,
  FX = -1.8, // where the meteor comes down
  GRASP = [2.32, 0.83, 0.09]; // where the little hand has hold of the step he builds with
