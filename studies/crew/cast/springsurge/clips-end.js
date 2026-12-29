// He gives up, he is knocked out.
import { beat, max, min, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { LONG } from './band.js';
import { IN, OUT, TAU } from './numbers.js';
import { cue, feet, keys, snap, step } from './pose.js';
import { spill } from './spill.js';
import { DIE, SUR } from './times.js';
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
