// Smug on his catch. The hand opens: nothing. Count the fingers: one, two, three. Three?! The fourth taps him on the roof from behind.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { DEG, FOOT, OUT, ROOT, SX, SZ, TIP } from './hand.js';
import { ALL, FAR, OUTER } from './numbers.js';
import { bend, clench, cue, free, lift, plant, sagging, shift } from './pose.js';
import { lowTip } from './seat.js';
import { CORE, HANG, LAP, LAP2, UP, aimed, blend, d4, fist, touch } from './shapes.js';
import { COUNT, HOMEAT, JUMP, PEEP, PLOP, SAT, SIT, TAP } from './times.js';
const { PI, abs, cos, exp, min, sin } = Math;

const OVER = touch(3, 2.25, 6.13, -1.9, -74, -1);
const LEFT = [aimed(0, -76, 142, 170, 178), aimed(1, 88, 142, 170, 178), d4([28, 150, 172, 178]), OVER];
const TRAIL = [
  [0, 74, 48, 24],
  [0, 84, 62, 40],
  [0, 34, 8, -14],
  [0, 26, 0, -24],
].map(d4);
const LAPS = ALL.map((i) => (i < 2 ? LAP : d4([SX[i] * -10, 100, 60, 40])));
const WAVE = d4([-52, 142, 172, 180]);
export function recover(him, u) {
  const { P } = him;
  P.z = FAR;
  P.spin = 1.5;
  P.hand = 1;
  if (u < SIT) onCatch(him, u);
  else if (u < SIT + SAT) sitDown(him, u - SIT);
  else {
    const late = u - (SAT - 0.28 - 0.22);
    if (late < JUMP) countThem(him, late);
    else leapHome(him, late);
  }
}

function onCatch(him, u) {
  const { P } = him,
    { F } = P;
  const open = ease((u - PEEP) / 0.42),
    look = ease((u - PEEP - 0.33) / 0.22),
    sway = 1 - ease((u - PEEP) / 0.1),
    br = beat(u, 0.1, 0.32, 1.45, 1.7);
  // The braking rotor nods down to one side, then to the other: here you can hit the collar.
  P.nod = br * (u < 0.95 ? 0.6 * snap(u - 0.1, 0.2, 0.12) : 0.6 * cos(PI * ease((u - 0.92) / 0.24)));
  P.spin = 3 * (1 - br) + 1.2;
  P.rest = 1 - open;
  P.grip = 1 - open;
  const giggle = beat(u, 0.5, 0.65, 1.0, 1.2);
  P.rz = (0.06 * sin(u * 7) - 0.12 * P.nod) * sway;
  P.y = 0.08 * abs(sin(u * 22)) * giggle;
  clench(P, (i) => (0.5 + 0.5 * sin(u * 9 + i * 1.6)) * sway + 0.9 * beat(u, 1.5, 1.62, 1.68, 1.78));
  sagging(him, sway);
  P.rx = 0.05 * sway;
  F.mood = u < 0.45 ? 'smug' : u < 1.2 ? 'chuckle' : 'smug';
  F.look = u > 1.2 ? 0.6 : 0;
  F.up = -0.4;
  if (open > 0) lookUnder(him, u, open, look);
}

// Up on his tips, the front ones apart, bent over the empty place.
function lookUnder(him, u, open, look) {
  const { P } = him,
    { F } = P;
  // He pushes up on the closed fist, then the tips step out in small arcs one after the other, the back pair last, and only then the weight goes over.
  const o = u - PEEP,
    p0 = -46 * DEG,
    off = OUTER - (TIP * sin(p0) + OUTER * cos(p0));
  P.rest = P.hand = 0;
  P.grip = 1 - open;
  P.level = mix(-1.19 + 0.26 * ease(o / 0.1), 0, ease((o - 0.25) / 0.17));
  for (const i of ALL) {
    const k = ease((o - [0.05, 0.08, 0.13, 0.16][i]) / 0.12),
      wx = SX[i] * ((ROOT[0] * 1.5) / CORE - FOOT[0]) - off * sin(OUT[i]),
      wz = SZ[i] * ((ROOT[2] * 1.5) / CORE - FOOT[1]) - off * cos(OUT[i]);
    plant(
      P,
      i,
      mix(wx, SX[i] * (i < 2 ? 0.3 : 0), k),
      FAR + mix(wz, i < 2 ? -0.1 : -0.5, k),
      (1 - k) * (0.95 + lowTip(him, p0)) + 0.36 * sin(PI * k),
      p0 * (1 - k),
    );
    P['u' + i] = 0;
    free(P, i, 1 - ease(o / 0.06), fist(i, 0.5));
  }
  const tilt = 0.09 * sin((u - 2.1) * 9) * look;
  P.y = 0.1 * open;
  P.rx += 0.42 * look;
  P.z = FAR - 0.1 * look;
  P.rz += tilt;
  F.mood = u < 2.12 ? 'smug' : 'shock';
  F.up = -1;
  F.look = 0.7 * sin((u - 2.1) * 9) * look;
  F.brow = 0.6;
  cue(P, 'empty', u > 2.12);
}

// Nothing! Up he goes, stiff. Then the knuckles give way, the tips fly up, and he sits down like a dropped crate.
function sitDown(him, s) {
  const { P } = him,
    { F } = P;
  const up = ease(s / 0.13),
    fall = clamp01((s - 0.36) / (PLOP - 0.36)),
    r = s > PLOP ? exp(-(s - PLOP) * 22) : 0,
    hit = ease((s - PLOP) / 0.06),
    tip = ease((s - 0.27) / 0.14) * (1 - hit);
  P.rest = fall ** 2.4;
  P.hand = 0;
  P.y = (0.1 + 0.42 * up) * (1 - fall) - 0.3 * ease((s - 0.28) / 0.1) * (1 - fall);
  P.z = FAR - 0.1 * (1 - up);
  P.x = 0.12 * tip;
  P.rx = 0.42 * (1 - up) - 0.1 * up + 0.12 * fall * (1 - hit) - 0.06 * hit;
  P.rz = -0.2 * tip;
  P.grip = 0.9 * fall;
  P.spin = 1.2 * (1 - up);
  P.sq = r;
  P.nod = -0.06 * up - 0.25 * tip;
  // The front left knuckle goes first and he tips over it; the others follow one by one. Their tips slap down after the box has hit.
  for (const i of ALL) {
    const n = [2, 0, 3, 1][i],
      arms = ease((s - 0.26 - 0.05 * n) / 0.15),
      slap = ease((s - PLOP - 0.02 - 0.02 * n) / 0.07);
    plant(P, i, SX[i] * (i < 2 ? 0.3 : 0), FAR + (i < 2 ? -0.1 : -0.5), 0.9 * arms, 0);
    free(P, i, arms, blend(blend(LAP2, UP, 0.18 * (n % 2)), LAPS[i], slap));
  }
  F.mood = 'shock';
  F.up = up * 0.3;
  F.brow = 1;
  F.look = 0;
  cue(P, 'plop', s > PLOP);
}

function countThem(him, u) {
  const { P } = him,
    { F, calm } = P;
  const up = COUNT.map((at) => snap(u - at, 0.09, 0.2));
  P.rest = 1;
  P.hand = 0;
  P.z = FAR;
  P.rx = -0.06;
  P.grip = 0.9;
  for (const i of ALL) {
    plant(P, i, SX[i] * (i < 2 ? 0.3 : 0), FAR + (i < 2 ? -0.1 : -0.5));
    free(P, i, 1, LAPS[i]);
  }
  // Left, right, and one from behind.
  free(P, 1, up[0], LEFT[1]);
  free(P, 0, up[1], LEFT[0]);
  free(P, 2, up[2], LEFT[2]);
  up.forEach((_, i) => cue(P, 'count' + i, u > COUNT[i]));
  const nod = COUNT.reduce((q, at) => q + beat(u, at - 0.02, at + 0.06, at + 0.1, at + 0.24), 0);
  P.rx += 0.1 * nod;
  P.rz = 0.07 * (up[0] * (u < COUNT[1] ? 1 : 0) - up[1] * (u < COUNT[2] ? 1 : 0));
  F.mood = u < 4.0 ? 'idle' : 'dazed';
  F.look = u < COUNT[1] ? 1 : u < COUNT[2] ? -1 : -0.8;
  F.up = 0.3;
  F.brow = 0.4;
  if (u > 3.95) {
    // Three? He looks left, he looks right.
    const a = beat(u, 3.95, 4.05, 4.2, 4.28),
      b = beat(u, 4.22, 4.32, 4.42, 4.5);
    P.ry = 0.3 * (a - b);
    F.look = a - b;
    F.up = 0;
    F.brow = 0.8;
    F.mood = 'dazed';
    for (const i of [0, 1, 2]) bend(P, i, 0.1 * sin(u * 24) * calm);
  }
  // The fourth has been behind him all the time. Tap. Tap.
  const rise = ease((u - 3.75) / 0.4),
    k = [TAP, TAP + 0.2].reduce((q, at) => q + beat(u, at - 0.13, at - 0.05, at - 0.03, at + 0.02), 0);
  if (rise > 0) {
    free(P, 3, rise, OVER);
    bend(P, 3, -0.05 * k, -0.2 * k, 0.75 * k + 0.5 * (1 - ease((u - 4.32) / 0.08)));
  }
  cue(P, 'knock0', u > TAP);
  cue(P, 'knock1', u > TAP + 0.2);
  if (u > TAP) {
    const f = beat(u, TAP, TAP + 0.03, TAP + 0.05, TAP + 0.16) + beat(u, TAP + 0.2, TAP + 0.23, TAP + 0.25, TAP + 0.36);
    P.rx += 0.07 * f;
    P.ry = 0;
    F.mood = u < TAP + 0.22 ? 'stun' : 'shock';
    F.up = 1;
    F.look = 0;
    P.shake = 0.8 * ease((u - 4.8) / 0.1);
  }
  P.nod = 0.3 * rise;
  // Fright: all four slap down on the floor and he ducks between them, ready to push.
  const duck = ease((u - 4.84) / 0.1);
  if (duck > 0) {
    for (const i of ALL) {
      P['u' + i] *= 1 - ease((u - 4.84 - 0.012 * i) / 0.1);
      plant(P, i, 0, FAR);
    }
    P.sq = 1.2 * duck;
    P.rx += 0.14 * duck;
    P.nod *= 1 - duck;
    F.up = 0.4;
    cue(P, 'duck', u > 4.94);
  }
}

// A leap back home, and there they are: four!
function leapHome(him, u) {
  const { P } = him,
    { F } = P;
  const f = clamp01((u - JUMP) / (HOMEAT - JUMP)),
    s = u - HOMEAT,
    h = 2.2 * hop(f),
    wave = beat(u, 5.7, 5.82, 6.22, 6.42),
    push = f < 0.17;
  P.rest = 1 - ease(f * 6);
  P.sq = 1.2 * (1 - ease(f * 6)) - 0.8 * beat(f, 0.05, 0.2, 0.3, 0.6);
  P.hand = 0;
  P.z = 0;
  shift(P, 0, FAR * (1 - f));
  lift(P, h);
  P.air = hop(f);
  P.spin = 3 + 22 * hop(f);
  P.nod = 0.3 * (1 - f) + 0.1 * sin(u * 20) * hop(f);
  for (const i of ALL) {
    const k = ease((f - 0.07) / 0.26);
    plant(P, i, 0, mix(FAR, FAR * (1 - f), k), h * k, -0.9 * min(1, f / 0.17) * (1 - ease((f - 0.17) / 0.5)));
    if (!push)
      free(P, i, ease((f - 0.17) / 0.16) * (1 - ease((f - 0.62) / 0.38)), blend(TRAIL[i], HANG, ease((f - 0.5) / 0.4)));
  }
  P.rx = -0.25 * hop(f) + 0.07;
  if (s > 0) P.y -= 0.5 * beat(s, 0, 0.05, 0.08, 0.25);
  cue(P, 'leap', true);
  cue(P, 'home', s > 0);
  free(P, 3, wave, WAVE);
  bend(P, 3, 0, 0.3 * sin(u * 24) * wave, 0.6 * sin(u * 24 - 0.5) * wave);
  P.ry += 0.18 * wave;
  P.rz += -0.08 * wave;
  F.mood = s < 0.2 ? 'shock' : s < 0.55 ? 'haha' : 'chuckle';
  F.look = wave;
  F.up = 0.4 * wave;
  F.brow = 0.6;
}
