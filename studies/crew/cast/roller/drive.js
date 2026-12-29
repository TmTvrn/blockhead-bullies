// His way after the strike: back, to the flaw, and round in circles on his own paint.
import { PI, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { SIDE, WHEELX } from './model.js';
import { keys } from './numbers.js';
import { HALT, HOMEWARD, OFF, SEAT, SLIDE, SPIN, THERE, UP } from './times.js';
const { floor, hypot } = Math;

export const BACK = -2.2,
  FAR = 2.2;
const Z0 = BACK + 2.5 + 0.38;
/** His strip as far as z1. */
export const strip = (P, z1) => {
  const { way } = P;
  way.z0 = Z0;
  way.z1 = max(Z0, z1);
  way.k = way.z1 <= Z0 ? 0 : 1;
};
const YAW = 0.36,
  TURN = 4 * PI,
  MID = 2.0;
/** Where he sits in the end. */
export const SITZ = -0.5;
// How the skid turns: for .15 s the tail only breaks away (12 degrees), then it lets go, and it runs out slowly. SKID[i] = [turned, moved], both 0..1.
const SKID = (() => {
  const L = SEAT - SLIDE,
    n = 240,
    h = L / n,
    slip = (s) => (s < 0.15 ? (0.44 * s) / 0.0225 : 2.93 * max(0, 1 - (s - 0.15) / 0.06)),
    go = (s, w) => ease((s - 0.12) / 0.2) * max(0, 1 - s / L) ** w,
    sum = (f) => {
      let a = 0;
      for (let i = 0; i < n; i++) a += f((i + 0.5) * h) * h;
      return a;
    },
    all = TURN - YAW,
    free = (all - sum(slip)) / sum((s) => go(s, 0.75)),
    far = 1 / sum((s) => go(s, 0.3)),
    l = [[0, 0]];
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * h;
    l.push([l[i][0] + ((slip(s) + free * go(s, 0.75)) * h) / all, l[i][1] + far * go(s, 0.3) * h]);
  }
  return l;
})();
const skid = (k) => {
  const x = clamp01(k) * 240,
    i = min(239, floor(x)),
    f = x - i;
  return [mix(SKID[i][0], SKID[i + 1][0], f), mix(SKID[i][1], SKID[i + 1][1], f)];
};
// Where the car stands after u seconds: [x, z, yaw].
export function car(u) {
  const axle = -1.5;
  let x = 0,
    z,
    yaw = 0;
  if (u < OFF)
    z = keys(u, [
      [0, FAR],
      [0.16, FAR + 0.14],
      [HALT, FAR],
      [HOMEWARD, BACK - 0.2],
    ]);
  else if (u < SLIDE) {
    const k = ease((u - OFF) / (THERE - OFF)),
      wob = u > SPIN ? 0.05 * sin((u - SPIN) * 30) : 0;
    z = mix(BACK - 0.2, 2.02, k);
    x = -0.75 * ease(k);
    yaw = YAW * ease(k * 1.15) + wob;
  } else {
    const k = clamp01((u - SLIDE) / (SEAT - SLIDE)),
      [e, g] = skid(k),
      a = mix(YAW + 0.05 * sin((SLIDE - SPIN) * 30) * (1 - ease(k * 9)), TURN, e),
      m0 = [-0.75 + MID * sin(YAW), 2.02 + axle + MID * cos(YAW)],
      m1 = [0, SITZ + axle + MID];
    const h = ease((u - UP - 0.1) / 0.75);
    return [mix(m0[0], m1[0], e) - MID * sin(a), mix(m0[1], m1[1], g) - MID * cos(a) - axle - SITZ * h, a];
  }
  return [x, z, yaw];
}
// Where both wheels have been since he left for the flaw: [x, z, distance rolled].
export function wheels(u) {
  const end = min(u, SEAT),
    ts = [OFF, OFF + 0.35, OFF + 0.6, SPIN];
  for (let i = 0; i < 26; i++) ts.push(SLIDE + (SEAT - SLIDE) * (0.35 * (i / 25) ** 2 + (0.65 * i) / 25));
  return SIDE.map(([, s]) => {
    const l = [];
    let d = 0;
    for (const tt of ts) {
      const q = min(tt, end),
        [x, z, a] = car(q),
        X = x + s * WHEELX * cos(a),
        Z = z - 1.5 - s * WHEELX * sin(a);
      if (l.length) d += hypot(X - l.at(-1)[0], Z - l.at(-1)[1]);
      l.push([X, Z, d]);
      if (tt >= end) break;
    }
    return l;
  });
}
