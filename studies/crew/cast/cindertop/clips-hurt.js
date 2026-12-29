// Hit, startled, dizzy, carried and thrown.
import * as T from 'three';
import { PI, abs, beat, cos, max, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { Q, THIRD } from './numbers.js';
import { air, cue, first, kick, lean } from './pose.js';
const { exp } = Math;

const qa = Q(); // only for the length of one call
export function dizzy({ P }, u) {
  const { F } = P;
  // His axis goes round on a half drawn point; the boots only touch where he is not falling. The face lags behind and turns the wrong way.
  const w = ease(u / 0.25) * (1 - ease((u - 1.68) / 0.3)),
    q = u * 6.6 + 2.6,
    l = (0.27 + 0.07 * sin(u * 4)) * w;
  P.ext = 0.42 * w;
  P.tip = w;
  P.dy = -0.72 * w;
  first(P, 1 - w);
  lean(P, l, q);
  P.spin = 3.2 * ease(u / 1.8) + 0.5 * sin(q) * w;
  P.open = 1 - 0.65 * w + 0.2 * sin(q * 1.3) * w;
  P.hy = -0.6 * sin(q - 0.9) * w;
  P.dizzy = w;
  P.key = -2 * u;
  for (const i of [0, 1]) {
    const o = max(0, -sin(q) * sides[i]);
    kick(P, i, w * o * 0.9, 1.1, 0.75, 1.1, 0.3);
    P['x' + i] = mix(P['x' + i], sides[i] * 0.25, w);
    P['y' + i] = max(
      P['y' + i],
      0.4 * o * w,
      0.3 * (sin(PI * clamp01(u / 0.25)) + sin(PI * clamp01((u - 1.68) / 0.3))),
    );
  }
  F.mood = u < 0.4 ? 'stun' : 'dazed';
  F.look = sin(q + 2) * w;
  F.up = cos(q + 2) * w;
  cue(P, 'thud', u > 0.2);
}
export function gasp({ P }, s) {
  const { F, calm } = P;

  // Up on his point as on a chair, boots off the floor.
  const go = clamp01((s - 0.42) / 0.22),
    tip = go * go,
    caught = ease((s - 0.63) / 0.05),
    sink = beat(s, 0.64, 0.72, 0.76, 0.92),
    push = ease((s - 0.77) / 0.2),
    over = beat(s, 0.86, 0.96, 0.97, 1.08),
    d = ease(s / 0.07) * (1 - ease((s - 0.77) / 0.17)),
    r = exp(-max(0, s - 0.07) * 7) * cos(max(0, s - 0.07) * 30) * (s > 0.07 ? 1 : 0),
    q = s * 75,
    scared = 1 - ease((s - 0.72) / 0.12);
  P.ext = ease(s / 0.07) * (1 + 0.24 * r) * (1 - 0.2 * sink) * (1 - ease((s - 0.78) / 0.15));
  P.tip = ease(s / 0.05) * (1 - push);
  P.y = 0.95 * hop(clamp01(s / 0.24));
  first(P, 1);
  // Boots shiver under the skirt; then the point begins to tip over, one boot goes out for the floor and catches him: he hangs there on a short leg, then pushes himself up and brings the boot home.
  for (const i of [0, 1]) {
    const j = calm * (0.1 * sin(q + i * 2.1)) * ease((s - 0.1) / 0.06) * (1 - tip),
      low = i ? tip : 0.35 * tip;
    qa.setFromEuler(new T.Euler(1.6 * j + 0.2 * low * (1 - i), sides[i] * (0.12 + j), i ? 0.33 * low : 0, 'YXZ'));
    air(
      P,
      i,
      ease(s / 0.07),
      sides[i] * (0.98 + 0.42 * low),
      1.72 + 0.6 * j - (i ? 0.5 : 0.75) * low,
      -0.08 + 0.7 * j,
      qa,
    );
  }
  const step = clamp01((s - 0.86) / 0.18);
  if (caught > 0) {
    P.x1 = mix(0.72, -0.23, ease(step));
    P.y1 = 0.3 * sin(PI * step);
    P.p1 = 0.3 * sin(PI * step);
  }
  P.a1 *= 1 - caught;
  P.a0 *= 1 - ease((s - 0.77) / 0.15);
  P.open = mix(1, 0.02, ease(s / 0.06)) + 0.12 * abs(sin(q * 0.5)) * d * scared + 0.9 * max(tip, push) - 0.5 * sink;
  P.lx = 0.33 * tip * (1 - push) - 0.075 * over;
  P.dy = 0.08 * over - 0.1 * beat(s, 0.96, 1.03, 1.04, 1.1);
  P.lz = -0.14 * beat(s, 0.02, 0.1, 0.3, 0.5) - 0.05 * tip;
  P.shake = 1.6 * d * scared;
  P.drop = 0.1 * d;
  P.key = -2.6 * ease(s / 0.06) * (1 - ease((s - 0.7) / 0.2)) + 0.8 * r + 0.9 * sink;
  P.bz = -0.12 * beat(s, 0, 0.06, 0.12, 0.34);
  P.roll = 0.09 * beat(s, 0.65, 0.72, 0.78, 0.92);
  P.hy = 0.04 * sin(q) * d * scared + 0.35 * tip * (1 - push);
  F.mood = s < 0.8 ? 'shock' : 'idle';
  F.brow = 0.9 * (1 - push);
  F.look = tip > 0.12 && s < 0.86 ? 1 : 0;
  F.up = tip > 0.12 && s < 0.86 ? -0.8 : 0;
  cue(P, 'clack', s > 0.2);
  cue(P, 'caught', s > 0.65);
  cue(P, 'home', s > 1.03);
}
export function panic({ P }, s) {
  const { t, F, calm } = P;

  // He runs for his life, and has forgotten to pull in his point.
  const d = ease(s / 0.12),
    q = t * 24;
  P.ext = d;
  P.tip = ease(s / 0.08);
  for (const i of [0, 1]) {
    const u = sin(q + i * PI);
    kick(P, i, d, 0, 0.75 * u * calm, 1.08 - 0.3 * max(0, cos(q + i * PI)), 0.2);
  }
  lean(P, 0.16 * d, 0.5 * sin(s * 8));
  P.lx += 0.1 * sin(q) * calm;
  P.spin = -0.5 * sin(q) * calm;
  P.open = 0.5 + 0.5 * sin(q * 0.5);
  P.hy = 0.55 * sin(s * 9);
  P.key = 3 * s;
  F.mood = 'shock';
  F.look = sin(s * 9);
  F.brow = 1;
  cue(P, 'clack', s > 0.05);
}
export function ouch({ P, asked }, s) {
  const { F } = P;

  const r = snap(s, 0.045, 0) * (1 - ease((s - 0.15) / 0.2)),
    a = asked.extra?.from ?? 0,
    e = sin(a) >= 0 ? 1 : -1,
    back = beat(s, 0.26, 0.37, 0.4, 0.5),
    i = e > 0 ? 1 : 0,
    whip = clamp01(s / 0.34);
  // The cube is knocked back on its collar, the skirt whipped round by one blade, one boot thrown up; then he falls forward into his own balance.
  P.bz = -0.24 * r + 0.1 * back;
  P.bx = -0.08 * r * e;
  P.nod = -0.1 * r + 0.03 * back;
  P.roll = 0.08 * r * e;
  P.lz = -0.36 * r + 0.24 * back;
  P.lx = -0.24 * r * e + 0.06 * back * e;
  P.spin = -e * (THIRD * (1 - (1 - whip) ** 2.6) + 0.2 * back);
  P.w = whip < 0.8 ? -e * 22 : 0;
  P.open = 1.1 - 0.5 * back;
  P.hy = -0.4 * r * e;
  P.tz = 0.07 * r;
  P.dy = -0.2 * r - 0.25 * back;
  first(P);
  P['p' + (1 - i)] = -0.35 * r + 0.35 * back;
  P['y' + i] = 0.85 * sin(PI * clamp01(s / 0.36)) ** 0.8;
  P['p' + i] = -0.75 * r;
  P['z' + i] = 0.3 * r;
  P['x' + i] += sides[i] * 0.5 * r;
  P.key = -2 * r;
  F.mood = s < 0.28 ? 'stun' : 'dazed';
  F.brow = 0.6;
  cue(P, 'stamp' + i, s > 0.36);
}
export function held({ P }) {
  const { t, F } = P;

  P.y = 0.5;
  for (const i of [0, 1]) kick(P, i, 1, 0.3, 0.6 * sin(t * 15 + i * PI), 1.4, 0.3);
  P.spin = t * 3;
  P.lx = 0.1 * sin(t * 7);
  F.mood = 'shock';
}
export function thrown(him, p) {
  held(him);
  him.P.yaw = p * 6;
}
