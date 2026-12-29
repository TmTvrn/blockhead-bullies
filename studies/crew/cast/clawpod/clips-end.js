// The bad end: his fingers clench until he bursts.
import * as T from 'three';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { SX, SZ } from './hand.js';
import { ALL, eu } from './numbers.js';
import { bend, cue, fling, free, plant } from './pose.js';
import { fist } from './shapes.js';
import { BURST } from './times.js';
const { PI, min, sin } = Math;

// How each piece ends up: [joint, where, how it lies, how high it goes, about which axis it turns, how often]
const land = (x, z) => new T.Vector3(x, 0, z);
const side = (y) => eu(0, y, PI / 2);
const back = (y) => eu(PI / 2, y, 0);
const SHARDS = [
  ['body', land(-0.3, -0.5), eu(0.05, 0.3, -1.75), 17, [0.15, 0, 1], 1],
  ['rotor', land(3.4, -2.4), eu(0, 0.3, 0), 27, [0, 1, 0], 3],
  ['bent', land(-1.0, -4.7), eu(0.35, 0.8, 0), 24, [0, 0, 1], 2],
  ['nut', land(-3.4, 3.4), eu(0, 0.2, 0), 22, [1, 0, 0], 2],
  ['pin', land(0.4, 4.7), eu(PI / 2 - 0.22, 2.2, 0), 14, [1, 0, 0], 2],
  ...[
    [-2.9, 2.0, -4.3, 0.2, -1.9, 4.6],
    [3.1, 1.0, 5.2, 0.3, 2.7, 3.6],
    [-3.4, -2.8, -5.2, -1.4, -5.0, 2.2],
    [0.9, -4.6, 4.9, -1.2, 4.6, 2.6],
  ].flatMap(([a, b, c, d, e, f], i) => [
    ['bone' + i, land(a, b), i % 2 ? side(i + 0.4) : back(i * 1.7), 15 + i * 2, [1, 0, 0], 2],
    ['shank' + i, land(c, d), i % 2 ? back(i * 1.3) : side(i + 1), 21 - i * 2, [1, 0, 0.3], 2],
    ['tip' + i, land(e, f), i % 2 ? eu(0, i * 2, 0) : side(i * 2 + 0.7), 16 + i * 3, [1, 0, 0], i % 2 ? 2 : 1],
  ]),
];
// His fingers clench until he bursts.
export function die(him, u) {
  const { P } = him,
    { F, calm } = P;
  const k = clamp01(u / BURST),
    s = u - BURST,
    stop = ease((u - 0.74) / 0.04),
    alive = 1 - stop,
    pull = 0.36 * ease((u - 0.1) / 0.09) + 0.32 * ease((u - 0.32) / 0.08) + 0.32 * ease((u - 0.54) / 0.08);
  P.shake = (0.6 + 4.2 * k * k) * calm * alive;
  P.spin = 8 + 34 * k;
  P.rx = -0.22 * snap(u, 0.05, 0) * (1 - k);
  P.nod = 0.5 * sin(u * 31) * k * calm * alive;
  P.grip = pull;
  // Three jerks and the four hooks are a fist: tips together, knuckles up, the box squeezed up on top of it. One stop, everything tight.
  P.hand = 1;
  P.rest = ease(pull * 1.2);
  P.y = 0.5 * pull * pull;
  P.sq = -0.4 * pull - 0.7 * stop;
  for (const i of ALL) {
    plant(P, i, -SX[i] * 0.5 * min(1, pull * 2), -SZ[i] * 0.45 * min(1, pull * 2), 0, 0.2 * min(1, pull * 2));
    free(P, i, ease((pull - 0.3) / 0.7), fist(i, 1 + 1.6 * pull));
    bend(P, i, 0.05 * sin(u * 66 + i * 1.6) * pull * alive * calm);
  }
  P.crack = ease(k * 1.3 - 0.15);
  F.glow = k;
  F.mood = k < 0.35 ? 'stun' : stop > 0.5 ? 'blink' : 'grit';
  F.brow = 1;
  for (let n = 0; n < 3; n++) cue(P, 'clench' + n, u > 0.12 + 0.22 * n);
  if (s <= 0) return;
  cue(P, 'burst', true);
  P.dead = 1;
  P.crack = P.shake = P.spin = F.glow = P.sq = 0;
  P.nod = 0.3;
  F.mood = 'ko';
  for (const piece of SHARDS) fling(P, piece[0], s, ...piece.slice(1));
  P.fl[0].rock = 0.34;
  cue(P, 'rain1', s > 0.55);
  cue(P, 'rain2', s > 0.75);
}
