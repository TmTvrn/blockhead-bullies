// He gives up, he helps, he is knocked out.
import { PI, abs, beat, max, min, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { LONG } from './band.js';
import { IN, MUD, OUT, PUSH, TAU, TOUCH } from './numbers.js';
import { cue, feet, foot, keys, snap, step } from './pose.js';
import { spill } from './spill.js';
import { CL, DIE, HELPS, SUR, rideAt } from './times.js';
const { hypot } = Math;

// The spring swells him: three jerks, each one bigger and higher on his toes. Then nothing moves at all for two pictures. Then all of it.
export function die(him, p) {
  const { P } = him,
    { F } = P;
  const s = p * DIE,
    J3 = [0.08, 0.29, 0.47],
    quiet = ease((s - 0.63) / 0.04);
  let big = 0,
    toe = 0,
    jump = 0;
  J3.forEach((at, i) => {
    const n = (i + 1) / 3;
    big += snap(s, at) / 3;
    toe += n * beat(s, at, at + 0.05, at + 0.09, at + 0.19 + (i === 2 ? 9 : 0));
    jump += n * beat(s, at, at + 0.05, at + 0.07, at + 0.17);
    cue(P, 'jerk' + i, s > at && s < at + 0.1);
  });
  P.die = max(0, s - 0.8);
  P.shake = (0.5 + 2.4 * big) * (1 - quiet);
  P.fr = 0.42 * big + 0.05 * jump;
  P.y += 0.42 * toe - 0.1 * big * (1 - toe);
  P.rx = -0.14 * jump - 0.05 * big;
  feet(P, { p: 0.44, x: -0.16 }, toe);
  P.rz = 0.1 * jump * sin(s * 15 + 1) * P.calm;
  P.q = IN + 1.3 * jump + 0.25 * big;
  P.out = OUT + 1.2 * jump;
  P.zf = 1.1 + 0.4 * big;
  P.spin = -4 * clamp01(s / 0.66) ** 2.4;
  P.wind = 0.1 - 0.4 * big;
  F.mood = s < 0.7 ? 'shock' : 'ko';
  F.glow = 0.8 * big + 0.2 * ease((s - 0.66) / 0.1);
  F.brow = 1;
}

// One last curl is left in it. He pulls it up before his eyes like a blanket.
export function surrender(him, p) {
  const { heapWas, heap, P } = him,
    { F } = P;
  // A start and a look at the hero, then he ducks and the ribbon snaps up behind him. He shivers in short bouts and holds his breath between them; the steel before his face follows a little later.
  const raw = p * SUR,
    late = him.lost ? 0.36 * max(clamp01(2.6 - him.spilled.before), clamp01(hypot(heapWas[0], heapWas[1]))) : 0,
    s = raw - late * (1 - clamp01((raw - 4.1) / 0.7)),
    start = beat(s, 0, 0.05, 0.09, 0.2),
    duck = ease((s - 0.1) / 0.18),
    up = keys(s, [
      [0.15, 0],
      [0.34, 1],
    ]),
    over = beat(s, 0.24, 0.35, 0.36, 0.52),
    peek = span(s, 1.4, 2.05, 0.18),
    bout = (span(s, 0.5, 0.88, 0.08) + 0.7 * span(s, 1.06, 1.3, 0.08) + 0.8 * span(s, 2.2, 2.55, 0.08)) * P.calm,
    sh = (x) => sin(x * TAU * 10) * bout;
  // Down to his eyes, and there it waits while he looks over it. Then the steel sinks by its own weight, faster and faster, and knocks once.
  const peep = ease((s - 2.62) / 0.22),
    sink = clamp01((s - 3.14) / 0.36) ** 1.9,
    open = clamp01((s - 3.4) / 0.24) ** 1.5,
    knock = 0.07 * hop(clamp01((s - 3.64) / 0.2)),
    low = ease((s - 3.08) / 0.6),
    weak = beat(s, 4.0, 4.2, 4.24, 4.52) + 0.35 * beat(s, 4.24, 4.32, 4.34, 4.5),
    breath = beat(s, 3.86, 4.22, 4.3, 4.78),
    hide = up * (open < 1 ? 1 : 0);
  P.off = 99;
  P.out = LONG;
  P.q = 2.5;
  P.zf = 1.75;
  P.pile = 1;
  P.free = 1;
  P.wind = 0.012 * sin(s * 7);
  P.shake = 0;
  P.raise = max(hide, knock, 0.085 * weak);
  P.drop = 1.5 * peek + 1.62 * peep * (1 - peek) + 1.7 * sink - 0.2 * over;
  P.melt = s < 3.64 ? open : 0;
  P.tip = 0.66 * peek;
  P.ring = 0.05 * weak;
  P.shiver = 0.022 * sh(s - 0.04) + 0.03 * sin(s * 40) * over;
  P.y += 0.12 * start;
  P.z = -0.3 * start;
  P.y = mix(P.y, -0.3, duck) + 0.17 * low + 0.06 * peek + 0.04 * peep * (1 - low) + 0.12 * breath;
  P.rx = -0.17 * start + mix(P.rx, 0.18, duck) - 0.11 * low - 0.1 * breath;
  P.rz = 0.024 * sh(s) - 0.09 * peek;
  P.x = 0.1 * peek;
  feet(P, { p: -0.2 }, start);
  step(P, s, 0.12, 0, { x: -0.14, w: -0.22 }, 0.1, 0.1, 0);
  step(P, s, 0.2, 1, { x: -0.14, w: -0.22 }, 0.1, 0.1, 0);
  P.ry = 0.07 * peek;
  F.mood =
    up < 0.5 ? 'shock' : hide > 0.6 && peek < 0.4 && peep < 0.4 ? 'blink' : s > 4.38 && s < 4.5 ? 'blink' : 'shock';
  F.brow = 1;
  F.k = 1;
  F.look = peek > 0.4 ? 0.7 * sin((s - 1.4) * 8) : 0;
  F.up = 0.3 * peep * (1 - low) - 0.8 * span(s, 3.3, 3.92, 0.2) + 0.45 * ease((s - 3.9) / 0.14);
  P.sad = ease((s - 2.7) / 0.15);
  cue(P, 'lie', s > 3.64 && s < 3.8);
  // Straight after the blow the spring is still on its way out: the rest of it goes in one gush while he stares down at it, and only then he hides.
  if (late > 0) {
    const g = clamp01(raw / (late + 0.06)),
      stare = 1 - ease((raw - late) / 0.1),
      home = 1 - ease(g);
    for (let i = 0; i < 3; i++) heap[i] = heapWas[i] * home;
    if (g < 1) {
      P.out = OUT;
      P.q = IN;
      P.zf = 1;
      spill(him, mix(min(him.spilled.before, 2.7), 2.7, g));
      P.fall += 2 * g * g;
    }
    F.up -= 0.9 * stare;
    P.rx += 0.13 * stare * ease(raw / 0.12);
    P.sigh = stare;
    P.shake = 0.8 * stare;
    cue(P, 'flop', g > 0.8 && g < 1);
  }
}
// Mended, and careful. Two small clicks, a big one that slips away from him. He is frightened, sets his feet, holds his breath. Then the last one, with all of him.
const PUSHED = [
    [0.94, 0],
    [1.1, 0.16],
    [1.25, 0.11],
    [1.4, 0.11],
    [1.5, 0.29],
    [1.64, 0.23],
    [1.86, 0.23],
    [2.0, 0.62],
    [2.14, 0.6],
    [2.24, 0],
    [3.34, 0],
    [3.66, 2],
  ],
  LEAN = [
    [0.62, 0],
    [0.9, 0.1],
    [1.05, 0.12],
    [1.12, 0.2],
    [1.4, 0.18],
    [1.48, 0.27],
    [1.86, 0.25],
    [1.96, 0.36],
    [2.12, 0.35],
    [2.22, 0.1],
    [2.34, -0.1],
    [2.7, -0.02],
    [3.12, 0.1],
    [3.27, -0.04],
    [3.34, -0.04],
    [3.45, 0.38],
    [3.84, 0.36],
    [3.94, -0.05],
  ];
export function helps(him, p, t) {
  const { P } = him,
    { F } = P;
  const s = p * HELPS,
    on = ease((s - 0.62) / 0.26),
    back = ease((s - 4.2) / 0.6),
    dropped = ease((s - 3.84) / 0.09),
    c = clamp01(keys(s, PUSHED)),
    slip = beat(s, 2.13, 2.23, 2.27, 2.55),
    dip = beat(s, 3.16, 3.27, 3.33, 3.4),
    thrust = ease((s - 3.34) / 0.13),
    hold = on * (1 - dropped),
    puff = span(s, 3.98, 4.6, 0.2),
    breath = span(s, 2.72, 3.4, 0.2);
  let click = 0;
  for (const at of CL) click += snap(s, at) / 4;
  const brace = ease((s - 2.5) / 0.3) * (1 - thrust);
  // The steel stays on the cart for as long as it pushes, whatever his body does.
  P.cart = 1;
  P.cu = s;
  P.hold = ease((s - 0.72) / 0.2) * (1 - ease((s - 4.0) / 0.5));
  P.want = MUD + c * PUSH - TOUCH;
  const k = max(0.3 * c, thrust) * (1 - back);
  P.q = IN + 0.4 * on * (1 - back) + 2.2 * k;
  P.out = OUT + 0.5 * on * (1 - back) + 2.4 * k;
  P.zf = mix(1, 1.8, ease((s - 3.84) / 0.12) * (1 - back));
  P.wind = 0.1 + 0.125 * 4 * (on - click) * (1 - back);
  P.shake = 0.22 + (0.3 + 0.9 * c) * hold * (1 - slip) + 0.9 * breath * (s < 3.3 ? 1 : 0);
  // Further over with every click; at the slip he falls after it with a jolt, at the thrust all of him goes.
  const lean = keys(s, LEAN);
  P.rx = lean - 0.1 * puff;
  P.z = 1.15 * lean + 0.24 * thrust * (1 - dropped) + 0.05 * on * (1 - dropped);
  P.y =
    0.05 +
    0.3 * hold * (1 - slip) -
    0.34 * dip -
    0.16 * brace +
    0.04 * breath * (1 - dip) -
    0.14 * beat(s, 3.86, 3.95, 3.98, 4.2) -
    0.16 * puff;
  P.fr = 0.14 * breath + 0.1 * thrust * (1 - dropped) - 0.06 * puff;
  P.rz = 0.03 * sin(s * 10) * hold * P.calm + 0.07 * slip;
  // On his toes for the clicks, flat on his heels at the slip, one boot forward and one back for the last.
  const toe = on * (1 - ease((s - 2.12) / 0.08));
  foot(P, 0, { p: 0.4 }, toe);
  foot(P, 1, { p: 0.4 }, toe);
  step(P, s, 2.62, 1, { z: 0.42, x: 0.04, w: 0.05 }, 0.14, 0.24, 0.6);
  step(P, s, 2.9, 0, { z: -0.3, x: 0.06, w: 0.15 }, 0.14, 0.24, 0.6);
  foot(P, 0, { p: 0.62 }, thrust * (1 - dropped));
  foot(P, 1, { p: 0.16 }, thrust * (1 - dropped));
  step(P, s, 4.62, 0, { z: 0, x: -0.1, w: -0.1 }, 0.14, 0.18, 0.7);
  step(P, s, 4.9, 1, { z: 0, x: -0.1, w: -0.1 }, 0.14, 0.18, 0.7);
  P.sigh = puff;
  const go = rideAt(s),
    look = go >= 0.12 && go < 1 ? sin(((go - 0.12) / 0.88) * PI) : 0;
  F.look = 0.8 * look;
  P.ry = 0.26 * look;
  P.y += 0.06 * abs(sin(t * 9)) * (s > 5.1 && s < 5.9 ? 1 : 0) * P.calm;
  P.y += 0.14 * beat(s, 0.12, 0.2, 0.24, 0.42);
  P.rx += 0.13 * beat(s, 0.26, 0.44, 0.6, 0.8);
  F.up = -0.6 * hold * (1 - breath) - 0.7 * span(s, 0.3, 0.7, 0.1);
  F.mood =
    s < 0.12
      ? 'haha'
      : s < 0.56
        ? 'shock'
        : s < 0.86
          ? 'sniff'
          : s < 2.1
            ? CL.some((at) => s > at && s < at + 0.12)
              ? 'stun'
              : 'grit'
            : s < 2.72
              ? 'shock'
              : s < 3.32
                ? 'grit'
                : s < 3.5
                  ? 'rage'
                  : s < 3.9
                    ? 'manic'
                    : s < 4.7
                      ? 'yawn'
                      : s < 5.0
                        ? 'smug'
                        : 'haha';
  F.brow = s > 2.1 && s < 2.72 ? 1 : hold > 0.3 ? 0.7 : 0;
  cue(P, 'free', s > 3.46 && s < 3.7);
  cue(P, 'mud', s > 0.12 && s < 0.5);
  cue(P, 'slip', s > 2.2 && s < 2.4);
  cue(P, 'heels', s > 3.92 && s < 4.1);
  CL.forEach((at, i) => cue(P, 'tug' + i, s > at && s < at + 0.12));
}
