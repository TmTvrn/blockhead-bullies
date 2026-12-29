// Blows and frights.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { SX, SZ } from './hand.js';
import { ALL } from './numbers.js';
import { bend, cue, every, free, plant } from './pose.js';
import { HANG, UP } from './shapes.js';
const { PI, cos, floor, max, sin } = Math;

export function gasp(him, s) {
  const { P } = him,
    { F } = P;
  const d = snap(s, 0.08, 0.2) * (1 - ease((s - 0.6) / 0.2));
  P.y = 0.55 * d;
  for (const i of ALL) plant(P, i, SX[i] * 0.1 * d, 0, 0, -0.5 * d);
  P.rx = -0.1 * d;
  P.spin = 2 + 26 * beat(s, 0, 0.06, 0.2, 0.5);
  P.key = -0.6 * d;
  F.mood = 'shock';
  F.brow = 0.8;
  cue(P, 'gasp', s > 0.05);
}

export function ouch(him, s) {
  const { P } = him,
    { F } = P;
  const r = snap(s, 0.05, 0) * (1 - ease((s - 0.14) / 0.34)),
    a = him.asked.extra?.from ?? 0,
    side = sin(a) >= 0 ? 1 : -1;
  P.rx = -0.32 * r;
  P.z = -0.5 * r;
  P.y = -0.25 * r;
  P.rz = 0.2 * r * side;
  P.nod = -0.42 * snap(s, 0.08, 0.5) * (1 - ease((s - 0.2) / 0.3)) * side;
  const f = side > 0 ? 1 : 0;
  free(P, f, r, UP);
  bend(P, f, 0.2 * sin(s * 50) * r);
  P.spin = 9 * r;
  F.mood = s < 0.3 ? 'stun' : 'dazed';
}

// Half a pilot: the rotor stutters, he turns the wrong way round under it and paddles with all fingers.
export function panic(him) {
  const { P } = him,
    { t, F, calm } = P;
  const w = calm,
    a = t * 7;
  P.air = 1;
  P.y = 1.7 + 0.35 * sin(t * 9) * w;
  P.x = 0.6 * sin(t * 3.5) * w;
  P.z = 0.35 * sin(t * 4.6) * w;
  P.rz = 0.24 * sin(a) * w;
  P.rx = 0.16 * cos(a) * w;
  P.ry = 0.5 * sin(t * 5) * w;
  P.nod = -0.42 * sin(a + 0.9) * w;
  P.spin = 16 + 14 * sin(t * 13);
  every(P, 1, HANG);
  for (const i of ALL)
    bend(
      P,
      i,
      0.5 * sin(t * 21 + (i * PI) / 2) * w + 0.2,
      0.8 * sin(t * 21 + (i * PI) / 2 - 0.8) * w + 0.2,
      0.9 * sin(t * 21 + (i * PI) / 2 - 1.5) * w,
    );
  F.mood = 'shock';
  F.look = sin(t * 6);
  F.up = 0.3;
  F.brow = 1;
  cue(P, 'wash' + (floor(t * 8) % 9), true);
}

export function dizzy(him, u) {
  const { P } = him,
    { F, calm } = P;
  const w = ease(u / 0.16) * (1 - ease((u - 1.7) / 0.28)),
    q = u * 6.6;
  P.x = 0.55 * sin(q) * w * calm;
  P.z = 0.4 * cos(q) * w * calm;
  P.y = -0.75 * w - 0.2 * sin(q * 2) * w;
  P.rz = -0.2 * sin(q + 0.5) * w * calm;
  P.rx = 0.17 * cos(q + 0.5) * w * calm;
  P.nod = w * (0.42 * sin(q - 0.9));
  P.spin = 2;
  P.dizzy = w;
  // One knuckle gives way after the other.
  for (const i of ALL) {
    const at = (i * PI) / 2 + 0.4,
      c = max(0, sin(q - at)) ** 3 * w;
    plant(
      P,
      i,
      SX[i] * 0.3 * w,
      SZ[i] * 0.2 * w,
      u < 0.16 ? 0.3 * sin((PI * u) / 0.16) : u > 1.7 ? 0.2 * sin(PI * clamp01((u - 1.7) / 0.28)) : 0,
      0,
    );
    free(P, i, 0.55 * c, UP);
  }
  F.mood = u < 0.45 ? 'stun' : 'dazed';
  F.look = sin(q) * w;
  F.up = cos(q) * w;
}
