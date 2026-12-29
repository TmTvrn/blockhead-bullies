// What is done to him: startled, panic, a blow, dizzy, the clamp off.
import { PI, abs, beat, cos, max, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { LONG } from './band.js';
import { HOME, IN, OUT, WIDE } from './numbers.js';
import { cue, feet, foot, keys, limp, snap, sprawl, stamp, step } from './pose.js';
import { OFF, OUCH } from './times.js';
const { exp } = Math;

const NEAR = { x: -0.24, w: -0.3 };
export function gasp(him, p) {
  const { P } = him,
    { F } = P;
  const u = beat(p, 0, 0.1, 0.6, 1),
    j = hop(clamp01(p / 0.34)),
    s = p * 0.8,
    tight = ease(p / 0.1);
  P.h = 0.4 * j;
  P.y += 0.16 * u;
  P.rx = -0.2 * u;
  P.q = IN - 0.35 * u;
  P.out = OUT - 0.5 * u;
  P.tight = u;
  P.fr = -0.05 * u;
  P.wind = 0.1 + 0.375 * u;
  feet(P, NEAR, tight);
  feet(P, { p: 0.3 * j }, tight);
  step(P, s, 0.44, 0, HOME, 0.11, 0.13, 0.5);
  step(P, s, 0.61, 1, HOME, 0.11, 0.13, 0.5);
  P.shake = 1.3 * u;
  F.mood = 'shock';
  F.brow = u;
}

// The key races off without him.
export function panic(him, p, t) {
  const { P } = him,
    { F } = P;
  const on = ease(p / 0.08) * (1 - ease((p - 0.88) / 0.12)),
    a = t * 21;
  P.spin = -5 * ease(p);
  for (const i of [0, 1]) {
    const s = sin(a + i * PI);
    foot(P, i, { y: 0.34 * max(0, s), z: 0.34 * cos(a + i * PI), p: 0.16 * cos(a + i * PI), x: 0 }, on);
  }
  P.ry = 0.5 * sin(t * 5.3) * on;
  P.rz = 0.1 * sin(a) * on * P.calm;
  P.y += 0.14 * abs(cos(a)) * on;
  P.q = IN + (0.65 + 0.65 * sin(t * 17)) * on;
  P.out = OUT + 0.8 * on;
  P.zf = 1 + 0.7 * on;
  P.shake = 0.8 * on;
  F.mood = 'shock';
  F.look = 0.9 * on * (sin(t * 5.3) > 0 ? 1 : -0.6);
  F.brow = 1;
}

const HIT = [
    [-0.01, 0],
    [0.05, 1],
    [0.15, 0.94],
    [0.32, -0.3],
    [0.45, 0],
  ],
  LATE = [
    [0.04, 0],
    [0.11, 1],
    [0.2, 0.9],
    [0.36, -0.14],
    [0.45, 0],
  ];
// All of the blow in three hundredths of a second, held for two pictures; a boot steps back and catches him, he swings home and a little past it. The roll is always late.
export function ouch({ P }, p, t, extra) {
  const s = p * OUCH,
    a = extra.from || 0,
    hit = keys(s, HIT),
    late = keys(s, LATE);
  P.rx = -0.4 * hit * cos(a);
  P.rz = 0.24 * hit * sin(a);
  P.y -= 0.14 * max(0, hit);
  P.z = -0.34 * hit;
  P.x = -0.14 * hit * sin(a);
  P.q = IN + 1.6 * late;
  P.out = OUT + 1.2 * max(0, late);
  P.zf = 1 + 0.8 * max(0, late);
  P.wind = 0.1 - 0.3 * hit;
  foot(P, 1, { p: -0.28, y: 0.14 }, max(0, hit));
  step(P, s, 0.05, 0, { z: -0.5, w: 0.2 }, 0.1, 0.24, 0);
  step(P, s, 0.27, 0, { z: 0, w: -0.1 }, 0.13, 0.16, 0);
  cue(P, 'step0', s > 0.15 && s < 0.25);
}
export function stun(him, p, t) {
  const { P } = him,
    { F } = P;
  const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14));
  const u = p * 2;
  step(P, u, 0.03, 0, WIDE);
  step(P, u, 0.22, 1, WIDE);
  limp(P, t, w * ease((u - 0.3) / 0.24), w);
  const late = sin((t - 0.55) * 2.6),
    caught = beat(u, 0.86, 1.02, 1.04, 1.18),
    wide = ease((u - 0.9) / 0.2);
  // The key swings like the pendulum of a clock that runs down, the roll sags and curls in half a beat behind him; once a boot has to catch him.
  P.q = mix(IN, 1.9 + 0.75 * late, w);
  P.out = mix(OUT, 4.6, w);
  P.zf = mix(1, 1.6 + 0.25 * late, w);
  P.spin = 0.2 * sin(t * 4.4 - 0.6) * w;
  P.rz += 0.1 * caught;
  foot(P, 1, { x: 0.62, z: 0.2, w: 0.5 }, wide);
  P.fy1 += 0.34 * caught;
  step(P, u, 1.58, 1, { ...HOME, z: 0 }, 0.15);
  step(P, u, 1.8, 0, HOME);
  cue(P, 'step1', u > 1.16 && u < 1.4);
  P.dizzy = w;
  F.mood = p < 0.3 ? 'stun' : 'dazed';
}

// The clamp goes, and with it all of him that was ever tense. Seconds of bliss; then he stamps to wind up nothing.
export function disarmed(him, p) {
  const { G, P } = him,
    { F } = P;
  const s = p * OFF,
    flow = ease((s - 0.3) / 1.6),
    run = clamp01((s - 0.3) / 1.6),
    gone = ease((s - 1.85) / 0.35);
  P.off = s;
  P.out = mix(OUT, LONG, 0.25 * run + 0.75 * flow);
  P.q = mix(IN, 2.5, ease((s - 0.25) / 0.3));
  P.zf = mix(1, 1.75, ease((s - 0.25) / 0.3));
  P.pile = ease(s / 0.36);
  P.fall = s;
  P.ring = 0.2 * sin((s - 2.3) * 8.5) * exp(-max(0, s - 2.3) * 1.1) * ease((s - 2.1) / 0.3) + 0.07 * G.wave.x;
  P.free = gone;
  P.wind = 0.1 * (1 - ease(s / 0.3));
  P.spin = -4 * (1 - (1 - clamp01((s - 0.3) / 2.5)) ** 2);
  const hit = beat(s, 0, 0.06, 0.12, 0.5),
    bliss = ease((s - 0.6) / 0.5) * (1 - ease((s - 2.5) / 0.3));
  P.rz = 0.16 * hit;
  P.x = -0.15 * hit;
  P.y += 0.1 * hit;
  limp(P, s * 1.2, sprawl(P, s, 0.6, 2.42), bliss);
  P.sigh = span(s, 0.7, 1.8, 0.2);
  const tries = ease((s - 2.75) / 0.25),
    sad = ease((s - 4.75) / 0.4);
  P.shake = 0;
  P.rx = mix(P.rx, 0.08, tries);
  [
    [3.1, 1],
    [3.45, 0],
    [3.75, 1],
    [4.45, 0],
  ].forEach(([at, i], n) => {
    stamp(P, s, at, i, n === 3 ? 1.25 : 1);
    P.spin += 0.125 * snap(s, at);
    cue(P, 'empty' + n, s > at && s < at + 0.3);
  });
  const fall = ease((s - 4.72) / 0.34);
  P.spin -= 0.5 * fall;
  const see = span(s, 3.95, 4.24, 0.12),
    look = span(s, 2.2, 2.7, 0.14);
  P.ry = 0.16 * see + 0.12 * beat(s, 4.75, 4.9, 5.1, 5.3);
  const s0 = ease((s - 4.86) / 0.14),
    s1 = ease((s - 5.12) / 0.16);
  step(P, s, 4.76, 0, { x: 0.14, w: 0.2, z: 0.1 }, 0.13, 0.16);
  step(P, s, 5.02, 1, { x: 0.12, w: 0.3 }, 0.13, 0.13);
  P.y -= 0.14 * s0 + 0.16 * s1;
  P.rx += 0.07 * s0 + 0.11 * s1;
  P.rz += 0.05 * s0 * (1 - s1);
  cue(P, 'step0', s > 4.89 && s < 5);
  cue(P, 'step1', s > 5.15 && s < 5.3);
  P.fr = 0.1 * max(bliss, sad);
  F.mood =
    s < 0.3
      ? 'shock'
      : s < 0.75
        ? 'stun'
        : s < 1.7
          ? 'yawn'
          : s < 2.2
            ? 'sleepy'
            : s < 2.8
              ? 'shock'
              : s < 3.8
                ? 'angry'
                : s < 4.2
                  ? 'grit'
                  : s < 4.5
                    ? 'rage'
                    : s < 5.1
                      ? 'shock'
                      : 'dazed';
  F.look = 0.95 * see + 0.9 * span(s, 4.7, 5.05, 0.1) + (bliss > 0.3 ? F.look : 0);
  F.up = -0.8 * look - 0.7 * sad;
  F.brow = s > 4.7 || look > 0.3 ? 1 : s > 2.8 ? -0.7 : 0;
  cue(P, 'clamp', s < 0.4);
  cue(P, 'flop', s > 1.95 && s < 2.4);
}
