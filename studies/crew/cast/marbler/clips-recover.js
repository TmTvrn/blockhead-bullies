// Spent: the tube falls on its mouth, he falls over it. One look through the glass, two knocks with his forehead: nothing in there. Then he counts them home, and one is missing.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { KE } from './herd.js';
import { R4, comesHome, offHisHead, revs, when } from './homecoming.js';
import { N } from './model.js';
import { ALL, DIM, INTO, KICKUP, LEVEL, LOW, OPEN, SIDE, SLID, SWING, TAU, WIDE, mod } from './numbers.js';
import { cue, hand, hang, hip, lift, roll, toCrank } from './pose.js';
import {
  BONK,
  BOW,
  CALL,
  CATCH,
  HEAVE,
  LAND,
  LATER,
  LOOK1,
  LOOK2,
  PUT,
  ROLL,
  SEE,
  SHAKE,
  STOOD,
  TOTAL,
  TOUCH,
  UPAT,
} from './times.js';
const { PI, abs, exp, floor, max, min, round, sin } = Math;

export function recover(him, u, T0) {
  const { P } = him,
    { F } = P;
  P.seam = 0;
  const settle = ease((u - 0.05) / 0.5),
    up = ease((u - HEAVE) / 0.24),
    scoop =
      (clamp01((u - TOUCH + 0.32) / 0.32) ** 2 -
        0.045 * hop(clamp01((u - TOUCH) / 0.13)) * (u < TOUCH + 0.13 ? 1 : 0)) *
      (1 - up),
    over = u - STOOD,
    sway = over > 0 ? exp(-over * 8) * sin(over * 21) : 0,
    heave = beat(u, UPAT - 0.06, UPAT + 0.1, HEAVE + 0.03, STOOD - 0.04),
    kick = (1 - settle) * KE,
    back = 1 - ease((u - 0.6) / 0.5),
    T1 = T0 - R4,
    X = 3 + mod(0.3 - INTO, 1);
  P.turns = T0 - revs(u);
  P.gold = 1;
  roll(P, (SLID - 1.35) * back);
  P.aim = mix(mix(LEVEL - KICKUP * KE, 0.12, ease(u / 0.5)), 0, up);
  P.swing = 0.27 * scoop + SWING * (1 - settle);
  P.out = max(0.2 * scoop, WIDE * (1 - settle));
  P.lid =
    u < STOOD + 0.14
      ? OPEN + 0.07 * ease((u - TOUCH + 0.02) / 0.14) * (1 - ease((u - HEAVE) / 0.2))
      : max(0, OPEN * (1 - snap(u - STOOD - 0.14, 0.09, 0.0)));
  P.rx = -0.36 * kick;
  P.y = LOW * (1 - settle) + 0.2 * kick;
  P.ry = SIDE * (1 - settle);
  P.rz = -0.07 * (1 - settle);
  // Past his face, not across it.
  const by = 4 * scoop * (1 - scoop);
  P.swing += 0.4 * by;
  P.ry += 0.22 * by;
  P.scoop = scoop;
  P.tip = 0.16 * ease((u - 0.08) / 0.4) * (1 - ease((u - TOUCH + 0.3) / 0.3)) - 0.45 * scoop;
  // Down it falls and hits the floor: he sinks in, the rim hops once. Up again: first he ducks under it, throws it over, it swings past, and the whole of him rocks after it.
  const thud = beat(u, TOUCH - 0.01, TOUCH + 0.04, TOUCH + 0.07, TOUCH + 0.27);
  P.y -= 0.34 * thud;
  P.rx += 0.13 * thud;
  P.p0 -= 0.1 * thud;
  P.p1 -= 0.1 * thud;
  P.aim -= 0.16 * beat(u, TOUCH - 0.46, TOUCH - 0.36, TOUCH - 0.32, TOUCH - 0.2);
  P.rx -= 0.1 * beat(u, TOUCH - 0.46, TOUCH - 0.34, TOUCH - 0.28, TOUCH - 0.12);
  cue(P, 'thud', u > TOUCH);
  P.y += -0.34 * heave + 0.24 * max(0, sway);
  P.rx += 0.2 * heave - 0.3 * sway;
  P.rz -= 0.12 * heave;
  roll(P, 0.22 * heave - 0.3 * max(0, sway));
  P.aim -= 0.42 * sway;
  P.p0 -= 0.16 * max(0, sway);
  P.p1 -= 0.16 * max(0, sway);
  cue(P, 'stood', over > 0);
  P.jump = over > 0 ? hop(clamp01(over / 0.2)) : 0;
  F.mood = 'smug';
  if (u < CALL - 0.15) {
    // The gold one comes down on his head. He notices nothing.
    const c = u - LAND,
      b = beat(c, 0, 0.04, 0.07, 0.25);
    P.y -= 0.14 * b;
    P.rx += 0.08 * b;
    F.mood = u < 0.32 ? 'manic' : c > 0 && c < 0.16 ? 'blink' : 'smug';
    cue(P, 'clonk', c > 0);
    hang(P, ease(u / 0.35));
  } else hip(P, 1);
  if (scoop > 0) callsThem(P, u, scoop);
  const slump = clamp01((u - 0.16) / (TOUCH - 0.12)) ** 2 * (1 - ease((u - CALL + 0.12) / 0.34));
  if (slump > 0) outOfBreath(P, u, slump);
  if (u > STOOD + 0.12) countsUp(P, u);
  looksUnder(P, u);
  shakesTube(P, u);
  bendsDown(P, u);
  catchesIt(P, u);
  // Back to work: the whole herd out of the tube and round.
  const g = ease((u - PUT - 0.2) / (TOTAL.recover - PUT - 0.2));
  if (u > PUT) {
    P.turns = T1 + X * g;
    P.y += 0.05 * sin(P.turns * TAU) * (1 - g);
    F.mood = u < PUT + 0.5 ? 'chuckle' : 'idle';
    F.up = 0.8 * beat(u, PUT, PUT + 0.2, TOTAL.recover - 0.4, TOTAL.recover);
    F.look = -0.6;
  }
  P.gi = round(mod(N - 0.7 - (T1 + X), N)) % N;
  P.balls = (i, o) => (i ? comesHome(him, u, g, i - 1, o) : offHisHead(him, u, o));
}
// It jumps off his foot, he catches it, and where is it safe? Exactly.
function catchesIt(P, u) {
  const { F } = P;
  cue(P, 'ouchfoot', u > BONK);
  const joy = ease((u - CATCH) / 0.1) * (1 - ease((u - PUT + 0.05) / 0.2));
  if (u > BONK + 0.16) {
    F.mood = u < CATCH ? 'shock' : u < CATCH + 0.4 ? 'haha' : 'chuckle';
    F.look = -0.5 * joy;
    F.up = 0.35 * joy;
    F.brow = 0.6;
  }
  P.y += 0.16 * joy * abs(sin((u - CATCH) * 13));
  P.rz += 0.1 * joy;
  P.lid += 0.35 * joy * abs(sin((u - CATCH) * 13));
  const grab = ease((u - BONK - 0.05) / 0.24) * (1 - ease((u - PUT) / 0.24)),
    cu = clamp01((u - CATCH) / 0.2),
    lay = ease((u - PUT + 0.26) / 0.2);
  hand(
    P,
    'b',
    grab,
    [
      mix(mix(-1.75, -1.95, cu), DIM.x, lay),
      mix(mix(3.0, 4.35, ease(cu)), DIM.y + 0.9 * hop(lay), lay),
      mix(mix(2.9, 2.6, cu), DIM.z, lay),
    ],
    [0.7, 0.15, mix(0.6, -0.1, lay)],
    [0, mix(-1, 1, ease(lay * 1.4)), 0.15],
    0.6,
    { hold: 1, thumb: 0.6 },
  );
}
// Then where? He bends down to look under himself ... and off his own head it rolls.
function bendsDown(P, u) {
  const { F } = P,
    bow = beat(u, BOW, BOW + 0.36, BONK - 0.02, BONK + 0.2),
    hurt = beat(u, BONK, BONK + 0.05, BONK + 0.12, BONK + 0.3);
  P.rx += 0.62 * bow;
  P.y += 0.12 * bow;
  roll(P, -0.75 * bow);
  P.aim -= 0.2 * bow;
  P.tip = 0.3 * bow;
  if (bow > 0.1) {
    F.mood = u < ROLL + 0.12 ? 'idle' : 'shock';
    F.up = u < ROLL + 0.1 ? -1 : 0.2;
    F.look = u < ROLL ? 0.7 * sin((u - BOW) * 13) : -0.2;
    hand(P, 'b', bow, [-3.0, 3.6, -0.5], [-0.4, 0.3, -0.85], [-0.4, 0.8, 0], 0.2, { spread: 0.3 });
  }
  lift(P, 0, 0.55 * hurt, -0.35 * hurt);
  P.rz -= 0.1 * hurt;
  if (u > BONK && u < BONK + 0.16) F.mood = 'stun';
}
// Is it stuck in there?
function shakesTube(P, u) {
  const { F } = P,
    w = beat(u, SHAKE, SHAKE + 0.08, SHAKE + 0.34, SHAKE + 0.46),
    q = sin((u - SHAKE) * 36);
  P.aim += 0.24 * q * w;
  P.rz += 0.14 * sin((u - SHAKE) * 36 + 1) * w;
  P.rattle += w;
  P.lid += 0.5 * w * abs(q);
  P.y += 0.12 * abs(q) * w;
  if (w > 0.1) {
    F.mood = 'rage';
    F.look = 1;
    F.up = 0.6;
    hand(P, 'b', w, [-2.6, 5.0 + 0.4 * q, 1.4], [0.2, 1, 0.1], [-0.3, 0, -1], 1.5, { thumb: 1 });
    cue(P, 'clatter' + floor(u * 9), true);
  }
}
// Not under this one. Not under that one.
function looksUnder(P, u) {
  const { F } = P;
  for (const [at, i, s] of [
    [LOOK1, 1, 1],
    [LOOK2, 0, -1],
  ]) {
    const w = beat(u, at, at + 0.17, at + 0.44, at + 0.64);
    if (w <= 0) continue;
    lift(P, i, (s > 0 ? 0.72 : 0.95) * w, -0.42 * w);
    P['x' + i] += s * (s > 0 ? 0.62 : 0.35) * w;
    P.rz += (s > 0 ? 0.13 : 0.2) * w;
    P.rx += 0.3 * w;
    P.ry += (s > 0 ? 0.34 : -0.12) * w;
    if (s < 0) P.tip = 0.28 * w;
    P.x -= s * 0.35 * w;
    P.y -= 0.22 * w;
    F.look = s;
    F.up = -1;
    F.mood = 'shock';
    P.aim -= 0.1 * w * (s > 0 ? 1 : 0);
    if (s < 0) hand(P, 'b', w, [-2.9, 2.3, 1.9], [0.1, -0.7, 0.7], [-0.4, 0.6, 0.7], 0.6);
    cue(P, 'stamp' + i, u > at + 0.6);
  }
}
// One finger goes up the tube: two, two, ... and there.
function countsUp(P, u) {
  const { F } = P,
    pt = beat(u, STOOD + 0.17, STOOD + 0.42, SEE - 0.1, SEE + 0.05),
    n = clamp01((u - 5.03 - LATER) / 0.4),
    dab = abs(sin(n * PI * 3));
  hand(
    P,
    'b',
    pt,
    [mix(-1.0, -0.8, n) - 2.2 * (1 - pt), mix(5.75, 6.35, n) + 0.16 * dab, 1.9],
    [0.86, 0.45 + 0.1 * dab, 0.1],
    [-0.4, 0.75, 0.5],
    1.4,
    { point: 1, thumb: 1 },
  );
  P.ry += 0.26 * pt;
  P.rz -= 0.07 * pt;
  P.rx -= 0.04 * pt;
  F.look = pt > 0.2 ? 0.95 : 0;
  F.up = pt > 0.2 ? mix(-0.3, 0.7, n) : 0;
  if (pt > 0.2) F.mood = u < 5.24 + LATER ? 'smug' : 'idle';
  const sh = beat(u, SEE, SEE + 0.07, SEE + 0.18, SEE + 0.3);
  P.y += 0.42 * sh;
  P.rx -= 0.18 * sh;
  P.p0 -= 0.1 * sh;
  P.p1 -= 0.1 * sh;
  if (u > SEE) {
    F.mood = 'shock';
    F.brow = 1;
  }
  P.rattle = 0;
  hand(
    P,
    'b',
    ease((u - SEE) / 0.07) * (1 - ease((u - SEE - 0.26) / 0.15)),
    [-2.46, 4.8, 1.0],
    [0.1, 1, 0.04],
    [-1, 0.12, 0.1],
    0.35,
    { spread: 0.3 },
  );
  cue(P, 'gone', u > SEE);
}
// Forehead towards the glass, hand on the floor, treads apart, out of breath.
function outOfBreath(P, u, slump) {
  const { F } = P,
    pant = sin((u - TOUCH) * 10.5) * (1 - 0.7 * span(u, 1.22, 1.72, 0.1)),
    peer = span(u, 1.12, 1.8, 0.14),
    knock = beat(u, 1.3, 1.36, 1.38, 1.47) + beat(u, 1.5, 1.56, 1.58, 1.68),
    sigh = beat(u, 1.74, 1.86, 1.94, 2.12);
  P.y -= (0.3 - 0.05 * pant + 0.08 * sigh) * slump;
  P.rx += (0.3 + 0.045 * pant - 0.05 * peer + 0.07 * sigh) * slump;
  P.rz -= (0.17 + 0.05 * peer + 0.1 * knock) * slump;
  P.ry += (0.12 + 0.2 * peer) * slump;
  P.x += (0.1 + 0.08 * knock) * slump;
  P.tip -= 0.06 * knock * slump;
  P.rattle += 0.6 * knock;
  P.lid -= 0.1 * knock;
  P.stance = max(P.stance, slump);
  P.w0 += 0.14 * slump;
  P.w1 -= 0.14 * slump;
  hand(P, 'b', slump, [-2.75, 1.75 + 0.04 * pant, 1.0 + 0.1 * pant], [0.05, -1, 0.3], [-1, 0.1, 0.2], 0.25, {
    spread: 0.12,
  });
  cue(P, 'pant0', u > 0.72);
  cue(P, 'pant1', u > 1.05);
  cue(P, 'tock0', u > 1.36);
  cue(P, 'tock1', u > 1.56);
  cue(P, 'pant2', u > 1.84);
  if (u < CALL - 0.22) {
    F.look = 0.5 * slump + 0.4 * peer;
    F.up = -0.5;
    F.brow = 1;
    F.mood = u < 0.32 ? 'manic' : u < TOUCH + 0.12 ? 'stun' : u < 1.12 ? 'dazed' : u < 1.72 ? 'idle' : 'sleepy';
  }
}
// Mouth of the tube on the floor, screw backwards: come along!
function callsThem(P, u, scoop) {
  const { F } = P;
  P.rx += 0.1 * scoop;
  P.rz -= 0.1 * scoop;
  P.y -= 0.3 * scoop;
  P.ry -= 0.12 * scoop;
  F.look = 0.75 * scoop;
  F.up = -0.75 * scoop;
  F.mood = 'chuckle';
  const a = -P.turns * TAU;
  P.rattle = 0.25 * beat(u, CALL, CALL + 0.4, UPAT - 0.2, UPAT);
  toCrank(P, ease((u - CALL + 0.15) / 0.22) * (1 - ease((u - HEAVE - 0.02) / 0.2)));
  let nod = 0,
    got = 0; // so many are in
  for (let r = 0; r < ALL; r++) {
    const e = u - when(r);
    nod += beat(e, -0.07, 0, 0.03, 0.17);
    if (e > 0) got++;
    cue(P, 'in' + r, e > 0);
  }
  nod = min(1, nod);
  P.rx += 0.12 * nod;
  P.y -= 0.2 * nod - 0.02 * sin(a);
  P.p0 -= 0.24 * nod;
  P.p1 -= 0.1 * nod;
  P.rz += 0.1 * nod;
  P.swing += 0.1 * nod;
  if (got > 3) F.mood = 'haha';
  else if (nod > 0.5) F.mood = 'smug';
  F.look += 0.25 * nod;
  if (u < CALL + 0.25) {
    const c = beat(u, CALL - 0.22, CALL - 0.12, CALL + 0.1, CALL + 0.25);
    F.mood = 'shock';
    P.rx -= 0.14 * c;
    P.y += 0.12 * c;
  }
}
