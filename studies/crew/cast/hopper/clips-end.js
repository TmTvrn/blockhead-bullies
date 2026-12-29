// The ends of a fight: he gives up, he helps, he is knocked out.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { BELLY, SEAT, TAU } from './numbers.js';
import { arm, buzz, fling, jets, lost, put, soft } from './pose.js';
import { BANG, JAM, LIGHT, OUTAGE } from './times.js';
const { PI, abs, exp, max, min, sin } = Math;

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

// The lift. Slowly. SLOWLY. The lamp burns, they are proud, and down below it goes out again. So: once more.
export function helps(him, u) {
  const { P } = him,
    { F } = P,
    up = tween(u, 0.25, 1.7),
    down = tween(u, 2.85, 4.1),
    k = up * (1 - down),
    near = tween(u, 1.35, 1.8) * (1 - tween(u, 2.6, 3.0)),
    joy = span(u, LIGHT, 2.7, 0.1),
    oh = tween(u, OUTAGE + 0.05, OUTAGE + 0.2) * (1 - tween(u, 4.8, 5.0));
  P.help = 1;
  P.h = mix(1.95, 4.75, k) + 0.03 * sin(u * 21) * span(u, 0.3, 1.6, 0.2);
  P.L0 = P.L1 = mix(3.6, 4.75, k);
  P.x = -0.55 * near;
  P.rz = 0.05 * near;
  const gloom = tween(u, 4.62, 4.85) * (1 - tween(u, 5.4, 5.56)),
    sigh = beat(u, 4.98, 5.22, 5.28, 5.5),
    nod = beat(u, 5.4, 5.48, 5.51, 5.62),
    heel = [5.62, 5.84].map((a) => sin(PI * soft(clamp01((u - a) / 0.2), 0.6))),
    set = beat(u, 5.8, 5.84, 5.86, 5.98) + beat(u, 6.02, 6.06, 6.08, 6.2);
  P.rx = -0.1 * k - 0.16 * oh - 0.12 * gloom * (1 - sigh) + 0.12 * sigh + 0.26 * nod;
  P.h -= 0.32 * sigh + 0.12 * set;
  for (const i of [0, 1]) put(P, i, { y: 0.42 * heel[i], p: -0.2 * heel[i] });
  P.x += 0.22 * (heel[0] - heel[1]);
  P.rz += 0.05 * (heel[1] - heel[0]);
  P.pad = 0.2 * sigh + 0.15 * set + 0.3 + 0.12 * beat(u, 0.2, 0.3, 0.35, 0.5);
  jets(P, 0.16 * span(u, 0.3, 1.6, 0.2) + 0.25 * span(u, 2.9, 4.0, 0.2));
  P.lit =
    tween(u, LIGHT, LIGHT + 0.12) *
    (1 + 0.5 * beat(u, LIGHT, LIGHT + 0.08, LIGHT + 0.1, LIGHT + 0.35)) *
    (1 - tween(u, OUTAGE - 0.1, OUTAGE)) *
    (u > 3.6 ? 0.75 + 0.25 * sin(u * 31) : 1);
  P.py = 0.42 * abs(sin((u - LIGHT) * 12)) * joy;
  P.pt = -0.2 * tween(u, 1.7, 1.95) * (1 - tween(u, LIGHT, 2.2)) - 0.62 * gloom + 0.3 * nod;
  P.pd = 0.04 * sin(u * 30) * span(u, 0.4, 1.7, 0.2) * k;
  F.mood =
    u < 0.25
      ? 'grit'
      : u < LIGHT
        ? 'sniff'
        : until(u, 'haha', 2.85, 'chuckle', OUTAGE, 'shock', 4.75, 'dazed', 5.4, 'chuckle', 5.6, 'grit');
  if (u > 0.3 && u < 1.6) F.mood = 'idle';
  F.up = u < 2.9 || u > OUTAGE ? 0.9 - 1.2 * sigh : 0.1;
  F.look = -0.35;
  F.brow = u < LIGHT || u > OUTAGE ? 0.8 : 0.3;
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
