// Without rotor and pin: how he loses them, what he does without them, and how he gives up.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { SX } from './hand.js';
import { ALL, NUTL } from './numbers.js';
import { bend, cue, every, fling, free, lift, plant } from './pose.js';
import { laid, lies, stepIn } from './seat.js';
import { FIST, FLOP, aimed } from './shapes.js';
import { CLINK, CRASH, FISTS, POP } from './times.js';
const { PI, abs, exp, max, min, sin } = Math;

export function gone(P, nut = 9, rotor = 9, pin = 9) {
  fling(P, 'nut', nut, ...NUTL, 13, [0, 0, 1], 2);
  if (rotor > 0) P.fl.push({ n: 'rotor', t: rotor, fly: true });
  if (pin > 0) P.fl.push({ n: 'pin', t: pin, drop: true });
  P.spin = 0;
}

export function disarmed(him, u) {
  const { P } = him,
    { F } = P;
  gone(P, u - 0.03, u - 0.06, u - POP);
  P.rot = 9 * (1 - exp(-u * 1.2));
  P.hand = 1 - ease((u - 0.52) / 0.2);
  const hit = snap(u, 0.05, 0.2) * (1 - ease((u - 0.2) / 0.3));
  cue(P, 'nutoff', true);
  cue(P, 'whirr', u > 0.4);
  P.rest = ease(u / 0.14);
  P.grip = 0.9;
  every(P, ease(u / 0.12), FIST);
  P.rz = 0.22 * hit;
  P.nod = -0.4 * hit;
  F.mood = u < 0.4 ? 'stun' : 'manic';
  if (u > 0.38 && u < 4.0) flyAway(him, u);
  else if (u >= 4.0) withoutRotor(him, u);
}

// Tips in: one step each, the front pair first.
function tipsIn(him, u, off) {
  const { P } = him;
  for (const i of ALL) {
    const o = u - 3.6 - [0, 0.05, 0.08, 0.12][i],
      k = ease(o / 0.2),
      l = i < 2 ? aimed(i, SX[i] * 36, 98, 77, 46) : aimed(i, 180 - SX[i] * 24, 132, 66, 40);
    if (o <= 0) continue;
    stepIn(him, i, lies(him, i, l, -0.1), l[3], k, 0.5);
    P['u' + i] = 0;
    free(P, i, 1 - ease(o / 0.07), laid(him, i, l, -0.1));
  }
  P.rest = 1 - off;
  P.rx *= 1 - off;
}

// Up, up and away! Arms ahead, legs behind, a bank to the left, a bank to the right. The floor does not move at all.
function flyAway(him, u) {
  const { P } = him,
    { F } = P;
  const jump = clamp01((u - 0.38) / 0.38),
    fly = ease((u - 0.44) / 0.24),
    see = ease((u - CRASH - 0.12) / 0.16),
    off = ease((u - 3.6) / 0.35),
    b = sin((u - 0.75) * 3.6),
    w = fly * (1 - see);
  for (const i of ALL)
    free(
      P,
      i,
      fly,
      aimed(i, i < 2 ? SX[i] * 36 : 180 - SX[i] * 9, 104 + 7 * SX[i] * b * w, 97 + 9 * SX[i] * b * w, i < 2 ? 98 : 84),
    );
  P.rx = -0.1 * fly;
  P.rz = 0.17 * b * w;
  P.ry = 0.16 * b * w;
  P.nod = -0.3 * b * w;
  P.y = 0.05 * abs(sin(u * 9)) * w * ease((u - 0.8) / 0.2) + 1.1 * hop(jump);
  P.sq = 1.2 * beat(u, 0.755, 0.79, 0.8, 0.95) - 0.6 * hop(jump);
  cue(P, 'belly', jump >= 1);
  F.mood = u < CRASH ? 'manic' : u < 3.1 ? 'stun' : 'shock';
  F.up = 0.7 * w;
  F.look = 0.5 * b * w;
  F.brow = -0.4;
  cue(P, 'crash', u > CRASH);
  if (u > CRASH) lookAround(him, u);
  if (off > 0) tipsIn(him, u, off);
}

// Clang. That was his. Up: a bare stick. Down: the floor.
function lookAround(him, u) {
  const { P } = him,
    { F } = P;
  const a = beat(u, 2.85, 2.97, 3.2, 3.3),
    c = beat(u, 3.24, 3.36, 3.5, 3.58),
    d = ease((u - 3.52) / 0.12);
  const cut = 1 - ease((u - CRASH) / 0.12);
  P.ry = P.ry * cut + 0.42 * a;
  F.look = a;
  F.up = -0.5 * a + c - d;
  P.rx = -0.1 - 0.1 * c + 0.2 * d;
  P.nod = P.nod * cut + 0.12 * sin(u * 24) * c;
  F.brow = 1;
  for (const i of [0, 1]) bend(P, i, -0.1 * d, -0.35 * d * (1 + sin(u * 26) * 0.3), -0.9 * d);
  // The fright pulls both back fingers in, one hop each; there the tips stay while the box turns and tips above them.
  for (const i of [2, 3]) {
    const k = ease((u - CRASH - 0.03 - 0.06 * (3 - i)) / 0.1);
    if (k > 0) {
      free(P, i, k, laid(him, i, aimed(i, 180 - SX[i] * 24, 132, 66, 40), -0.1));
      bend(P, i, 0.35 * sin(PI * k), 0.35 * sin(PI * k), 0.2 * sin(PI * k));
    }
  }
}

// Then without! A crouch, a jump, a hand's width of sky. The pin drops out and all four fingers go to sleep.
function withoutRotor(him, u) {
  const { P } = him,
    { F } = P;
  const crouch = beat(u, 4.02, 4.3, 4.5, 4.58),
    j = clamp01((u - 4.56) / 0.32),
    land = u - 4.88,
    slip = clamp01((u - POP - CLINK - 0.08) / 0.4),
    sad = ease((u - 6.75) / 0.4);
  for (const i of ALL) {
    P['u' + i] = 0;
    plant(P, i, 0, 0);
  }
  P.rest = 0;
  P.y = -1.0 * crouch + 0.05;
  P.grip = 0;
  P.shake = 0.7 * crouch;
  P.rx = 0.08;
  lift(P, 0.62 * hop(j));
  if (j > 0 && j < 1) for (const i of ALL) P['p' + i] = -0.6 * hop(j);
  if (land > 0) P.y -= 0.35 * beat(land, 0, 0.05, 0.1, 0.3);
  F.mood = u < 4.56 ? 'rage' : land < 0.1 ? 'bellow' : 'stun';
  F.brow = -1;
  cue(P, 'jump', j > 0);
  cue(P, 'thud', land > 0);
  // Clink: what was that?
  if (u > POP) {
    cue(P, 'pinoff', true);
    cue(P, 'pinhit', u > POP + CLINK);
    F.mood = 'stun';
    F.up = -1;
    F.brow = 1;
  }
  if (slip > 0) flop(him, u, slip, sad);
}

function flop(him, u, slip, sad) {
  const { P } = him,
    { F } = P;
  for (const i of ALL) {
    const k = ease((slip - 0.04 * i) / 0.8);
    P['y' + i] = 0.5 * sin(PI * k);
    free(P, i, k, FLOP);
  }
  P.rest = slip * slip;
  P.y = mix(P.y, 0, slip);
  P.rx = 0.08 * (1 - slip) - 0.04;
  F.mood = 'shock';
  F.brow = 1;
  cue(P, 'splat', slip >= 1);
  // A fist? His right folds half way, trembles, flops; the left comes late and gives up first. Then the left alone, and the right only twitches.
  let grit = 0;
  FISTS.forEach(([i, at, a, b, how], n) => {
    const s = u - at,
      up = beat(s, 0, a, b, b + 0.07) * how,
      second = n > 1 ? 1 : 0;
    if (up > 0) {
      free(P, i, up, aimed(i, SX[i] * 22, 118 - 8 * second, 140 - 22 * second, 100 - 40 * second));
      bend(P, i, 0, 0.06 * sin(u * 55 + i) * up, 0.14 * sin(u * 61 + i) * up);
    }
    grit = max(grit, up);
    P.shake += 0.35 * up;
    P.rx -= 0.04 * up;
    P.rz += 0.03 * SX[i] * up;
    cue(P, 'flop' + (2 * n + i), s > b + 0.07);
  });
  if (grit > 0.2) {
    F.mood = 'grit';
    F.brow = -0.6;
  } else if (u > 6.05) F.mood = u > 6.6 ? 'stun' : 'shock';
  if (sad > 0) {
    F.mood = 'shock';
    P.sad = sad;
    F.up = -0.9;
    F.brow = 1;
    // One deep breath, then all of it out: the box sinks onto its nose, the bare mast tips over last, a fingertip asks once more.
    const breath = beat(u, 6.74, 6.86, 6.9, 7.1),
      out = ease((u - 6.9) / 0.5);
    P.sq = -1.2 * breath + 1.2 * out;
    P.rx = 0.05 * sad - 0.09 * breath + 0.12 * out;
    P.nod = 0.12 * sad + 0.42 * ease((u - 7.02) / 0.34);
    bend(P, 0, 0, 0.1 * beat(u, 7.1, 7.16, 7.18, 7.28), 0.5 * beat(u, 7.1, 7.16, 7.18, 7.28));
  }
}

// Fear in short bouts: `at` when it starts, how long, ten shivers a second, strong first and dying away. -1..1.
function bout(u, at, long = 0.28) {
  const s = u - at;
  return s <= 0 || s >= long ? 0 : sin(s * 62) * min(1, s / 0.04) * (1 - ease((s - long * 0.45) / (long * 0.55)));
}

// Flat on his belly, both front fingers over the eyes. They part a little: the oldest peek there is. Then down, one at a time.
export function surrender(him, u) {
  const { P } = him,
    { F, calm } = P;
  const start = beat(u, 0, 0.07, 0.09, 0.17),
    cov = [ease((u - 0.13) / 0.2), ease((u - 0.07) / 0.2)],
    cover = cov[0],
    peek = beat(u, 1.45, 1.72, 2.2, 2.34),
    dn = [ease((u - 3.15) / 0.55), ease((u - 2.7) / 0.5)],
    w = min(cover, 1 - min(dn[0], dn[1])),
    quiver = (d) =>
      (bout(u - d, 0.4, 0.3) +
        0.8 * bout(u - d, 0.98, 0.26) +
        0.45 * bout(u - d, 1.92, 0.2) +
        0.5 * bout(u - d, 2.44, 0.2)) *
      calm,
    sh0 = quiver(0),
    sh1 = quiver(0.04),
    sh2 = quiver(0.07),
    last = ease((u - 3.5) / 0.45);
  gone(P);
  P.rest = 1;
  P.grip = 0;
  every(P, 1, FLOP);
  P.nod = 0.35 + 0.22 * sh1 + 0.17 * ease((u - 3.66) / 0.26);
  // Breath held between the bouts, the box sinking a little each time; at the very end it all goes out of him.
  P.sq =
    1.7 * start -
    0.5 * beat(u, 0.14, 0.24, 0.27, 0.34) +
    0.8 * beat(u, 0.3, 0.38, 0.4, 0.6) +
    0.4 * ease((u - 0.7) / 0.25) -
    1.3 * beat(u, 0.88, 0.98, 1.0, 1.1) +
    0.4 * ease((u - 1.22) / 0.2) -
    1.2 * peek +
    0.1 * ease((u - 2.64) / 0.2) -
    1.6 * beat(u, 3.3, 3.5, 3.52, 3.8) +
    0.3 * last;
  for (const i of [2, 3]) bend(P, i, 0.03 * sh2, 0.05 * sh2, 0.12 * sh2 * SX[i]);
  bend(P, 3, 0, 0, 0.45 * beat(u, 3.74, 3.79, 3.81, 3.9));
  for (const i of [0, 1]) {
    bend(P, i, 0.5 * start, -0.2 * start, -0.8 * start);
    const on = cov[i] * (1 - dn[i]),
      part = peek * (i ? 1 : 0.45),
      sh = 3.2 * (i ? sh1 : sh2);
    free(
      P,
      i,
      on,
      i
        ? aimed(1, -43 + 36 * part, 116 - 1 * part, 181 + sh, 180 + 3 * sh)
        : aimed(0, 43 - 39 * part, 121 - 8 * part, 178 + sh, 204 + 3 * sh),
    );
  }
  P.rx = 0.1 * w - 0.03 + 0.02 * sh0 + 0.08 * last;
  P.x = 0.05 * sh0;
  P.rz = -0.07 * peek + 0.036 * sh0;
  P.sad = u < 2 ? ease((u - 0.24) / 0.1) * (1 - ease((u - 1.4) / 0.1)) : ease((u - 2.3) / 0.12);
  P.tight = w * (1 - ease(peek * 3));
  F.mood = (u > 0.3 && u < 1.42) || (u > 2.32 && u < 2.72) ? 'blink' : 'shock'; // eyes shut tight behind the fingers
  F.brow = 1;
  F.look = peek > 0.4 ? 0.6 * sin((u - 1.6) * 8) : 0;
  F.up = u > 2.7 ? 0.8 * ease((u - 2.7) / 0.5) : 0;
  cue(P, 'fold', u > 0.32);
}
