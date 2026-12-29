// How it ends: he gives up, he helps, he bursts.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { until } from '../../kit/cues.js';
import { turnOf } from './chain.js';
import { keys, snap } from './tools.js';
import { ALL_OUT, near } from './numbers.js';
import { HALF, cue, fling, look, lost, put } from './pose.js';
import { BACK, GIVE, LEVEL, PUT, TAKE } from './times.js';
import { BLOCK, PIECES } from './burst.js';
const { PI, abs, floor, max, sin } = Math;

// Nothing in his hands any more. So he folds in the hands themselves: two bare wheels before his face, tooth in gap, solid steel over both eyes.
// Each has one window. The pair turns, slowly, until one of them stops before an eye. Shut! And once more, longer, with the other eye.
const SIDE1 = [
    [1.6, 0],
    [1.7, -1],
    [1.86, -1],
    [1.96, 1],
    [2.14, 1],
  ],
  SIDE2 = [
    [2.98, 0],
    [3.08, 1],
    [3.26, 1],
    [3.38, -1],
    [3.56, -1],
    [3.7, 0],
  ],
  BOUTS = [0.5, 0.95, 2.34],
  EYE_AT = 176,
  CLOSED = 75,
  RAD = PI / 180;

const RUN = 0.5; // the chain is still on his wheels: first it runs off
const shiver = ({ calm }, s) =>
  BOUTS.reduce((n, at, i) => n + (i ? 1 : 0.8) * beat(s, at, at + 0.04, at + 0.18, at + 0.24), 0) * calm * sin(s * 62);
function runsOff(him, f) {
  const { P } = him,
    { F } = P,
    u = f * RUN,
    s = ease(f / 0.5);
  lost(him);
  P.d = ALL_OUT * (f * f);
  P.y = -0.2 * s;
  P.rx = 0.1 * s;
  P.rz = 0.09 * beat(f, 0, 0.4, 0.6, 1) + 0.012 * sin(u * 70) * f;
  P.ry = -0.16 * s;
  P.a0 = 0.05 * sin(u * 17);
  look(P, f < 0.35 ? 1 : -0.9, -0.5);
  F.mood = 'shock';
  F.brow = 1;
  P.eye = mix(1, 0.8, s);
  cue(P, 'rattle' + floor(u * 14), u > 0.08);
}
const ONE_EYE = [
  [1.32, 0],
  [1.68, 1],
  [2.14, 1],
  [2.2, 0, 'i'],
];
const OTHER_EYE = [
  [2.78, 0],
  [3.0, 1],
  [3.72, 1],
  [4.1, 0],
];
export function surrender(him, u) {
  const { P } = him,
    { F } = P;
  if (him.runs) {
    if (u < RUN) return runsOff(him, u / RUN);
    u -= RUN;
    cue(P, 'last');
  }
  const down = ease(u / 0.32),
    up = ease((u - 3.72) / 0.75),
    w = down * (1 - up);
  lost(him);
  P.S.bare = true;
  P.d = ALL_OUT;
  const one = keys(u, ONE_EYE),
    two = keys(u, OTHER_EYE),
    g = CLOSED * (one - two);
  const sunk = BOUTS.reduce((n, at) => n + ease((u - at) / 0.3) / 3, 0),
    sh = shiver(P, u),
    late = shiver(P, u - 0.04),
    gasps = beat(u, 2.18, 2.24, 2.3, 2.45);
  P.fold0 = down * (1 - up * 0.86);
  P.fold1 = ease((u - 0.05) / 0.3) * (1 - ease((u - 3.8) / 0.75) * 0.86);
  const gap = beat(u, 2.9, 3.05, 3.6, 3.8);
  P.fold0 -= 0.05 * gap + 0.22 * beat(u, 1.42, 1.62, 2.13, 2.2);
  P.fold1 -= 0.33 * gap;
  for (const i of [0, 1]) {
    P[HALF[i].in] = ease((P[HALF[i].fold] - 0.55) / 0.45);
    P[HALF[i].fold] += 0.008 * late;
    put(P, i, 0, 0, 0, 0, 0, 0.12 - 0.22 * w);
  }
  P.y = -(0.2 + 0.17 * sunk) * w - 0.12 * up - 0.05 * gasps + 0.012 * sh;
  P.rx = (0.3 + 0.13 * sunk) * w - 0.17 * (one + two) * w + 0.1 * up + 0.01 * sh;
  P.rz = 0.022 * sh - 0.07 * one + 0.09 * two * (1 - up);
  P.x = 0.03 * sh;
  const rattle = 0.07 * late;
  P.wr1 = (120 - (EYE_AT - CLOSED + g)) * RAD * w + rattle;
  P.wr0 = (EYE_AT + CLOSED + g - 60 - 360) * RAD * w - rattle;
  P.eye = mix(1, 0.5, w);
  P.tiny = w;
  F.mood = u > 4.35 ? 'sleepy' : 'shock';
  F.brow = 1;
  P.sad = u > 4.35 ? 1 : 0;
  look(P, u < 2.2 ? 0.3 * one * keys(u, SIDE1) : u < 3.72 ? 0.6 * two * keys(u, SIDE2) : 0.35 * sin((u - 3.72) * 3), 0);
  P.y += 0.02 * sin(u * 5) * up;
  // The whole head goes up behind the wheels, turns after the eye, freezes, ducks.
  const spy = one + two * (1 - up),
    side = one * keys(u - 0.05, SIDE1) + two * (1 - up) * keys(u - 0.05, SIDE2);
  P.y += 0.42 * spy - 0.14 * gasps;
  P.rx -= 0.05 * spy;
  P.ry = (side > 0 ? 0.27 : 0.09) * side;
  P.rz += 0.05 * side;
  P.low = ease((P.fold0 + P.fold1 - 1.5) / 0.4) * (1 - ease(spy / 0.45));
  if (him.runs) {
    const k = 1 - ease(u / 0.3);
    P.rx += 0.1 * k;
    P.y -= 0.2 * k;
    P.ry -= 0.16 * k;
    for (const i of [0, 1]) P[HALF[i].wr] += near(turnOf(sides[i], ALL_OUT)) * k;
  }
  cue(P, 'fold', u > 0.3);
  cue(P, 'tik2', u > 2.18);
}

// ---- Helps: that one there. No: that one. A little one takes a fruit out of the heavy tray, he leans over and holds the light one down to it,
// and both hang level: his two sides agree for once. Then the little one hangs on the rim and takes it out again, because he looks so nice when he does that.
const HEAVY = 1.3,
  DIP = -1.6;
const LEVELS = [
  [TAKE, HEAVY],
  [TAKE + 0.2, HEAVY - 0.18],
  [1.3, HEAVY - 0.18],
  [1.72, DIP],
  [GIVE + 0.24, DIP],
  [GIVE + 0.46, 0.38],
  [GIVE + 0.62, -0.12],
  [LEVEL, 0],
  [BACK - 0.06, 0],
  [BACK + 0.1, DIP + 0.1, 'i'],
  [BACK + 0.3, DIP + 0.1],
  [BACK + 0.6, HEAVY + 0.15],
  [BACK + 0.76, HEAVY - 0.18],
  [PUT + 0.1, HEAVY - 0.18],
  [PUT + 0.24, HEAVY + 0.12],
  [PUT + 0.45, HEAVY],
];
export function helps({ P }, u) {
  const { F } = P,
    d = keys(u, LEVELS);
  P.d = d;
  P.S.helps = u;
  P.S.bareGems = true;
  const no = beat(u, 0.24, 0.28, 0.4, 0.46) * sin((u - 0.24) * 30),
    bend = beat(u, 0.02, 0.2, 0.62, 0.95),
    nod = beat(u, 0.64, 0.72, 0.75, 0.86),
    dip = beat(u, 1.3, 1.7, GIVE + 0.2, GIVE + 0.45),
    glad = beat(u, LEVEL - 0.15, LEVEL, BACK - 0.12, BACK),
    pull = beat(u, BACK, BACK + 0.1, BACK + 0.28, BACK + 0.55),
    oh = beat(u, BACK, BACK + 0.12, PUT, PUT + 0.2);
  P.rz = -0.09 * d * (1 - pull) + 0.03 * dip;
  P.x = 0.2 * d - 0.15 * dip;
  P.rx = 0.08 + 0.15 * bend + 0.24 * nod + 0.12 * dip - 0.12 * glad + 0.08 * oh;
  P.ry = 0.12 * d + 0.16 * bend + 0.17 * no;
  P.rz -= 0.09 * bend;
  P.x += 0.2 * bend;
  P.y = -0.12 * bend - 0.1 * nod + 0.24 * glad - 0.16 * dip - 0.12 * pull;
  for (const i of [0, 1]) P[HALF[i].p] = 0.34 * glad;
  P.a1 = 0.16 * dip;
  F.mood = until(
    u,
    'chuckle',
    1.2,
    'idle',
    GIVE + 0.25,
    'shock',
    LEVEL - 0.15,
    'chuckle',
    BACK + 0.04,
    'shock',
    PUT + 0.15,
    'chuckle',
  );
  F.brow = 0.7;
  const eyes =
    u >= BACK + 0.5 && u < PUT
      ? mix(-0.7, 0.9, ease((u - BACK - 0.55) / 0.6))
      : until(u, 1, 0.44, 0.35, 0.9, 0.8, 1.25, -0.8, GIVE + 0.3, 0, BACK, -0.9, BACK + 0.5, 0.8);
  look(P, eyes, u > LEVEL && u < BACK ? 0.2 : -0.6);
  cue(P, 'plop', u > GIVE + 0.1);
  cue(P, 'plop2', u > PUT + 0.12);
}

// Too heavy on both sides: the chain saws back and forth, faster and faster, until nothing holds.
export function die({ P }, u) {
  // Shorter and quicker rocking, he swells up on his rods, the trays are dragged out and up. Two pictures of nothing. Then.
  const { F, calm } = P,
    B = 1.02,
    s = u - B,
    k = clamp01(u / 0.84),
    still = ease((u - 0.8) / 0.05),
    a = (1 - 0.72 * k) * (1 - still),
    q = 13 * u + 21 * u * u,
    hurt = snap(u, 0.05, 0) * (1 - k),
    big = k * k;
  P.d = 1.25 * sin(q) * ease(u / 0.2) * a;
  P.rz = 0.22 * sin(q - 0.4) * ease(u / 0.25) * a * calm - 0.18 * hurt;
  P.x = -0.3 * sin(q - 0.4) * ease(u / 0.25) * a;
  P.rx = -0.18 * hurt - 0.1 * big;
  P.shake = (0.3 + 2.2 * big) * calm * (1 - still);
  P.crack = ease(k * 1.3 - 0.2);
  P.y = 0.42 * big;
  F.glow = k;
  F.mood = k < 0.3 ? 'stun' : k < 0.95 ? 'grit' : 'shock';
  F.brow = 1;
  look(P, still > 0 ? 0 : sin(q), 0);
  P.a0 = P.a1 = 0.62 * big;
  P.f0 = P.f1 = 0.15 * big;
  P.g0 = P.g1 = 0.2 * big * abs(sin(u * 47)) * (1 - still);
  cue(P, 'saw' + floor(q / PI), k > 0.15 && k < 1);
  for (const i of [0, 1]) {
    const o = max(0, sin(q + i * PI)) * a * ease(u / 0.2) * calm;
    put(P, i, 0, 0.26 * o, 0, 0.2 * o);
  }
  if (s <= 0) return;
  P.crack = P.shake = 0;
  F.glow = 0;
  F.mood = 'ko';
  P.S.scatter = P.S.block = s;
  for (const piece of PIECES) fling(P, s, piece);
  cue(P, 'burst');
  cue(P, 'corner', s > BLOCK.hit);
  cue(P, 'slam', s > BLOCK.slam);
  cue(P, 'rest', s > BLOCK.slam + 0.3);
  for (let i = 1; i < 4; i++) cue(P, 'rain' + i, s > 0.35 + 0.2 * i);
}
