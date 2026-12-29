// Sizes and places, and small helpers to write them down.
import * as T from 'three';
import { PI, cos, sin } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { CORD, RIM } from './model.js';

const U = 1 / SCALE;
export const TAU = 2 * PI;
export const NONE = Object.freeze({});
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const Q = () => new T.Quaternion();
export const WALK = 1.15 * U;
export const THIRD = TAU / 3;
export const KA = -0.7;
export const KID = V(4.15 * sin(KA), 0, 4.15 * cos(KA));
export const HEAP = V(-1.0, 0, 4.75);
export const LAID = RIM + CORD;
// ---- broken: where everything lies
export const e3 = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
