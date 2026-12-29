// Attack, the solo: count to four, five bars, faster and faster, and the miss. With two arms or with one; with none see clips-bare.js.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { bareCount, bareSolo } from './clips-bare.js';
import { BALL, SKIN } from './model.js';
import { GRAV, HANG, KNOCK, REST, SPLAT, TAU, side } from './numbers.js';
import { HAND, HANGS, NONE, feelIt, lame, passed, play, put, ringsOf, root, shrug, tell, to } from './pose.js';
import {
  BARS,
  COUNT,
  FIRST,
  GROUND,
  HOLES,
  HOPS,
  JUMPS,
  KNOCKS,
  LAND1,
  LANDS,
  MISS,
  ONE,
  SOLO,
  STARTS,
  STICK_HITS,
  TICKS,
  UPV,
} from './song.js';
import { CUES, FLOPS } from './times.js';
const { PI, abs, cos, exp, max, min, sin, sqrt } = Math;

// One, two, three, four. Both sticks over his head, wood on wood.
export function count(him, u) {
  const { P } = him,
    { F } = P;
  const gap = lame(him);
  if (gap === 2) return bareCount(him, u);
  if (gap >= 0) return countOne(him, u, gap);
  const n = passed(TICKS, u),
    up = ease((u - 0.04) / 0.36);
  let close = 0,
    kick = 0;
  for (const x of TICKS) {
    const a = u - x;
    if (a < 0) close = max(close, a > -0.13 ? 1 - (a / -0.13) ** 2 : 0);
    else {
      close = max(close, 1 - ease(a / 0.13));
      kick += exp(-a * 9) * cos(a * 24);
    }
  }
  const g = 1 - close;
  for (const i of [0, 1])
    to(
      P,
      i,
      [
        mix(-0.42, 0.95, g),
        1.95 + 0.12 * n + 0.25 * g + (i ? 0.1 : 0),
        0.5 + (i ? 0.17 : -0.17),
        mix(0.6, 0.95, g),
        0.05,
      ],
      up,
    );
  for (const i of [0, 1]) P['sw' + i] -= 0.35 * (1 - up);
  P.y += -0.05 * n - 0.17 * kick + 0.12 * up - 0.3 * beat(u, -0.1, 0.07, 0.1, 0.34);
  P.rx = 0.12 - 0.13 * up + 0.05 * kick - 0.015 * n;
  P.rz += 0.06 * (n % 2 ? 1 : -1) * ease((u - 0.2) * 4) * (n < 4 ? 1 : 0);
  P.vis = 0.08 + 0.2 * kick;
  const rock = exp(-(u - (TICKS[n - 1] ?? 0)) * 6);
  P.tl = 0.06 * n * (n % 2) * rock;
  P.tr = 0.06 * n * ((n + 1) % 2) * rock;
  P.shake = 0.12 * n;
  F.mood = n < 2 ? 'idle' : n < 4 ? 'grit' : 'manic';
  F.brow = -0.7;
  F.up = 0.5 * up;
  F.glow = 0.13 * n;
  tell(him, 'count', u, NONE, CUES.count);
  // After the fourth he hangs there a moment.
  const last = ease((u - TICKS[3] - 0.1) / 0.16);
  for (const i of [0, 1]) to(P, i, HANG, last);
  P.y += 0.22 * last;
  P.rx -= 0.07 * last;
}

// With one stick there is no wood on wood. "One" goes right through the place where the other should be. He looks at the hole, then he counts the rest on his own hood.
const AHEAD = [1.15, 1.35, 1.5, 0.75, 0.7];
function countOne(him, u, gap) {
  const { P } = him,
    { F } = P;
  const o = 1 - gap,
    g = side[gap],
    one = TICKS[0],
    up = ease((u - 0.02) / 0.3),
    a = u - one,
    swing = ease((u - one + 0.13) / 0.2),
    glance = ease((a - 0.09) / 0.08) * (1 - ease((a - 0.34) / 0.1)),
    over = beat(a, -0.13, 0.08, 0.22, 0.42),
    n = passed(KNOCKS, u);
  let kick = 0,
    down = 0;
  for (const x of KNOCKS) {
    const d = u - x;
    if (d > -0.08 && d < 0) down = clamp01((d + 0.08) / 0.08) ** 2;
    else if (d >= 0) {
      down = max(down, d < 0.045 ? 1 : 1 - ease((d - 0.045) / 0.1));
      kick += exp(-d * 9) * cos(d * 24);
    }
  }
  to(P, o, [1.0, 2.35, 0.5, 0.95, 0.05], up);
  to(P, o, [-0.95, 1.75, 0.6, 0.2, 0.05], swing);
  to(P, o, AHEAD, ease((a - 0.24) / 0.19));
  to(P, o, KNOCK, down);
  P['sw' + o] -= 0.35 * (1 - up);
  P.y += 0.14 * up - 0.12 * kick - 0.04 * n - 0.3 * beat(u, -0.1, 0.07, 0.1, 0.34);
  P.rx = 0.12 - 0.12 * up + 0.05 * kick;
  P.rz -= g * (0.2 * over - 0.05 * (n ? 1 : 0));
  P.ry -= -g * 0.26 * over;
  P.vis = -0.1 - 0.3 * glance + 0.12 * kick;
  P.shake = 0.1 * n;
  F.mood = a < 0.09 ? 'smug' : u < KNOCKS[0] - 0.1 ? 'shock' : n < 3 ? 'grit' : 'manic';
  if (F.mood === 'shock') F.k = 0.75;
  F.brow = F.mood === 'shock' ? 0.9 : -0.7;
  F.look = g * glance;
  F.up = 0.5 * up * (1 - ease((a - 0.4) / 0.1)) + 0.15 * glance;
  F.glow = 0.13 * n;
  tell(him, 'count', u, NONE, CUES.countOne);
  const last = ease((u - KNOCKS[2] - 0.12) / 0.18);
  to(P, o, HANG, last);
  P.y += 0.22 * last;
  P.rx -= 0.07 * last;
}

// What of him takes its time after a blow: all of him, or all but his arms.
const BODY = ['hop', 'yaw', 'heel', 'rx', 'ry', 'rz', 'y', 'vis', 'tl', 'tr', 'shake'],
  WHOLE = [...BODY, ...HANGS, ...HAND.flat()];
// The pose of another moment, on a page of its own.
function other(him, clip, u) {
  const now = him.P;
  him.P = { ...now, F: { ...now.F } };
  clip(him, u);
  const then = him.P;
  him.P = now;
  return then;
}
export function solo(him, u) {
  const { P } = him;
  if (lame(him) === 2) return bareSolo(him, u);
  if (u < FIRST + 0.12) {
    // The first beat is struck out of the hang after the fourth click: the hands fall faster and faster, he goes down after them.
    const was = other(him, count, COUNT),
      fall = clamp01(u / FIRST) ** 2.2,
      k = clamp01((u - 0.03) / (FIRST - 0.01)) ** 1.6,
      up = 1 - ease((u - 0.02) / 0.23);
    song(him, u);
    for (const n of BODY) P[n] = mix(was[n], P[n], k);
    to(P, 0, HANG, 1 - fall);
    to(P, 1, HANG, up);
  } else if (u < MISS) song(him, u);
  else {
    // The miss is a blow for the hoop, not for him: his body needs a tenth of a second to leave the swing of the roll.
    const was = u <= MISS + 0.12 ? other(him, song, MISS - 1e-4) : null;
    if (lame(him) === 0) spun(him, u);
    else offBeat(him, u);
    if (was) for (const n of WHOLE) P[n] = mix(was[n], P[n], ease((u - MISS) / 0.12));
  }
}

// How far he has come: the bar he is in, and fast = 0..1.
function song(him, u) {
  const { P } = him,
    { F } = P;
  const n = passed(STARTS, u) - 1,
    fast = clamp01(u / MISS),
    gap = lame(him);
  play(P, gap < 0 ? SOLO : ONE[gap], u, { from: 0 });
  feelIt(him, SOLO, u, { amount: 1 + 0.25 * fast });
  P.rings = ringsOf(him, GROUND, u);
  const q = n >= 0 ? (u - STARTS[n]) / (BARS[n] ?? 0.5) : 0;
  // He turns on the spot with the song, one tread against the other, further with every bar.
  P.yaw = (0.07 + 0.075 * max(0, n)) * sin((max(0, n) + q) * PI) * P.calm;
  P.rx += 0.14 + 0.07 * fast;
  P.vis -= 0.12;
  hops(P, u);
  if (n >= 4) {
    // The roll: he rattles on the floor, tread by tread.
    const w = ease((u - STARTS[5] + 0.03) / 0.1),
      r = sin((u - STARTS[5]) * 38);
    P.shake = 0.4 + 0.4 * w;
    P.rz += 0.05 * r * w;
    P.tl += 0.07 * w * max(0, r);
    P.tr += 0.07 * w * max(0, -r);
    P.y += (0.08 + 0.05 * abs(r)) * w;
  }
  F.mood = ['smug', 'chuckle', 'manic', 'haha', 'rage', 'bellow'][max(0, n)];
  F.glow = 0.75 * fast;
  F.look = 0.5 * sin(u * 5) * (1 - fast);
  F.brow = -fast;
  tell(him, 'solo', u, SOLO, CUES.none);
  if (gap >= 0) oneHanded(P, u, n, gap);
  if (gap === 0) return;
  // The last one of the roll goes wide: out and over in an arc, down on the hoop.
  const w = clamp01((u - STARTS[5] - 0.45) / (MISS - STARTS[5] - 0.45));
  if (w > 0) {
    to(P, 0, [2.0, 0.25, 0.1, -0.2, 0.1], w * w * (3 - 2 * w));
    P.y0 += 0.6 * sin(PI * w);
  }
}
function hops(P, u) {
  for (const [a, b] of JUMPS) {
    if (u < a - 0.12 || u > b + 0.6) continue;
    const f = b - a,
      x = (u - a) / f,
      k = sqrt(f / 0.6) * P.calm,
      d = u - b,
      air = x > 0 && x < 1 ? sin(PI * x) : 0;
    if (air) P.hop = (GRAV * f * f * x * (1 - x)) / 2;
    P.y -= 0.34 * k * beat(u, a - 0.12, a - 0.02, a, a + 0.07);
    P.tl += 0.2 * k * air;
    P.tr += 0.14 * k * air;
    P.rx -= 0.1 * k * air;
    if (d > 0) {
      const e = exp(-d * 9);
      P.y -= 0.42 * k * e * cos(d * 21);
      P.vis += 0.3 * k * e;
      P.rx += 0.06 * k * e;
    }
  }
}
// The beats of the arm that is gone: its shoulder plays them, nothing sounds, he looks. From the third bar the other one runs after both parts, and his whole weight with it.
function oneHanded(P, u, n, gap) {
  const { F } = P;
  const g = side[gap];
  for (const x of HOLES[gap]) {
    const w = shrug(P, u - x, g);
    if (u > x - 0.12 && u < x + 0.26) {
      F.look = g * min(1, 1.6 * w);
      F.up = 0.3;
      F.brow = 0.8;
      F.mood = n < 1 ? 'shock' : 'stun';
      F.k = 0.75;
    }
  }
  const hurry = ease((u - STARTS[2]) / 0.5),
    next = ONE[gap].find((h) => h[0] > u - 0.03);
  if (hurry > 0) {
    const x = P['x' + (1 - gap)] * -g;
    P.rz -= 0.1 * x * hurry;
    P.ry += 0.1 * x * hurry;
    if (next) F.look = max(-1, min(1, 0.9 * next[4]));
    F.up = 0.7 * hurry;
    F.brow = n < 4 ? 0.5 * hurry : -1;
    if (n === 2) F.mood = 'grit';
  }
  if (!gap) {
    const k = ease((u - STARTS[5] - 0.33) / 0.17);
    to(P, 1, SWING, k);
    P.rz -= 0.12 * k;
    P.ry += 0.3 * k;
    P.rx -= 0.14 * k;
    P.shake *= 1 - k;
  }
}

// Off the beat: the right one comes down on his own hoop, and the stick has had enough.
function offBeat(him, u) {
  const { P } = him,
    { F } = P;
  const a = u - MISS,
    clang = exp(-a * 7) * cos(a * 30),
    lands = passed(LANDS, u),
    last = lands ? u - LANDS[lands - 1] : 9,
    awake = ease((a - 0.12) / 0.2),
    sight = ease((a - 0.25) / 0.25);
  P.rings = ringsOf(him, GROUND, u);
  put(
    P,
    0,
    mix(2.0, 1.15, ease((a - 0.3) / 0.5)),
    mix(0.25, 1.45, ease((a - 0.05) / 0.5)),
    mix(0.1, 0.35, awake),
    mix(-0.2, 0.75, awake),
    0.1,
  );
  if (u > LAND1) to(P, 0, [0.95, 0.75, 0.3, 0.35, 0.1], ease((u - LAND1) / 0.7)); // the empty hand waits for it, palm up
  put(P, 1, 0.75, 1.25, 0.1, 0.75, 0.1);
  to(P, 1, [0.95, 0.9, 0.2, 0.5, 0.1], ease((u - LAND1) / 0.6));
  P.rz = 0.2 * clang - 0.05 * sight;
  P.rx = 0.09 - 0.17 * sight * (1 - ease((u - LAND1 + 0.1) / 0.15)) + 0.09 * ease((u - LAND1) / 0.2);
  P.vis = -0.9 * sight * (1 - ease((u - LAND1) / 0.2)) + 0.4 * clang;
  P.y += -0.1 * clang;
  P.yaw = 0;
  for (const [x, , k] of STICK_HITS) {
    const d = u - x;
    if (d > 0 && d < 0.7) {
      P.y -= 0.2 * k * exp(-d * 9) * cos(d * 22);
      P.rx += 0.06 * k * exp(-d * 8);
      P.vis += 0.35 * k * exp(-d * 8);
    }
  }
  // It lands, and all the air goes out of him: down on his springs, hood up, both arms flat out beside him, stars. So he stays until he has seen what lies there: this is when to hit him.
  for (const i of [0, 1]) to(P, i, REST, ease((u - LAND1) / 0.26));
  flatOut(
    P,
    ease((u - LAND1 - 0.1) / 0.24),
    u - LAND1,
    LANDS.slice(1).map((x) => u - x),
  );
  if (a >= 0.03) P.free[0] = stray(u, a - 0.03, lands - 1, last);
  F.mood = u < LAND1 ? 'shock' : 'stun';
  const hop = HOPS[lands - 1] ? clamp01(last / HOPS[lands - 1]) : 0;
  F.up = u < LAND1 ? sight : -0.3 + 1.1 * (4 * hop * (1 - hop) * 0.72 ** (lands - 1));
  F.look = 0;
  F.brow = 0.7;
  if (u > LANDS[4]) {
    F.mood = 'shock';
    F.k = 0.8;
    F.up = 0;
  }
  tell(him, 'solo', u, STICK_HITS, CUES.miss);
}
// Where his stick is, in the space of the drum: v = seconds in the air, i = which landing was the last one, last = seconds since then.
function stray(u, v, i, last) {
  const floor = SKIN + BALL;
  if (u < LAND1) {
    const k = v / (LAND1 - MISS - 0.03);
    return {
      x: mix(-1.95, -0.42, ease(k)),
      y: floor + 0.45 + UPV * v - (GRAV * v * v) / 2,
      z: mix(0.12, 0.3, k),
      th: mix(-0.2, -PI / 2 - TAU * 3, k),
    };
  }
  const d = HOPS[i],
    s = d ? min(1, last / d) : 1,
    sunk = 0.2 * 0.7 ** i * max(0, 1 - min(last, d ? d - last : 9) / 0.04),
    lean = 0.05 * i * i * 0.35 * sin(u * 9),
    down = ease((u - LANDS.at(-2)) / 0.42) ** 1.6;
  return {
    x: -0.42 + 0.05 * sin(i * 2.3),
    y: floor + (d ? (GRAV * d * d * s * (1 - s)) / 2 : 0) - sunk,
    z: 0.3,
    th: mix(-PI / 2 + lean, 0.07, down),
  };
}

// Only the left one there: his widest swing goes past the skin. The mallet pulls him round once, on one tread, comes up behind its own swing and down on his hood. Then he lies there as always.
const SWING = [2.1, 2.3, -0.7, 1.15, 0.3],
  PAST = [4.5, -0.9, 1.7, -0.25, 1.95],
  ROUND = [4.75, 0.1, 1.2, 0.12, 2.4],
  ABOVE = [1.5, 2.3, 1.1, 1.0, 0.6];
function spun(him, u) {
  const { P } = him,
    { F } = P;
  const a = u - MISS,
    T = LAND1 - MISS,
    k = clamp01((a - 0.03) / (T - 0.17)),
    turn = 1 - (1 - k) ** 1.7,
    go = beat(a, 0.02, 0.2, T - 0.34, T - 0.12),
    d = a - T,
    e = d > 0 ? exp(-d * 8) : 0;
  P.rings = ringsOf(him, GROUND, u);
  put(P, 1, ...SWING);
  to(P, 1, PAST, clamp01(a / 0.11) ** 1.6);
  to(P, 1, ROUND, ease((a - 0.12) / 0.18));
  to(P, 1, ABOVE, ease((a - T + 0.34) / 0.2));
  to(P, 1, KNOCK, clamp01((d + 0.1) / 0.1) ** 2);
  to(P, 1, REST, ease((d - 0.07) / 0.26));
  P.yaw = P.calm < 1 ? -0.3 * go : -TAU * turn;
  P.heel = -0.24 * go;
  P.rz = -0.17 * go;
  P.ry = 0.3 * (1 - ease(a / 0.15));
  P.rx = 0.1 + 0.08 * beat(a, 0, 0.1, 0.12, 0.3) - 0.1 * beat(a, T - 0.34, T - 0.14, T - 0.08, T);
  P.y += 0.12 * go;
  P.vis = -0.35 * go - 0.1;
  if (d > 0) {
    P.y -= 0.3 * e * cos(d * 22);
    P.rx += 0.16 * e;
    P.vis += 0.9 * e;
    P.rz -= 0.1 * e;
  }
  flatOut(
    P,
    ease((d - 0.12) / 0.24),
    d,
    FLOPS.map((x) => d - x),
  );
  F.mood = a < 0.05 ? 'bellow' : d < 0 ? 'shock' : d < 0.7 ? 'stun' : 'dazed';
  F.up = d < -0.3 ? 0 : d < 0 ? 1 : -0.3;
  F.look = d < 0 ? 0.8 * go : 0.7 * sin(d * 3.1) * ease((d - 0.7) / 0.3);
  F.brow = 0.8;
  tell(him, 'solo', u, NONE, CUES.spun);
}

// Flat out: down on his springs, hood up, both arms on the floor. k = how much, a = seconds since, knocks = seconds since each bump. The clip after it begins like this too.
export function flatOut(P, k, a, knocks = NONE) {
  if (!(k > 0)) return;
  let bump = 0;
  knocks.forEach((d, i) => {
    if (d > 0 && d < 0.4) bump += 0.8 ** i * exp(-d * 11) * sin(min(PI, d * 24));
  });
  for (const i of [0, 1]) root(P, i, [SPLAT[0], SPLAT[1] + 0.35 * bump, SPLAT[2], SPLAT[3] + 0.06 * bump, SPLAT[4]], k);
  P.y = mix(P.y, -0.62 + 0.05 * sin(a * 5), k);
  P.rx = mix(P.rx, 0.3 + 0.03 * sin(a * 5 - 0.6) + 0.05 * bump, k);
  P.rz = mix(P.rz, -0.2 + 0.05 * sin(a * 3.1) * P.calm, k);
  P.tip = 0.13 * k;
  P.tl = mix(P.tl, 0.2, k);
  P.tr = mix(P.tr, 0.12, k);
  P.vis = mix(P.vis, -0.95 + 0.25 * bump, k);
  P.dizzy = max(P.dizzy, k);
}
