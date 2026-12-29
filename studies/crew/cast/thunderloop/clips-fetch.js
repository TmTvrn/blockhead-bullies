// "Fetch!"  He throws his hoop with backspin, hops out of it, waits for it, and rides it home.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { MID, R } from './model.js';
import { BEHIND, FETCH, TAU } from './numbers.js';
import { between, both, hops, out, put, spotOf, tuck, turnFeet } from './pose.js';
const { PI, abs, cos, exp, max, min, sin, sqrt } = Math;

// ---- "Fetch!" He turns his side to you, spins the hoop backwards, hops out of it. It goes a long way. He is so proud. It does not come back. It does not come back?
const FAR = 6.6;
const CATCH = 2.3;
const HOPS = 0.1; // it burns on the spot until he is out of it
const farOff = (t) =>
  t < 0.72
    ? FAR * (1 - (1 - max(0, t - HOPS) / (0.72 - HOPS)) ** 2)
    : t < 1.6
      ? FAR + 0.1 * sin((t - 0.72) * 9) * out(t, 1.4, 1.6)
      : FAR * (1 - ((t - 1.6) / (CATCH - 1.6)) ** 1.8);
const F1 = -13;
const HOMESPIN = (-7 * TAU - F1 + 17 * 1.6 - 2 * 1.6 ** 2 + FAR / R) / (CATCH - 1.6);
const backspin = (t) =>
  F1 - 17 * min(t, 1.6) + 2 * min(t, 1.6) ** 2 + (t > 1.6 ? HOMESPIN * (t - 1.6) + (farOff(t) - FAR) / R : 0);
const OUT = 2.15; // how far before the hoop he stands
function sideways(P, s, z = 0) {
  P.x = s * cos(P.w) + z * sin(P.w);
  P.z = -s * sin(P.w) + z * cos(P.w);
}

export function aimFetch(him, u) {
  const { P } = him,
    { F } = P;
  hops(P, u, 0.15, 0.32, 0.55, 0, FETCH, 0.05);
  const q = clamp01((u - 0.55) / 0.72),
    hold = tween(u, 1.27, 1.34),
    squat = tween(u, 1.37, 1.5) * out(u, 1.55, 1.6);
  sideways(P, 0.3 * q);
  P.sag += 0.17 * squat;
  P.slide = -0.36 * squat + 0.2 * tween(u, 1.55, 1.6);
  P.f = F1 * q ** 2.6;
  P.grind = q > 0.15 && q < 1 ? q : 0;
  P.back = 1;
  P.r = -0.12 * beat(u, 0, 0.1, 0.14, 0.3) - 0.3 * q + 0.1 * hold;
  P.a = 0.12 * hold - 0.08 * q + 0.16 * squat;
  P.nod = 0.16 * squat;
  P.shake = q * (1 - hold);
  {
    const [, dz] = spotOf(P.a);
    P.x += dz * sin(P.w) * squat;
    P.z += dz * cos(P.w) * squat;
  }
  tuck(P, 0, tween(u, 1.18, 1.38), ...BEHIND);
  F.mood = u < 0.5 ? 'angry' : squat ? 'grit' : hold ? 'manic' : 'grit';
  F.look = -0.9 * tween(u, 0.4, 0.6);
  F.glow = 0.4 * q;
}

export function fetching(him, u) {
  const { P } = him;
  P.free = 1;
  P.w = FETCH;
  const s = farOff(u),
    far = span(u, 0.72, 1.6, 0.1);
  sideways(P, 0.3 * out(u, 0, 0.2) - s);
  P.f = backspin(u);
  P.a =
    0.12 * out(u, 0, 0.2) +
    0.2 * beat(u, -0.01, 0.05, 0.07, 0.24) -
    0.3 * beat(u, 0.12, 0.35, 0.5, 0.8) +
    0.2 * far * sin(u * 13) -
    0.3 * tween(u, 1.62, 1.74) * out(u, 1.76, 1.96);
  P.grind = u < 1.65 ? 1 - 0.3 * u : 0;
  P.back = 1;
  {
    const [, dz] = spotOf(P.a);
    const kick = dz - 0.55 * beat(u, -0.01, 0.07, 0.1, 0.5);
    P.x += kick * sin(FETCH);
    P.z += kick * cos(FETCH);
  }
  waiting(him, u, s);
}

// Out of the hoop and, much later, back into it: he jumps to meet it and it takes him along. s = how far away the hoop is.
function waiting(him, u, s) {
  const { P } = him,
    { F } = P;
  const o = clamp01(u / 0.26),
    j = clamp01((u - 1.92) / 0.27),
    join = tween(u, 2.17, 2.29),
    z = (OUT * (1 - (1 - clamp01(u / 0.22)) ** 2) + 0.4 * sin(PI * clamp01((u - 1.92) / 0.33))) * (1 - join),
    sx = u < 2.18 ? -1.9 * ease(j) + 0.3 * out(u, 0, 0.2) : -min(farOff(2.18), s),
    h = 0.55 * sin(PI * o) + 0.75 * sin(PI * j),
    worry = tween(u, 0.98, 1.1),
    call = span(u, 1.2, 1.62, 0.08),
    glad = tween(u, 1.66, 1.76),
    land = beat(u, 0.24, 0.32, 0.36, 0.55),
    sq = beat(u, 1.76, 1.86, 1.9, 1.97),
    swagger = tween(u, 0.42, 0.55) * out(u, 0.94, 1.02);
  P.bx = z * sin(FETCH) + sx * cos(FETCH);
  P.bz = z * cos(FETCH) - sx * sin(FETCH);
  P.by = MID + h - 0.4 * land - 0.45 * sq - 0.55 * worry * (1 - glad) + 0.16 * call * abs(sin(u * 20));
  P.bry = FETCH - 0.4 * tween(u, 0.3, 0.45) * out(u, 1.9, 2.1);
  P.brx = 0.16 * land - 0.12 * o * (1 - tween(u, 0.26, 0.4)) - 0.1 * swagger + 0.2 * worry * (1 - glad);
  P.brz = -0.2 * swagger + 0.2 * worry * (1 - tween(u, 1.86, 1.95)) - 0.08 * call * sin(u * 20) - 0.35 * join;
  for (const i of [0, 1]) put(P, i, 0.05, 0, j > 0 ? h : 0.55 * sqrt(max(0, sin(PI * o))), -0.4 * h);
  const tap = call * abs(sin(u * 20));
  P.fp1 = -0.5 * tap - 0.4 * h;
  {
    const s0 = 0.3 * out(u, 0, 0.2);
    turnFeet(P, FETCH, P.bx - s0 * cos(FETCH), P.bz + s0 * sin(FETCH));
  }
  tuck(P, 0, out(u, 0.08, 0.24), ...BEHIND);
  if (j > 0) tuck(P, 1, tween(j, 0, 0.4), 2.3, -1.9, 1.2, -0.6);
  if (j > 0)
    tuck(P, 0, max(tween(j, 0.1, 0.6), join), ...between([2.1, -1.9, 0.8, -0.3, 0], BEHIND, tween(u, 2.1, 2.2))); // his boot goes in through the hoop first, the block after it
  P.fold0 = P.fold1 =
    (0.55 + 0.3 * worry * (1 - glad) + 0.25 * call * sin(u * 40)) *
    tween(u, 0.18, 0.3) *
    out(u, 2.02, 2.14) *
    (1 + 0.35 * exp(-max(0, u - 0.26) * 5) * cos((u - 0.26) * 26));
  P.whirr = -14 * (1 - exp(-u * 2));
  F.mood = u < 0.26 ? 'bellow' : u < 0.98 ? 'smug' : u < 1.68 ? 'shock' : 'haha';
  F.look = -1;
  F.up = 0.2 * swagger;
  F.brow = worry * (1 - glad);
}

export function back(him, u) {
  const { P } = him,
    { F } = P;
  // It comes home with a bump that sends both of them flying; he rides it out backwards, boots in the air, and has meant it that way.
  const t = u,
    q = t * 4.2,
    way = 2.5 * sin(min(PI, q)) * exp(-t * 0.9),
    hop = hops(P, u, 0.95, 0.32, 0.5, FETCH, 0, 0.05);
  sideways(P, way * (1 - ease(hop)));
  P.lift += 0.5 * beat(t, 0, 0.1, 0.12, 0.28);
  P.f = backspin(CATCH) - way / R;
  P.r = -0.35 * exp(-t * 6) + 0.95 * beat(t, 0.02, 0.22, 0.28, 0.75) - 0.18 * beat(t, 0.6, 0.8, 0.85, 1.05);
  P.a = 0.25 * beat(t, 0, 0.15, 0.25, 0.6);
  const c = out(u, 0.77, 0.9),
    fly = beat(t, 0, 0.15, 0.35, 0.7);
  if (c > 0)
    for (const i of [0, 1]) {
      const off = way;
      P['fx' + i] += off * cos(P.w) * (1 - ease(hop));
      P['fz' + i] -= off * sin(P.w) * (1 - ease(hop));
    }
  both(P, c, 2.2 + 0.4 * fly, -2.1 + 0.6 * fly, 1.2, -0.25 - 0.5 * fly);
  {
    const b0 = out(t, 0, 0.14);
    if (b0 > 0) tuck(P, 0, c, ...between([2.6, -1.5, 1.2, -0.75, 0], BEHIND, b0));
  }
  F.mood = u < 0.5 ? 'shock' : u < 0.8 ? 'dazed' : u < 1.15 ? 'chuckle' : u < 1.4 ? 'smug' : 'wink';
  F.look = -0.5 * out(u, 0.6, 0.8);
  F.brow = out(u, 0.4, 0.6);
}
