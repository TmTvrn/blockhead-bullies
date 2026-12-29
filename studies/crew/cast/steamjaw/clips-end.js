// The good end and the bad one: a cradle, or too much steam for one toy.
import * as T from 'three';
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap, thrown } from '../../kit/fall.js';
import { TEETH } from './numbers.js';
import { bolt, cue, fling, put } from './pose.js';
import { BURST, TOTAL } from './times.js';
const { PI, abs, exp, max, min, sin } = Math;

// All of him is the cradle: weight from boot to boot, the hips lead, the jaw follows, his head comes last. `turns` stands still while he holds his breath; after it he starts again smaller, on tiptoe.
function turns(u) {
  if (u < 2.45) return (1.4 * u) / 2.45;
  const k = clamp01((u - 3.85) / 0.95);
  return 1.4 + 0.6 * k * k * (3 - 2 * k) + 0.543 * k * k * (k - 1);
}

const size = (u) =>
  u < 2.45
    ? 0.72 + 0.28 * ease((u + 0.1) / 1.0)
    : mix(1, mix(0.42, 0.72, ease((u - 4.1) / 0.7)), ease((u - 2.9) / 0.9));
function rocked(u) {
  const w = (u + TOTAL.helps) % TOTAL.helps;
  return (size(w) * Math.tanh(1.2 * sin(2 * PI * turns(w)))) / Math.tanh(1.2);
}

// The most dangerous mouth in the valley is now its safest bed: jaw back on its hinge, the tusks are the bedposts.
export function helps(him, u) {
  const { P } = him,
    { F } = P;
  const held = (lag) => (u > 2.45 && u < 3.85 ? 2.45 - lag * (1 - ease((u - 2.45) / 0.05)) : u - lag),
    s = rocked(u),
    j = rocked(held(0.09)),
    b = rocked(held(0.2));
  // The little one jerks. He freezes, bends down to look, lays his head over it like a blanket, breathes out.
  const jerk = beat(u, 2.4, 2.45, 2.48, 2.6),
    again = beat(u, 2.68, 2.73, 2.76, 2.9),
    look = ease((u - 2.6) / 0.24) * (1 - ease((u - 3.75) / 0.4)),
    warm = ease((u - 2.92) / 0.26) * (1 - ease((u - 3.72) / 0.36)),
    full = beat(u, 2.95, 3.25, 3.32, 3.72),
    out = beat(u, 3.3, 3.4, 3.55, 3.78);
  P.off = 0;
  P.cig = 0;
  fling(P, 'denture', 9, TEETH.to, TEETH.lie);
  bolt(P, -2.2, 0, 4.0, 1.3, 1.2);
  P.baby = 1;
  P.cr = 0.1 * j - 0.03 * s;
  P.cx = 0.35 * j;
  P.rz = -0.1 * s;
  P.x = 0.52 * s;
  P.y = 0.12 + 0.08 * (1 - abs(s)) - 0.2 * look + 0.1 * full;
  P.rx = 0.08 + 0.2 * look;
  P.ry = 0.13 * b;
  P.nod = 0.03 * abs(b) + 0.08 * look + 0.24 * warm - 0.05 * full;
  P.gape = 0.8;
  P.share = 0.35;
  P.press = 0.3 + 0.9 * full;
  P.valve = 0.25 * out;
  P.lid = 0.25 * full;
  P.by = 0.2 * jerk + 0.1 * again + 0.02 * sin((u / TOTAL.helps) * 8 * PI) * (1 - look);
  P.br = 0.3 * jerk - 0.22 * again - 0.05 * b;
  for (const i of [0, 1]) {
    const f = ease((-sides[i] * s - 0.18) / 0.6);
    put(P, i, 0, 0.36 * f * size(u), 0.3 * f);
    cue(P, 'tread' + i, f < 0.02 && abs(s) > 0.1);
  }
  F.mood = u < 1.2 ? 'chuckle' : u < 2.46 ? 'sleepy' : u < 3.1 ? 'shock' : u < 3.75 ? 'blink' : 'chuckle';
  F.up = -1;
  F.look = u > 2.46 && u < 3.7 ? 0 : 0.35 * s;
  F.brow = 0.8;
  cue(P, 'hush', u > 3.2 && u < 3.4);
}

const LEANT = 0.25;
// How each piece ends up: [joint, where, how it lies, how high it goes]
const land = (x, z) => new T.Vector3(x, 0, z);
const lying = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
const BRICK = land(0.3, -1.6);
const SHARDS = [
  ['roof', land(3.4, -2.3), lying(0, 0.8, 0), 24],
  ['denture', land(-1.5, 4.6), lying(PI, -0.4, 0), 19],
  ['lower', land(-3.6, 1.1), lying(0, -0.7, 0), 15],
  ['capL', land(4.6, 0.6), lying(0, 0.5, 0.41), 19],
  ['capR', land(-3.4, 4.3), lying(0, 0.9, -0.41), 17],
  ['cylL', land(3.7, 1.9), lying(PI / 2, 1.1, 0), 18],
  ['cylR', land(-3.2, -3.3), lying(PI / 2, -0.7, 0), 20],
  ['footL', land(2.0, 2.6), lying(0, 0.7, 0), 16],
  ['footR', land(-0.6, 2.4), lying(0, 0.3, PI / 2), 19],
  ['thighL', land(2.6, -0.4), lying(PI / 2, 0.4, 0), 20],
  ['thighR', land(-4.4, -1.4), lying(PI / 2, 2, 0), 15],
  ['shinL', land(4.4, 3.0), lying(PI / 2, 2.2, 0), 17],
  ['shinR', land(1.5, -1.6), lying(PI / 2, 0.3, 0), 8],
];
// Too much steam for one toy.
export function die(him, now) {
  const { P } = him,
    { t, F, calm } = P;
  // It starts as a shiver and grows: wider stamps, a fatter brick, the jaw forced open in jerks. One stretched picture of quiet. Then.
  const u = min(now, BURST),
    k = clamp01(u / 0.74),
    s = now - BURST,
    g = k * k,
    hold = ease((u - 0.74) / 0.05),
    loose = (1 - hold) * calm,
    force = [0.2, 0.42, 0.6].reduce((n, at) => n + snap(u - at, 0.05, 0.3) / 3, 0),
    sway = sin(u * 32);
  P.key = -3 * k;
  P.press = 0.25 + 1.0 * k + 0.2 * hold;
  P.lift = force + 0.6 * hold;
  P.fat = 0.15 * k + 0.6 * force * k + 0.5 * hold;
  P.shake = (0.1 + 3.2 * g) * loose;
  P.gape = 0.03 + 0.42 * force + 0.3 * hold + 0.1 * g * abs(sin(t * 41)) * loose;
  P.share = 0.5;
  P.lid = 0.05 + 0.6 * g * abs(sin(t * 33)) * loose;
  P.valve = 0.2 + 0.8 * k;
  P.side = 0.6 * g;
  P.y = 0.25 * g + 0.4 * hold;
  P.rx = -0.2 * snap(u, 0.05, 0) * (1 - k) - 0.06 * g - 0.14 * hold;
  P.rz = 0.17 * g * sway * loose;
  P.x = 0.22 * g * sway * loose;
  for (const i of [0, 1]) {
    const q = max(0, sin(u * 32 + i * PI)) * loose;
    put(P, i, 0, (0.05 + 0.75 * g) * q, 0.5 * g * q + 0.5 * hold, sides[i] * 0.35 * g);
  }
  P.crack = ease(k * 1.2 - 0.2);
  P.heat = k;
  F.glow = k;
  F.mood = k < 0.4 ? 'stun' : k < 0.8 ? 'chatter' : 'shock';
  F.brow = 1;
  if (s <= 0) return;
  cue(P, 'burst', true);
  P.crack = P.valve = P.side = P.heat = P.shake = 0;
  P.fat *= 1 - ease(s / 0.1);
  F.glow = 0;
  F.mood = 'ko';
  P.dead = min(1, s * 4); // every piece flies from where it was in the last stretched picture
  // The brick comes down on one lower corner, tips over it, thumps onto his own shin and rocks; there it stays, crooked.
  const td = s - 0.66,
    lean =
      td < 0
        ? 0.85
        : td < 0.17
          ? mix(0.85, LEANT, (td / 0.17) ** 2)
          : LEANT + 0.2 * abs(sin((td - 0.17) * 17)) * exp(-(td - 0.17) * 8);
  fling(P, 'upper', s, BRICK, new T.Quaternion().setFromEuler(new T.Euler(0, 0.3, lean, 'YXZ')), 17, { e: 0.05 });
  cue(P, 'thump', td > 0.17);
  for (const [n, to, lie, up] of SHARDS) fling(P, n, s, to, lie, up);
  const [h, f, n] = thrown(s, 2.5, 20);
  bolt(P, 0.7 * f, h, mix(1.7, 6.0, f), 1.3 + 12 * (1 - f), 0.6 * f, ease(s / 0.09));
  for (let i = 1; i < 4; i++) cue(P, 'clang' + i, n >= i);
  cue(P, 'rain1', s > 0.55);
  cue(P, 'rain2', s > 0.75);
}
