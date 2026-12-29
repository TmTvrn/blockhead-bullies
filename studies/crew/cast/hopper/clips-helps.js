// He helps: a foot pump. Four pushes blow up a ball with a little one on it, the fourth is one too many.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { HIGH } from './model.js';
import { TAU } from './numbers.js';
import { put } from './pose.js';
import { around, onTreadle, pressed } from './pump.js';
import { LANDS, PLUG, POP, PUSH } from './times.js';
const { sin } = Math;

// Before each push he grows tall, then he falls into his leg with all he has; the last one is the hardest.
function pumping(P, u) {
  const down = pressed(u),
    up = PUSH.reduce((k, a, i) => k + (i > 2 ? 1.5 : 1) * beat(u, a - 0.34, a - 0.1, a - 0.03, a + 0.09), 0),
    { y, p } = onTreadle(u);
  P.h = HIGH + 0.3 + 0.75 * up - 0.45 * down;
  P.L0 += 0.35 * up - 0.45 * down;
  P.L1 += 0.45 * up - 0.3 * down;
  P.x = 0.25 + 0.4 * down;
  P.rz = -0.05 - 0.09 * down + 0.03 * up;
  P.rx = -0.12 * up + 0.16 * down;
  P.pad = 0.3 * down - 0.2 * up;
  put(P, 1, { y, p });
  P.jet1 = 0.3 * down;
}
// The ball is off, and he looks after it: down before his boots, and then over his head, all the way round on his axle.
function looksAfter(P, u) {
  const round = around(u),
    turn = tween(round, 0.36, 0.97),
    high = beat(round, 0.2, 0.45, 0.8, 1),
    s = u - LANDS;
  P.rx += 0.22 * beat(round, 0, 0.2, 0.25, 0.4) - (u < LANDS ? TAU * turn : 0);
  P.h += 1.1 * high;
  P.L0 += 0.7 * high;
  P.L1 += 0.7 * high;
  P.ry = -0.3 * beat(round, 0, 0.3, 0.36, 0.5);
  if (s > 0) P.rz += 0.07 * sin(s * 13) * (1 - tween(s, 0, 0.6));
}
export function helps(him, u) {
  const { P } = him,
    { F } = P,
    both = span(u, PUSH[3] + 0.42, POP, 0.12);
  P.help = u;
  pumping(P, u);
  if (u > POP) looksAfter(P, u);
  P.ry += 0.24 * (1 - tween(u, POP, POP + 0.3) + tween(u, LANDS - 0.05, LANDS + 0.2)) + 0.1 * both;
  const laugh = span(u, LANDS + 0.45, PLUG[1], 0.15) + span(u, PUSH[2] + 0.32, PUSH[3] - 0.34, 0.1);
  P.h += 0.07 * sin(u * 24) * laugh;
  P.rat = 0.25 * both;
  F.mood = until(
    u,
    'chuckle',
    PUSH[0] - 0.2,
    'grit',
    PUSH[0] + 0.3,
    'chuckle',
    PUSH[1] - 0.12,
    'grit',
    PUSH[1] + 0.3,
    'chuckle',
    PUSH[2] - 0.12,
    'grit',
    PUSH[2] + 0.26,
    'haha',
    PUSH[3] - 0.34,
    'smug',
    PUSH[3] - 0.06,
    'grit',
    PUSH[3] + 0.3,
    'shock',
    LANDS + 0.1,
    'dazed',
    LANDS + 0.45,
    'haha',
    PLUG[1],
    'chuckle',
  );
  F.look = u < POP || u > LANDS ? 0.75 : 0.9 * Math.cos(TAU * around(u));
  F.up = 0.1 + 0.3 * tween(u, PUSH[1], PUSH[3] + 0.3) * (u < POP ? 1 : 0);
  F.brow = both > 0.3 ? 1 : 0.3;
}
