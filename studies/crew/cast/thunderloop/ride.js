// How he rolls over the four springy boards while he helps: where the hoop is when, and when it reaches each board.
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { KEYS, PADS, R } from './model.js';
import { TAU } from './numbers.js';
import { HOMEW, PUSH, SET, SLAM } from './times.js';
const { abs, exp, max, sin, sqrt } = Math;

// Board k lies at KX[k], one pad of the hoop after the other; X0 and X1 are where he starts and turns back.
const PITCH = (TAU * R) / PADS;
export const KX = [-1, 0, 1, 2].map((i) => i * PITCH);
export const X0 = KX[0] - 2.42;
export const X1 = KX[3];
export const SEATZ = 2.5;
// Speeds up, rolls, slows down: a and b = how much of the time the ends take.
function trap(q, a, b) {
  q = clamp01(q);
  const n = 1 - a / 2 - b / 2;
  return (q < a ? (q * q) / (2 * a) : q < 1 - b ? q - a / 2 : n - (1 - q) ** 2 / (2 * b)) / n;
}

// Where the middle of the hoop is, u seconds into the clip.
export const alongX = (u) =>
  u < PUSH
    ? X0 - 0.36 * tween(u, 0.12, 0.42)
    : u < SLAM
      ? mix(X0 - 0.36, X1, trap((u - PUSH) / (SLAM - PUSH), 0.22, 1e-6))
      : u < HOMEW
        ? X1 + 0.5 * sin((u - SLAM) * 11) * exp(-(u - SLAM) * 5) + 0.3 * tween(u, 3.08, 3.36)
        : u < SET
          ? mix(X1 + 0.3, X0, trap((u - HOMEW) / (SET - HOMEW), 0.12, 0.42))
          : X0 - 0.12 * sin((u - SET) * 9) * exp(-(u - SET) * 5) * (1 - tween(u, 6.1, 6.5));
// How far the rim is off the floor, d away from where it stands.
export const rim = (d) => (d >= R ? 9 : R - sqrt(R * R - d * d));
// When he passes x, between two times.
function when(x, a, b) {
  for (let u = a; u < b; u += 1 / 240) if ((alongX(u) - x) * (alongX(u + 1 / 240) - x) <= 0) return u;
  return b;
}

export const THERE = KX.map((x) => when(x, PUSH, SLAM));
export const HOMEWARD = KX.map((x) => when(x, HOMEW, SET));
// How high the boards lift him there.
export function boards(x) {
  let y = 0;
  for (const k of KX) y = max(y, KEYS.top - rim(max(0, abs(x - k) - KEYS.w)));
  return y;
}
