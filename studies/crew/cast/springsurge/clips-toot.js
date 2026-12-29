// Second trick: he blows his ribbon like a party whistle. Toot. Toot. The third one comes back.
import { beat, min, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { IN, OUT } from './numbers.js';
import { cue, feet, foot, limp, sprawl } from './pose.js';
import { GULP, SLAP } from './times.js';

// Second trick: he blows his ribbon like a party whistle. Toot. Toot. The third one comes back.
export function inhale(him, s, grow = 0) {
  const { P } = him,
    { F } = P;
  const x = clamp01(s / 0.8),
    u = 0.45 * ease(x) + 0.55 * x,
    more = grow * x ** 3,
    dip = grow * ease((s - 0.72) / 0.07);
  P.rx = -0.2 * u;
  P.y += 0.16 * u;
  P.fr = 0.14 * u;
  P.q = mix(IN, 0.35, u);
  P.out = mix(OUT, 3.3, u);
  P.air = u;
  P.up = -1.1 * u;
  P.tight = u;
  P.wind = 0.1 + 0.25 * u;
  P.shake = 0.8 * u + 1.5 * more * (1 - dip);
  P.fr += 0.13 * more - 0.16 * dip;
  P.y += 0.16 * more - 0.2 * dip;
  P.rx -= 0.07 * more - 0.13 * dip;
  P.wind += 0.1 * more;
  feet(P, { p: 0.24 }, more * (1 - dip));
  F.mood = s < 0.3 ? 'chuckle' : 'grit';
  F.brow = -0.6;
}
const toot = (s, a, long, stay) => clamp01((s - a) / 0.12) ** 0.6 * (1 - ease((s - a - stay) / 0.16)) * long;

// The first is short and cheeky. The second is long and proud, up on his toes, and wobbles at its end.
export function toots(him, s) {
  const { P } = him,
    { F } = P;
  inhale(him, 0.8);
  const a = toot(s, 0.02, 2.2, 0.12),
    b = toot(s, 0.37, 4.5, 0.36),
    q = a + b,
    k = min(1, q / 4),
    kb = min(1, b / 4.5),
    wob = kb * ease((s - 0.52) / 0.1) * sin((s - 0.5) * 34);
  P.q = 0.35 + q + 0.14 * wob;
  P.out = 3.3 + q * 0.92;
  P.up = mix(-1.1, 0.05, min(1, k * 1.6)) + 0.12 * kb + 0.1 * wob;
  P.rx = mix(-0.2, 0.16, k) - 0.1 * kb;
  P.z = 0.24 * k;
  P.y = mix(P.y, 0.02, k) + 0.36 * kb;
  P.fr = 0.14 - 0.2 * k;
  P.wind = 0.35 * (1 - k);
  P.rz = 0.13 * min(1, a / 2.2) + 0.03 * wob;
  foot(P, 1, { p: -0.2 }, min(1, a / 2.2));
  feet(P, { p: 0.42 }, kb);
  cue(P, 'toot1', s < 0.3);
  cue(P, 'toot2', s > 0.37);
  F.mood = k > 0.3 ? (b > a ? 'bellow' : 'chuckle') : 'grit';
  F.brow = -0.6;
  if (him.lost) {
    const gap = span(s, 0.18, 0.36, 0.05) + span(s, 0.8, 1.04, 0.06);
    if (gap > 0.4) F.mood = 'shock';
    F.up = -0.9 * gap;
    F.brow = mix(-0.6, 1, gap);
    P.rx += 0.12 * gap;
    cue(P, 'puff1', s < 0.3);
    cue(P, 'puff2', s > 0.37);
  }
}
export function slap(him, p) {
  const { P } = him,
    { F } = P;
  const r = p * SLAP,
    s = r - GULP,
    big = ease(r / 0.26) * (1 - ease(s / 0.06));
  inhale(him, 0.8);
  const go = clamp01(s / 0.16) ** 0.7,
    back = ease((s - 0.3) / 0.16),
    hit = s - 0.44,
    o = clamp01(hit / 0.09),
    daze = ease(hit / 0.2) * (1 - ease((s - 1.55) / 0.35)),
    fall = ease((s - 0.62) / 0.4);
  P.up = mix(mix(-1.1, -0.6, big), 1.7, go);
  P.q = 0.35 + 3.6 * go * (1 - back) + 0.75 * back - 0.1 * big;
  P.out = 3.3 + 3.2 * go * (1 - back) + 0.5 * back - 0.2 * big;
  P.air = 1 - fall;
  P.rx = mix(-0.2 - 0.13 * big, 0.06, go) - 0.34 * beat(hit, 0, 0.06, 0.12, 0.6);
  P.y = mix(0.1 + 0.36 * big, -0.05, o);
  feet(P, { p: 0.4 }, big);
  P.shake = 1 - go;
  P.fr = (0.14 + 0.16 * big) * (1 - o);
  P.q = mix(P.q, 1.7, fall);
  P.out = mix(P.out, 4.4, fall);
  P.zf = mix(1, 1.6, fall);
  limp(P, s * 1.4, sprawl(P, s, 0.5, 1.5), daze);
  P.dizzy = daze * ease((hit - 0.1) / 0.2);
  const end = ease((s - 1.68) / 0.3);
  P.q = mix(P.q, IN, end);
  P.out = mix(P.out, OUT, end);
  P.zf = mix(P.zf, 1, end);
  P.wind = 0.1 * end + (0.35 + 0.25 * big) * (1 - go);
  P.y += 0.1 * beat(s, 1.84, 1.96, 2.0, 2.14);
  cue(P, 'toot3', s > 0 && s < 0.3);
  cue(P, 'nose', hit > 0 && hit < 0.5);
  F.mood =
    s < -0.02
      ? r < 0.1
        ? 'chuckle'
        : 'wink'
      : s < 0.2
        ? 'bellow'
        : s < 0.44
          ? 'shock'
          : s < 0.8
            ? 'stun'
            : s < 1.65
              ? 'dazed'
              : s < 1.98
                ? 'sniff'
                : 'smug';
  F.up = s < 0.44 && s > 0.15 ? 0.9 : 0;
  if (s < 0) F.brow = 0.8;
  if (him.lost) {
    const blow = beat(s, 0, 0.1, 0.34, 0.56);
    P.rx += 0.34 * beat(hit, 0, 0.06, 0.12, 0.6) + 0.2 * blow;
    P.y -= 0.1 * blow;
    P.shake += 1.2 * blow;
    P.rz += 0.09 * blow * sin(s * 22);
    F.up = 0;
    if (s >= 0.2 && s < 0.5) F.mood = 'grit';
    cue(P, 'puff3', s > 0 && s < 0.5);
  }
}
