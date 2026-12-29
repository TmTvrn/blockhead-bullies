// Blows and frights.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { cue, put, seat } from './pose.js';
const { PI, abs, cos, exp, floor, max, sin, sqrt } = Math;

export function gasp(him, s) {
  const { P } = him,
    { F } = P;
  const d = snap(s, 0.09, 0.2) * (1 - ease((s - 0.6) / 0.2));
  P.gape = 0.85 * d;
  P.share = 0.6;
  P.rx = 0.06 * d;
  P.y = 0.3 * d;
  P.key = -0.6 * d;
  for (const i of [0, 1]) P['p' + i] = 0.32 * ease(s / 0.1) * (1 - ease((s - 0.55) / 0.2));
  P.lid = 0.55 * beat(s, 0.03, 0.12, 0.3, 0.6);
  F.mood = 'shock';
  F.brow = 0.8;
  cue(P, 'chin', s > 0.09);
}

export function panic(him) {
  const { P } = him,
    { t, F, calm } = P;
  const s = t * 27;
  P.gape = 0.16 * abs(sin(t * 34)) * calm;
  P.rz = 0.09 * sin(s) * calm;
  P.x = 0.2 * sin(t * 6.4);
  P.ry = 0.35 * sin(t * 6.4);
  P.lid = 0.25 * abs(sin(t * 19));
  P.valve = 0.5;
  P.press = 0.8;
  for (const i of [0, 1]) {
    const q = sin(s + i * PI);
    const a = calm * ease((q - 0.25) / 0.6);
    put(P, i, 0.34 * a, 0.36 * calm * sqrt(max(0, q)), -0.3 * a);
  }
  F.mood = 'shock';
  F.look = sin(t * 6.4);
  cue(P, 'pant' + floor(t * 5), true);
}

export function ouch(him, s) {
  const { P } = him,
    { F } = P;
  // all of the blow on the first two pictures; whatever hangs loose comes after it, and one boot gives way
  const blow = (s, home) => ease(s / 0.03) * (1 - ease((s - 0.07) / home)),
    r = blow(s, 0.17),
    l = blow(s - 0.05, 0.2),
    a = him.asked.extra?.from ?? 0,
    i = sin(a) >= 0 ? 0 : 1,
    sl = ease(s / 0.05) * (1 - ease((s - 0.2) / 0.16));
  P.rx = -0.36 * r + 0.07 * beat(s, 0.16, 0.24, 0.26, 0.4);
  P.z = -0.5 * r;
  P.y = 0.06 * r - 0.16 * beat(s, 0.04, 0.09, 0.14, 0.3);
  P.rz = 0.2 * r * (i ? -1 : 1);
  P.nod = -0.12 * r;
  P.gape = 0.42 * l;
  P.share = 0.7;
  P.cx = 0.5 * l * (i ? 1 : -1);
  P.lid = 0.8 * l;
  P.key = -0.8 * l;
  put(P, i, -0.55 * sl, 0.22 * beat(s, 0, 0.04, 0.05, 0.1) + 0.2 * beat(s, 0.2, 0.27, 0.29, 0.36), 0.3 * sl);
  F.mood = s < 0.3 ? 'stun' : 'dazed';
}

export function dizzy(him, u) {
  const { P } = him,
    { t, F, calm } = P;
  const down = ease(u / 0.22),
    up = ease((u - 1.7) / 0.28),
    w = down * (1 - up),
    r = exp(-u * 1.2),
    q = u * 7.5;
  P.z = -0.9 * w;
  seat(P, w, P.z, sin(t * 7) * r);
  P.y = 0.5 * hop(clamp01(u / 0.22)) + 0.3 * hop(up);
  // The big head goes round on its hinge, the lower jaw hangs and swings.
  P.share = 0.4;
  P.rx = w * (-0.3 + 0.1 * cos(q) * calm);
  P.rz = w * 0.17 * sin(q) * calm;
  P.gape = 0.36 * w + 0.12 * w * sin(q * 1.3);
  P.cx = 0.2 * w * sin(q - 1);
  P.cr = 0.1 * w * sin(q - 1);
  P.nod = 0.1 * w * cos(q + 1);
  P.lid = 0.3 * beat(u, 0.1, 0.24, 0.3, 0.6) + 0.05 * w * abs(sin(q * 1.5));
  P.valve = 0.25 * w;
  P.dizzy = w;
  P.roll = sin(q);
  F.mood = u < 0.5 ? 'stun' : 'dazed';
  F.look = sin(q) * w;
  F.up = cos(q) * w;
  cue(P, 'seat', u > 0.24 && w > 0.5);
}
