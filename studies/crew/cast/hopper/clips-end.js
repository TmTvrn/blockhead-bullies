// The ends of a fight: he gives up, he is knocked out. (That he helps: clips-helps.js.)
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { tween } from '../../kit/fall.js';
import { BELLY, SEAT, TAU } from './numbers.js';
import { arm, buzz, fling, jets, lost, put } from './pose.js';
import { BANG, JAM } from './times.js';
const { PI, exp, max, min, sin } = Math;

const PINS = [
  { n: 'pinL', to: [4.6, 2.9], lie: [0, 0.4, 0], up: 0, spin: [1, 0, 0], turns: 0 },
  { n: 'pinR', to: [-4.9, 2.4], lie: [0, 1.2, 0], up: 0, spin: [1, 0, 0], turns: 0 },
];
// What is left of him, on his belly between his legs.
function sat(P) {
  P.x = SEAT;
  P.h = BELLY - 0.03;
  for (const i of [0, 1]) {
    lost(P, i, 9, 9);
    P.pin[i] = 1;
    arm(P, i, 1, 0.4, -0.29, 0.85);
  }
  for (const pin of PINS) fling(P, 9, pin);
}

// He shivers and holds his breath by turns.
const BOUTS = [
    [0.32, 0.62],
    [0.88, 1.18],
    [1.38, 1.52],
    [1.98, 2.26],
  ],
  bout = (u) => BOUTS.reduce((k, [a, b]) => k + span(u, a, b, 0.07), 0);

// Both fists before the face, like shutters. A gap, no; a longer look; then one fist goes down, and because nothing happens, the other.
export function surrender(him, u) {
  const { P } = him,
    { F } = P;
  sat(P);
  P.sad = u > 0.1 ? 1 : 0;
  const c = tween(u, 0.02, 0.2),
    gap = beat(u, 1.6, 1.7, 1.8, 1.88),
    duck = beat(u, 1.83, 1.92, 1.98, 2.36),
    look = tween(u, 2.38, 2.62),
    turn = tween(u, 2.6, 2.94),
    one = tween(u, 3.0, 3.26),
    two = tween(u, 3.52, 4.02),
    sh = bout(u) * buzz(u) * P.calm,
    sl = bout(u - 0.04) * buzz(u, 0.04) * P.calm,
    y = -0.36 + 0.035 * sl;
  for (const i of [0, 1]) arm(P, i, c, -0.7, y, 0.9, 0.62);
  arm(P, 1, (0.6 * gap + look) * (1 - one), -0.2, y + 0.06, 0.96, 0.5);
  arm(P, 1, one, 0.36, -0.29, 0.87, 0);
  arm(P, 0, two, 0.36, -0.29, 0.87, 0);
  const down = 0.5 * tween(u, 3.1, 3.42) + 0.5 * tween(u, 3.66, 4.18);
  P.rx = (c * (1 - 0.22 * gap - 0.8 * look) + 0.14 * duck) * (1 - down) + 0.024 * sh;
  P.rz = 0.05 * look * (1 - down) + 0.02 * sh;
  P.ry = (0.12 * gap + 0.34 * look * (1 - turn)) * (1 - down);
  P.pad =
    0.25 * c * (1 - down) +
    0.2 * duck +
    0.1 * sl +
    0.22 * beat(u, 3.1, 3.3, 3.34, 3.6) +
    0.34 * beat(u, 3.66, 4.0, 4.06, 4.4);
  P.rat = 0.35 * bout(u);
  F.mood = u < 0.1 ? 'shock' : u < 1.6 || (u > 1.84 && u < 2.36) ? 'blink' : u < 3.0 ? 'shock' : 'idle';
  F.look = 0.4 * gap + 0.55 * look * (1 - turn);
  F.up = u > 3.8 ? -0.2 : 0.15;
  F.brow = 1;
  if ((u > 2.74 && u < 2.82) || (u > 3.36 && u < 3.44) || (u > 4.16 && u < 4.24)) F.mood = 'blink';
}

// The rods pump on their own, the body whirls round its axle faster and faster, jams face to the front, swells, and flies to pieces.
// What is left of him: where each piece ends up.
const PIECES = [
  { n: 'body', to: [0.3, -0.9], lie: [0, 0.5, 0], up: 13, spin: [1, 0, 0.3], turns: 1 },
  { n: 'plate', to: [0.4, 3.2], lie: [-PI / 2, 0, 0.25], up: 20, spin: [1, 0.2, 0], turns: 2 },
  { n: 'pad', to: [2.6, 2.5], lie: [0, 0, 0], up: 24, spin: [1, 0, 0.4], turns: 2 },
  { n: 'thighL', to: [2.3, -2.6], lie: [0.1, 0.3, 1.5708], up: 15, spin: [0, 0.3, 1], turns: 1 },
  { n: 'thighR', to: [-3.4, 0.4], lie: [0, -0.7, -1.5708], up: 17, spin: [0, 0.3, 1], turns: 1 },
  { n: 'shinL', to: [5.0, 0.6], lie: [1.5708, 0, 0.5], up: 16, spin: [1, 0, 0.4], turns: 1 },
  { n: 'shinR', to: [-2.0, 3.6], lie: [1.5708, 0, -1.1], up: 15, spin: [1, 0, 0.3], turns: 1 },
  { n: 'rodL', to: [3.3, 3.9], lie: [1.5708, 0, 1.0], up: 13, spin: [1, 0, 0], turns: 2 },
  { n: 'rodR', to: [-5.2, 1.2], lie: [1.5708, 0, 0.3], up: 14, spin: [1, 0, 0], turns: 2 },
  { n: 'footL', to: [3.1, 0.7], lie: [0, 0.9, 0], up: 12, spin: [1, 0, 0.2], turns: 1 },
  { n: 'footR', to: [-4.9, -1.6], lie: [0, -0.6, 1.5708], up: 13, spin: [0.2, 0, 1], turns: 1 },
  { n: 'pinL', to: [1.4, 4.3], lie: [0, 0.4, 0], up: 18, spin: [0.3, 0.2, 1], turns: 3 },
  { n: 'pinR', to: [-0.9, 4.9], lie: [0, 2, 0], up: 16, spin: [0.3, 0.2, 1], turns: 3 },
];
export function die(him, u) {
  const { P } = him,
    { F } = P,
    k = min(u, BANG),
    a = min(1, k / JAM),
    j = tween(k, JAM - 0.03, JAM + 0.03),
    s0 = max(0, k - JAM),
    g = tween(k, JAM, BANG),
    w = 1 - j;
  P.rx = -TAU * 3 * a ** 2.2 - 0.4 * sin(s0 * 30) * exp(-s0 * 16) + 0.06 * g * buzz(k, 0, 12);
  P.h = 3.0 + 0.8 * a + 0.4 * sin(k * 21) * (1 - a * 0.5) * w + 0.25 * g;
  P.rz = 0.16 * sin(k * 19) * w + 0.17 * j + 0.05 * g * buzz(k, 0.02, 10);
  P.L0 = 4.2 + 0.6 * sin(k * 26) * w + 0.85 * j;
  P.L1 = 4.2 - 0.6 * sin(k * 26) * w - 0.75 * j;
  P.x = 0.3 * sin(k * 13) * w;
  P.kn = 0.2 * g * (1 + buzz(k, 0.04, 12));
  P.swell = 0.45 * g + 0.06 * g * buzz(k, 0.05, 12);
  for (const i of [0, 1]) put(P, i, { y: 0.5 * max(0, sin(k * 26 + i * PI)) * w, p: 0.3 * sin(k * 26 + i * PI) * w });
  P.shake = 2 * a;
  P.seam = a * 0.7 + 0.9 * g;
  P.rat = a;
  jets(P, u < BANG ? 0.5 + 0.5 * a : 0);
  F.mood = u < 0.3 ? 'stun' : 'shock';
  F.glow = a;
  if (u < BANG) return;
  const s = u - BANG + 0.001;
  F.mood = 'ko';
  F.glow = 0;
  P.seam = 0;
  P.shake = 0;
  P.swell = 0;
  P.fly = 1;
  P.pin = [1, 1];
  for (const piece of PIECES) fling(P, s, piece);
}
