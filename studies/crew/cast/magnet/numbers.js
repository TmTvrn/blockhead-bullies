// What he is made of, in numbers, and the small sums everything here uses.
import * as T from 'three';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { LOWER, UPPER } from './model.js';
const { atan2, exp, hypot, sin } = Math;

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  M4 = () => new T.Matrix4(),
  E = () => new T.Euler(0, 0, 0, 'YXZ'),
  // The two bones of an arm, their angles when it hangs as modelled, and how far it reaches.
  L1 = hypot(...UPPER),
  L2 = hypot(...LOWER),
  A1 = atan2(UPPER[1], UPPER[0]),
  A2 = atan2(LOWER[1], LOWER[0]),
  FAR = L1 + L2 - 0.03,
  SPEED = 4.3,
  STAND = 0.6,
  G = 26,
  sides = [-1, 1], // pole 0 is his right one, 1 his left one
  NAMES = ['R', 'L'],
  up = (t, a, d) => ease((t - a) / d),
  ring = (t, w, k) => (t < 0 ? 0 : exp(-t * k) * sin(t * w));
export function back(u) {
  u = clamp01(u);
  return 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
}

export const KNEE = V(...UPPER, 0),
  WRIST = V(...LOWER, 0);
