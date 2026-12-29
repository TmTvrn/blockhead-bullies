// Both attacks without a stick left: the solo and the big BOOM played by shoulders only.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { DIP, GRAV, side } from './numbers.js';
import { NONE, shrug, tell } from './pose.js';
import { TICKS } from './song.js';
import { BLOW, BUMPS, CUES, DROOP, LEAP } from './times.js';
const { cos, exp, max, sin } = Math;

// He tries it with his shoulders, tick, tick. His skin stays as flat as it was. He hops once, that is all the noise there is; looks left, looks right; and lets it be.
export function bareCount(him, u) {
  const { P } = him,
    { F } = P,
    up = ease((u - 0.02) / 0.3);
  P.y += 0.16 * up;
  P.rx = 0.12 - 0.1 * up;
  TICKS.slice(0, 2).forEach((x, n) => shrug(P, u - x, side[n]));
  const seek = beat(u, 1.0, 1.15, 1.32, 1.42),
    seek2 = beat(u, 1.34, 1.48, 1.6, 1.74);
  P.rx -= 0.1 * (seek + seek2);
  P.vis -= 0.5 * (seek + seek2);
  P.ry += 0.14 * (seek2 - seek);
  F.look = 0.8 * (seek2 - seek);
  F.up = 0.8 * (seek + seek2);
  F.brow = u > 0.95 ? 0.9 : -0.6;
  F.mood = u < 0.95 ? 'grit' : 'shock';
  F.k = 0.75;
  tell(him, 'count', u, NONE, CUES.countBare);
}

export function bareSolo(him, u) {
  const { P } = him,
    { F } = P;
  for (const [x, i, k] of BUMPS) shrug(P, u - x, side[i], k);
  const [a, b] = LEAP,
    f = b - a, // so long he is up
    x = clamp01((u - a) / f),
    d = u - b;
  P.hop = (GRAV * f * f * x * (1 - x)) / 2;
  P.y -= 0.34 * beat(u, a - 0.14, a - 0.02, a, a + 0.07);
  if (d > 0) {
    const e = exp(-d * 8);
    P.y -= 0.4 * e * cos(d * 21);
    P.vis += 0.3 * e;
    P.rx += 0.05 * e;
  }
  if (d > 0 && d < 0.8) P.rings = [[d / 0.8, 0.44]];
  const l = beat(u, 1.85, 2.02, 2.32, 2.5),
    r = beat(u, 2.5, 2.67, 2.97, 3.12),
    low = ease((u - DROOP) / 0.6),
    sigh = beat(u, 4.95, 5.25, 5.3, 5.75) + 0.8 * beat(u, 6.2, 6.45, 6.5, 6.95),
    sniff = beat(u, 5.85, 5.93, 5.95, 6.08);
  P.ry += 0.2 * (r - l);
  P.rz += 0.09 * (r - l);
  P.vis += -0.5 * (l + r) + 0.75 * low - 0.3 * sigh;
  P.y += -0.42 * low + 0.17 * sigh + 0.06 * sniff + 0.02 * sin(u * 4) * low;
  P.rx += 0.16 * low - 0.05 * sigh - 0.03 * sniff;
  P.tl = 0.05 * low;
  P.visz = 0.05 * low * sin(u * 2.3);
  F.mood = u < a ? 'grit' : u < 1.8 ? 'manic' : u < 3.2 ? 'shock' : u < DROOP ? 'stun' : 'dazed';
  if (F.mood === 'shock') F.k = 0.7;
  F.look = r - l;
  F.up = -0.2 * (l + r) - 0.6 * low;
  F.brow = u < 1.8 ? -0.7 : 0.9;
  tell(him, 'bare', u, NONE, CUES.soloBare);
}

// Up again; nobody saw that.
export function bareCough(him, u) {
  const { P } = him,
    { F } = P,
    up = ease((u - 0.35) / 0.5),
    aside = beat(u, 0.95, 1.12, 1.6, 1.8);
  P.vis += 0.75 * (1 - up) - 0.3 * aside;
  P.y += -0.42 * (1 - up) + 0.1 * aside;
  P.rx += 0.16 * (1 - up) - 0.14 * aside;
  P.tl = 0.05 * (1 - up);
  P.ry = 0.28 * aside;
  P.rz += 0.1 * aside;
  F.mood = u < 0.3 ? 'dazed' : u < 0.42 ? 'blink' : u < 0.95 ? 'stun' : u < 1.7 ? 'sniff' : 'idle';
  F.look = aside;
  F.up = 0.9 * aside - 0.6 * (1 - up);
  F.brow = 0.6 * (1 - up);
  tell(him, 'cough', u, NONE, CUES.none);
}

// Without a mallet the great leap onto his toes ends in: plop. Left? Right? No.
export function bareSlam(him, u) {
  const { P } = him,
    { F } = P,
    a = u - BLOW,
    fall = clamp01(u / BLOW) ** 2,
    l = beat(a, 0.4, 0.55, 0.72, 0.85),
    r = beat(a, 0.82, 0.96, 1.1, 1.22);
  P.y = a < 0 ? mix(DIP.y, -0.5, fall) : -0.5 * exp(-a * 6) * cos(a * 17);
  P.rx = a < 0 ? mix(DIP.rx, 0.26, fall) : 0.1 + 0.16 * exp(-a * 5);
  P.tl = DIP.tl * (1 - fall);
  P.tr = DIP.tr * (1 - fall);
  P.vis = 0.5 * exp(-max(0, a) * 6) - 0.5 * (l + r);
  P.ry = 0.2 * (r - l);
  if (a > 0 && a < 0.8) P.rings = [[a / 0.8, 0.44]];
  F.mood = a < 0.3 ? 'grit' : 'shock';
  if (a > 0.3) F.k = 0.7;
  F.look = r - l;
  F.brow = a < 0.3 ? -0.9 : 0.9;
  F.glow = max(0, 1 - a * 5) * fall;
  tell(him, 'slam', u, NONE, CUES.slamBare);
}

export function bareRain(him, u) {
  const { P } = him,
    { F } = P,
    low = ease(u / 0.35) * (1 - ease((u - 1.15) / 0.45)),
    sigh = beat(u, 0.42, 0.66, 0.7, 1.0);
  P.y += -0.3 * low + 0.2 * sigh;
  P.rx += 0.14 * low - 0.05 * sigh;
  P.vis = 0.7 * low - 0.3 * sigh;
  F.mood = u < 1.15 ? 'dazed' : u < 1.25 ? 'blink' : 'idle';
  F.up = -0.6 * low;
  F.brow = 0.8 * low;
  tell(him, 'rain', u, NONE, CUES.rainBare);
}
