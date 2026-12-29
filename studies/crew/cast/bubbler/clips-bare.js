// "Big one!" without the ring on his head: pfft.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { CHEEK, HOOD } from './model.js';
import { dot, hiccup, splash } from './drops.js';
import { BIG } from './numbers.js';
import { both, cheeks, grip, hand } from './pose.js';
import { AGAIN, FEEL, NOSE } from './times.js';
const { PI, cos, max, min, sin } = Math;

// `u` seconds into the breath: what grows on the bare thread is as big as a fist.
export function fist({ P: { ball } }, u) {
  if (!ball) return;
  const k = clamp01((ball.r - 0.62) / (BIG - 0.62));
  ball.r = mix(0.16, 0.44, k) * (1 + 0.04 * sin(u * 37));
  ball.d = ball.r * 0.85;
  ball.re = 0.3;
  ball.pinch *= 0.9;
}

// He conducts it grandly; it climbs down over his own forehead and pops on his own nose. Then he bows his head, feels for the ring, tries once more
// from the bottom of his belly: pfft. `w` counts from the start of the strike and goes on in the recovery.
export function pfft(him, w) {
  const { P } = him,
    { F } = P,
    lead = 1 - tween(w, 0.62, 0.86),
    popped = beat(w, NOSE, NOSE + 0.05, NOSE + 0.1, NOSE + 0.36),
    wet = tween(w, NOSE, NOSE + 0.03),
    low =
      tween(w, 1.5, 2.1) * (1 - tween(w, FEEL - 0.1, FEEL + 0.35)) +
      tween(w, AGAIN + 0.9, AGAIN + 1.5) * (1 - tween(w, 10.2, 10.75)),
    feel = tween(w, FEEL, FEEL + 0.4) * (1 - tween(w, AGAIN - 1.1, AGAIN - 0.75)),
    pat = [0.55, 0.85, 1.3].reduce(
      (n, a) => n + beat(w, FEEL + a, FEEL + a + 0.07, FEEL + a + 0.09, FEEL + a + 0.2),
      0,
    ),
    more = tween(w, AGAIN - 0.8, AGAIN - 0.1) * (1 - tween(w, AGAIN, AGAIN + 0.3)),
    out = beat(w, AGAIN, AGAIN + 0.12, AGAIN + 0.5, AGAIN + 0.95),
    pant = sin(w * 5.4),
    a = w * 7.2;
  P.dome = 0;
  P.goo = 0.12 + 0.35 * more;
  P.wet = 0.35 * wet * (1 - tween(w, 9.6, 10.4));
  P.x = 0.2 * sin(a) * lead;
  P.rz = 0.14 * sin(a) * lead - 0.16 * feel;
  P.rx =
    -0.12 * lead +
    0.16 * tween(w, 0.5, 0.8) * (1 - wet) -
    0.34 * popped +
    (0.3 + 0.05 * pant) * low +
    0.1 * feel -
    0.12 * more +
    0.36 * out;
  P.y = -0.14 - 0.1 * popped - (0.36 - 0.05 * pant) * low - 0.3 * more - 0.12 * out;
  P.s1 = 0.12 * lead + 0.2 * popped + (0.1 + 0.08 * pant) * low + 0.5 * more;
  P.s2 = 0.05 * low + 0.28 * more;
  P.shake = 0.4 * popped + 0.8 * more;
  P.ry = 0.2 * feel;
  cheeks(P, 1.2 * more + 0.35 * low * max(0, pant));
  P.c1 -= 0.5 * feel;
  for (let i = 0; i < 2; i++) {
    const q = a + i * 1.3;
    hand(P, i, lead, [2.3 + 0.5 * cos(q), 2.15 + 0.5 * sin(q), 1.1], [0.15, 0.75, 0.55], [-0.2, 0.75, 0.4], 0.3, 0.2);
  }
  both(P, popped, [1.9, 1.3, 1.6], [0.1, 0.9, 0.3], [-0.2, 0.2, 1], 0, 0.4);
  both(P, low, [1.05, -0.62, 1.5], [-0.75, -0.35, 0.4], [-0.1, 0.2, -1], 0.5, 0.05);
  hand(
    P,
    1,
    feel,
    [1.25 + 0.14 * pat, 3.1, 0.69],
    [-0.88 + 0.36 * pat, 0.34 + 0.6 * pat, -0.34],
    [-0.3, -1, -0.1],
    0.1,
    0.2,
  );
  both(P, more, [grip(P, 0) - 0.25, CHEEK[1] + HOOD + P.s1, 0.1], [0, 0.85, 0.5], [-1, 0, 0], 0.15, 0.2);
  hiccup(P, (w - 0.02) / (NOSE - 0.02), 0.42);
  splash(P, w - NOSE, 0, 3.1, 2.1, 0.3, 8, 1.4);
  for (let i = 0; i < 4; i++) {
    const k = (w - AGAIN - i * 0.13) / 0.85;
    if (k > 0 && k < 1)
      dot(
        P,
        (i - 1.4) * 0.7 * k + 0.05 * sin(k * 20),
        1.15 + 0.7 * sin(PI * min(1, k * 1.5)) * (1 - 0.1 * i) - 4.6 * max(0, k - 0.45) ** 1.3,
        0.4 + 1.9 * ease(k * 1.4),
        (0.13 + 0.05 * (i % 2)) * ease(k * 6),
        'crown',
      );
  }
  F.mood =
    w < 0.45
      ? 'manic'
      : w < NOSE
        ? 'shock'
        : w < NOSE + 0.4
          ? 'stun'
          : low > 0.4
            ? w > AGAIN
              ? 'dazed'
              : 'sleepy'
            : feel > 0.4
              ? 'shock'
              : more > 0.2
                ? 'grit'
                : w < AGAIN + 0.5 && w > AGAIN - 0.1
                  ? 'bellow'
                  : 'dazed';
  F.up = w < NOSE ? 1 - 1.6 * tween(w, 0.5, NOSE) : feel > 0.4 ? 1 : low > 0.4 ? -0.6 : 0;
  F.look = 0.6 * feel;
  F.brow = w > NOSE ? 0.8 : 0;
}
