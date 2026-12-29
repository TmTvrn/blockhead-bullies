// After "Big one!": it comes back for him.
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { BODY } from './model.js';
import { flight, slap } from './clips-big.js';
import { blob, hiccup, splash } from './drops.js';
import { BIG, GULP, SIDE, TOP, most } from './numbers.js';
import { HALF, both, cheeks, fade, hand, put, step } from './pose.js';
import { CLAPS, REC, TOTAL } from './times.js';
const { PI, abs, cos, exp, max, sin } = Math;

const HIGH = 1.4, // so high the bubble lifts him
  BEHIND = -1.1; // so far back he comes down
const LEFT_BOOT = [
    [0.02, 0.26, 0, 0],
    [2.1, 2.32, 0.88, 0.1],
    [2.56, 2.78, SIDE, 0],
  ],
  RIGHT_BOOT = [
    [2.33, 2.55, 0.88, 0],
    [2.79, 3.0, SIDE, 0],
  ];
// Where he is on his way to the side and back again.
const drift = (u) =>
  u < REC.stop ? SIDE * tween(u, REC.go + 0.05, REC.stop) : SIDE * (1 - tween(u, REC.plop + 0.15, REC.burst - 0.1));

// The bubble hangs over him, follows him when he sneaks away, and comes down.
function followsHim(P, u) {
  const ball = flight(TOTAL.strike + u),
    late = SIDE * (u < REC.stop + 0.3 ? tween(u, REC.go + 0.22, REC.stop + 0.24) : 1),
    y = ball.y - 0.75 * tween(u, 1.35, 2.0) + 0.1 * sin(u * 5) - 0.35 * tween(u, REC.go + 0.2, REC.stop + 0.2),
    down = clamp01((u - REC.plop + 0.22) / 0.22) ** 2;
  slap(P, TOTAL.strike + u);
  P.ball = {
    x: ball.x + late,
    y: mix(y, 6.0, down),
    z: ball.z,
    a: ball.a,
    r: BIG + 0.3 * down,
    d: (BIG + 0.3 * down) * (1 + 0.1 * tween(u, 1.0, 1.35) * (1 - tween(u, 1.38, 1.5))),
    re: 0,
    thin: 0.3 * down,
  };
}
const MOODS = [
  ...['haha', 0.4, 'smug', REC.plip, 'idle', REC.up, 'shock', REC.go],
  ...['grit', REC.stop, 'stun', REC.plop - 0.2, 'shock'],
];
// Dusts off his hands, chin up: three claps, now one hand on top and now the other. Job done. Then a drop falls on his crown, and he looks up.
function onHisFeet(P, u) {
  const { F } = P,
    x = drift(u),
    dust = span(u, 0.22, 1.3, 0.2),
    clap = most(CLAPS, (a) => beat(u, a - 0.08, a, a + 0.07, a + 0.18)),
    apart = 1 - clap,
    over = CLAPS.reduce((v, a, i) => mix(v, i % 2 ? -1 : 1, tween(u, a - 0.19, a - 0.08)), 0),
    seen = tween(u, REC.up, REC.up + 0.28),
    sneak = tween(u, REC.go - 0.1, REC.go + 0.1),
    caught = tween(u, REC.stop, REC.stop + 0.12),
    plip = beat(u, REC.plip, REC.plip + 0.05, REC.plip + 0.09, REC.plip + 0.3);
  step(P, 1, u, 0.05, 0.85, LEFT_BOOT, 0.34, 0.3 * sneak);
  step(P, 0, u, -0.1, -0.1, RIGHT_BOOT, 0.34, 0.3 * sneak);
  P.ry = -0.12 * tween(u, 0.05, 0.3) * (1 - tween(u, REC.up, REC.up + 0.3)) + 0.42 * sneak * (1 - caught);
  P.rx =
    -0.13 * tween(u, 0.1, 0.35) * (1 - seen) -
    0.34 * seen * (1 - sneak) +
    0.1 * sneak -
    0.3 * beat(u, REC.plop - 0.22, REC.plop - 0.1, REC.plop, REC.plop + 0.1);
  P.x = x + 0.1 * sin(u * 14) * sneak * (1 - caught);
  P.y =
    -0.08 -
    0.17 * clap * dust -
    0.2 * plip -
    0.36 * sneak +
    0.12 * abs(sin((u - REC.go) * 13.6)) * sneak * (1 - caught) -
    0.15 * caught;
  P.s1 = 0.05 + 0.32 * seen * (1 - sneak) - 0.05 * plip;
  cheeks(P, 0);
  P.rz = 0.09 * sin(u * 14) * sneak * (1 - caught);
  for (let i = 0; i < 2; i++)
    hand(
      P,
      i,
      dust,
      [0.17 + 1.15 * apart, 0.14 - sides[i] * over * (0.16 + 0.34 * apart), 2.15 - 0.25 * apart],
      [0.05, 0.6, 0.8],
      [-1, 0.1 * sides[i], 0],
      0.0,
      0.05 + 0.2 * apart,
    );
  both(P, tween(u, REC.up + 0.1, REC.up + 0.4), [1.75, 0.62, 1.6], [-0.3, 0.5, 0.8], [-0.1, -0.9, 0.35], 0.9, 0.05);
  both(
    P,
    beat(u, REC.plop - 0.25, REC.plop - 0.08, REC.plop, REC.plop + 0.1),
    [2.0, 2.3, 1.1],
    [0.2, 0.9, 0.1],
    [-0.2, 0.4, 0.8],
    0,
    0.4,
  );
  F.mood = until(u, ...MOODS);
  F.up = until(u, 0, REC.plip, 1, REC.stop, 0, REC.plop - 0.2, 1);
  F.look = u > REC.go && u < REC.stop ? 0.9 : 0;
  F.brow = u > REC.go ? 1 : 0;
  P.shake = 0.5 * caught;
  followsHim(P, u);
  // A drop lets go of it and lands on his crown.
  const f = (u - 1.12) / (REC.plip - 1.12);
  if (f > 0 && f < 1) blob(P, 0.5, mix(TOP + 0.95, 5.3, f * f), 0.75, 0.1, 0.17, 0.1);
  P.wet = u > REC.plip ? 0.35 : 0;
}
// Inside. He is sucked up like a ball, the last boot slips in after him. Then he hangs there with full cheeks, goes over once, holds
// his breath upside down as long as he can (it is his job), comes round, and has to let go.
function inside(P, u) {
  const { F, t } = P,
    x = drift(u),
    w = u - REC.plop,
    s = tween(w, 0.0, 0.24),
    up = HIGH * tween(w, 0.02, 0.4),
    boots = [tween(w, 0.4, 0.52), tween(w, 0.1, 0.3)],
    over = tween(w, 0.92, 1.24),
    round = tween(w, 1.92, 2.22),
    hold = over * (1 - round),
    out = tween(w, 2.32, 2.5),
    a = w * 5;
  P.x = x;
  P.lift = up + 0.02;
  P.y = up;
  P.flip = PI * (over + round) + 0.1 * sin(w * 9) * hold;
  P.rz = 0.14 * sin(w * 4) * s * (1 - hold);
  P.rx = -0.1 * s + 0.16 * hold;
  P.ry = 0.3 * sin(w * 2.6) * s * (1 - hold);
  cheeks(P, 1.15 * s + 0.08 * sin(t * 40) * hold - 1.7 * out);
  P.s1 = 0;
  P.goo = 0.1;
  P.wet = 0.35;
  for (let i = 0; i < 2; i++) {
    const k = boots[i],
      y = 0.8 * k;
    put(
      P,
      i,
      0.02,
      0.28 * k + 0.1 * sin(a + i * PI) * s,
      up + y + (i ? 0 : -0.3 * s * (1 - k)),
      (i ? 0 : 0.7 * s * (1 - k)) - 0.15 * k,
      0.2,
      0,
    );
    P[HALF[i].fx] += x;
    hand(P, i, s, [1.62, 0.02 + 0.1 * sin(a + i * PI), 1.45], [-0.25, 0.75, 0.5], [-0.6, 0, -0.8], 1.25);
  }
  F.mood =
    w < 0.5
      ? 'shock'
      : w < 0.95
        ? 'grit'
        : w < 1.3
          ? 'shock'
          : w < 2.3
            ? w > 1.55 && w < 1.63
              ? 'blink'
              : hold > 0.5
                ? 'stun'
                : 'grit'
            : 'bellow';
  if (hold > 0.9 && w > 1.5) F.mood = 'shock';
  F.look = hold > 0.5 ? 0 : sin(w * 6);
  F.up = 0;
  F.brow = 1;
  const r = mix(BIG + 0.3, GULP, tween(w, 0, 0.2)) + 0.32 * out;
  P.ball = {
    x,
    y: mix(6.0, BODY + 1.2 + up, tween(w, 0, 0.16)),
    z: 0,
    hug: tween(w, 0.05, 0.3),
    r,
    d: r,
    re: 0,
    thin: mix(0.3, 0.92, tween(w, 0, 0.3)),
  };
  P.shake = 0.7 * tween(w, 1.6, 1.9) * hold + 0.9 * tween(w, 2.2, 2.4);
}
// It bursts. He stays in the air for as long as it takes to look at you.
function falls(P, u) {
  const { F } = P,
    w = u - REC.burst,
    fall = clamp01((w - 0.2) / (REC.land - REC.burst - 0.2)) ** 2,
    up = HIGH + 0.02;
  P.y = mix(up, -1.66, fall);
  P.z = BEHIND * fall;
  P.lift = max(0, up * (1 - fall)) + 0.01;
  const z = mix(0.2, 1.75 + BEHIND, fall),
    y = mix(up + 0.8 - 0.6 * tween(w, 0, 0.18), 0.08, fall);
  for (let i = 0; i < 2; i++) put(P, i, 0.32 * fall, z, y, -0.9 * fall, 0.2 + 0.14 * fall);
  P.sit = tween(w, 0.06, REC.land - REC.burst);
  both(P, 1, [2.5, mix(1.6, 2.5, fall), 0.9], [0.5, 0.8, 0.2], [-0.2, 0.2, 0.9], 0.0, 0.4);
  cheeks(P, -0.5);
  F.mood = w < 0.2 ? 'stun' : 'shock';
  F.up = 0;
  P.rx = 0.05;
}
// Up again: rock back, hands on the floor, one boot in, then the other, and push. The head comes last.
function onHisSeat(P, u) {
  const { F } = P,
    l = u - REC.land,
    n = u - REC.rise,
    stands = tween(n, 0.44, 1.04),
    sit = 1 - stands,
    hit = exp(-l * 6),
    hic = beat(u, REC.hic - 0.06, REC.hic, REC.hic + 0.03, REC.hic + 0.2),
    rock = beat(n, 0, 0.17, 0.22, 0.42),
    lean = beat(n, 0.24, 0.52, 0.72, 1.12),
    press = tween(n, 0.1, 0.28) * (1 - tween(n, 0.74, 1.0)),
    pull = [tween(n, 0.22, 0.44), tween(n, 0.4, 0.62)],
    settle = beat(n, 0.94, 1.06, 1.08, 1.26);
  P.z = BEHIND * (1 - tween(n, 0.4, 0.92));
  P.sit = sit;
  P.y = mix(-0.05, -1.66 + 0.32 * max(0, sin(l * 13)) * hit, sit) - 0.1 * settle;
  for (let i = 0; i < 2; i++) {
    const k = pull[i];
    put(
      P,
      i,
      0.32 * (1 - k),
      (1.75 + BEHIND) * (1 - k),
      0.02 * (1 - k) + 0.34 * sin(PI * k),
      -0.95 * (1 - k),
      0.14 + 0.2 * (1 - k),
    );
  }
  P.rx =
    (-0.16 + 0.12 * cos(l * 9) * hit) * (1 - tween(n, 0.2, 0.5)) +
    0.06 * tween(l, 0.3, 0.7) * sit -
    0.2 * rock +
    0.4 * lean -
    0.05 * settle;
  P.rz = 0.1 * sin(l * 11) * hit + 0.05 * (pull[0] - pull[1]);
  P.s1 = 0.36 * hit * max(0, cos(l * 16)) + 0.3 * hic;
  P.y += 0.12 * hic;
  cheeks(P, -0.75 + 0.6 * hic + 0.35 * press + 0.8 * tween(n, 0.7, 1.15));
  P.s1 += 0.1 * settle;
  both(P, 1 - tween(n, 0.0, 0.2), [2.2, -0.95, 1.0], [0.25, -0.35, 0.9], [-0.2, -1, -0.1], 0.35, 0.2);
  both(P, press, [2.2, 0.4 - BODY - P.y, 0.25], [0.12, -0.55, 0.8], [-0.1, -0.9, -0.5], 0.1, 0.3);
  P.shake = 0.6 * press * (1 - stands);
  hiccup(P, (u - REC.hic) / (REC.pop - REC.hic), 0.2);
  F.mood =
    l < 0.5
      ? 'dazed'
      : u < REC.hic - 0.08
        ? 'sleepy'
        : u < REC.pop - 0.04
          ? 'shock'
          : u < REC.pop + 0.2
            ? 'stun'
            : n < 1.05
              ? 'grit'
              : 'idle';
  F.up = u > REC.hic ? 1 - 1.6 * tween(u, REC.hic + 0.2, REC.pop) : -0.3;
  F.brow = 0.8;
}
// What it leaves on him runs down and dries while he gets up.
function wetAllOver(P, u) {
  const w = u - REC.burst;
  splash(P, w, 0, BODY + 1.2 + HIGH + 0.02, 0.12, GULP, 20, 2.0);
  P.dome = tween(u, REC.rise + 0.75, TOTAL.recover - 0.1);
  P.coat = w > 0.05 ? 1 - tween(u, REC.rise - 0.2, TOTAL.recover - 0.12) : 0;
  P.wet = P.coat > 0 || w < 0.05 ? w : 0;
}

// One story in four places: on his feet, in the bubble, in the air, on his seat. Each begins in the pose in which the one before ended.
const PLACES = [
  { till: REC.plop, how: onHisFeet, soft: 0 },
  { till: REC.burst, how: inside, soft: 0.16 }, // so many seconds he takes to get into it
  { till: REC.land, how: falls, soft: 0.1 },
  { till: Infinity, how: onHisSeat, soft: 0.13 },
];
function play(P, u, how) {
  P.dome = 0;
  how(P, u);
  if (u >= REC.burst) wetAllOver(P, u);
}
export function home({ P }, u) {
  let n = 0;
  while (u >= PLACES[n].till) n++;
  const { how, soft } = PLACES[n],
    last = PLACES[n - 1];
  if (!last || u >= last.till + soft) return play(P, u, how);
  const before = { ...P, F: { ...P.F }, dots: [], blobs: [] };
  play(before, last.till - 1e-4, last.how);
  P.ball = before.ball; // the bubble stays for a moment after it has burst
  play(P, u, how);
  fade(P, before, 1 - ease((u - last.till) / soft));
}
