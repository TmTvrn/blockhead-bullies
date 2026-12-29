// Waltz! One, two, SWISH. Three bars, a third of a turn on every third beat, and a bow that nobody claps for.
import { PI, beat, max, min, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { TAU, THIRD } from './numbers.js';
import { cue, lean, put } from './pose.js';
import { BARAT, BEAT, RUNUP } from './times.js';
const { atan2, exp } = Math;

const BARS = [
  [0, 0],
  [0.62, 0.35],
  [-0.95, 1.05],
  [0, 1.95],
];
const SIZE = [0.6, 1, 1.5];
const ROUND = [THIRD, THIRD, THIRD + TAU];
const LONG = [0.13, 0.16, 0.36];
export function waltz({ P }, u) {
  const { F } = P,
    bar = u < BARAT[1] ? 0 : u < BARAT[2] ? 1 : 2,
    big = SIZE[bar],
    R = RUNUP[bar],
    s = u - BARAT[bar],
    fin = u - BARAT[3],
    [ax, az] = BARS[bar],
    [bx, bz] = BARS[bar + 1],
    lead = bar === 1 ? 0 : 1,
    st = (i) => clamp01((s - (i === lead ? 0.02 : BEAT + 0.02)) / (BEAT * 0.82));
  for (const i of [0, 1]) {
    const k = st(i),
      e = ease(k);
    put(P, i, mix(ax, bx, e) - sides[i] * 0.2, mix(az, bz, e), 0.32 * sin(PI * k), 0.45 * sin(PI * k), sides[i] * 0.45);
    cue(P, 'step' + bar + i, k >= 1);
  }
  const go = ease(s / (2 * BEAT)),
    way = atan2(bx - ax, bz - az),
    load = big * beat(s, BEAT * 0.7, BEAT * (R - 0.3), BEAT * (R - 0.05), BEAT * (R + 0.12)),
    hit = s - R * BEAT,
    turn = LONG[bar],
    swing = ease(hit / turn),
    off = bar === 2 ? beat(hit, 0.06, 0.24, 0.3, 0.48) : 0,
    one = beat(s, 0, BEAT * 0.5, BEAT * 0.9, BEAT * 1.7);
  P.x = mix(ax, bx, go);
  P.z = mix(az, bz, go);
  lean(P, (0.1 + 0.1 * big) * one - 0.1 * load + 0.14 * big * beat(hit, 0, 0.1, 0.16, 0.34), way);
  P.lx += 0.27 * off;
  P.x += 0.2 * off;
  P.dy = -0.18 * big * one - 0.28 * load + 0.3 * min(1, big) * beat(hit, -0.02, 0.08, 0.18, 0.34);
  for (const i of [0, 1]) if (hit > 0) P['p' + i] = 0.45 * beat(hit, 0, 0.08, 0.18, 0.32);
  if (off > 0) {
    P.y0 = 0.75 * off;
    P.x0 -= 0.5 * off;
    P.p0 = -0.2 * off;
    P.p1 *= 0.5;
  }
  P.spin =
    THIRD * bar -
    0.6 * load +
    ROUND[bar] * swing +
    0.12 * sin(max(0, hit) * 30) * exp(-max(0, hit) * 9) * (hit > turn ? 1 : 0);
  P.open = 1 - 0.63 * load - 0.2 * one + (hit > 0 ? 0.1 : 0);
  P.tx = -0.05 * sin(way) * load;
  P.hy = 0.12 * sin(way) * one;
  P.w = hit > 0 && hit < turn + 0.03 ? 14 + 5 * bar : 0;
  P.gap =
    0.25 * load +
    (hit > 0 ? ease(hit / 0.06) * (1 - ease((hit - turn) / 0.05)) + 0.3 * beat(hit - turn, 0.06, 0.1, 0.12, 0.18) : 0);
  cue(P, 'seam' + bar, hit > turn + 0.05);
  cue(P, 'swish' + bar, hit > 0.01);
  if (bar === 2) cue(P, 'swish3', hit > 0.17);
  F.mood = off > 0.45 ? 'shock' : hit > 0 ? (bar ? 'bellow' : 'smug') : load > 0.4 ? 'grit' : 'smug';
  F.brow = -0.7 * load;
  F.look = 0.7 * sin(way) * one;
  if (fin > 0) {
    const back = clamp01((fin - 0.92) / 0.6),
      bow = beat(fin, 0.1, 0.3, 0.55, 0.8);
    P.spin = THIRD * 3 + TAU;
    P.open = 1 - 0.8 * bow;
    P.dy = -0.4 * bow;
    P.lx = 0;
    P.lz = 0.44 * bow - 0.08 * ease(fin / 0.1) * (1 - bow);
    P.x = 0;
    P.z = 1.95 * (1 - back);
    P.w = 0;
    P.hy = 0;
    for (const i of [0, 1]) {
      const q = clamp01(back * 1.6 - (i ? 0.6 : 0));
      put(
        P,
        i,
        -sides[i] * mix(0.2, 0.23, back),
        1.95 * (1 - ease(q)) - (i ? 0 : 0.7 * bow),
        0.36 * sin(PI * q) +
          (i ? 0 : 0.2 * (sin(PI * clamp01((fin - 0.1) / 0.2)) + sin(PI * clamp01((fin - 0.57) / 0.22)))),
        (i ? 0 : 0.5 * bow) + 0.3 * sin(PI * q),
        sides[i] * mix(0.45, 0.5, back),
      );
    }
    F.mood = fin < 0.62 ? 'smug' : fin < 1.0 ? 'idle' : 'smug';
    F.brow = fin > 0.6 && fin < 1 ? 0.6 : 0;
    F.up = 0.7 * bow;
  }
}
