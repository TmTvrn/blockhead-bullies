// Horn clap! The second trick: the horns open notch by notch, shut with a bang, and he is the one who rings.
import { abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { TOUCH } from './numbers.js';
import { cases, fall, foot, horns, step } from './pose.js';
import { CLAPPED } from './times.js';
const { exp, floor } = Math;

// The second trick: the biggest clap in the world. The horns open notch by notch, he grows with every one; and he stands between them.
export function brace({ P }, t) {
  const { F, calm } = P,
    c = tween(t, 0, 0.3),
    u = clamp01((t - 0.2) / 1.25),
    s = min(4, floor(u * 5)),
    into = u * 5 - s,
    n = s + ease(into * 2.6),
    jerk = u < 1 ? exp(-into * 5) * ease(into * 9) : 0,
    held = tween(t, 1.35, 1.55);
  P.y += -0.45 * c + 0.13 * n * c + 0.12 * jerk;
  P.rx -= 0.02 * c + 0.055 * n;
  P.z -= 0.09 * n;
  horns(P, 0.02 + (0.03 + 0.185 * n) * c + 0.05 * jerk + 0.03 * sin(t * 58) * held * calm);
  P.k = 0.1 - 0.05 * n * c;
  P.shake = 0.12 * n;
  P.hood -= 0.15 * c;
  cases(P, 0.05 * n * jerk);
  P.hrz = 0.05 * (s % 2 ? 1 : -1) * jerk * calm;
  F.mood = n < 1.5 ? 'smug' : n < 4 ? 'manic' : 'rage';
  F.up = u;
  F.look = (n < 4.5 ? (s % 2 ? 0.8 : -0.8) : 0) * c;
  F.brow = -u;
  step(P, 0, tween(t, 0, 0.22), 0.3, 0.1);
  step(P, 1, tween(t, 0.2, 0.42), 0.3, 0.1);
}

export function clap({ P }, t) {
  const { F, calm } = P,
    go = fall(t, 0.07, CLAPPED),
    l = t - CLAPPED,
    hit = l > 0 ? exp(-l * 7) : 0;
  P.y += 0.2 + 0.2 * beat(t, 0, 0.06, 0.08, 0.17) - 0.35 * go;
  P.z -= 0.45 * (1 - go);
  P.rx = mix(-0.3, 0.12, go) - 0.1 * beat(t, 0, 0.06, 0.08, 0.17);
  horns(P, mix(0.98, TOUCH, go) + (l > 0 ? 0.13 * exp(-l * 6) * abs(sin(l * 30)) : 0));
  P.k = mix(-0.15, 0.3, go);
  P.hood -= 0.15 * (1 - go);
  F.mood = l < 0 ? 'bellow' : l < 0.12 ? 'rage' : 'shock';
  F.brow = l > 0.12 ? 1 : -1;
  if (l > 0) {
    P.y -= 0.5 * hit * cos(l * 20);
    cases(P, 0.3 * hit);
    P.hood += 0.35 * hit * abs(sin(l * 30));
    P.qL += 0.05 * sin(l * 190) * calm;
    P.qR += 0.05 * sin(l * 190) * calm;
  }
  foot(P, 0, 0.3, 0, 0.1);
  foot(P, 1, 0.3, 0, 0.1);
}

// Steel rings. The hum runs down the horns into the hood, the wing cases and his knees, and takes his wits with it.
export function rung({ P }, t) {
  const { t: now, F, calm } = P,
    z = 1 - tween(t, 0.35, 0.85),
    s = sin(now * 71),
    o = tween(t, 0.55, 0.95) * (1 - tween(t, 1.72, 1.86)),
    a = (t - 0.55) * 5.4,
    sh = beat(t, 1.74, 1.82, 2.06, 2.16),
    done = tween(t, 1.7, 1.95);
  horns(P, mix(TOUCH + 0.03, 0.02, done));
  P.qL += 0.05 * s * z * calm;
  P.qR += 0.05 * s * z * calm;
  P.k = mix(0.3, 0.1, done) + 0.05 * sin(now * 63) * z * calm;
  P.rz += 0.045 * s * z * calm;
  P.y += -0.15 * (1 - done) + 0.05 * sin(now * 83) * z * calm;
  cases(P, (0.12 + 0.1 * sin(now * 57)) * z * tween(t, 0, 0.1));
  P.hood += (0.16 + 0.16 * sin(now * 52)) * z * tween(t, 0, 0.1);
  P.rx += 0.12 * (1 - tween(t, 0, 0.3));
  P.hrz = 0.05 * sin(now * 77) * z * calm;
  // Now everything goes round, with the weight of two closed horns on top.
  P.rz += 0.2 * o * sin(a) * calm;
  P.x -= 0.5 * o * sin(a - 0.3);
  P.rx += 0.09 * o * (1 - cos(a)) * calm;
  P.z += 0.2 * o * cos(a);
  P.k += o * (0.34 + 0.3 * sin(a * 0.9 - 0.6));
  P.y -= 0.35 * o;
  P.hood += 0.2 * o;
  P.hrz -= 0.2 * o * sin(a - 0.8);
  P.rz += 0.1 * sin((t - 1.74) * 36) * sh * calm;
  P.hry += 0.16 * sin((t - 1.74) * 36 + 1) * sh * calm;
  P.qL += 0.2 * sh;
  P.qR += 0.2 * sh;
  for (let i = 0; i < 4; i++) {
    const b = tween(t, 2.06 + 0.12 * (i % 2), 2.24 + 0.12 * (i % 2)),
      h = i < 2 ? 1 - b : 0;
    foot(
      P,
      i,
      0.3 * h,
      0.05 * max(0, sin(now * 66 + i * 2)) * z * tween(t, 0, 0.1) + (i < 2 ? 0.45 * hop(b) : 0),
      0.1 * h,
    );
  }
  P.dizzy = o;
  F.mood = t < 0.6 ? 'stun' : t < 1.74 ? 'dazed' : t < 2.1 ? 'grit' : 'smug';
  F.look = o * cos(a);
  F.up = o * sin(a);
  F.brow = t < 1.7 ? 1 : 0;
}
