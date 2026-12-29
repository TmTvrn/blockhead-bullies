// Helps: fair shares. The left tray has two fruits, the right one has one, and somebody small below it looks up. He tips left, right, left and cannot decide.
// Then the odd one flies up and lands on his own head: level at last! They eat, bring new ones, and point: that one is ours too. He nods, and it is unfair again.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { balance, crest } from './clips-idle.js';
import { HALF, cue, look } from './pose.js';
import { EAT, LAND, NEW, ROLL, TAKE, TOSS, TOTAL } from './times.js';
import { keys } from './tools.js';
const { sin } = Math;

const HEAVY = 1.3;
// d > 0: his left tray is low.
const TIPS = [
  [0, HEAVY],
  [0.85, HEAVY],
  [1.2, -1.15],
  [1.32, -0.95],
  [1.42, -0.95],
  [1.78, 1.2],
  [1.9, 1.0],
  [2.0, 1.0],
  [TOSS - 0.1, 1.5],
  [TOSS + 0.1, -0.9, 'i'],
  [TOSS + 0.32, 0.45],
  [LAND, -0.2],
  [LAND + 0.18, 0.1],
  [LAND + 0.34, 0],
  [ROLL[1], 0],
  [ROLL[1] + 0.22, HEAVY + 0.25, 'i'],
  [ROLL[1] + 0.38, HEAVY - 0.12],
  [ROLL[1] + 0.52, HEAVY],
];
// Which of the two he looks at: -1 his right, 1 his left.
const EYES = [
  [0, -0.4],
  [0.2, -1],
  [0.85, -1],
  [1.2, -0.8],
  [1.45, -0.6],
  [1.78, 0.9],
  [TOSS, 0.6],
  [TOSS + 0.15, 0],
  [TAKE + 0.2, 0],
  [EAT[0] + 0.1, -0.8],
  [EAT[0] + 0.45, -0.8],
  [EAT[0] + 0.6, 0.8],
  [EAT[1], 0.8],
  [NEW + 0.2, 0],
  [ROLL[0], 0.3],
  [ROLL[1], 1],
  [ROLL[1] + 0.3, 1],
  [TOTAL.helps, -0.4],
];
function face(P, u) {
  const { F } = P;
  F.mood = until(
    u,
    'shock',
    0.12,
    'sleepy',
    0.8,
    'grit',
    TOSS - 0.16,
    'manic',
    TOSS + 0.12,
    'shock',
    LAND + 0.3,
    'haha',
    EAT[0],
    'chuckle',
    NEW + 0.28,
    'shock',
    ROLL[0] - 0.12,
    'chuckle',
    ROLL[1] + 0.1,
    'shock',
  );
  // Sorry for the one that gets less.
  P.sad = u > 0.12 && u < 0.8 ? 1 : 0;
  F.brow = u < 0.75 || u > ROLL[1] ? 1 : 0.5;
  const up =
    beat(u, TOSS, TOSS + 0.1, LAND + 0.1, LAND + 0.4) + beat(u, NEW + 0.24, NEW + 0.32, ROLL[0] - 0.2, ROLL[0]);
  look(P, keys(u, EYES), -0.7 + 1.7 * up);
}
export function helps(him, u) {
  const { P, lone, none } = him;
  P.S.helps = u;
  P.S.bareGems = true;
  if (none) return crest(him);
  if (lone) return balance(him, 1);
  const d = keys(u, TIPS),
    back = beat(u, TOSS - 0.3, TOSS - 0.08, TOSS - 0.06, TOSS + 0.08), // he swings back for it
    hit = beat(u, LAND, LAND + 0.05, LAND + 0.07, LAND + 0.3),
    glad = beat(u, LAND + 0.2, LAND + 0.4, EAT[1], NEW),
    nod = beat(u, ROLL[0] - 0.16, ROLL[0] + 0.02, ROLL[1] - 0.12, ROLL[1] + 0.12),
    kind = beat(u, 0.05, 0.3, 0.7, 0.95); // bends down to the one that has too little
  P.d = d;
  // His head balances what lies on it.
  const careful = ease((u - LAND - 0.1) / 0.2) * (1 - ease((u - ROLL[0]) / 0.2));
  P.rz = -0.09 * d - 0.09 * back - 0.16 * nod + 0.03 * sin(u * 5.2) * careful + 0.05 * kind;
  P.x = 0.2 * d + 0.12 * nod - 0.1 * kind;
  P.rx = 0.08 + 0.1 * kind + 0.1 * back - 0.08 * careful + 0.22 * nod;
  P.ry = 0.1 * d - 0.14 * kind + 0.08 * nod;
  P.y = -0.12 * kind - 0.22 * back - 0.16 * hit + 0.1 * glad * (0.5 + 0.5 * sin(u * 11));
  P.a0 = P.a1 = 0.05 * glad;
  for (const i of [0, 1]) P[HALF[i].g] = 0;
  face(P, u);
  cue(P, 'toss', u > TOSS);
  cue(P, 'plop', u > LAND);
  for (let i = 0; i < 3; i++) cue(P, 'crumbs' + i, u > EAT[0] + 0.12 + 0.28 * i);
  cue(P, 'new', u > NEW + 0.02);
  cue(P, 'plop2', u > ROLL[1]);
}
