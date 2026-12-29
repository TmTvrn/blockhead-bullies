// What is done to him: startled, panic, a slap, dizzy, lifted off the floor.
import { PI, beat, cos, max, min, sides, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { cue, put, toWrist, wrist } from './pose.js';
import { D } from './times.js';
const { floor, sqrt } = Math;

// The head shoots up and pulls him off his boots; down again he stands there trembling on far too long an arm.
export function gasp(him, s) {
  const { P } = him,
    { F } = P;
  const d = snap(s, 0.08, 0.2) * (1 - ease((s - 0.58) / 0.2));
  toWrist(P, 0, 6.35, -0.7, d);
  P.es = 1 - 0.75 * min(1, d);
  P.hp = 0.05 - 0.1 * d;
  P.y = 0.3 * d;
  P.rx = -0.1 * d;
  const air = hop(clamp01((s - 0.05) / 0.25)),
    sag = beat(s, 0.28, 0.35, 0.37, 0.52),
    late = beat(s, 0.32, 0.41, 0.43, 0.58),
    fear = span(s, 0.34, 0.62, 0.06) * P.calm;
  P.y += 0.75 * air - 0.4 * sag;
  P.wy -= 0.65 * late;
  P.hy = 0.1 * sin(s * 58) * fear;
  P.hr = 0.05 * sin(s * 58 - 1) * fear;
  for (const i of [0, 1]) put(P, i, 0, 0.85 * air * (i ? 1 : 0.8), 0.3 * air, sides[i] * 0.2 * air);
  cue(P, 'hop0', s > 0.3);
  F.look = 0.8 * sin((s - 0.34) * 20) * fear;
  F.mood = 'shock';
  F.brow = 0.9;
}

// Which way? The arm throws the head left, right, left, and the boots run on the spot.
export function panic(him, _, t) {
  const { P } = him,
    { F } = P;
  const s = t * 25,
    w = t * 9.5,
    g = 2 * ease(0.5 + 0.9 * sin(w)) - 1;
  P.hy = 0.42 * g * P.calm;
  wrist(P, 1.15 * g * P.calm, 5.1 + 0.2 * sin(s), 0.35);
  P.hr = -0.16 * g * P.calm + 0.05 * sin(s) * P.calm;
  P.rz = 0.09 * sin(s) * P.calm;
  for (const i of [0, 1]) {
    const q = sin(s + i * PI),
      a = P.calm * ease((q - 0.25) / 0.6);
    put(P, i, 0.3 * a, 0.36 * P.calm * sqrt(max(0, q)), -0.3 * a);
  }
  F.mood = 'shock';
  F.look = sin(w);
  F.brow = 1;
  cue(P, 'click' + floor(w / PI), true);
}

// A slap in the face, and the head goes once round on its bearing.
export function ouch(him, s, t, extra) {
  const { P } = him,
    { F } = P;
  const a = (extra.from ?? 0) >= 0 ? 1 : -1,
    r = snap(s, 0.05, 0) * (1 - ease((s - 0.2) / 0.32));
  P.tw = a * 2 * PI * (1 - (1 - clamp01(s / 0.42)) ** 2.6);
  P.wz -= 0.55 * r;
  P.wy += 0.55 * r;
  P.wx = a * 0.35 * r;
  P.hp = -0.3 * r;
  P.rx = -0.2 * r;
  P.z = -0.15 * r;
  P.y = 0.06 * r;
  F.mood = s < 0.36 ? 'stun' : 'dazed';
  F.brow = 0.6;
  if (s >= D.ouch) P.tw = 0;
}
export function held(him, s, t) {
  const { P } = him,
    { F } = P;
  P.y = 0.5;
  for (const i of [0, 1]) {
    const q = sin(t * 15 + i * PI);
    put(P, i, 0.5 * q, 0.7 + 0.2 * q, -0.6 * q);
  }
  P.wy += 0.6;
  P.hy = 0.3 * sin(t * 8);
  P.wx = 0.8 * sin(t * 8);
  F.mood = 'shock';
}
export function stun(him, u) {
  const { P } = him,
    { F } = P;
  // The arm is too long for a head this heavy: it wanders round, he staggers under it, always half a step late.
  const w = ease(u / 0.2) * (1 - ease((u - 1.72) / 0.26)),
    q = u * 6.6;
  toWrist(P, 1.3 * sin(q), 4.4 + 0.35 * cos(q * 2), 0.85 + 0.65 * cos(q), w);
  P.hr = -0.4 * sin(q - 0.4) * w;
  P.hp = (0.05 + 0.2 * cos(q - 0.4)) * w;
  P.hy = 0.25 * sin(q) * w;
  P.rz = -0.16 * sin(q - 0.9) * w;
  P.rx = 0.12 * cos(q - 0.9) * w;
  P.x = -0.35 * sin(q - 0.9) * w;
  P.y = -0.08 * w;
  P.dizzy = w;
  for (const i of [0, 1]) {
    const f = max(0, sin(q - 0.6 + (i ? 0 : PI))) * w;
    put(P, i, 0.18 * cos(q) * f, 0.4 * f, 0.3 * f * cos(q), sides[i] * 0.1 * f);
  }
  F.mood = u < 0.35 ? 'stun' : 'dazed';
  F.look = sin(q);
  F.up = cos(q);
}
// Thrown through the air: `turn` = how far he has turned over.
export function thrown(him, turn, t) {
  held(him, turn, t);
  him.P.turn = turn;
}
