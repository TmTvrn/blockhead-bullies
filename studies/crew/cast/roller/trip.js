// The way of Helps as plain sums: out over the bumps, back with the mop. s runs along the path, l across it.
import { PI, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { BUMPS, NOSE } from './path.js';
const { floor, sqrt } = Math;

export const HEAD = 1.32, // which way the path goes
  ORG = [0.1, -1.0], // its middle
  AX0 = -6.9, // his rear axle at the start
  AX1 = 2.4, // and at the far end
  DRIVE = 0.55, // he sets off
  BIG = 0.46; // so long he is stuck at the big bump
export const spot = (s, l) => [ORG[0] + s * sin(HEAD) - l * cos(HEAD), ORG[1] + s * cos(HEAD) + l * sin(HEAD)],
  HITS = []; // when he reaches each bump
const TOUCH = BUMPS.map(([c, , h, L]) => c - L * 0.75 - 0.35 * h);
// The way out, run once: each bump takes his speed away. RIDE[i] = rear axle at i / 240 s.
const RIDE = (() => {
  const l = [];
  let s = AX0,
    v = 0;
  for (let i = 0; i < 240 * 9; i++) {
    const u = i / 240;
    l.push(s);
    if (HITS.length < TOUCH.length && s + NOSE >= TOUCH[HITS.length]) HITS.push(u);
    const n = HITS.length,
      q = n ? u - HITS[n - 1] : 9;
    let want = u < DRIVE ? 0 : 4.2 * (q < 0.2 && n < 4 ? 0.18 : 1);
    if (n === 4 && q < BIG) want = q < 0.12 ? -2.2 : q < 0.24 ? 0 : 3.4;
    want = min(want, sqrt(max(0, 13 * (AX1 - s))));
    v += (want - v) * min(1, 26 / 240);
    s = min(AX1, s + v / 240);
  }
  return l;
})();
export const STOP = RIDE.findIndex((s) => s > AX1 - 0.04) / 240,
  TRIP = STOP + 0.62, // the little one falls over a print
  HEAR = TRIP + 0.14, // he hears it
  SEE = HEAR + 0.62, // and sees the print
  SIGH = SEE + 0.62,
  BACKW = SIGH + 0.85, // he sets off backwards
  MOP = 3.2, // so long that takes
  DONE = BACKW + MOP,
  LANES = 0.85; // one swing of the drum
const THETA = 0.72 - HEAD,
  sweep = (s) => {
    const q = (4.5 - s) / LANES,
      w = ease(q * 1.4) * ease((s + 3.0) / 0.4);
    return -0.34 * w * max(-1, min(1, 1.35 * cos(q * PI)));
  };
// Where he is after u seconds: [rear axle along the path, across it, heading against the path, drum on the floor].
export function ride(u) {
  if (u < HEAR + 0.12) return [RIDE[min(RIDE.length - 1, floor(max(0, u) * 240))], 0, 0, u < STOP + 0.1 ? 1 : 0];
  if (u < BACKW) return [AX1, 0, THETA * (ease((u - HEAR - 0.12) / 0.42) - ease((u - BACKW + 0.5) / 0.44)), 0];
  const k = clamp01((u - BACKW) / MOP),
    s = mix(AX1, AX0, k < 0.1 ? (k * k) / 0.18 : k > 0.9 ? 1 - ((1 - k) * (1 - k)) / 0.18 : (k - 0.05) / 0.9);
  return [s, 0, sweep(s + NOSE), u < DONE + 0.05 ? 1 : 0];
}
