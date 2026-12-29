// How it ends: he gives up, or he bursts.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { CHEEK, HOOD } from './model.js';
import { splash } from './drops.js';
import { cheeks, grip, hand, put } from './pose.js';
import { BANG } from './times.js';
const { min, sin } = Math;

// The quiet one. Both mitts over the eyes; a look past one of them; the second fright is worse than the first; then the breath he has held all his life.
export function surrender(him, u) {
  const { P } = him,
    { F } = P,
    c = P.calm,
    down = tween(u, 0, 0.2),
    sink = tween(u, 0.2, 1.2),
    peek = tween(u, 1.3, 1.55) * (1 - tween(u, 1.9, 1.98)),
    again = tween(u, 1.9, 2.0) * (1 - tween(u, 2.45, 2.85)),
    wait = tween(u, 2.5, 2.85),
    low = tween(u, 3.05, 3.65),
    sigh = tween(u, 3.3, 4.3),
    fear = down * (1 - 0.9 * low);
  P.ringOff = P.cheekOff = 99;
  P.dome = 0;
  P.y = (-0.55 - 0.12 * sink) * fear + 0.16 * peek - 0.32 * again - 0.2 * sigh;
  P.rx = (0.2 + 0.05 * sink) * fear - 0.1 * peek + 0.15 * again + 0.06 * sigh;
  P.rz = -0.05 * fear + 0.07 * peek;
  P.ry = -0.1 * fear + 0.16 * peek - 0.1 * again;
  P.x = 0;
  P.s1 = 0.16 * low * (1 - sigh);
  P.s2 = 0;
  cheeks(P, -0.85);
  P.shake = (0.42 * fear * (1 - 0.6 * wait) * (1 - 0.6 * peek) + 0.5 * again) * c;
  for (let i = 0; i < 2; i++) put(P, i, -0.16, 0, 0, 0, -0.14);
  P.goo = 0.05;
  P.s1 += 0.09 * beat(u, 4.0, 4.3, 4.34, 4.6);
  for (let i = 0; i < 2; i++) {
    const cover = down * (1 - low),
      a = i ? 0 : peek;
    hand(
      P,
      i,
      cover,
      [0.72 + 0.58 * a - 0.08 * again + 0.12 * wait, 1.78 - 0.46 * a + 0.1 * again - 0.7 * wait, 1.9 + 0.05 * i],
      [-0.3 + 0.5 * a, 1, 0.0],
      [0, 0.05, -1],
      0.1,
      0.12 + 0.3 * a,
    );
    hand(
      P,
      i,
      low,
      [mix(1.1, 1.35, sigh), mix(0.0, -0.72, sigh), mix(1.75, 1.35, sigh)],
      [-0.5, mix(0.1, -0.6, sigh), 0.6],
      [-0.4, -0.2, -0.9],
      0.5,
      0.05,
    );
  }
  F.mood = until(u, 'stun', 1.25, 'shock', 1.9, 'stun', 2.5, 'shock', 3.4, 'soft');
  F.k = u > 3.4 ? 1 : u > 2.5 ? 0.6 : 1;
  F.look = peek > 0.2 ? 0.5 * sin(u * 8) : 0.3 * sin(u * 2.4) * wait * (1 - low);
  F.up = 0.4 * wait * (1 - sigh);
  F.brow = 1;
  P.steam = 0.5 * span(u, 3.4, 4.2, 0.2);
}

export function die(him, u) {
  const { P } = him,
    { F } = P,
    w = min(u, BANG),
    k = tween(w, 0, 0.85),
    jolt = beat(w, 0, 0.05, 0.1, 0.3);
  P.s1 = 0.72 * k;
  P.s2 = 0.4 * k;
  cheeks(P, 1.35 * k + 0.12 * sin(w * 60) * k);
  P.y = 0.1 * k - 0.2 * jolt;
  P.rx = -0.1 * k - 0.3 * jolt;
  P.shake = 1.8 * k;
  P.light = k ** 1.5;
  P.goo = 0.7 * k;
  P.dome = 1 + 0.55 * k;
  P.rise = 0.3 * k;
  P.spin = -14 * k;
  P.tip = 0.1 * k * sin(w * 50);
  for (let i = 0; i < 2; i++) {
    put(P, i, 0.15, 0, 0, 0.34 * k);
    hand(P, i, k, [grip(P, i) - 0.05, CHEEK[1] + HOOD + P.s1, 0.15], [0, 0.85, 0.5], [-1, 0, 0], 0.1, 0.3);
  }
  F.mood = w < 0.12 ? 'stun' : u < BANG ? 'shock' : 'ko';
  F.brow = 1;
  F.glow = k * 0.4;
  P.puffed = 0.05 * k;
  if (u > BANG) {
    P.burst = u - BANG;
    splash(P, P.burst, 0, 3.4, 0, 1.9, 34, 9);
    P.light = 0;
    P.shake = 0;
    cheeks(P, 1.35 - 1.9 * tween(P.burst, 0, 0.5));
  }
}
