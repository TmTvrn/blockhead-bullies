// Small helpers for the floor and everything on it, and the rim of the hole.
import * as T from 'three';
import { HOLE } from './place.js';

const { min, max, hypot, floor, sin } = Math;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const ease = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
const hash = (i, j, k) => {
  const x = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return x - floor(x);
};
export function noise(x, y = 0, z = 0) {
  const i = floor(x), j = floor(y), k = floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, t) => a + (b - a) * t;
  const f = (c) => m(m(hash(i, j, c), hash(i + 1, j, c), u), m(hash(i, j + 1, c), hash(i + 1, j + 1, c), u), v);
  return m(f(k), f(k + 1), w);
}
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// ---- the rim, as a closed line with a direction outward. r runs outward from it, s along it.
const N = 1200,
  line = new T.CatmullRomCurve3(HOLE.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal');
line.arcLengthDivisions = 1200;
export const LONG = line.getLength();
const P = line.getSpacedPoints(N).slice(0, N);
const turn = (() => {
  let a = 0;
  P.forEach((p, i) => (a += p.x * P[(i + 1) % N].z - P[(i + 1) % N].x * p.z));
  return a > 0 ? 1 : -1;
})();
const OUT = P.map((p, i) => {
  const a = P[(i + N - 12) % N], b = P[(i + 12) % N], l = hypot(b.x - a.x, b.z - a.z);
  return [(turn * (b.z - a.z)) / l, (-turn * (b.x - a.x)) / l];
});
export function rim(s, r = 0) {
  const u = ((((s / LONG) * N) % N) + N) % N, i = floor(u) % N, j = (i + 1) % N, t = u - floor(u),
    nx = OUT[i][0] * (1 - t) + OUT[j][0] * t, nz = OUT[i][1] * (1 - t) + OUT[j][1] * t;
  return { x: P[i].x * (1 - t) + P[j].x * t + nx * r, z: P[i].z * (1 - t) + P[j].z * t + nz * r, nx, nz };
}
// How far outside the rim a point lies, less than nothing over the hole.
export function away(x, z) {
  let best = 1e9, at = 0;
  for (let i = 0; i < N; i += 4) {
    const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2;
    if (d < best) ((best = d), (at = i));
  }
  return Math.sqrt(best) * ((x - P[at].x) * OUT[at][0] + (z - P[at].z) * OUT[at][1] < 0 ? -1 : 1);
}
