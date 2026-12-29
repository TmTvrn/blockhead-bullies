// Two gags while nobody fights: he polishes his pads, and he gets giddy from his own hoop.
import { beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { R } from './model.js';
import { RAD, TAU } from './numbers.js';
import { moodAt, out, put, tuck } from './pose.js';
const { PI, cos, max, sin } = Math;

// One gag, a pause, the other one.
export function fidget(him, t) {
  const { P } = him,
    { F } = P;
  const h = t < 0 ? -1 : now(t, 9, 4.2, 0.25),
    j = t < 0 ? -1 : now(t, 9, 4.2, 4.7);
  if (h < 0 && j < 0) return;
  const u = (h >= 0 ? h : j) * 4.2,
    wide = tween(u, 0, 0.2) * out(u, 3.95, 4.2);
  P.x *= 1 - wide;
  P.f *= 1 - wide;
  P.a *= 1 - wide;
  F.look *= 1 - wide;
  if (h >= 0) admire(him, u);
  else kickIt(him, u);
}

// He turns his hoop on by one pad at a time and admires each. One is dirty! He rubs it clean with his sole.
function admire(him, u) {
  const { P } = him,
    { F } = P;
  const T1 = [0.35, 0.8, 1.25],
    click = (a) => tween(u, a, a + 0.13),
    foot = tween(u, 1.95, 2.2) * out(u, 3.05, 3.3),
    rub = span(u, 2.25, 3.0, 0.1),
    whirl = tween(u, 3.3, 3.85),
    nod = T1.reduce((s, a) => s + beat(u, a + 0.05, a + 0.17, a + 0.24, a + 0.42), 0),
    stare = beat(u, 1.38, 1.5, 1.8, 2.05);
  const up = tween(u, 0.12, 0.3) * out(u, 1.9, 2.1) + tween(u, 3.22, 3.34) * out(u, 3.85, 4.0);
  P.lift = 0.16 * up + 0.05 * nod;
  P.f +=
    (-4 * tween(u, 0.12, 0.3) - 36 * (click(T1[0]) + click(T1[1]) + click(T1[2])) - 248 * whirl) * RAD -
    0.03 * rub * sin(u * 30);
  const leant = max(nod, stare, 0.75 * foot);
  P.r = -0.2 * leant + 0.12 * beat(u, 3.1, 3.3, 3.6, 3.95);
  P.slide = 0.34 * leant;
  P.a = -0.05 * leant;
  P.x += 0.12 * nod - 0.3 * foot + 0.15 * stare;
  P.shake = 0.6 * beat(u, 1.4, 1.44, 1.48, 1.62);
  for (const i of [0, 1]) put(P, i, 0);
  if (foot > 0)
    tuck(
      P,
      1,
      foot,
      2.6 + 0.1 * rub * sin(u * 15),
      -1.3 + 0.32 * rub * sin(u * 30),
      0.72 - P.slide + 0.5 * sin(PI * foot),
      -PI / 2 + 0.25 * (1 - foot),
      -PI / 2,
    );
  P.mud = u < 3.0 ? tween(u, 0, 0.2) - 0.95 * tween(u, 2.3, 2.95) : -1;
  F.mood = u < 0.3 ? 'idle' : u < 1.42 ? 'smug' : u < 1.85 ? 'shock' : u < 3.08 ? 'grit' : u < 3.75 ? 'haha' : 'smug';
  const on = tween(u, 0.15, 0.3) * out(u, 3.75, 4.0);
  F.look = on;
  F.up = -0.55 * on;
  F.brow = u > 1.42 && u < 2 ? 1 : 0;
}

const KICK_MOODS = [
  [0.45, 'manic'],
  [1.2, 'haha'],
  [1.75, 'smug'],
  [2.55, 'dazed'],
  [3.35, 'shock'],
  [3.65, 'dazed'],
];
// Then he gives the hoop a kick to see it whirl, and his head goes round with it until he tips over.
function kickIt(him, u) {
  const { P } = him,
    { F } = P;
  const K = 0.5,
    wd = beat(u, 0.08, 0.36, 0.4, K),
    hit = beat(u, K - 0.06, K, K + 0.05, K + 0.3),
    q = clamp01((u - K) / 2.3),
    turn = -5 * TAU * (1 - (1 - q) ** 1.7),
    where = PI / 2 + turn * 0.62,
    drunk = tween(u, 1.0, 2.5),
    tip = tween(u, 2.5, 2.82) * out(u, 3.3, 3.62),
    hold = span(u, 2.85, 3.3, 0.06);
  P.lift = 0.16 * tween(u, 0.05, 0.25) * out(u, 2.5, 2.65);
  P.f += turn - (1.55 * tip) / R;
  P.x += 1.55 * tip + 0.2 * drunk * cos(where) * out(u, 2.4, 2.55) - 0.2 * wd;
  const r1 = 0.6 * drunk * sin(where + 0.6) * out(u, 2.45, 2.6);
  P.r = r1 - 1.02 * tip + 0.04 * hold * sin(u * 40) + 0.14 * beat(u, 3.5, 3.65, 3.68, 3.9) + 0.16 * wd;
  P.a = 0.12 * drunk * cos(where) * out(u, 2.4, 2.6);
  P.slide = 0.3 * drunk * out(u, 2.5, 2.9);
  put(P, 0, 0);
  // His left boot steps out to catch him.
  {
    const k = clamp01((u - 2.6) / 0.22),
      b = clamp01((u - 3.62) / 0.2);
    put(
      P,
      1,
      0.55 * (ease(k) - ease(b)),
      0.1 * (ease(k) - ease(b)),
      0.5 * sin(PI * k) + 0.25 * sin(PI * b),
      -0.5 * sin(PI * k),
    );
  }
  tuck(P, 0, tween(u, 2.5, 2.68) * out(u, 3.35, 3.6), 2.5, -1.7, 1.2, -0.7);
  if (u < 1)
    tuck(P, 1, max(wd, hit), 2.35 + 0.1 * wd, mix(-1.9, -0.75, wd) - 0.25 * hit, 1.2, -0.3 - 0.75 * wd + 0.75 * hit);
  const go = tween(u, 0.45, 0.6) * out(u, 2.5, 2.7);
  F.look = cos(where) * go;
  F.up = sin(where) * go;
  F.mood = moodAt(u, KICK_MOODS, 'smug');
  P.dizzy = 0.6 * drunk * out(u, 3.3, 3.6);
  F.brow = hold;
}
