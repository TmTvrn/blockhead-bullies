// Where the balls are. They are never faked: each has a place on one closed way, measured in turns of the screw (`c`): 0..3 up the tube, 3..3.5 through the spout, 3.5..6.5 round his head, 6.5..7 into the foot.
// Six are steel; the place of the seventh stays empty, for the gold one (ball 0) lies on his head. The matrices of tube and body are ready when anybody asks.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { N, PITCH, RB, S0, WAY, onWay } from './model.js';
import { B0, DIM, INTO, PACE, SLOT, SPLAY, TAU, mod } from './numbers.js';
const { PI, abs, cos, floor, max, min, sin, sqrt } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// A steel ball falls from height h, thrown up with `up`: [height, landings].
export function bounce(t, h, up = 0, keep = 0.52, g = 62) {
  let v = up,
    y = h,
    n = 0;
  for (; n < 6; n++) {
    const T1 = (v + sqrt(max(0, v * v + 2 * g * y))) / g;
    if (t < T1) return [max(0, y + v * t - (g * t * t) / 2), n];
    t -= T1;
    v = (g * T1 - v) * keep;
    y = 0;
    if (v < 1.2) break;
  }
  return [0, n + 1];
}
export const inTube = (him, s, phi, r, out) => out.set(sin(phi) * r, s, cos(phi) * r).applyMatrix4(him.tubeM);
export const onBody = (him, p, out) => out.copy(p).sub(B0).applyMatrix4(him.bodyM);
// Only for the length of one call. One pair for all files: way() may be asked to write into a2 while it uses it itself, and what comes out then belongs to the picture.
export const a1 = V(),
  a2 = V();
const spout = (him, out) => out.set(-1.45, 2.9, 0).applyMatrix4(him.tubeM);
export const long = WAY.long;
export const brow = (him, d, out, up = 0) => {
  const { P } = him;
  onWay(d, out);
  out.y += up + P.bump * abs(sin(P.t * 17 + d * 2.3));
  return onBody(him, out, out);
};
// The whole closed way.
export function way(him, c, out, phi = 0) {
  const { P } = him;
  c = mod(c, N);
  const j = P.rattle * sin(P.t * 43 + floor(c) * 1.9);
  if (c < 2.75) {
    const k = ease(c / 0.12);
    phi = mix(PI, phi, k) + 0.4 * j;
    return inTube(him, S0 + PITCH * (c + (phi / TAU) * (c < 0.12 ? 0 : 1)), phi, RB, out);
  }
  if (c < 3) {
    const k = ease((c - 2.75) / 0.25);
    return inTube(him, mix(S0 + PITCH * c, 2.98, k), mix(phi, -PI / 2, k), mix(RB, 1.2, k), out);
  }
  if (c < 3.5) {
    const k = (c - 3) / 0.5;
    spout(him, a1);
    brow(him, 0.1, a2);
    out.lerpVectors(a1, a2, k);
    out.y = mix(a1.y, a2.y, k * k);
    return out;
  }
  if (c < 6.5) return brow(him, ((c - 3.5) / 3) * long, out);
  const k = (c - 6.5) / 0.5;
  brow(him, long, a1);
  if (k < 0.6) {
    inTube(him, -1.0, PI, 1.4, a2);
    out.lerpVectors(a1, a2, k / 0.6);
    return out;
  }
  inTube(him, -1.0, PI, mix(1.4, RB, (k - 0.6) / 0.4), out);
  return out;
}
// Where on the way ball i is after so many turns.
export const cOf = (P, i, turns) => mod(i + P.gi + turns, N);
export const loop = (him, i, out) => way(him, cOf(him.P, i, him.P.turns), out);
// The crank stood still from turn `t0` on, `tau` seconds ago: what lies on the gutter runs on to its end and waits there in a row. Whoever's turn comes goes on.
export const queue = (him, t0, tau) => (i, out) => {
  let c = cOf(him.P, i, t0);
  const go = him.P.turns - t0,
    spot = long - 0.45 - 0.86 * floor(6.5 - c),
    on = ((c + go - 3.5) / 3) * long;
  if (c >= 2.85 && c < 3.5) {
    const u = c + 2.2 * tau;
    if (u < 3.5 && c + go < 3.5) return way(him, u, out);
    if (c + go < 6.5) return brow(him, max(min(spot, 0.1 + 3.4 * max(0, tau - (3.5 - c) / 2.2)), on), out);
  }
  if (c >= 3.5 && c < 6.5 && c + go < 6.5) {
    const d0 = ((c - 3.5) / 3) * long;
    return brow(him, max(on, min(max(spot, d0), d0 + 3.4 * tau)), out);
  }
  return way(him, c >= 6.5 && go < 0.3 ? min(6.99, c + max(go, tau * 1.5)) : c + go, out);
};
export const slot = (him, r, out, [k, s] = SLOT[r]) => {
  const { P } = him;
  const phi = s * SPLAY + P.rattle * 0.3 * sin(P.t * 47 + k);
  return inTube(him, S0 + PITCH * (k + INTO + phi / TAU), phi, RB, out);
};
export const head = (him, out, up = 0) => {
  const { P } = him;
  onBody(him, a1.copy(DIM), out);
  out.y += up + 0.6 * P.bump * abs(sin(P.t * 17));
  return out;
};
// Counting: seven turns, then the empty place is on his brow and the crank stands still for a while. W(x) = turns done after x seconds.
export const GAPAT = 4.2,
  PAUSE = 2.7,
  ROUND = N / PACE + PAUSE;
const W = (x) => GAPAT + N * floor(x / ROUND) + min(N, PACE * mod(x, ROUND));
// And the other way round.
export const unW = (y) => {
  const k = y - GAPAT,
    n = floor(k / N + 1e-9);
  return n * ROUND + max(0, k - n * N) / PACE;
};
/** How many turns he has done at this time. */
export const turnsAt = (him, at) => W(at + him.lap) - him.gi;
