// What others do to him: a blow, a fright, a throw.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop } from '../../../../game/src/core/math.js';
import { HALF, cue, jump, look, put } from './pose.js';
import { snap } from './tools.js';
const { PI, cos, max, sin } = Math;

// His head goes round over two boots that have crossed by themselves; the trays circle after it.
export function dizzy({ P }, u) {
  const { F, calm } = P,
    w = ease(u / 0.25) * (1 - ease((u - 1.65) / 0.33)),
    q = u * 6.6,
    k = ease((u - 0.1) / 0.24),
    b = ease((u - 1.55) / 0.24),
    c = k * (1 - b);
  P.x = 0.75 * w * sin(q) * calm;
  P.z = 0.45 * w * cos(q) * calm;
  P.rz = -0.24 * w * sin(q + 0.5) * calm;
  P.rx = 0.16 * w * cos(q + 0.5) * calm - 0.25 * beat(u, 0, 0.06, 0.1, 0.3);
  P.d = 0.9 * w * sin(q - 0.9);
  P.a0 = 0.3 * w * sin(q - 1);
  P.a1 = -0.3 * w * sin(q - 1);
  P.f0 = P.f1 = 0.32 * w * cos(q - 1);
  put(P, 0, 0.95 * c, 0.4 * (sin(PI * clamp01((u - 0.1) / 0.24)) + sin(PI * clamp01((u - 1.55) / 0.24))), 0.75 * c);
  put(P, 1, -0.95 * c, 0, -0.6 * c);
  if (k > 0 && k < 1) P.y1 = 0.12 * sin(PI * k);
  if (b > 0 && b < 1) P.y1 = 0.12 * sin(PI * b);
  P.dizzy = w;
  F.mood = u < 0.45 ? 'stun' : 'dazed';
  look(P, sin(q) * w, cos(q) * w);
  F.brow = 0.5;
  cue(P, 'plant0', k >= 1);
}
// Up on his toes; for a moment nothing weighs anything.
export function gasp({ P }, u) {
  const up = snap(u, 0.1, 0.1) * (1 - ease((u - 0.5) / 0.1)),
    down = max(0, u - 0.6);
  jump(P, 0.55 * hop(clamp01(u / 0.36)));
  P.y = 0.3 * up - 0.35 * beat(down, 0, 0.05, 0.07, 0.2);
  P.up0 = 1.15 * hop(clamp01((u - 0.04) / 0.54));
  P.up1 = 1.35 * hop(clamp01((u - 0.02) / 0.6));
  P.a0 = P.a1 = 0.12 * up;
  P.p0 = P.p1 = 0.3 * up;
  P.g0 = P.g1 = 0.5 * hop(clamp01((u - 0.1) / 0.55));
  P.rx = -0.12 * up;
  P.F.mood = 'shock';
  P.F.brow = 1;
  cue(P, 'land', u > 0.36);
  cue(P, 'jerk', u > 0.6);
}
export function panic({ P }) {
  const { F, t, calm } = P,
    q = t * 21;
  for (const i of [0, 1]) {
    const o = sin(q + i * PI),
      a = calm * ease((o - 0.2) / 0.6);
    put(P, i, sides[i] * 0.3 * a, 0.42 * calm * max(0, o), 0.5 * a, -0.2 * a);
  }
  P.rz = 0.13 * sin(q) * calm;
  P.x = 0.3 * sin(t * 5.2);
  P.ry = 0.26 * sin(t * 5.2);
  P.d = 1.1 * sin(t * 13) * calm;
  P.a0 = 0.3 + 0.2 * sin(t * 13);
  P.a1 = 0.3 - 0.2 * sin(t * 13);
  P.y = -0.1;
  F.mood = 'shock';
  F.look = sin(t * 13);
  F.brow = 1;
  cue(P, sin(q) > 0 ? 'stepa' : 'stepb');
}
export function ouch({ P, asked }, u) {
  const back = snap(u, 0.05, 0) * (1 - ease((u - 0.14) / 0.34)),
    side = sin(asked.extra?.from ?? 0.5) >= 0 ? 1 : -1;
  P.rx = -0.3 * back;
  P.rz = 0.2 * back * side;
  P.z = -0.35 * back;
  P.x = -0.25 * back * side;
  P.y = -0.12 * back;
  P.f0 = 0.5 * back;
  P.f1 = 0.4 * back;
  P.d = 0.6 * back * side * sin(u * 20);
  P[HALF[side > 0 ? 1 : 0].p] = -0.22 * back;
  P.F.mood = u < 0.3 ? 'stun' : 'dazed';
  P.F.brow = 0.6;
}
export function held({ P }) {
  const { t } = P;
  jump(P, 1.2);
  for (const i of [0, 1]) {
    P[HALF[i].z] = 0.8 * sin(t * 13 + i * PI);
    P[HALF[i].x] = sides[i] * 0.3;
  }
  P.d = 0.8 * sin(t * 9);
  P.a0 = P.a1 = 0.5;
  P.rz = 0.12 * sin(t * 7);
  P.F.mood = 'shock';
}
export function thrown(him, u) {
  held(him);
  him.P.turn = u * 6;
}
