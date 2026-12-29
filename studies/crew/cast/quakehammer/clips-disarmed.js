// Without the slab: the first wedge goes, his jaw hangs askew; the second one goes and his head flies up without its hammer.
import { beat, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { BOTTOM, CHIN } from './model.js';
import { V, lie } from './numbers.js';
import { cue, fling, put, seat, toWrist } from './pose.js';
import { DROP, OFF } from './times.js';
const { exp } = Math;

// Where slab and wedges come to lie.
const AWAYSLAB = { to: V(-4.7, 0, 0.6), lie: lie(0, 1.25, 0) };
export const WL = { to: V(4.3, 0, 2.7), lie: lie(0, 0.7, 0) },
  WR = { to: V(-3.0, 0, 4.4), lie: lie(0, -0.5, 0) },
  // Wedge i (1 = left) was knocked out s seconds ago.
  wedgeOff = (P, i, s) =>
    i
      ? fling(P, 'wedgeL', s, WL.to, WL.lie, 13, [0, 0, 1], -2, V(2.3, 1.1, 4.1))
      : fling(P, 'wedgeR', s, WR.to, WR.lie, 13, [0, 0, 1], 2, V(-2.3, 1.1, 4.1));
// The slab fell off s seconds ago.
export function gone({ last, P }, s = 9) {
  P.bare = 1;
  fling(P, 'slab', s, AWAYSLAB.to, AWAYSLAB.lie, 10, [0, 0, 1], 1, last.slab, last.q);
}
const CORNER = 2.35, // he strikes all the same, with a corner of the slab, and later without any
  TONK = 5.05;
function lower(P, k) {
  P.tie = 0;
  toWrist(P, 0, BOTTOM, 2.05, k);
  P.rx = 0.2 * k;
  P.hp = 0.05 * (1 - k);
}
export function disarmed(him, u) {
  const { P } = him;
  wedgeOff(P, 1, u + 0.001);
  cue(P, 'unlatch', true);
  P.near = 1;
  P.F.brow = 0.8;
  if (u >= OFF) {
    wedgeOff(P, 0, u - OFF + 0.001);
    cue(P, 'off', true);
  }
  if (u < 0.55) struck(P, u);
  else if (u < OFF + DROP) askew(P, u);
  else bareHead(him, u);
}
function struck(P, u) {
  const { F } = P;
  lower(P, 1);
  P.touch = 1;
  P.hum = 1 - u;
  const h = beat(u, 0, 0.05, 0.08, 0.3);
  P.hr = 0.07 * h;
  P.x = -0.05 * h;
  P.rz = 0.05 * h;
  F.mood = u < 0.16 ? 'stun' : 'shock';
  F.look = 0.9 * ease((u - 0.15) / 0.1);
}
// One side holds nothing any more: he lifts, and his jaw hangs askew. What of it! He strikes all the same, with a corner.
function askew(P, u) {
  const { F } = P;
  if (u >= OFF) P.drop = (u - OFF) / DROP;
  const up = ease((u - 0.55) / 0.4),
    look = beat(u, 1.05, 1.2, 1.5, 1.65),
    a = ease((u - 1.75) / 0.36),
    w = ease((u - CORNER + 0.17) / 0.17),
    e = u - CORNER;
  P.skew = 0.4 * snap(u - 0.68, 0.12, 0.35);
  P.near = 0;
  lower(P, 1 - up);
  P.wy += 0.35 * up;
  P.hp += 0.3 * look;
  P.hr = 0.16 * look;
  P.wx += 0.3 * look;
  F.look = 0.7 * look;
  F.up = -0.9 * look;
  F.mood = u < 1.0 ? 'shock' : u < 1.65 ? 'dazed' : u < 2.15 ? 'rage' : e < 0 ? 'bellow' : e < 0.1 ? 'stun' : 'blink';
  F.brow = u > 1.65 && e < 0 ? -1 : 0.9;
  if (a > 0) {
    toWrist(P, 0, 5.7, -1.1, a);
    P.hp = mix(P.hp, -0.7, a);
    P.rx = -0.25 * a;
    P.y = 0.1 * a;
    if (w > 0) {
      P.near = w;
      P.tie = 0;
      toWrist(P, 0, BOTTOM + 0.8, 2.1, w);
      P.hp = -0.7 * (1 - w);
      P.rx = mix(-0.25, 0.25, w);
      P.y = 0.1 * (1 - w);
      P.hr = 0.12 * w;
    }
  }
  if (e >= 0) {
    P.touch = 1;
    cue(P, 'corner', true);
    const h = hop(clamp01(e / 0.32));
    P.y = 0.6 * h;
    for (const i of [0, 1]) put(P, i, -0.2 * h, 0.6 * h * (i ? 1 : 0.8), 0.5 * h, 0);
    P.hr = 0.12 + 0.05 * sin(e * 50) * exp(-e * 5);
    P.shake = 1.6 * exp(-e * 2.2);
    P.hum = exp(-e * 3);
  }
}
// The other wedge. The head goes up without its hammer, far too light.
function bareHead(him, u) {
  const { last, P } = him,
    { F } = P;
  const s = u - OFF - DROP;
  gone(him, max(0, s - 0.05) + 1e-4);
  cue(P, 'thump', s > 0.38);
  cue(P, 'clank', s > 0.71);
  const pop = snap(s, 0.14, 0.4) * (1 - ease((s - 0.4) / 0.4)),
    see = beat(u, 3.75, 3.92, 4.25, 4.4),
    a = ease((u - 4.45) / 0.34),
    up = ease((u - 5.8) / 0.4),
    k = 1 - ease(s / 0.12);
  P.tie = 0;
  toWrist(P, ...last.wrist, k);
  P.rx = 0.25 * k;
  P.hr = 0.12 * k;
  P.near = k;
  P.wy += 1.4 * pop;
  P.wz -= 0.5 * pop;
  P.es = 1 - 0.7 * min(1, pop);
  P.hp = 0.05 * ease(s / 0.12) - 0.25 * pop;
  P.y = 0.2 * pop;
  P.hy = -0.55 * see;
  P.wx = -0.9 * see;
  P.hp += 0.28 * see;
  P.wy -= 0.2 * see;
  F.look = -0.9 * see;
  F.up = -0.6 * see;
  F.mood = u < 4.3 ? 'shock' : 'rage';
  F.brow = u < 4.3 ? 0.9 : -1;
  if (a > 0) tonk(P, u, a, up);
  if (up > 0) sitDown(P, u, up);
}
// After the blow without steel: how high he is now, and which way he rolls. [when, how long, how high, to which side]
const BOUNCES = [
  [0, 0.3, 1, 1],
  [0.3, 0.18, 0.4, -0.8],
  [0.48, 0.1, 0.13, 0.4],
];
function bounce(e) {
  let high = 0,
    over = 0;
  for (const [from, long, up, side] of BOUNCES) {
    const h = up * hop(clamp01((e - from) / long));
    high += h;
    over += side * h;
  }
  return [high, over];
}
// He is still a hammer! ... tonk.
function tonk(P, u, a, up) {
  const { F } = P,
    e = u - TONK,
    w = ease((u - TONK + 0.17) / 0.17);
  toWrist(P, 0, 5.75, -1.1, a);
  P.hp = mix(P.hp, -0.8, a);
  P.rx = -0.28 * a;
  P.y = 0.12 * a;
  if (w > 0) {
    P.near = w;
    toWrist(P, 0, CHIN, 2.0, w);
    P.hp = mix(-0.8, 0, w);
    P.rx = mix(-0.28, 0.3, w);
    P.y = mix(0.12, -0.25, w);
  }
  F.mood = w <= 0 ? 'rage' : e < 0 ? 'bellow' : e < 0.14 ? 'stun' : e < 0.5 ? 'blink' : 'shock';
  F.look = e > 0.5 ? 0.6 * sin(e * 14) : 0;
  F.brow = e > 0 ? 1 : -1;
  if (e >= 0) {
    // Without steel he is far too light: he bounces off the floor, tonk, tok, tk.
    const [high, over] = bounce(e);
    P.gap = 0.95 * high;
    P.y += 0.3 * high;
    P.hp -= 0.22 * high;
    P.hr = 0.2 * over;
    for (const i of [0, 1]) put(P, i, -0.1 * high, 0.4 * high * (i ? 1 : 0.7), 0.3 * high);
    P.touch = up <= 0 ? 1 : 0;
    cue(P, 'tonk', true);
    P.shake = 2.2 * exp(-e * 1.4);
    P.hr += 0.05 * sin(e * 60) * exp(-e * 4);
    cue(P, 'tap1', e > 0.3);
    cue(P, 'tap2', e > 0.48);
  }
}
// It hurt. Down he sits on his hip block.
function sitDown(P, u, up) {
  const { F } = P;
  const sit = ease((u - 6.0) / 0.4),
    sad = ease((u - 6.8) / 0.6);
  P.near = 1;
  P.touch = 0;
  toWrist(P, 0, 4.0, 0.2, up);
  toWrist(P, 0, 3.7 - 0.25 * sad, -0.35, sit);
  seat(P, sit);
  P.y = -0.25 * (1 - up) * (1 - sit) + 0.3 * hop(sit) + 0.04 * sit;
  P.rx = 0.3 * (1 - up) - 0.1 * sit;
  P.hp = 0.05 * sit + 0.16 * sad;
  P.hr = 0.2 * sin((u - 5.8) * 7) * (1 - sad) * exp(-(u - 5.8)) + 0.1 * sad;
  F.mood = u < 6.7 ? 'dazed' : 'sleepy';
  F.brow = 1;
  P.sad = sad;
  F.up = -0.6 * sad;
  F.look = -0.5 * sad;
  cue(P, 'sat', sit >= 1);
  const g = beat(u, 7.05, 7.2, 7.24, 7.36),
    d = ease((u - 7.24) / 0.5);
  P.wy += 0.1 * g - 0.28 * d;
  P.hp += 0.1 * d - 0.04 * g;
  P.r1 -= 0.42 * ease((u - 7.3) / 0.46);
  P.w1 += 0.12 * d;
  F.look = mix(F.look, -1, d);
  P.dizzy = beat(u, 5.7, 5.8, 6.4, 6.8);
}
