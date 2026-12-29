// Hit, startled and dizzy.
import { PI, abs, beat, cos, max, sin } from '../../../../game/src/actors/kit/curves.js';
import { hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { LEGS } from './model.js';
import { PAIR, cases, foot, hang, horns, step } from './pose.js';

export function gasp({ P }, p) {
  const { F } = P,
    u = beat(p, 0, 0.18, 0.5, 1),
    a = beat(p, 0, 0.16, 0.24, 0.42);
  P.up = 0.9 * a;
  P.rx -= 0.24 * u;
  P.z -= 0.3 * u;
  horns(P, 0.02 + 0.55 * u);
  P.k -= 0.4 * u;
  cases(P, 0.75 * u);
  P.hood -= 0.35 * u;
  P.fan = 24 * u;
  P.hx -= 0.55 * u;
  for (let i = 0; i < 4; i++) {
    const b = tween(p, 0.6 + 0.08 * (i % 2), 0.88 + 0.08 * (i % 2)),
      o1 = tween(p, 0, 0.14),
      o = p < 0.24 ? o1 : 1 - b;
    foot(
      P,
      i,
      0.35 * o,
      0.4 * hop(b) + 0.3 * (p < 0.24 ? sin(o1 * 1.57) * (1 - tween(p, 0.2, 0.24)) : 0),
      (i < 2 ? 0.25 : -0.3) * o,
      0,
    );
  }
  for (let i = 0; i < 4; i++) hang(P, i, a, 0.4, 0.3, i < 2 ? 0.28 : -0.33, i < 2 ? -0.5 : 0.5);
  F.mood = 'shock';
  F.brow = 1;
}

// He hides under his hood while the feet run, one way and then the other; none of them agrees to leave.
export function panic({ P }, t) {
  const { t: now, F, calm } = P,
    on = beat(t, 0, 0.1, 1.15, 1.3),
    way = sin(t * 9.6);
  for (let i = 0; i < 4; i++) {
    const s = max(0, sin(now * 29 + PAIR[i] * PI)) * on;
    foot(P, i, 0.25 * way * s * s * LEGS[i][1], 0.75 * s, 0.8 * way * s * s, 0.5 * way * s);
  }
  P.rz -= 0.12 * way * on;
  P.ry += 0.5 * way * on;
  P.x = 0.45 * way * on;
  P.y += 0.12 * on + 0.14 * abs(sin(now * 29)) * on;
  horns(P, 0.2);
  P.qL += 0.32 * sin(now * 27) * on * calm;
  P.qR += 0.32 * sin(now * 27 + 2) * on * calm;
  P.k += 0.3 * sin(now * 13) * on;
  P.hood = on * (0.3 + 0.55 * max(0, sin(t * 15)));
  P.hx = -0.5 * on;
  cases(P, on * (0.18 + 0.16 * sin(now * 31)));
  P.fan = 25 * on;
  F.mood = 'shock';
  F.look = way;
  F.brow = 1;
}

export function ouch({ P }, p) {
  const { F } = P,
    u = beat(p, 0, 0.12, 0.3, 1);
  P.rx -= 0.3 * u;
  P.z -= 0.55 * u;
  P.hx -= 0.75 * u;
  P.hrz = 0.2 * u;
  P.rz += 0.08 * u;
  P.k -= 0.35 * u;
  P.qL += 0.4 * u;
  P.qR += 0.25 * u;
  P.hood += 0.5 * u;
  cases(P, 0.3 * u);
  F.mood = 'stun';
  foot(P, 0, 0.05, 0.4 * u, 0.2 * u, -0.4 * u);
}

// The dome swims round like a coin that is about to lie down; the horns are too heavy now.
export function stun({ P }, t) {
  const { F, calm } = P,
    on = beat(t, 0, 0.12, 1.5, 1.9),
    a = t * 5.2,
    r = on * (1 - (0.35 * t) / 1.9);
  P.rx += 0.2 * r * sin(a) * calm;
  P.rz += 0.24 * r * cos(a) * calm;
  P.x += -0.5 * r * cos(a - 0.4);
  P.z += 0.4 * r * sin(a - 0.4);
  P.y -= 0.25 * on;
  P.k = mix(P.k, 0.45 + 0.28 * sin(a + 1), on);
  P.qL = 0.4 * on + 0.12 * sin(a * 1.4);
  P.qR = 0.5 * on + 0.12 * cos(a * 1.4);
  P.hrz = -0.3 * r * cos(a - 1);
  P.hood = on * (0.1 + 0.14 * sin(a * 1.5));
  P.cL = on * (0.1 + 0.1 * sin(a));
  P.cR = 0.3 * on;
  [
    [-0.5, 0.35, 0.02],
    [0.45, -0.15, 0.2],
    [0.3, -0.2, 0.12],
    [-0.55, 0.3, 0.3],
  ].forEach(([x, z, a0], i) => {
    const g = tween(t, a0, a0 + 0.22) - tween(t, 1.45 + a0 * 0.6, 1.65 + a0 * 0.6);
    step(P, i, g, x, z);
  });
  const st = beat(t, 0.8, 0.94, 0.96, 1.1);
  P.y1 += 0.8 * st;
  P.rz -= 0.1 * st;
  F.mood = t < 0.45 ? 'stun' : 'dazed';
  F.look = cos(a);
  F.up = sin(a);
  P.dizzy = on;
}
