// He helps: a wooden cart is stuck in the mud, a little one sits in it. He lets his ribbon out click by click and pushes.
// Free! It rides once round for joy, steers straight back into the mud and looks at him: again! He sighs, laughs, and winds up.
import { PI, abs, beat, max, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { IN, MUD, OUT, PLACE, PUSH, TOUCH } from './numbers.js';
import { cue, foot, keys, snap, step } from './pose.js';
import { CL, HELPS, rideAt } from './times.js';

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
    [5.2, -0.05],
    [5.9, 0],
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
  P.away = PLACE.away;
  P.aside = PLACE.aside;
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
  P.y += 0.06 * abs(sin(t * 9)) * span(s, 5.1, 5.8, 0.15) * P.calm;
  P.y += 0.14 * beat(s, 0.12, 0.2, 0.24, 0.42) - 0.12 * beat(s, 0.5, 0.64, 0.66, 0.85);
  P.rx += 0.13 * beat(s, 0.26, 0.44, 0.6, 0.8);
  F.up = -0.6 * hold * (1 - breath) - 0.7 * span(s, 0.3, 0.7, 0.1);
  F.mood = until(
    s,
    ...[
      'haha',
      0.12,
      'shock',
      0.5,
      'sleepy',
      0.78,
      'chuckle',
      CL[0],
      CL.some((at) => s > at && s < at + 0.12) ? 'stun' : 'grit',
      2.1,
    ],
    ...['shock', 2.72, 'grit', 3.32, 'rage', 3.5, 'manic', 3.9, 'yawn', 4.7, 'smug', 5.0, 'haha'],
  );
  F.brow = s > 2.1 && s < 2.72 ? 1 : hold > 0.3 ? 0.7 : 0;
  cue(P, 'free', s > 3.46 && s < 3.7);
  cue(P, 'mud', s > 0.12 && s < 0.5);
  cue(P, 'slip', s > 2.2 && s < 2.4);
  cue(P, 'heels', s > 3.92 && s < 4.1);
  CL.forEach((at, i) => cue(P, 'tug' + i, s > at && s < at + 0.12));
}
