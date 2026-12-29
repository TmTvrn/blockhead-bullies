// Standing about, walking, laughing, and what he does when he thinks nobody looks.
import { abs, beat, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { IN, OUT, STEP, TAU, WIDE } from './numbers.js';
import { cue, feet, foot, limp, snap, stamp, whirl } from './pose.js';
import { FIDGET } from './times.js';
const { exp, floor } = Math;

// At rest he is overwound and acts relaxed: shoulders up, knees together, a hum in the metal. The key creeps on by a click when nobody looks.
export function stand(P, t, k, m) {
  const { F } = P;
  P.y = 0.07 + 0.025 * sin(t * 2.1);
  P.rx = -0.03;
  P.shake = 0.22;
  feet(P, { x: -0.1, w: -0.1 });
  P.wind = 0.1;
  if (k !== 'idle' || m >= 0.5) return;
  const u = ((t % 5.2) + 5.2) % 5.2,
    eye = span(u, 3.1, 4.4, 0.12);
  P.wind += 0.125 * (snap(u, 2.9) - ease((u - 4.6) / 0.25));
  F.look = 0.9 * eye;
  F.brow = 0.6 * eye;
  P.y += 0.07 * beat(u, 2.9, 2.96, 3.2, 4.6);
  P.ry = 0.05 * sin(t * 0.8) + 0.1 * eye;
  F.mood = eye > 0.4 ? 'grit' : 'smug';
}

// Hiccups: with every ha he slips a click and his tongue of steel wags.
export function laugh(him, p) {
  const { P } = him,
    { F } = P;
  const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)),
    n = p * 1.9 * 3.1,
    i = floor(n),
    r = n - i,
    ha = hop(clamp01(r / 0.72));
  P.rx = (-0.2 + 0.1 * ha) * on;
  P.y += (0.16 * ha - 0.1) * on;
  P.q = IN + 1.15 * ha * on;
  P.out = OUT + 0.9 * ha * on;
  P.zf = 1 + 0.6 * ha * on;
  P.rz = 0.1 * (i % 2 ? 1 : -1) * ha * on * P.calm;
  foot(P, i % 2, { y: 0.26 * ha, p: -0.2 * ha }, on);
  P.wind = 0.1 + 0.125 * (i % 2 ? 1 - ease(r / 0.12) : ease(r / 0.12)) * on;
  F.mood = r < 0.62 ? 'haha' : 'chuckle';
  cue(P, 'ha' + (i % 2), r > 0.7 && on > 0.5);
}
export function sleep(him, p, t) {
  const { P } = him,
    { F } = P;
  feet(P, WIDE, 0.7);
  limp(P, t * 0.4, 0.7);
  F.mood = 'sleepy';
}
export function nod({ P }, p) {
  P.rx = 0.14 * hop(p);
}

// A waddle that runs down, step by step, till a double stamp winds him up again.
const RUN = [1.15, 1, 0.82, 0.62, 0.42, 1.3];
export function waddle(him, m) {
  const { P } = him,
    { F } = P;
  const c = him.way / STEP,
    n = ((floor(c) % 6) + 6) % 6,
    r = c - floor(c),
    A = mix(RUN[n], RUN[(n + 1) % 6], ease((r - 0.6) / 0.4));
  P.shake = 0;
  let w = 0;
  for (const i of [0, 1]) {
    const u = (((c / 2 + i * 0.5) % 1) + 1) % 1,
      st = 0.58,
      reach = STEP * st,
      g = clamp01((u - st) / (1 - st));
    foot(
      P,
      i,
      u < st
        ? { z: reach - 2 * reach * (u / st), y: 0, p: 0, x: 0, w: 0.05 }
        : {
            z: -reach + 2 * reach * ease(g),
            y: 0.3 * A * hop(g),
            p: 0.3 * sin(g * TAU) * (1 - g) * A,
            x: 0,
            w: 0.05,
          },
      m,
    );
    w += (i ? 1 : -1) * (u >= st ? hop(g) : 0);
    cue(P, 'step' + i, u < 0.12 && A > 0.55);
  }
  P.rz = 0.2 * w * A * P.calm * m;
  P.x = -0.2 * w * A * m;
  P.y = mix(P.y, (0.17 * abs(w) - 0.05) * A, m);
  P.ry = -0.13 * w * A * m;
  P.rx = 0.07 * m;
  const tired = (n + r) / 6;
  P.wind = mix(P.wind, 0.35 - 0.3 * ease(tired * 1.15), m);
  P.q = IN + 0.12 * abs(w);
  if (n === 5) {
    P.wind = mix(0.05, 0.35, (snap(r, 0.2) + snap(r, 0.62)) / 2);
    P.y += 0.1 * (beat(r, 0.05, 0.16, 0.18, 0.24) + beat(r, 0.46, 0.57, 0.6, 0.66));
  }
  F.mood = n < 3 ? 'smug' : n < 5 ? 'sleepy' : 'grit';
}
export function fidget(him, p) {
  const s = p * FIDGET;
  if (s > 0.4 && s < 3.9) slips(him, s);
  else if (s >= 3.9 && s < 7.9) dares(him, s - 4);
}

// One: a coil jumps out. Nobody saw that; back in it goes, with the boot.
// He freezes on his toes, leans over to look at it, checks left and right for witnesses, and gulps it down so hard that he lands on his heels.
function slips(him, s) {
  const { P } = him,
    { F } = P;
  const pop = snap(s, 0.75),
    inn = ease((s - 2.86) / 0.09),
    o = pop * (1 - inn),
    toe = ease((s - 0.75) / 0.08) * (1 - ease((s - 2.84) / 0.06)),
    bow = ease((s - 1.12) / 0.5) * (1 - ease((s - 2.02) / 0.22)),
    left = span(s, 2.06, 2.36, 0.1),
    right = span(s, 2.4, 2.7, 0.1),
    load = beat(s, 2.66, 2.8, 2.83, 2.9),
    jerk = beat(s, 2.86, 2.95, 3.06, 3.42),
    wob = exp(-(s - 0.75) * 2) * sin((s - 0.75) * 19) * (s > 0.75 ? 1 : 0),
    vain = span(s, 3.4, 3.85, 0.12);
  const swell = ease((s - 0.42) / 0.3) * (1 - ease((s - 0.75) / 0.05));
  P.q = IN + 1.45 * o + 0.3 * wob * o - 0.2 * jerk + 0.22 * swell;
  P.y -= 0.1 * swell;
  P.out = OUT + 1.5 * o;
  P.zf = 1 + 0.75 * o;
  P.h = 0.2 * hop(clamp01((s - 0.75) / 0.24));
  P.wind = 0.1 - 0.05 * o;
  P.shake = 0.25 + 0.9 * swell + 0.6 * toe * (1 - bow) * (s < 1.2 ? 1 : 0.3);
  P.y += 0.32 * toe - 0.16 * load + 0.04 * jerk;
  feet(P, { p: 0.4, x: -0.16, w: -0.16 }, toe);
  P.rx += 0.3 * bow + 0.12 * load - 0.32 * jerk;
  P.z += 0.26 * bow - 0.24 * jerk;
  feet(P, { p: -0.3 }, jerk);
  P.ry = 0.34 * (left - right) + 0.16 * vain * sin((s - 3.4) * 9);
  P.rz += 0.06 * (right - left);
  F.mood =
    s < 0.75
      ? 'smug'
      : s < 1.2
        ? 'shock'
        : s < 2.0
          ? 'sniff'
          : s < 2.66
            ? 'shock'
            : s < 2.88
              ? 'grit'
              : s < 3.3
                ? 'stun'
                : 'smug';
  F.look = 0.95 * (left - right) + 0.9 * vain * sin((s - 3.4) * 9);
  F.up = -0.9 * bow + 0.4 * vain;
  F.brow = s > 0.75 && s < 2.66 ? 1 : 0;
  cue(P, 'sproing', s > 0.75 && s < 1);
  cue(P, 'gulp', s > 2.9 && s < 3.2);
}

const CLICKS = [0.4, 0.95, 1.45, 1.85];
// Two: how far can he wind himself before he gets scared? Four clicks.
function dares(him, u) {
  const { P } = him,
    { F } = P;
  let c = 0;
  CLICKS.forEach((at, i) => {
    stamp(P, u, at, i % 2, 0.85);
    c += snap(u, at) / 4;
  });
  const fear = ease((u - 1.95) / 0.12),
    relief = ease((u - 2.75) / 0.9),
    k = c * (1 - relief);
  P.wind = 0.1 + 0.5 * k;
  P.shake = 0.2 + 1.7 * k * (0.4 + 0.6 * fear);
  P.tight = k;
  P.q = mix(IN, 0.42, k);
  P.out = mix(OUT, 3.4, k);
  const toe = fear * (1 - relief);
  P.y += 0.24 * toe - 0.05 * c - 0.14 * span(u, 3.0, 3.6, 0.2);
  P.rx -= 0.1 * toe - 0.1 * span(u, 3, 3.6, 0.2);
  feet(P, { x: -0.26, w: -0.2 }, k);
  feet(P, { p: 0.3 }, toe);
  P.sigh = span(u, 2.85, 3.5, 0.2);
  F.mood =
    u < 0.4 ? 'smug' : u < 1.5 ? 'chuckle' : u < 1.95 ? 'manic' : u < 2.75 ? 'shock' : u < 3.55 ? 'yawn' : 'smug';
  F.look = 0.95 * (span(u, 0.55, 0.9, 0.1) + span(u, 2.15, 2.55, 0.1));
  F.brow = fear * (1 - relief);
  if (him.lost) P.spin = whirl(u, CLICKS);
}
