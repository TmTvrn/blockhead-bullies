// How things fall, bounce and clatter.
import { G } from './numbers.js';
const { max, sqrt } = Math;

// Free flight with bounces: height after u seconds, floor at 0.
export function bounce(y, vy, u, b = 0.42) {
  let T0 = (vy + sqrt(vy * vy + 2 * G * y)) / G;
  if (u < T0) return y + vy * u - 0.5 * G * u * u;
  u -= T0;
  let vv = (G * T0 - vy) * b;
  for (let n = 0; n < 5; n++) {
    T0 = (2 * vv) / G;
    if (u < T0) return vv * u - 0.5 * G * u * u;
    u -= T0;
    vv *= b;
  }
  return 0;
}

// Something long that lands on one end, d seconds after the first touch: how high is that end, how high the other? `tip` = how high the other one still is,
// `slap` = when it comes down, `hop` = how high the first end springs.
function arcs(d, h) {
  for (let n = 0; n < 3 && d >= 0; n++) {
    const T0 = 2 * sqrt((2 * h) / G);
    if (d < T0) return (G / 2) * d * (T0 - d);
    d -= T0;
    h *= 0.16;
  }
  return 0;
}
export const clatter = (d, tip, slap, hop) => [
  arcs(d, hop),
  d < slap ? tip * (1 - max(0, d / slap) ** 1.3) : arcs(d - slap, hop * 0.35),
];
