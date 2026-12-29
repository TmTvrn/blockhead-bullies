// Two gags while nobody fights: one finger gets stuck while they drum, and the ball he broods on like a hen.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { DEG, ROOT, SX, SZ } from './hand.js';
import { BALL, POCKET } from './model.js';
import { ALL } from './numbers.js';
import { ball, bend, cue, free, plant } from './pose.js';
import { laid } from './seat.js';
import { aimed, blend, d4 } from './shapes.js';
const { PI, abs, cos, exp, floor, max, sin } = Math;

export function fidget(him, u) {
  const { P } = him;
  P.rx = 0.07;
  P.y = 0.03 * sin(u * 2.1);
  P.spin = 1.2;
  if (u < 3.7) drum(him, u);
  else brood(him, u);
}

const DRUM = [0.75, 0, 0.5, 0.25]; // which finger when
// Bored: the fingertips drum on the floor, faster and faster. Then one gets stuck, and is cracked.
function drum(him, u) {
  const { P } = him,
    { F } = P;
  const w = span(u, 0.25, 1.75, 0.2),
    q = u * (1.7 + 0.5 * u);
  for (const i of ALL) {
    const c = (((q - DRUM[i]) % 1) + 1) % 1;
    if (c < 0.3) plant(P, i, 0, 0, 0.45 * w * sin((PI * c) / 0.3), -0.45 * w * sin((PI * c) / 0.3));
    cue(P, 'drum' + i + (floor(q - DRUM[i]) % 2), w > 0.6 && c > 0.3 && c < 0.45);
  }
  F.mood = u < 1.9 ? 'sleepy' : 'idle';
  F.look = 0.7 * sin(u * 1.6);
  P.rz = 0.04 * sin(q * 2 * PI) * w;
  const out = beat(u, 1.95, 2.2, 3.3, 3.6),
    pull = ease((u - 2.3) / 0.45) * (1 - ease((u - 2.86) / 0.04)),
    cr = u - 2.86;
  free(P, 0, out, aimed(0, -28, 128, 150, 170));
  bend(P, 0, 0, 0.25 * pull, 0.75 * pull - 0.5 * snap(cr, 0.05, 0.6) * out);
  if (out > 0) {
    P.rz += -0.09 * out;
    P.ry = -0.12 * out;
    P.x = 0.2 * out;
    F.look = -0.9;
    F.up = 0.3;
    F.mood = u < 2.3 ? 'idle' : cr < 0 ? 'grit' : cr < 0.14 ? 'stun' : 'sleepy';
    P.shake = 0.6 * pull;
  }
  if (cr > 0) {
    cue(P, 'crack', true);
    const j = beat(cr, 0, 0.05, 0.08, 0.35);
    P.y += 0.3 * j;
    P.nod = 0.3 * snap(cr, 0.05, 0.5) * (1 - ease((cr - 0.2) / 0.3));
    P.rot = 0.785 * snap(cr, 0.07, 0.2);
  }
}

const SPREAD = d4([0, 116, 74, 60]);
// A place beside a finger that lies on the floor and points `way` (degrees, 0 = ahead): `d` along it, `side` before its inner side. A ball there is pushed by it.
function beside(i, way, d, side) {
  const w = way * DEG;
  return [SX[i] * ROOT[0] + d * sin(w) - SX[i] * side * cos(w), SZ[i] * ROOT[2] + d * cos(w) + SX[i] * side * sin(w)];
}

// Where the ball rolls: from the pocket to the back finger, which points at W3, then in an arc to the front one at W1.
function way(u, W1, W3) {
  const away = ease((u - 3.66) / 0.3),
    by3 = beside(3, W3, 2.7, 0.8),
    by1 = beside(1, W1, mix(2.7, 2.15, ease((u - 4.5) / 0.32)), 0.86),
    run = clamp01((u - 4.2) / 0.31);
  if (u < 4.0) return [by3[0] * away, mix(POCKET[0], by3[1], away)];
  if (u < 4.2) return by3;
  const k = 1 - run,
    mx = 5.2,
    mz = 0.6;
  return [
    k * k * by3[0] + 2 * k * run * mx + run * run * by1[0],
    k * k * by3[1] + 2 * k * run * mz + run * run * by1[1],
  ];
}

// The ball: out, up to the eyes, a look left, a look right, and under him it goes: he broods on it like a hen.
function brood(him, u) {
  const { P } = him,
    { F } = P;
  const s = u - 3.7,
    down = ease(s / 0.25),
    hold = beat(u, 4.45, 4.8, 6.15, 6.4),
    hopp = clamp01((u - 6.45) / 0.36),
    on = ease((u - 6.72) / 0.1),
    end = ease((u - 8.15) / 0.35);
  P.rot = 0.785 * (1 - end);
  P.rest = down * (1 - end);
  P.grip = 0.9 * P.rest;
  P.y = P.rest > 0.99 ? 0 : P.y;
  for (const i of ALL) {
    P['y' + i] = 0.6 * sin(PI * down);
    free(P, i, down * (1 - end), i < 2 ? aimed(i, SX[i] * 34, 98, 78, 60) : SPREAD);
    if (end > 0) P['y' + i] = 0.3 * sin(PI * end);
  }
  // It rolls out of the pocket, a back finger sweeps it round the outside, the front one lifts, lets it pass, drops behind it and rakes it in.
  const out = clamp01((u - 3.62) / 0.13),
    W3 = mix(172, 108, ease((u - 4.0) / 0.22)),
    hook = beat(u, 3.72, 3.95, 4.2, 4.4),
    W1 = mix(76, -14, ease((u - 4.5) / 0.32));
  let [bx, bz] = way(u, W1, W3);
  // The arms close, the narrowing gap squeezes it forward and up: there he holds it between both wrists, below his face, till they open.
  const up = ease((u - 4.72) / 0.16),
    open = ease((u - 6.3) / 0.13),
    pat = beat(u, 4.98, 5.04, 5.06, 5.14) + beat(u, 5.18, 5.24, 5.26, 5.34);
  bx = mix(bx, -0.03, up);
  bz = mix(bz, 4.3, up);
  ball(
    P,
    bx,
    bz,
    2.72 * (1 - out * out) + (1.0 * up + 0.2 * sin(PI * clamp01((u - 4.74) / 0.24)) + 0.16 * pat) * (1 - open * open),
    (bz + 0.8 * bx) / BALL + 0.35 * sin(u * 5) * hold,
  );
  free(P, 3, hook, aimed(3, W3, 134, 66, mix(-20, 40, ease((u - 4.0) / 0.22))));
  P.rx = 0.05 - 0.17 * hold;
  F.mood = 'manic';
  F.up = -0.8 + 0.4 * hold;
  F.brow = 0.6;
  const l = beat(u, 5.2, 5.3, 5.55, 5.65),
    r = beat(u, 5.62, 5.74, 6.0, 6.1);
  P.ry = 0.18 * (l - r);
  P.x = -1.2 * P.ry;
  P.z = -1.2 * abs(P.ry); // he turns about the front corner on the far side, the arms stay round the ball
  if (l + r > 0) for (const i of [2, 3]) free(P, i, 1, laid(him, i, SPREAD));
  if (l + r > 0.1) {
    F.mood = 'sniff';
    F.look = l - r;
    F.up = 0;
    F.brow = -0.6;
  }
  hug(him, u, W1, pat);
  if (hopp > 0) sitOn(him, u, hopp, on, end, bx, bz);
}
// Both front fingers round the ball; `pat` = a pat on it.
function hug(him, u, W1, pat) {
  const { P } = him,
    c1 = beat(u, 4.2, 4.33, 6.3, 6.5),
    high = 1 - ease((u - 4.42) / 0.09),
    c0 = beat(u, 4.5, 4.7, 6.26, 6.46),
    low0 = ease((u - 4.68) / 0.14);
  if (c1 > 0) free(P, 1, c1, laid(him, 1, blend(aimed(1, W1, 96, 84, 80), aimed(1, W1, 158, 112, 70), high)));
  if (c0 > 0)
    free(
      P,
      0,
      c0,
      laid(him, 0, blend(aimed(0, 40, 138, 100, 70), aimed(0, 14, 104 + 9 * pat, 79 + 8 * pat, 50 + 12 * pat), low0)),
    );
}

const SQUAT = ALL.map((i) => (i < 2 ? aimed(i, SX[i] * 62, 100, 40, 4) : d4([0, 100, 40, 4])));
// He wriggles on it.
function sitOn(him, u, hopp, on, end, bx, bz) {
  const { P } = him,
    { F } = P;
  P.y = 1.0 * hop(hopp);
  P.bz = mix(bz, 0, ease(hopp * 1.15));
  P.bx = mix(bx, 0, ease(hopp * 1.15));
  P.by = 0;
  P.br = (P.bz + 0.8 * P.bx) / BALL;
  const w = on * (1 - end),
    a = sin(u * 8.5) * exp(-max(0, u - 7.6) * 1.5);
  if (on > 0) {
    P.y = max(P.y, w * 0.72);
    P.rz = 0.2 * a * w;
    P.rx = 0.05 + 0.07 * cos(u * 8.5) * w;
    P.x = -0.25 * a * w;
    P.bx = -0.12 * a * w;
    P.nod = -0.25 * a * w;
    for (const i of ALL) {
      free(P, i, w, SQUAT[i]);
      bend(P, i, 0.14 * w * (1 + SX[i] * a), 0.1 * w);
    }
  }
  F.mood = u < 6.75 ? 'grit' : u < 7.3 ? 'shock' : 'smug';
  F.look = u > 7.3 ? 0.4 * sin(u * 4) : 0;
  F.up = 0;
  cue(P, 'brood', on > 0.3);
  // He wriggles until it sits right under the pocket, squats deep, and when he gets up it is gone.
  const set = ease((u - 7.75) / 0.2),
    deep = beat(u, 7.9, 8.08, 8.16, 8.4);
  if (u > 7.75) {
    ball(P, P.bx * (1 - set), POCKET[0] * set);
    P.z = 0.0;
    P.y = max(0, P.y - 0.72 * deep);
    P.sq = 0.8 * deep;
    P.nod += 0.2 * deep;
    F.mood = u < 8.1 ? 'grit' : 'smug';
    cue(P, 'pocket', u > 8.08);
    if (u > 8.1) P.ball = 0;
  }
}
