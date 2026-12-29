// What he does while nobody fights: walk, hiccups, a bubble on one finger, laughing, sleeping.
import { beat, now, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { BODY } from './model.js';
import { dot, hiccup, splash } from './drops.js';
import { TAU, TOP, U, frac, most, rnd } from './numbers.js';
import { both, cheeks, hand, put } from './pose.js';
import { TOTAL } from './times.js';
const { PI, abs, cos, max, min, sin } = Math;

// Steps in a second, how much of each a boot stands, and how fast he goes if nobody knows better.
const STRIDE = 1.75,
  STAND = 0.56,
  WALK = 1.75 * U;
export function walk(him, m) {
  const { P } = him,
    { t } = P;
  if (m < 0.01) return;
  const v = him.speed ?? m * WALK,
    a = min(0.86, (v * STAND) / STRIDE / 2),
    up = min(1, m * 1.4),
    q = (t * STRIDE - STAND / 2) * TAU;
  for (let i = 0; i < 2; i++) {
    const u = frac(t * STRIDE + i / 2);
    if (u < STAND) put(P, i, -0.1, a * (1 - (2 * u) / STAND));
    else {
      const s = (u - STAND) / (1 - STAND);
      put(P, i, -0.1 + 0.12 * sin(PI * s), -a * cos(PI * s), 0.42 * up * sin(PI * s), 0.5 * up * sin(TAU * s));
    }
  }
  // A waddle; the arms swing against the feet.
  P.x = -0.26 * up * cos(q);
  P.rz = 0.13 * up * cos(q - 0.3);
  P.ry = 0.14 * up * sin(q);
  P.y += -0.08 * up + 0.13 * up * abs(cos(q));
  P.rx = 0.1 * up;
  P.s1 = 0.1 * up * (0.5 + 0.5 * cos(2 * q + 0.8));
  P.s2 = 0.05 * up * (0.5 + 0.5 * cos(2 * q));
  for (let i = 0; i < 2; i++)
    hand(P, i, up, [2.55, -0.3, 0.45 + sides[i] * 0.75 * sin(q)], [0.1, -0.5, 0.8], [-1, 0, 0.1], 1.0);
  P.wing = up;
  P.goo = 0.16 + 0.22 * max(0, cos(2 * q));
}

// ---- the small acts
// Hiccups, and the cure, which makes it worse. Later a bubble on one finger, until he is too proud of it.
const HIC = [0.15, 0.85];
function hiccups(P, u) {
  const { F } = P,
    k = most(HIC, (a) => beat(u, a, a + 0.06, a + 0.1, a + 0.34)),
    cure = span(u, 1.45, 2.75, 0.24),
    last = beat(u, 2.86, 2.93, 3.0, 3.4);
  P.y += 0.26 * k + 0.5 * last;
  P.s1 += 0.34 * k + 0.62 * last;
  P.s2 += 0.2 * k + 0.32 * last;
  P.rx -= 0.12 * k + 0.2 * last;
  P.dome = 1 + 0.16 * k - 0.35 * cure + 0.3 * last;
  const hop = 0.42 * beat(u, 2.88, 2.98, 3.0, 3.14);
  P.lift = hop;
  P.y += hop * 0.6;
  for (let i = 0; i < 2; i++) put(P, i, 0, 0, hop, 0.3 * hop);
  cheeks(P, 0.1 + 1.15 * cure * (u < 2.86 ? 1 : 0) - 0.6 * last);
  both(P, k, [2.45, -0.1, 0.9], [0.4, 0.3, 0.8], [-0.4, -0.7, 0.2], 0, 0.35);
  hand(P, 1, cure, [1.72, 0.55, 1.6], [-0.55, 0.75, 0.3], [-0.3, 0.1, -1], 0.35, 0.05);
  hand(P, 0, cure, [2.0, -0.05, 1.05], [-0.4, 0.2, 0.7], [-0.9, 0, -0.4], 1.2);
  both(P, last, [2.6, 1.6, 0.8], [0.5, 0.8, 0.2], [-0.2, 0.1, 0.9], 0, 0.45);
  P.shake = 0.35 * cure * tween(u, 2.0, 2.7);
  F.mood = last > 0.05 || k > 0.15 ? 'shock' : cure > 0.4 ? (u < 2.1 ? 'grit' : 'smug') : u > 3.0 ? 'stun' : 'idle';
  F.up = u > 3 ? 0.9 : k > 0.1 ? 0.7 : 0;
  for (const a of HIC) hiccup(P, (u - a) / 0.62, 0.15);
  hiccup(P, (u - 2.92) / 0.75, 0.42);
}
const POP = 3.02;
function onFinger(P, u) {
  const { F } = P,
    out = tween(u, 0.18, 0.55),
    on = tween(u, 0.35, 0.7) * (1 - tween(u, 3.45, 3.8)),
    proud = tween(u, 1.7, 1.95) * (1 - tween(u, POP, POP + 0.1)),
    poke = beat(u, 2.4, 2.98, 3.1, 3.5), // so proud that he leans over to give it a kiss
    oh = tween(u, POP, POP + 0.12) * (1 - tween(u, 3.55, 3.85));
  // The finger is his left one; the hand goes up and down with the ball.
  const hy = 1.35 + 0.22 * sin((u - 0.7) * 6) * (1 - proud) + 0.35 * proud,
    hx = 1.95 + 0.2 * proud - 0.3 * poke;
  hand(P, 1, on, [hx, hy - 0.62, 2.0], [0, 1, 0.12], [-0.2, 0.1, 1], 0.0, 0);
  P.solo = on;
  P.rz += 0.1 * on - 0.2 * proud;
  P.rx -= 0.06 * on - 0.12 * proud;
  P.ry = 0.2 * on + 0.12 * proud;
  P.s1 += 0.16 * proud;
  cheeks(P, 0.1 + 0.4 * beat(u, 0, 0.12, 0.2, 0.5));
  hand(P, 0, proud, [1.75, -0.05, 1.3], [-0.6, 0.1, 0.6], [-0.8, 0, -0.5], 1.2);
  P.dome = 1 - tween(u, 0, 0.2) + tween(u, 3.15, 3.8);
  P.ry += 0.42 * poke;
  P.rz -= 0.12 * poke;
  P.y -= 0.1 * poke;
  const r = 0.52 * out,
    bounce = abs(sin((u - 0.75) * 5.2)) * 0.55 * (1 - tween(u, 1.5, 1.75)) * tween(u, 0.7, 0.76),
    k = tween(u, 0.12, 0.72);
  if (u > 0.2 && u < POP)
    P.ball = {
      x: mix(0, 2.05, k),
      y: mix(TOP + 0.5, BODY + 1.18 + hy, k) + 1.0 * sin(PI * k) * 0.7 + bounce,
      z: mix(0, 2.05, tween(u, 0.12, 0.5)),
      r,
      d: r,
      re: 0,
      follow: on > 0.95 && u > 0.72 ? bounce : null,
    };
  splash(P, u - POP, 2.05, 4.7, 2.05, 0.5, 9, 0.8);
  F.mood = until(u, 'idle', 0.6, 'chuckle', 1.7, 'smug', 2.55, 'shock', POP, 'stun', 3.6, 'grit');
  F.look = 0.9 * on;
  F.up = 0.5 * on;
  F.brow = 0.9 * oh;
}
// `s` = seconds since nobody fights.
export function fidget({ P }, s) {
  const first = now(s, 9, 3.7, 0.5),
    second = now(s, 9, 3.9, 4.75);
  if (first >= 0) hiccups(P, first * 3.7);
  else if (second >= 0) onFinger(P, second * 3.9);
}
export function notice({ P }, u) {
  const { F } = P,
    j = beat(u, 0, 0.12, 0.2, 0.42);
  P.s1 = 0.3 * j;
  P.s2 = 0.18 * j;
  P.y += 0.2 * j;
  both(P, j, [2.4, 0.2, 1.0], [0.3, 0.6, 0.6], [-0.2, 0.2, 1], 0.1, 0.3);
  F.mood = u < 0.26 ? 'shock' : 'angry';
}
export function sleep({ P }) {
  const w = 0.5 + 0.5 * sin(P.t * 1.5);
  P.F.mood = 'sleepy';
  P.y = -0.3;
  P.rx = 0.1;
  cheeks(P, 0.8 * w - 0.3);
  P.s1 = 0.15 * w;
  P.ball = { up: 1, r: 0.25 + 0.4 * w, d: 0.3 + 0.36 * w, re: 0.5 };
}

// Tries to hold it, out it comes: head back, both hands on the belly, foam out of the top, one foot drums. Tries once more at the end.
const HO = [0.18, 0.39, 0.59, 0.77],
  belly = (u) => HO.reduce((n, b, i) => n + (1 - 0.18 * i) * beat(u, b, b + 0.06, b + 0.08, b + 0.2), 0);
export function laugh(him, u) {
  const { P } = him,
    { F } = P,
    ho = belly(u),
    after = belly(u - 0.05),
    later = belly(u - 0.1),
    on = tween(u, 0, 0.18) * (1 - tween(u, TOTAL.laugh - 0.22, TOTAL.laugh)),
    ha = abs(sin(u * 12.5)),
    flip = sin(u * 12.5),
    over = tween(u, 0.95, 1.2) * (1 - tween(u, 1.75, 2.0));
  P.rx = mix(-0.1 - 0.42 * ho, 0.4 + 0.12 * ha, over) * on;
  P.y = mix(-0.36 + 0.62 * ho, -0.32 + 0.14 * ha, over) * on;
  P.z = mix(0.22, -0.3, over) * on;
  P.rz = 0.07 * sin(u * 6.25) * on;
  P.s1 = mix(0.52 * ho, 0.3 * ha, over) * on;
  P.s2 = mix(0.26 * after, 0.16 * (1 - ha), over) * on;
  cheeks(P, 1.0 * beat(u, 0, 0.1, 0.17, 0.27) + 0.9 * beat(u, 1.62, 1.8, 1.87, 2.06));
  P.goo = mix(0.6 * later, 0.5 * ha, over);
  P.dome = 1 - 0.3 * on + mix(0.35 * later, 0.15 * flip, over) * on;
  P.tip = 0.12 * later * on;
  both(
    P,
    on,
    [0.72 + 0.34 * after * (1 - over), 0.1 + mix(0.55 * after, 0.08 * ha, over), 1.62 + 0.3 * after * (1 - over)],
    [-0.85, 0.1, 0.25],
    [0, 0, -1],
    0.35,
    0.15,
  );
  hand(P, 1, over, [1.15, -0.7 + 0.65 * ha, 1.75], [-0.2, -0.35, 0.9], [0, -1, -0.3], 0.05, 0.25);
  put(P, 0, 0.1, 0.5, 0, (-0.12 - 0.42 * abs(sin(u * 12.5 + 1.2))) * on * (1 - over), 0.3);
  put(P, 1, 0.1, -0.15);
  F.mood = u < 0.18 || (u > 1.72 && u < 1.93) ? 'grit' : u < TOTAL.laugh - 0.17 ? 'haha' : 'chuckle';
  F.up = 0.5;
  for (let i = 0; i < 16; i++) {
    const born = 0.1 + i * 0.062,
      k = (u - born) / 1.0;
    if (k <= 0 || k >= 1) continue;
    const a = i * 2.4,
      w = 0.35 + 1.5 * k * (0.6 + 0.8 * rnd(i));
    dot(
      P,
      cos(a) * w * 0.9,
      1.35 + 3.1 * k - 0.9 * k * k + 0.1 * sin(u * 9 + i),
      sin(a) * w * 0.8,
      (0.13 + 0.24 * rnd(i, 1)) * ease(k * 6) * (k > 0.94 ? 1.25 : 1),
      'crown',
    );
  }
}
