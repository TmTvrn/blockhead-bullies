// While nobody fights: he walks, rubs his tips, laughs, sleeps.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { SX } from './hand.js';
import { ALL, PACE, STAND, WALK } from './numbers.js';
import { bend, clench, cue, every, free, plant } from './pose.js';
import { FLOP, HANG, UP, aimed, touch } from './shapes.js';
const { PI, cos, exp, floor, max, min, sin } = Math;

// Four fingertips drumming over a table: one after the other, left side first, and the box glides along on top.
const BEAT = [0.5, 0, 0.78, 0.28];
export function walk(him, t, m) {
  const { P } = him;
  if (m < 0.01) return;
  const v = him.speed ?? m * WALK,
    a = min(0.78, (v * STAND) / PACE / 2),
    up = min(1, m * 1.4);
  for (const i of ALL) {
    const u = (((t * PACE + BEAT[i]) % 1) + 1) % 1;
    if (u < STAND) plant(P, i, 0, a * (1 - (2 * u) / STAND));
    else {
      const s = (u - STAND) / (1 - STAND);
      plant(P, i, 0, -a * cos(PI * s), 0.62 * up * sin(PI * s), -0.75 * up * sin(PI * s) + 0.3 * up * sin(2 * PI * s));
    }
    cue(P, 'tap' + i, up > 0.5 && u < 0.2);
  }
  const q = t * PACE * 2 * PI;
  P.y += up * (-0.12 + 0.09 * cos(2 * q + 0.4));
  P.rx += up * (0.13 + 0.03 * sin(2 * q));
  P.rz += 0.07 * up * sin(q + 0.6);
  P.ry += 0.06 * up * cos(q);
  P.x += 0.12 * up * sin(q + 0.3);
  P.nod -= 0.12 * up * sin(q + 0.2);
  P.spin = 4;
}

// Two front tips rub together: he has seen something.
export function rub(P, t, w) {
  if (w <= 0) return;
  const s = sin(t * 15);
  for (const i of [0, 1]) {
    plant(P, i, mix(0, -SX[i] * 1.8, w), w * (0.8 + 0.2 * s * SX[i]), 0.1 * w + 0.4 * sin(PI * w), 0.15 * w);
  }
  P.rx -= 0.02 * w;
  P.y += 0.85 * w;
  P.z += 0.12 * w;
}

export function notice(him, p) {
  const { P } = him,
    { t, F } = P;
  const s = p * 0.7,
    a = beat(s, 0.02, 0.12, 0.2, 0.34),
    r = ease((s - 0.28) / 0.14);
  P.y += 0.2 * a;
  P.rx -= 0.16 * a;
  P.rx += 0.1 * r;
  rub(P, t, r);
  F.mood = s < 0.3 ? 'shock' : 'manic';
  F.brow = s < 0.3 ? 0.6 : -0.3;
  P.spin = 3 + 6 * r;
}

// He laughs like people who slap their thighs: down on his belly, one finger beats the floor, his hat bobs along.
export function laugh(him, s) {
  const { P } = him,
    { F, calm } = P;
  // One blow every .36 s: flat on the floor for a picture, slowly up, a short hang, down like a whip. The box hops from it.
  const EACH = 0.36,
    FIRST = 0.42,
    LAST = FIRST + 4 * EACH,
    down = ease(s / 0.18),
    end = ease((s - 2.1) / 0.28),
    w = down * (1 - end),
    n = floor((s - FIRST) / EACH + 1e-6),
    c = s >= LAST ? 0 : (s - FIRST) / EACH - n,
    since = n < 0 ? 9 : s - FIRST - min(n, 4) * EACH,
    high = (c) => (c < 0.8 ? ease((c - 0.2) / 0.42) : 1 - ((c - 0.8) / 0.2) ** 2),
    h = high(c),
    late = c < 0.8 ? high(max(0, c - 0.12)) : h,
    bump = hop(clamp01(since / 0.17)) * w * calm,
    roll = sin(s * 5.2);
  P.rest = w;
  P.grip = 0.9 * w;
  P.y = 0.26 * bump;
  P.sq = 0.9 * exp(-since * 26) * w - 0.5 * bump;
  P.rx = w * (-0.1 - 0.1 * h + 0.1 * bump);
  P.rz = (0.06 * roll + 0.07 * h - 0.05 * bump) * w;
  P.nod = 0.16 * roll * w * calm;
  P.spin = 2 + 7 * w * h;
  for (const i of ALL) {
    free(P, i, w, i === 1 ? UP : FLOP);
    if (end > 0) P['y' + i] = 0.3 * sin(PI * end);
  }
  free(P, 0, w, touch(0, -1.5, 3.5, 2.6, 165, -1));
  P['c0'] += 0.12 * bump;
  free(P, 1, w, aimed(1, 38, mix(90, 146, h), mix(82, 162, mix(h, late, 0.6)), mix(88, 186, late)));
  if (h < 0.02) bend(P, 1, -0.07 * bump);
  for (let i = 0; i < 5; i++) cue(P, 'slap' + i, s >= FIRST + i * EACH - 1e-6);
  F.mood = s < 1.7 ? 'haha' : 'chuckle';
  F.up = 0.4;
  F.brow = 0.5;
}

export function sleep(him) {
  const { P } = him,
    { t, F } = P;
  const b = 0.5 + 0.5 * sin(t * 1.6);
  P.rest = 1;
  P.hand = 1;
  clench(P, 0.6 * b);
  P.rx = 0.1 + 0.05 * b;
  P.nod = 0.5;
  P.spin = 0.3;
  F.mood = 'sleepy';
}

export function fume(him, p) {
  const { P } = him,
    { t, F } = P;
  const s = p * 3,
    i = floor(s) % 4,
    q = s % 1;
  plant(P, i, 0, 0, 0.6 * sin(PI * min(1, q * 1.3)), -0.3);
  P.rx = 0.15;
  P.spin = 14;
  P.nod = 0.12 * sin(t * 23);
  F.mood = 'rage';
  cue(P, 'tap' + i, q > 0.75);
}

export function held(him) {
  const { P } = him,
    { t, F } = P;
  P.y = 0.6;
  P.air = 1;
  every(P, 1, HANG);
  for (const i of ALL) bend(P, i, 0.5 * sin(t * 15 + i * 1.6));
  P.rz = 0.1 * sin(t * 7);
  P.spin = 16;
  F.mood = 'shock';
}

export function hurled(him, p) {
  const { P } = him;
  held(him);
  P.turn = p * 6;
}
