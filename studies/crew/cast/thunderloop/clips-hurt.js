// Blows and frights.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01 } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { jolted } from './clips-coin.js';
import { R } from './model.js';
import { TAU } from './numbers.js';
import { both, hang, out, put, spotOf, tuck } from './pose.js';
import { TOTAL } from './times.js';
const { PI, cos, exp, sin } = Math;

// The hoop runs away with him, first this way, then that, and his boots run after it in the air.
export function panic(him, u) {
  const { P } = him,
    { F } = P;
  const on = tween(u, 0, 0.12) * out(u, TOTAL.panic - 0.15, TOTAL.panic),
    q = u * 9.2,
    c = P.calm;
  P.x = P.x * (1 - on) + 1.35 * sin(q) * on * c;
  P.f = -P.x / R;
  P.r = 0.6 * cos(q + 0.4) * on * c;
  P.a = 0.08 * sin(q * 2) * on;
  P.shake = 0.8 * on;
  for (const i of [0, 1]) {
    const a = u * 34 + i * PI;
    tuck(P, i, on, 2.4 + 0.3 * cos(a), -2.0 + 0.4 * sin(a), 1.2, 0.6 * cos(a + 0.6) - 0.2);
    put(P, i, 0.05, 0, 0.25 * sin(PI * on));
  }
  F.mood = 'shock';
  F.look = cos(q);
  F.brow = 1;
  P.slide = 0.2 * on;
}

// He is so startled that the block pops half out of the hoop, like a drawer.
export function gasp(him, u) {
  const { P } = him,
    { F } = P;
  const k = beat(u, 0, 0.1, 0.36, 0.6),
    hop = beat(u, 0, 0.12, 0.2, 0.34);
  P.lift = 0.6 * hop;
  P.slide = 0.75 * beat(u, 0, 0.07, 0.4, 0.66) * (1 + 0.12 * sin(u * 50) * exp(-u * 7));
  both(P, beat(u, 0, 0.08, 0.2, 0.36), 2.7, -1.45, 1.15, -0.8);
  for (const i of [0, 1]) put(P, i, 0);
  P.a = 0.12 * k;
  P.z = spotOf(P.a)[1];
  F.mood = 'shock';
  F.brow = 1;
  F.up = 0.2;
  P.shake = 0.5 * k;
}

// A blow drives the block back through the hoop and turns it; the hoop rolls away from under it.
export function ouch(him, u) {
  const { P } = him,
    { F } = P;
  if (him.fell) return jolted(him, u);
  const k = u / TOTAL.ouch,
    s = sin(him.asked.extra?.from ?? 0) < 0 ? -1 : 1,
    r = beat(k, 0, 0.12, 0.2, 0.75);
  P.r = s * (0.7 * r - 0.22 * beat(k, 0.5, 0.75, 0.8, 1));
  P.slide = -0.42 * beat(k, 0, 0.1, 0.18, 0.6) + 0.16 * beat(k, 0.5, 0.7, 0.75, 1);
  P.a = 0.2 * beat(k, 0, 0.14, 0.25, 0.8);
  P.z = spotOf(P.a)[1];
  P.x = s * 0.55 * beat(k, 0, 0.25, 0.35, 1);
  P.f = -P.x / R;
  both(P, beat(k, 0, 0.1, 0.55, 0.92), 2.6, -1.7, 1.15, -0.7);
  for (const i of [0, 1]) put(P, i, 0.02, 0, 0.12 * sin(PI * clamp01((k - 0.6) / 0.4)));
  F.mood = 'stun';
}

// He, who always stays upright, goes slowly head over heels inside his own hoop; his boots trail after him and flop over last.
export function dizzy(him, u) {
  const { P } = him,
    { F } = P;
  const e = out(u, TOTAL.stun - 0.4, TOTAL.stun),
    on = tween(u, 0, 0.22) * e,
    turnAt = (v) => {
      const q = clamp01((v - 0.12) / (TOTAL.stun - 0.5));
      return TAU * (q < 1 ? q + 0.055 * sin(q * TAU * 2) : 1);
    },
    turn = turnAt(u),
    c = P.calm;
  P.r = -turn;
  P.x = (0.75 * sin(turn) + 0.25 * sin(u * 4.6)) * on * c;
  P.f = -P.x / R;
  P.a = 0.15 * cos(u * 4.6) * on * c;
  P.z = spotOf(P.a)[1];
  for (const i of [0, 1]) {
    hang(P, i, on, -turn, -(turn - turnAt(u - 0.16 - 0.07 * i)) + 0.12 * sin(u * 9 + i * 2), 2.7);
    put(P, i, 0.02, 0, 0.22 * sin(PI * on));
  }
  F.mood = u < 0.5 ? 'stun' : u < TOTAL.stun - 0.3 ? 'dazed' : 'grit';
  F.look = sin(u * 5);
  F.up = cos(u * 5);
  P.dizzy = on;
}
