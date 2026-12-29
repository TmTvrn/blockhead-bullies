// The pose: plain numbers, new for every picture. The clips write them, joints.js turns them into joints. Here: what is in it, and the few words the clips use to write it.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { RINGS } from './model.js';
import { GRAV, NEAR, REST, side } from './numbers.js';
import { GROUND, ONE, ONEGROUND, SOLO } from './song.js';
const { cos, exp, max, min, sin, sqrt } = Math;

// Names that end in 0 or 1 belong to his right or left arm: h = how much it hangs, sw = swings, x y z e a = where the beater is in the space of the drum, k = how much X Y Z E A (the same in the space he stands in) counts instead.
export const fresh = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  hop: 0,
  tip: 0,
  y: 0,
  heel: 0,
  rx: 0.12,
  ry: 0,
  rz: 0,
  tl: 0, // his left tread tilts, his right one
  tr: 0,
  drive: 0,
  vis: 0, // the hood opens. (visz, its tilt to the side, is only there in clips that set it: so it is never blended from one that does not.)
  lidA: 0,
  lidB: 0,
  lidC: 0,
  dome: 0, // the skin bulges
  shake: 0,
  part: 0, // the seams open
  tuner: 0,
  h0: 1,
  h1: 1,
  sw0: 0,
  sw1: 0,
  x0: NEAR[0],
  y0: NEAR[1],
  z0: NEAR[2],
  e0: NEAR[3],
  a0: NEAR[4],
  x1: NEAR[0],
  y1: NEAR[1],
  z1: NEAR[2],
  e1: NEAR[3],
  a1: NEAR[4],
  k0: 0,
  k1: 0,
  X0: 0,
  Y0: 0,
  Z0: 0,
  E0: 0,
  A0: 0,
  X1: 0,
  Y1: 0,
  Z1: 0,
  E1: 0,
  A1: 0,
  // From here on nothing is blended from one clip into the next, see SOLID.
  t: 0,
  calm: 1,
  dizzy: 0,
  burst: -1, // seconds since he burst
  arms: 1,
  nuts: 1,
  F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, // the face; k = how strong
  rings: [], // on the floor: [how far it has run 0..1, power]
  free: [null, null], // a stick that is not in his hand
  loose: [-1, -1], // seconds since the arm came off
  toy: null,
  fly: [], // seconds since each nut was thrown up
  id: '', // what effects need: which clip, how far, its hits and its cues
  u: 0,
  hits: [],
  cue: [],
});
export const SOLID = new Set(['t', 'u', 'calm', 'burst', 'arms', 'nuts', 'dizzy']);

// ---- arms. P = the pose, i = which arm
export const HAND = [0, 1].map((i) => ['x', 'y', 'z', 'e', 'a'].map((n) => n + i)),
  ROOT = [0, 1].map((i) => ['X', 'Y', 'Z', 'E', 'A'].map((n) => n + i)),
  HANGS = ['h0', 'h1'];
export function put(P, i, x, y, z, e, a) {
  const [nx, ny, nz, ne, na] = HAND[i];
  P[nx] = x;
  P[ny] = y;
  P[nz] = z;
  P[ne] = e;
  P[na] = a;
  P[HANGS[i]] = 0;
}
export const placeOf = (P, i) => HAND[i].map((n) => P[n]);
// h = how much he lets the arm hang: 1 all, 0 it is where x, y, z, e, a say. A new wish takes over from hanging and from the last wish alike.
export function to(P, i, place, k) {
  if (!(k > 0)) return;
  k = min(1, k);
  const h = P[HANGS[i]];
  if (place === REST) {
    P[HANGS[i]] = mix(h, 1, k);
    return;
  }
  const w = k / (1 - h + h * k);
  for (let j = 0; j < 5; j++) P[HAND[i][j]] = mix(P[HAND[i][j]], place[j], w);
  P[HANGS[i]] = h * (1 - k);
}
export function root(P, i, place, k) {
  P['k' + i] = k;
  for (let j = 0; j < 5; j++) P[ROOT[i][j]] = place[j];
}

// ---- beats
export const passed = (times, u) => {
  let n = 0;
  for (const x of times) if (u >= x) n++;
  return n;
};
// An arm that lies on the floor beats nothing: the song has holes, and what both hands did one does, not as loud. -1 = both are there, 0 or 1 = this one is missing, 2 = none left.
export function lame({ J }) {
  const left = J.stickL.userData.off;
  if (J.stickR.userData.off) return left ? 2 : 0;
  return left ? 1 : -1;
}
export const NONE = Object.freeze([]); // no hits
const // What is left of each list of hits without arm i. Worked out once.
  LEFT = [0, 1].map(
    (i) =>
      new WeakMap([
        [SOLO, ONE[i]],
        [GROUND, ONEGROUND[i]],
      ]),
  );
export function mine(him, hits) {
  const gone = lame(him);
  if (gone < 0 || !hits.length) return hits;
  if (gone > 1) return NONE;
  let left = LEFT[gone].get(hits);
  if (!left) {
    left = hits
      .filter((h) => h[1] !== gone)
      .map((h) => (h[1] === 2 ? [h[0], 1 - gone, h[2] * 0.75, 2, side[1 - gone] * (h[4] ?? 0.62)] : h));
    LEFT[gone].set(hits, left);
  }
  return left;
}
// Both hands play a list of hits. Up slowly, hang, down like a hammer; a long wait makes a high swing.
export function play(P, hits, u, { high = 1.75, only = -1, from = -9, spread = 0.62 } = {}) {
  for (let i = 0; i < 2; i++) {
    if (only >= 0 && i !== only) continue;
    let was = null,
      next = null;
    for (const h of hits) {
      if (h[1] !== i && h[1] !== 2) continue;
      if (h[0] <= u) was = h;
      else {
        next = h;
        break;
      }
    }
    if (!next && !was) continue;
    const when = next ? next[0] : 0,
      spot = (h) => (h[4] === undefined ? spread + 0.05 * sin(when * 9) : side[i] * h[4]),
      z = 0.28 + 0.06 * cos(when * 7);
    let x = spot(next ?? was);
    if (!next) {
      const a = u - was[0];
      put(P, i, x, -0.2 * was[2] * max(0, 1 - a / 0.05) + 0.02, z, -0.34, 0.1);
      to(P, i, REST, ease((a - 0.04) / 0.5));
      continue;
    }
    if (!was && u <= max(from, next[0] - 0.8)) continue;
    const t0 = was ? was[0] : max(from, next[0] - 0.8),
      long = max(0.03, next[0] - t0),
      s = clamp01((u - t0) / long),
      h = min(high, max(0.3, 3.1 * long)),
      lift = s < 0.66 ? 1 - (1 - s / 0.66) ** 2 : 1 - ((s - 0.66) / 0.34) ** 2,
      near = max(was ? was[2] * max(0, 1 - (u - was[0]) / 0.045) : 0, next[2] * max(0, 1 - (next[0] - u) / 0.03));
    if (was && next[4] !== undefined) x = mix(spot(was), x, ease(s));
    put(
      P,
      i,
      x + 0.35 * lift * min(1, h),
      h * lift - 0.24 * near,
      z - 0.2 * lift,
      mix(-0.34, 0.62, lift * min(1, h * 0.8)),
      0.1,
    );
    if (!was) P[HANGS[i]] = 1 - ease(s / 0.72);
  }
}
// What each hit does to all of him: down on his springs, over to the side, a nod; big ones throw him off the floor.
export function feelIt(him, hits, u, { hop = 0, amount = 1 } = {}) {
  const { P } = him;
  for (const [t, h, k, , x] of mine(him, hits)) {
    const a = u - t;
    if (a < 0 || a > 0.9) continue;
    P.y -= 0.2 * k * exp(-a * 10) * cos(a * 26) * amount * P.calm;
    P.rx += 0.075 * k * exp(-a * 8) * cos(a * 20) * amount * P.calm;
    if (h < 2) P.rz -= (x ? 1.6 * x : side[h]) * 0.06 * k * exp(-a * 7) * amount * P.calm;
    P.vis += 0.17 * k * exp(-a * 9) * amount;
    if (hop && h === 2) {
      const l = sqrt((8 * hop * k) / GRAV);
      P.hop = max(P.hop, a < l ? 4 * hop * k * (a / l) * (1 - a / l) : 0);
    }
  }
}
// The strong ones send a ring over the floor.
export function ringsOf(him, hits, u) {
  const rings = [];
  for (const [t, , k] of mine(him, hits)) if (u >= t && u - t < 0.8 && k >= 0.44) rings.push([(u - t) / 0.8, k]);
  return rings.slice(-RINGS);
}
// The empty shoulder does its part all the same: a jerk forward and down on that side. d = seconds after the beat.
export function shrug(P, d, s, k = 1) {
  const w = k * beat(d, -0.12, 0, 0.05, 0.3);
  P.ry -= s * 0.26 * w;
  P.rz -= s * 0.19 * w;
  P.y -= 0.14 * w;
  P.rx += 0.06 * w;
  P.vis += 0.25 * w;
  return w;
}
// Last line of every clip: what cues.js has to know. `id` changes when something new begins.
export function tell(him, id, u, hits, cue) {
  const { P } = him;
  P.id = id;
  P.u = u;
  P.hits = mine(him, hits);
  P.cue = cue;
}
// A thing that falls and bounces: height at u, from y0 with speed v0 down to y1. Also says how far it is on its way to lying still.
export function bounce(u, y0, v0, y1, e = 0.42, g = GRAV) {
  const hit = sqrt(v0 * v0 + 2 * g * max(0, y0 - y1)),
    t = (v0 + hit) / g,
    end = t + (2 * hit * e) / g / (1 - e);
  if (u < t) return [y0 + v0 * u - (g * u * u) / 2, u / end];
  let v = hit * e,
    left = u - t;
  for (let i = 0; i < 7; i++) {
    const d = (2 * v) / g;
    if (left < d) return [y1 + v * left - (g * left * left) / 2, min(1, u / end)];
    left -= d;
    v *= e;
  }
  return [y1, 1];
}
