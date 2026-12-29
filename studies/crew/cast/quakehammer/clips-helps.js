// He helps with the harvest. A soft pat beside a tuft, and the root hops out: one into the basket, one onto a head. The third does not come. He pats, pats again, bends down and looks. Then a real knock,
// his attack made small: root, basket, little ones and he himself hop into the air, and the fattest root of all lands on his own head. He gives it away with a nod.
import { beat, max, min, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { BOTTOM } from './model.js';
import { cue, go, toWrist } from './pose.js';
import { KNOCK, PATS } from './times.js';
const { abs, cos } = Math;

export const TURN = 0.3, // he and the garden stand a little turned, so that the row runs across the picture
  BACK = 1.35, // and he a step behind it
  STANCE = [-BACK * sin(TURN), -BACK * cos(TURN), TURN],
  CAUGHT = 5.2, // the fat one is on his head
  NOD = 5.72;
const OVER = [-1.25, 1.25, 0, 0], // how far to the side he pats
  HIGH = 0.5; // so high the slab waits

// Where the head is, over the floor: from one pat to the next, and down on it.
function pats(P, u) {
  let gap = HIGH,
    x = 0;
  PATS.forEach((n, i) => {
    x = mix(x, OVER[i], ease((u - n + 0.75) / 0.5));
    gap = min(gap, HIGH * min(1, abs(u - n) / 0.24) ** 1.4);
    cue(P, 'pat' + i, u >= n && u < n + 0.5);
  });
  return [x, gap];
}
// Nothing. He goes down and looks at it from close by; then up, and down like a hammer. It throws him up as well.
function knock(P, u) {
  const wait = beat(u, 3.42, 3.58, 3.86, 4.02),
    s = u - KNOCK,
    rise = ease((u - 3.92) / 0.3) * (1 - clamp01((s + 0.13) / 0.13) ** 2),
    air = 0.85 * hop(clamp01((s - 0.03) / 0.42)) + 0.12 * hop(clamp01((s - 0.45) / 0.16));
  cue(P, 'jolt', s >= 0 && s < 1);
  cue(P, 'hop1', s > 0.45);
  return { wait, rise, air, down: clamp01((s + 0.13) / 0.13) ** 2 };
}
export function helps(him, u) {
  const { P } = him,
    [x, soft] = pats(P, u),
    { wait, rise, air, down } = knock(P, u),
    after = ease((u - KNOCK - 0.12) / 0.4),
    nod = beat(u, NOD - 0.16, NOD, NOD + 0.05, NOD + 0.3),
    caught = beat(u, CAUGHT, CAUGHT + 0.06, CAUGHT + 0.1, CAUGHT + 0.36);
  P.props = 1;
  P.round = u;
  P.near = 1;
  P.tie = 0;
  go(P, STANCE, STANCE, 1);
  const gap = u < KNOCK ? mix(soft, 0.62, wait) * (1 - down) + 1.5 * rise : HIGH * after;
  const up = 0.9 * after * (1 - ease((u - NOD - 0.1) / 0.45));
  toWrist(P, x, BOTTOM + gap + up + 0.9 * air - 0.35 * caught - 0.4 * nod, -0.45 + 0.35 * wait - 0.25 * rise, 1);
  P.hp =
    0.34 * wait - 0.42 * rise - 0.14 * up + 0.5 * nod - 0.1 * beat(u, NOD - 0.4, NOD - 0.24, NOD - 0.2, NOD - 0.08);
  P.hr = 0.12 * wait * sin(u * 9);
  P.y = -0.12 * wait + 0.12 * rise + 0.9 * air - 0.12 * caught;
  P.rx = 0.12 + 0.1 * wait - 0.16 * rise;
  for (const i of [0, 1]) {
    P['y' + i] = air * (i ? 0.95 : 0.8);
    P['p' + i] = -0.18 * min(1, 2 * air);
  }
  P.hy = 0.1 * sin(u * 26) * span(u, CAUGHT + 0.1, CAUGHT + 0.4, 0.1);
  face(P, u, gap);
}
// What he thinks about it.
const MOODS = [
  [0, 'chuckle'],
  [2.9, 'smug'],
  [3.42, 'shock'],
  [4.05, 'grit'],
  [KNOCK + 0.02, 'shock'],
  [CAUGHT + 0.3, 'chuckle'],
];
function face({ F }, u, gap) {
  for (const [from, mood] of MOODS) if (u >= from) F.mood = mood;
  if (gap < 0.2 && u < 3.4) F.mood = 'blink';
  // Left to the first one, right to the second, down to the third, up to what is on his head.
  F.look = -0.9 * (1 - ease((u - 1.3) / 0.2)) + 0.9 * span(u, 1.5, 2.75, 0.15) - 0.9 * ease((u - NOD + 0.05) / 0.12);
  F.up = -0.6 * span(u, 2.8, 4.1, 0.15) + span(u, KNOCK + 0.15, NOD - 0.1, 0.1) + 0.5 * span(u, 0.85, 1.4, 0.1);
  F.brow = max(0, span(u, 3.4, 4.0, 0.1)) - span(u, 4.05, KNOCK, 0.05);
}
