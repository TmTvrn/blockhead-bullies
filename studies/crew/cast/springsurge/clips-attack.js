// His attack: he winds himself up, click by click, and lets go of all of it at once. Afterwards he lies on his back and is happy.
import { PI, beat, cos, max, min, sin, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { IN, OUT } from './numbers.js';
import { cue, feet, foot, keys, snap, stamp, whirl } from './pose.js';
import { AGAIN, STAMPS, WIND } from './times.js';
const { exp, floor } = Math;

export function notice(him, p) {
  const { P } = him,
    { F } = P;
  const u = beat(p, 0.04, 0.2, 0.55, 0.95);
  P.y += 0.16 * u;
  P.rx = 0.12 * u;
  P.wind = 0.1 + 0.125 * snap(p * 0.5, 0.06) * (1 - ease((p - 0.75) / 0.25));
  P.q = IN - 0.2 * u;
  F.mood = p < 0.5 ? 'shock' : 'angry';
  F.brow = -0.5;
}

// Tick. Tick. Tick... He gets smaller and stiffer. One click too many, and he hangs there on his toes and wishes he had not.
export function windUp(him, p) {
  const { P } = him,
    { F } = P;
  const s = p * WIND;
  let n = 0,
    c = 0;
  P.wind = 0.1;
  STAMPS.forEach((at, i) => {
    const lead = i > 3 ? 0.2 : 0.28,
      d = i % 2 ? -1 : 1,
      up = beat(s, at - lead, at - 0.07, at - 0.05, at);
    stamp(P, s, at, (i + 1) % 2, i > 3 ? 0.8 : 1, lead);
    P.rz += d * 0.09 * up * P.calm;
    P.ry += d * 0.2 * up * P.calm;
    P.rx -= 0.1 * up;
    c += snap(s, at) / 7;
    if (s > at) n = i + 1;
  });
  P.wind += 0.875 * c;
  const hang = ease((s - 2.5) / 0.22),
    tn = n / 7;
  P.y -= 0.36 * c;
  P.rx += 0.03 + mix(-0.03, 0.2, c) - 0.46 * hang;
  P.shake = 0.2 + 1.1 * c + 0.9 * hang;
  P.fr = -0.06 * c;
  P.tight = c;
  P.out = mix(OUT, 3.2, c);
  P.q = mix(IN, 0.4, c);
  P.zf = mix(1, 0.85, c);
  for (const i of [0, 1]) {
    let k = 0;
    STAMPS.forEach((at, j) => {
      if ((j + 1) % 2 === i) k += ease((s - at + 0.2) / 0.15) / (i ? 4 : 3);
    });
    foot(P, i, { x: -0.28, w: -0.16 }, k);
  }
  // Up on his toes, and it still climbs: the shaking grows, plate and roll creep out, the key strains back tooth by tooth. Then not a sound. Then he ducks.
  const plea = s - 2.5,
    grow = clamp01((s - 2.6) / 0.52) ** 1.6,
    still = ease((s - 3.12) / 0.03),
    duck = ease((s - 3.29) / 0.09);
  let teeth = 0;
  [2.74, 2.88, 2.99, 3.08].forEach((at, i) => {
    teeth += snap(s, at);
    cue(P, 'tooth' + i, s > at && s < at + 0.06);
  });
  P.y += (0.68 + 0.1 * grow) * hang * (1 - duck) - 0.1 * duck;
  feet(P, { p: 0.34 + 0.14 * grow }, hang * (1 - duck));
  P.shake = (0.2 + 1.1 * c * (1 - 0.75 * hang) + 3.2 * grow) * (1 - still);
  P.fr = mix(-0.06 * c, 0.24, grow) - 0.2 * duck;
  P.wind -= 0.05 * teeth * hang;
  P.q += (0.05 * teeth + 0.12 * grow) * (1 - duck);
  P.rx += 0.07 * grow * (1 - duck) + 0.34 * duck;
  P.rz += 0.055 * sin(s * 9) * hang * (1 - still) * P.calm;
  P.x += 0.07 * sin(s * 9) * hang * (1 - still);
  P.ry = 0.16 * beat(plea, 0.1, 0.2, 0.34, 0.44) * hang;
  F.mood =
    s < 0.7 ? 'smug' : s < 1.5 ? 'angry' : s < 2.3 ? 'grit' : plea < 0.15 ? 'shock' : plea < 0.45 ? 'grit' : 'shock';
  F.brow = hang > 0.3 ? 1 : -0.4 * tn;
  F.look = 0.95 * beat(plea, 0.1, 0.18, 0.36, 0.44);
  F.up = plea > 0.45 ? 0.35 : 0;
  F.glow = 0.7 * c * c;
  if (him.lost) P.spin = whirl(s, STAMPS);
}

// All of it, at once. Then nothing hurts any more. Then: where is everything?
export function letGo(him, s) {
  const { P } = him,
    { F } = P;
  const go = 1 - (1 - clamp01(s / 0.3)) ** 2,
    kick = beat(s, 0, 0.07, 0.14, 0.5),
    up = beat(s, 2.72, 2.84, 2.96, 3.08),
    t1 = s - 3.4,
    roll = clamp01(t1 / 1.05),
    tugs = min(3, floor(roll * 3)) / 3 + ease(((roll * 3) % 1) * 1.25) / 3,
    home = roll >= 1 ? 1 : tugs,
    slap = t1 - 1.05,
    late = s - 4.45;
  P.wind = 0.775 * (1 - go);
  P.spin = -4 * (1 - (1 - clamp01(s / 1.7)) ** 2.6);
  P.out = mix(3.2, 7.1, go);
  P.q = mix(0.4, 5.0, go);
  P.zf = mix(0.85, 2.1, go);
  P.tight = 1 - go;
  // The roll skims along the floor and bangs down at full length. It lies there for two pictures; only then the jerk arrives: a hump runs down the ribbon, throws the roll up and it knocks down, once, and once more softly.
  const hump1 = (s - 0.48) / 0.42,
    hump2 = (s - 0.86) / 0.4;
  if (s < 0.3) {
    P.ha = 0.5 * hop(clamp01((s - 0.14) / 0.16));
    P.hz = 5.6;
  } else if (hump1 > 0 && hump1 < 1) {
    P.ha = 1.05 * ease(hump1 / 0.2) * (1 - ease((hump1 - 0.86) / 0.14));
    P.hz = 1.4 + 4.6 * hump1;
  } else if (hump2 > 0 && hump2 < 1) {
    P.ha = 0.45 * ease(hump2 / 0.3) * (1 - ease((hump2 - 0.82) / 0.18));
    P.hz = 2.6 + 3.4 * hump2;
  }
  P.h = 0.34 * hop(clamp01(s / 0.34));
  P.rx = -0.3 * kick;
  P.z = -0.18 * kick;
  P.shake = 1.4 * kick;
  P.fr = 0.16 * kick;
  feet(P, { x: -0.28, w: -0.16 }, 1 - ease(s / 0.2));
  feet(P, { p: -0.2 }, beat(s, 0, 0.07, 0.14, 0.34));
  P.y = 0.1;
  P.rx += 0.09 * (1 - ease(s / 0.04));
  if (him.lost) {
    P.rx = 0.34 * (1 - ease(s / 0.05));
    P.z = 0.3 * beat(s, 0, 0.09, 0.42, 0.66);
    P.h = 0;
    P.shake = 0;
    P.fr = 0.1 * beat(s, 0, 0.06, 0.3, 0.45);
    feet(P, { p: 0.3 }, beat(s, 0, 0.08, 0.36, 0.52));
    P.spin = -3 * (1 - (1 - clamp01(s / 1.7)) ** 2.6);
  }
  P.hold = ease(s / 0.07) * (1 - ease((s - 3.0) / 0.38));
  const run = clamp01(s / 0.3);
  P.want = 3.2 + 3.5 * run * (1.3 - 0.3 * run);
  tumble(him, s);
  P.sigh = span(s, 1.0, 2.1, 0.2);
  if (t1 > 0 && !him.lost) {
    P.q = mix(5.0, IN, home);
    P.out = mix(7.1, OUT, ease((home - 0.45) / 0.55));
    P.zf = mix(2.1, 1, ease((home - 0.5) / 0.5));
    const pull = roll < 1 ? sin(((roll * 3) % 1) * PI) : 0;
    P.rx = -0.2 * pull;
    P.y += 0.12 * pull;
    foot(P, floor(roll * 3) % 2, { p: -0.22, x: 0.1, y: 0.12 }, pull);
    P.wa = 0.12 * pull;
    P.wp = -s * 16;
  }
  const bump = beat(slap, -0.02, 0.05, 0.08, 0.4);
  P.rx -= 0.24 * bump;
  P.y += 0.1 * bump;
  P.q -= 0.15 * bump;
  if (him.lost) {
    P.rx += 0.24 * bump;
    P.y -= 0.1 * bump;
  }
  const w1 = late - 0.5,
    w2 = late - 0.85;
  if (late > 0) {
    stamp(P, s, AGAIN[0], 1, 0.9);
    stamp(P, s, AGAIN[1], 0, 0.9);
    P.wind = 0.05 * (snap(s, AGAIN[0]) + snap(s, AGAIN[1]));
  }
  feet(P, { x: -0.1, w: -0.1 }, ease(w1 / 0.3));
  P.shake += 0.5 * ease(w2 / 0.1) * (1 - 0.6 * ease((w2 - 0.3) / 0.3));
  cue(P, 'twang', s < 0.5);
  cue(P, 'reach', s >= 0.295 && s < 0.45);
  cue(P, 'knock1', hump1 > 0.97 && hump1 < 1.3);
  cue(P, 'knock2', hump2 > 0.97 && hump2 < 1.3);
  cue(P, 'slap', slap > 0 && slap < 0.6);
  cue(P, 'thud', s > 0.78 && s < 1.1);
  cue(P, 'back', s > 3.24 && s < 3.5);
  F.look = 0.35 * sin(s * 2.6) * span(s, 1.0, 2.6, 0.3);
  F.mood =
    s < 0.3
      ? 'bellow'
      : s < 0.5
        ? 'manic'
        : s < 0.8
          ? 'shock'
          : s < 1.05
            ? 'stun'
            : s < 1.85
              ? 'yawn'
              : s < 2.72
                ? 'sleepy'
                : s < 3.02
                  ? 'shock'
                  : slap < 0
                    ? 'grit'
                    : slap < 0.4
                      ? 'stun'
                      : s < 5.35
                        ? 'angry'
                        : 'smug';
  F.up = -0.8 * up - 0.3 * (slap < 0 && t1 > 0 ? 1 : 0);
  F.brow = (s > 2.7 && s < 3.02) || (s > 0.5 && s < 0.8) ? 1 : 0;
  F.glow = 0.7 * (1 - go);
  if (him.lost) empty(him, s);
}

// Nothing came. He stares down into the slot, and falls over all the same; up again he bends down and looks once more, for a long time, asks the hero with his eyes, and stamps for nothing.
function empty(him, s) {
  const { P } = him,
    { F } = P;
  const bow = ease((s - 3.52) / 0.26) * (1 - ease((s - 4.3) / 0.24)),
    ask = span(s, 4.42, 4.86, 0.1),
    shy = beat(s, 5.42, 5.56, 5.7, 5.94);
  P.rx += 0.3 * bow + 0.05 * bow * sin((s - 3.7) * 9) + 0.08 * shy;
  P.y -= 0.16 * bow + 0.12 * shy;
  P.ry += 0.14 * bow * sin((s - 3.6) * 5.2) + 0.14 * ask;
  P.spin += whirl(s, AGAIN);
  P.shake = 0;
  F.glow = 0;
  F.up = -1 * max(span(s, 0.14, 0.6, 0.06), bow) - 0.7 * shy;
  F.look = s < 1 ? 0 : s < 3 ? F.look : 0.6 * bow * sin((s - 3.6) * 5.2) + 0.9 * ask;
  F.brow = s < 0.9 || bow > 0.3 || ask > 0.3 ? 1 : 0;
  F.mood =
    s < 0.12
      ? 'bellow'
      : s < 0.86
        ? 'shock'
        : s < 3.4
          ? F.mood
          : s < 4.4
            ? 'sniff'
            : s < 4.8
              ? 'shock'
              : s < 5.42
                ? 'grit'
                : 'dazed';
  cue(P, 'dud', s > 0.05 && s < 0.4);
}
// The gun kicks. He teeters on his heels, goes over and lies on his round back like a beetle, key ticking, boots in the air, and rocks there for two seconds and is happy.
// Then a look down along the ribbon; he swings back for it, and the swing puts him on his feet. A round back rolls: where he lies and how high his axle is follow from how far he is tipped.
// How he goes over: from the shot, or from his own swing when nothing is shot. Then the lazy kicks: [when, boot, how much], each one rocks him.
const ROCKING = [
    [0.8, -1.3],
    [1.06, -0.96],
    [1.27, -1.08],
    [1.47, -1.32],
    [1.7, -1.0],
    [1.88, -1.25],
    [2.08, -1.02],
    [2.25, -1.18],
    [2.33, -1.1],
    [2.44, -1.23],
    [2.6, -1.06],
    [2.76, -1.1],
    [2.98, -1.32],
    [3.26, 0.16],
    [3.42, 0],
  ],
  SHOT = [[0.3, 0], [0.42, -0.24], [0.52, -0.3], ...ROCKING],
  DUD = [[0, 0], [0.1, 0.4], [0.2, 0.34], [0.38, 0.42], [0.5, 0.2], ...ROCKING],
  KICKS = [
    [1.26, 1, 1],
    [1.67, 0, 0.8],
    [2.04, 1, 0.55],
  ];
const FLAIL = { x: 0.84, y: 0, z: 1.42, p: -1.1, w: 0.4 };
function tumble(him, s) {
  const { P } = him;
  const a = keys(s, him.lost ? DUD : SHOT),
    w = ease(-a / 0.95);
  if (s < 0.3 && !him.lost) return;
  P.rx += a;
  P.y = mix(P.y, 0.6 - 2 * cos(a), w);
  P.z += (2.05 * a - 2 * sin(a)) * w;
  P.sit = w;
  P.shake *= 1 - w;
  P.rz += 0.035 * sin(s * 5.2) * w;
  const click = 0.1 * w * snap(s, 2.3);
  P.wind += click;
  if (him.lost) P.spin += click;
  P.rz -= 0.07 * w * beat(s, 2.3, 2.38, 2.42, 2.64);
  cue(P, 'tick', s > 2.3 && s < 2.5);
  // The boots come up one after the other and paddle, slower and slower; on the way home they are down before he is.
  for (const i of [0, 1]) {
    const k = ease((s - 0.5 - 0.07 * i - (him.lost ? 0.05 : 0)) / 0.26) * (1 - ease((s - 3.0 - 0.05 * i) / 0.22)),
      pad = sin(s * 6 + i * PI) * exp(-max(0, s - 0.9) * 0.55);
    foot(P, i, FLAIL, k);
    P['fy' + i] += (0.16 + 0.16 * pad) * k;
    P['fp' + i] += 0.16 * pad * k;
  }
  for (const [at, i, much] of KICKS) {
    const u = beat(s, at, at + 0.15, at + 0.2, at + 0.46) * much * w,
      d = i ? 1 : -1;
    P['fy' + i] += 1.15 * u;
    P['fp' + i] -= 0.62 * u;
    P['fz' + i] += 0.3 * u;
    P['fx' + i] += 0.14 * u;
    P['fy' + (1 - i)] -= 0.14 * u;
    P.rz += 0.07 * d * beat(s, at + 0.06, at + 0.24, at + 0.27, at + 0.55) * much * w;
  }
}
