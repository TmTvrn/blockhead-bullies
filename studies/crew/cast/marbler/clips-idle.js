// Nobody fights: he counts his marbles, rolls about, sleeps, laughs.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { GAPAT, PAUSE, ROUND, queue, turnsAt } from './balls.js';
import { N } from './model.js';
import { PACE, TAU, mod } from './numbers.js';
import { cue, hand, hang, lift } from './pose.js';
const { PI, abs, cos, floor, max, min, sin } = Math;

const COUNTED = N / PACE; // so long one round of counting takes
// Where the ball is that runs over his brow: 1 right, -1 left.
function onBrow({ turns }) {
  const u = mod(turns + 0.5, 1);
  return mix(1, -1, ease(clamp01(u / 0.82))) * (u > 0.82 ? 1 - 2 * ease((u - 0.82) / 0.18) : 1);
}
// Turning the crank and counting. His eyes run with a ball over his brow, he nods it off; now and then he looks at you, to see whether you count, too.
export function count(him, m, idle) {
  const { P, lap } = him,
    { t, F } = P,
    w = 1 - min(1, m * 2),
    x = mod(t + lap, ROUND),
    s = x - COUNTED, // since one round is over
    a = P.turns * TAU;
  P.balls =
    s >= 0
      ? queue(him, P.turns, s)
      : queue(him, floor((t + lap) / ROUND) * N + GAPAT - him.gi, t + lap < 0 ? 9 : x + PAUSE);
  P.y = 0.045 * cos(a) * w;
  P.rz = (0.03 * sin(a) + 0.025 * sin(t * 1.1)) * w;
  P.ry = 0.03 * cos(a) * w;
  P.x = 0.05 * sin(1.1 * t) * w;
  P.aim = 0.02 * sin(a + 1) * w;
  if (!idle || !(w > 0)) return;
  if (s >= 0) {
    oneMissing(P, s, w);
    return;
  }
  const u = mod(P.turns + 0.5, 1),
    here = onBrow(P),
    nod = beat(u, 0.3, 0.42, 0.5, 0.72);
  F.look = here;
  F.up = 0.9;
  P.rx += (0.13 * nod - 0.05) * w;
  P.y -= 0.1 * nod * w;
  P.ry += 0.09 * here * w;
}
// One place is empty. Finger on it, left, right, scratching his head just beside the gold one; well, once more from the start.
function oneMissing(P, s, w) {
  const { F } = P,
    pt = beat(s, 0.02, 0.24, 0.72, 0.9),
    scan = span(s, 0.8, 1.45, 0.12),
    scr = beat(s, 1.35, 1.62, 2.15, 2.4),
    z = sin((s - 0.8) * 9.6);
  F.mood = s < 0.12 ? 'idle' : s < 0.75 ? 'shock' : s < 1.45 ? 'idle' : s < 2.2 ? 'dazed' : 'grit';
  F.brow = 1;
  F.up = s < 0.8 ? 0.9 : s < 1.45 ? 0.2 : 0.7;
  F.look = s < 0.8 ? 0.2 : s < 1.45 ? z : 0;
  P.y += w * (0.12 * beat(s, 0.05, 0.12, 0.2, 0.4) - 0.08 * scr);
  P.rx += w * (-0.1 * pt + 0.05 * scr);
  P.ry += w * 0.22 * z * scan;
  P.rz += w * (0.13 * scr - 0.05 * pt);
  hand(P, 'b', pt * w, [-1.35, 5.75 + 0.07 * sin(s * 26) * pt, 2.0], [0.88, 0.42, -0.25], [-0.35, 0.8, 0.5], 1.45, {
    point: 1,
    thumb: 1,
  });
  hand(
    P,
    'b',
    scr * w,
    [-1.45, 6.45 + 0.08 * sin(s * 30), 0.0],
    [0.93, 0.05 + 0.15 * sin(s * 30), 0.0],
    [-0.1, 1, 0.1],
    0.7,
    { spread: 0.1 },
  );
  cue(P, 'gap', s < 0.5);
}
// A stubborn little tractor: left tread, right tread; the body turns with each push, the hip on that side gives, the heavy tube swings late, his eyes run round with the balls.
export function march({ P }, m) {
  const { t, F } = P,
    v = min(1, m * 1.4),
    q = t * 1.15 * TAU,
    c = cos(q),
    n = sin(q),
    push = 1 - abs(c) ** 3;
  P.z0 += 0.3 * n * v;
  P.z1 -= 0.3 * n * v;
  P.w0 += 0.09 * n * v;
  P.w1 += 0.09 * n * v;
  P.ry += 0.27 * n * v;
  P.rz += 0.13 * c * v;
  P.x += -0.16 * c * v;
  P.y += (0.1 * push - 0.12) * v;
  P.rx += (0.15 + 0.07 * sin(2 * q + 0.6)) * v;
  P.p0 -= 0.13 * max(0, c) * v;
  P.p1 -= 0.13 * max(0, -c) * v;
  P.aim += (0.04 + 0.08 * sin(2 * q - 0.9)) * v;
  P.tip += (0.1 - 0.17 * sin(q - 1.1)) * v;
  P.bump = 0.05 * v;
  P.lid = 0.16 * v * max(0, sin(2 * q));
  F.look = onBrow(P);
  F.up = 0.75;
  F.mood = 'grit';
  cue(P, 'chug' + floor(mod(2 * q, 2 * TAU) / TAU), true);
}
export function notice({ P }, s) {
  const { F } = P,
    d = beat(s, 0.06, 0.16, 0.36, 0.56),
    c = max(beat(s, 0.12, 0.17, 0.2, 0.26), beat(s, 0.3, 0.35, 0.38, 0.46));
  P.rx += 0.16 * d;
  P.y += 0.12 * d;
  P.lid = 0.6 * c;
  F.mood = s < 0.12 ? 'shock' : 'smug';
  F.brow = -0.6;
  F.look = 0;
  F.up = 0;
  cue(P, 'clack0', s > 0.24);
  cue(P, 'clack1', s > 0.43);
}
export function sleep(him) {
  const { P } = him,
    { t, F } = P,
    b = 0.5 + 0.5 * sin(t * 1.6);
  P.turns = turnsAt(him, 0);
  P.balls = queue(him, P.turns, 9);
  P.y = -0.4 - 0.08 * b;
  P.rx = 0.16 + 0.05 * b;
  P.aim = 0.12 + 0.05 * b;
  P.lid = 0.15 * b;
  hang(P);
  F.mood = 'sleepy';
}
export function fume(him, s) {
  const { P } = him,
    { t, F } = P,
    i = floor(s),
    q = s - i;
  P.turns += 2 * s;
  if (s < 3) lift(P, i % 2, 0.5 * sin(PI * min(1, q * 1.3)), -0.25 * sin(PI * q));
  P.y = 0.08 * sin(PI * q);
  P.lid = 0.4 * abs(sin(t * 21));
  P.rattle = 0.7;
  P.bump = 0.2;
  F.mood = 'rage';
  cue(P, 'stamp' + i, q > 0.75);
}
export function held(him, u) {
  const { P, asked } = him,
    { t, F } = P;
  P.y = 0.5;
  P.turns = turnsAt(him, 0);
  P.balls = queue(him, P.turns, 9);
  for (const i of [0, 1]) {
    const q = sin(t * 15 + i * PI);
    lift(P, i, 0.75 + 0.2 * q, -0.4 * q, 0.35 * q);
  }
  P.rz = 0.1 * sin(t * 7);
  P.aim = 0.2 * sin(t * 9);
  hand(P, 'b', 1, [-3.2, 5 + 0.3 * sin(t * 19), 0.6], [-0.4, 1, 0], [0, 0, -1], 0.1, { spread: 0.4 });
  if (asked.phase === 'thrown') P.turn = u;
  F.mood = 'shock';
}
// His lid laughs with him, every marble hops, and his hand slaps the tread.
export function laugh(him, s, T0) {
  const { P } = him,
    { F, calm } = P,
    on = 1 - ease((s - 1.95) / 0.3),
    q = s * 4.6 * PI,
    c = abs(sin(q)),
    i = floor(s * 4.6),
    slap = ease(s / 0.14) * (1 - ease((s - 2.1) / 0.2)),
    big = beat(s, 0.05, 0.3, 1.5, 2.1);
  P.turns = T0 + 0.1 * c * on;
  P.balls = queue(him, T0, 0);
  P.y = (0.26 * c - 0.1) * on * calm;
  P.rx = (-0.3 + 0.14 * c) * big;
  P.rz = 0.09 * sin(q) * on * calm;
  P.lid = 0.85 * c * on;
  P.aim = -0.1 * c * on;
  P.bump = 0.75 * on * calm;
  P.rattle = on;
  for (const j of [0, 1]) lift(P, j, 0, -0.17 * c * on * (j === i % 2 ? 1 : 0.15));
  hand(
    P,
    'a',
    slap,
    [-1.95, 2.05 + 0.75 * (1 - c) ** 1.5, 0.75],
    [0.15, -0.35 + 0.5 * (1 - c), 0.9],
    [0, 1, 0.3],
    0.05,
    { spread: 0.1 },
  );
  F.mood = s < 1.9 ? 'haha' : 'chuckle';
  F.up = 0.3;
  F.brow = 0.5;
  cue(P, 'slap' + i, on > 0.5);
}
