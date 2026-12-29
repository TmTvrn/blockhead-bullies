// Small bubbles, drops, and things that are thrown. The clips write lists of them into the pose, slime.js shows them.
import { ease } from '../../../../game/src/core/math.js';
import { G, rnd } from './numbers.js';
const { PI, abs, cos, exp, hypot, max, min, sin, sqrt } = Math;

export const DOTS = 24, // so many of each there are, see model.js
  BLOBS = 46;
// `on` = the joint in whose space the place is, or null: his own.
export function dot(P, x, y, z, r, on = null) {
  if (r > 0.012 && P.dots.length < DOTS) P.dots.push({ x, y, z, r, on });
}
export function blob(P, x, y, z, sx, sy, sz, on = null) {
  if (sx > 0.01 && P.blobs.length < BLOBS) P.blobs.push({ x, y, z, sx, sy, sz, on });
}

// A burst: drops fly out from the skin, fall, and lie flat for a while.
const FARTHEST = 7.4;
const DROPS = Array.from({ length: 34 }, (_, i) => ({
  cos: cos(i * 2.4),
  sin: sin(i * 2.4),
  v: 2.6 + 3.6 * rnd(i),
  size: 0.07 + 0.12 * rnd(i, 2),
}));
export function splash(P, u, x, y, z, r, n = 24, gone = 2.6, wide = 1) {
  if (u < 0 || u > gone) return;
  const end = 1 - ease((u - gone + 0.7) / 0.7);
  for (let i = 0; i < n; i++) {
    const drop = DROPS[i],
      { v } = drop,
      h = 1 - (2 * (i + 0.5)) / n,
      k = sqrt(1 - h * h),
      py = max(0.1, y + h * r),
      vy = h * v + 3.4,
      size = drop.size * (r / 2.4) ** 0.5,
      land = (vy + sqrt(vy * vy + 2 * G * py)) / G,
      t = min(u, land),
      far = hypot(x, z) < 1 ? min(v, (FARTHEST / k - r) / land) : v * wide,
      X = x + drop.cos * k * r + drop.cos * k * far * t,
      Z = z + drop.sin * k * r + drop.sin * k * far * t;
    if (u < land) {
      const f = min(1.9, 1 + abs(vy - G * u) * 0.05);
      blob(P, X, py + vy * u - (G / 2) * u * u, Z, size / sqrt(f), size * f, size / sqrt(f));
    } else {
      const w = 1 + 1.1 * ease((u - land) / 0.12);
      blob(P, X, 0, Z, size * w * end, size * 0.17 * end, size * w * end);
    }
  }
}
// A single tiny one that comes out of his ring. k 0..1: out, up, over the edge and down onto his own nose, where it goes `pop`.
export function hiccup(P, k, r = 0.2) {
  if (!(k > 0 && k < 1)) return;
  const y = 1.42 + 0.95 * sin(PI * min(1, k * 1.25)) - 2.05 * max(0, k - 0.35) ** 1.5 * 2;
  dot(P, 0.22 * sin(k * 5), y, 1.98 * ease((k - 0.3) / 0.7), r * ease(k * 5), 'crown');
}

// Something thrown: how high it is, how much of its way it has gone after `t` seconds, and how often it has bounced. It bounces off `floor`, slides and stops.
export function thrown(t, y, vy, floor, bounce = 0.36) {
  let way = 0,
    k = 1,
    left = t;
  for (let i = 0; i < 5; i++) {
    const fall = (vy + sqrt(max(0, vy * vy + 2 * G * (y - floor)))) / G;
    if (left < fall) return [y + vy * left - (G / 2) * left * left, way + k * left, i];
    left -= fall;
    way += k * fall;
    vy = (G * fall - vy) * bounce;
    y = floor;
    k *= 0.6;
    if (vy < 2.2) break;
  }
  return [floor, way + (k * (1 - exp(-4 * left))) / 4, 9];
}
