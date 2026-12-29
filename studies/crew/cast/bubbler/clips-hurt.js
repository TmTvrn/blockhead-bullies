// He is frightened, hit, or dizzy.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { ease } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { dot, hiccup } from './drops.js';
import { TAU } from './numbers.js';
import { both, cheeks, hand, put, step } from './pose.js';
import { TOTAL } from './times.js';
const { PI, abs, cos, max, sin } = Math;

export function panic(him, u) {
  const { P } = him,
    { F } = P,
    c = P.calm,
    a = u * 19,
    on = tween(u, 0, 0.1);
  for (let i = 0; i < 2; i++) {
    const up = max(0, cos(a + i * PI)) * c;
    put(P, i, 0.12 * up ** 3, 0.7 * up ** 3, 0.6 * up ** 0.6, -0.4 * up);
  }
  P.lift = 0.001;
  P.y = 0.06 * abs(sin(a));
  P.rz = 0.12 * sin(a * 0.75) * c;
  P.rx = -0.12;
  P.ry = 0.35 * sin(u * 7);
  // The ring is so frightened that it nearly unscrews itself.
  const out = beat(u, 0.05, 0.8, 0.85, 1.5);
  P.spin = 5 * TAU * out;
  P.rise = 0.3 * out;
  P.tip = 0.12 * out * sin(u * 31);
  P.s1 = 0.18 * abs(sin(a * 0.75));
  for (let i = 0; i < 2; i++) {
    const s = u * 21 + i * PI;
    hand(
      P,
      i,
      on,
      [2.35 + 0.35 * sin(s), 2.35 + 0.3 * cos(s), 0.9],
      [0.3 * sin(s), 0.95, 0.1],
      [-0.2, 0.1, 1],
      0.0,
      0.4,
    );
  }
  F.mood = u < 0.9 ? 'shock' : 'chatter';
  F.look = sin(u * 9);
  F.brow = 1;
  for (let i = 0; i < 7; i++) {
    const k = (u - 0.12 - i * 0.125) / 0.7;
    if (k > 0 && k < 1)
      dot(
        P,
        cos(i * 2.4) * (0.6 + 1.6 * k),
        1.6 + 1.6 * k,
        sin(i * 2.4) * (0.6 + 1.2 * k),
        0.13 * ease(k * 5),
        'crown',
      );
  }
}

export function gasp(him, u) {
  const { P } = him,
    { F } = P,
    k = beat(u, 0, 0.1, 0.42, 0.7);
  P.s1 = 0.62 * k;
  P.s2 = 0.34 * k;
  P.rx = -0.2 * k;
  P.y = 0.2 * k;
  P.dome = 1 - 0.7 * k;
  both(P, k, [1.78, 0.95, 1.6], [-0.2, 0.9, 0.2], [-0.5, 0.1, -0.8], 0.1, 0.35);
  for (let i = 0; i < 2; i++) put(P, i, 0, 0, 0, 0.3 * k);
  F.mood = 'shock';
  F.up = 0.3;
  P.goo = -0.4 * k;
}

// `p` 0..1, however long the blow is held.
const BACK = [
  [0.1, 0.4, 0, -0.35],
  [0.65, 0.95, 0, 0],
];
export function ouch({ P, asked }, p) {
  const { F } = P,
    a = asked.extra?.from || 0, // where it came from
    k = beat(p, 0, 0.12, 0.25, 1),
    r = sin(p * 17) * (1 - p);
  P.rx = -0.42 * k * cos(a) + 0.1 * r;
  P.rz = 0.3 * k * sin(a) + 0.08 * r;
  P.z = -0.35 * k;
  P.y = -0.12 * k;
  P.s1 = 0.46 * beat(p, 0.05, 0.22, 0.3, 0.8);
  P.s2 = 0.26 * beat(p, 0.1, 0.3, 0.36, 0.85);
  cheeks(P, -0.8 * k);
  both(P, k, [2.6, 0.7, 0.7], [0.5, 0.4, 0.6], [-0.3, -0.5, 0.6], 0, 0.4);
  step(P, 0, p, 0, 0, BACK, 0.25);
  hiccup(P, p * 1.02, 0.26);
  F.mood = 'stun';
}

// The air inside him has lost its way: it rolls round in his chest, lifts the hood on its way and takes his head along.
export function dizzy(him, u) {
  const { P } = him,
    { F } = P,
    e = 1 - tween(u, TOTAL.stun - 0.35, TOTAL.stun),
    a = u * 4.6,
    c = P.calm * e,
    w = tween(u, 0, 0.2) * e;
  P.rx = (0.2 * cos(a) - 0.05) * c - 0.3 * beat(u, 0, 0.07, 0.1, 0.3);
  P.rz = -0.36 * sin(a) * c;
  P.x = 0.42 * sin(a) * c;
  P.z = 0.18 * cos(a) * c;
  P.y = -0.34 * w - 0.06 * cos(2 * a) * c;
  const roll = sin(a - 0.5);
  cheeks(P, -0.8 * w);
  P.s1 = 0.4 * w * roll * roll;
  P.s2 = 0.16 * w * (1 - roll * roll);
  P.goo = 0.16 + 0.4 * w * sin(2 * a - 1.6);
  P.dome = 1 + 0.22 * w * sin(2 * a - 1.6);
  P.spin = 1.3 * a * w;
  P.tip = 0.1 * w;
  for (let i = 0; i < 2; i++) put(P, i, 0.24, i ? 0.25 : -0.1, 0, 0, 0.32);
  for (let i = 0; i < 2; i++)
    hand(
      P,
      i,
      w,
      [2.2 + 0.25 * sin(a) * sides[i], -1.0 + 0.1 * cos(a), 0.55 + 0.4 * cos(a)],
      [0.1, -1, 0.15],
      [-0.6, 0, -0.8],
      0.35,
      0.1,
    );
  F.mood = u < 0.7 ? 'stun' : 'dazed';
  F.look = sin(a);
  F.up = cos(a);
  P.dizzy = w;
  for (let i = 0; i < 4; i++) {
    const k = (u - 0.35 - i * 0.36) / 0.8;
    if (k > 0 && k < 1)
      dot(P, 0.4 * sin(k * 6 + i), 1.4 + 1.5 * k, 0.3 * cos(i * 2), 0.12 * ease(k * 5) * (1 + 0.5 * k), 'crown');
  }
}
