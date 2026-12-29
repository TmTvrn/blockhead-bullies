// His end.
import { PI, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop } from '../../../../game/src/core/math.js';
import { V, e3 } from './numbers.js';
import { cue, fling, kick, lean } from './pose.js';

// Wound up once too often.
export function die({ P }, u) {
  const { F, calm } = P;
  // It starts as a small wobble and gets out of hand. Then everything stands still for a moment, wide eyes, and up he goes.
  const B = 1.03,
    STOP = 0.95,
    v = min(u, STOP),
    k = v / STOP,
    s = u - B,
    held = u > STOP ? 0 : 1;
  P.ext = ease(u / 0.1);
  P.tip = ease(u / 0.08);
  P.y = 0.3 * hop(clamp01(u / 0.2));
  P.spin = -1.2 * ease(u / 0.2) + 17 * k * k * k;
  P.w = 40 * k * k * held;
  P.open = 0.3 + 0.7 * k;
  lean(P, (0.05 + 0.28 * k ** 1.25) * ease(u / 0.1), v * 13 + 0.2);
  for (const i of [0, 1])
    kick(
      P,
      i,
      1,
      0.9 + 0.3 * k * sin(v * 23 + i),
      0.35 + 0.55 * k + (0.08 + 0.42 * k) * sin(v * 27 + i * PI),
      1.45,
      0.3,
    );
  P.roll = 0.09 * k * sin(v * 31);
  P.shake = (0.5 + 2 * k * k) * calm * held;
  P.crack = ease(k * 1.3 - 0.2);
  P.key = 14 * k * k;
  P.hy = (0.08 + 0.42 * k) * sin(v * 25);
  F.glow = k;
  F.mood = k < 0.3 ? 'stun' : 'shock';
  F.brow = 1;
  if (s <= 0) return;
  cue(P, 'burst', true);
  P.crack = P.shake = P.w = 0;
  P.off = 1;
  P.dead = min(1, s * 4);
  F.glow = 0;
  F.mood = 'ko';
  F.brow = 0;
  P.hy = 0;
  P.key = 14;
  P.boom = s;
  P.y = 0;
  P.roll = 0;
  P.open = 1; // thrown from where he stood, so the lean stays
  const f = (n, x, z, q, up, ax, turns) => fling(P, n, s, V(x, 0, z), q, up, ax, turns);
  f('body', -0.4, -3.2, e3(0, 0.4, 0), 18, [1, 0, 0], 1);
  f('head', 0.1, -0.5, e3(0, 0.24, 0), 22, [0.2, 0, 1], 1);
  f('halfL', 3.6, -1.4, e3(0, 0.6, 0), 15, [0, 0, 1], 1);
  f('halfR', -3.4, -0.9, e3(PI, -0.7, 0), 17, [0, 0, 1], -1);
  f('buckle', 1.0, 4.9, e3(-PI / 2, 0.5, 0), 24, [1, 0, 0], 3);
  f('bladeA', 5.2, 3.0, e3(0, 0.6, 0), 20, [0, 1, 0.2], 3);
  f('bladeB', -4.4, 4.1, e3(PI, -0.9, 0), 22, [0.2, 1, 0], 3);
  f('bladeC', -5.4, -3.4, e3(0, 2, 0), 19, [0, 1, 0], 2);
  f('footL', -0.6, 3.0, e3(0, 0.8, 0), 16, [1, 0, 0], 2);
  f('footR', -2.1, 2.2, e3(0, -0.4, PI / 2), 19, [1, 0, 0], 1);
  f('legL', 2.4, 5.4, e3(PI / 2, 1.2, 0), 18, [1, 0, 0], 2);
  f('legR', -3.3, 5.6, e3(PI / 2, -0.5, 0), 21, [1, 0, 0], 2);
  for (let i = 1; i < 4; i++) cue(P, 'rain' + i, s > 0.3 + 0.2 * i);
}
