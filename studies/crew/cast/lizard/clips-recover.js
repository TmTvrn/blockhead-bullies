// Got you!, the second half. It holds. It really holds. Then the tail curls up again, the winch turns with it, and only one end of the cable can move.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { AHEAD, L1, R1, planted } from './clips-shot.js';
import { CUPY, SPOT, TR, TY } from './numbers.js';
import { both, cue, dangle, put, seat, target } from './pose.js';
const { PI, abs, exp, max, min, sin } = Math;

const SEAT = 4.0, // where he lands on his seat
  HOOK = 3.02, // off his feet, onto the cup
  OVER = 4.36, // he tips back
  FACEHIT = 5.2, // the plunger is on his eye
  PLOP = 5.82, // and off again
  LATER = 0.36;
const STEPS = [
  // [boot, when, from, to, how long]
  [0, 7.02, SEAT, 2.75, 0.26],
  [1, 7.4, SEAT, 1.35, 0.28],
  [0, 7.8, 2.75, 0, 0.28],
  [1, 8.16, 1.35, 0, 0.2],
];
export function recover(him, u) {
  const { P } = him;
  P.out = 1;
  P.stiff = 1 - ease(u / 1.2);
  target(P, 0, CUPY, SPOT);
  planted(P);
  const heave = (v) => beat(v, 1.0, 1.09, 1.24, 1.36) + 1.5 * beat(v, 1.49, 1.59, 1.78, 1.9),
    tug = heave(u),
    after = heave(u - 0.07),
    lean = beat(u, 0.88, 0.98, 1.0, 1.09) + 1.3 * beat(u, 1.36, 1.46, 1.49, 1.59);
  if (u < HOOK) tugAtIt(P, u, tug, lean, after);
  else if (u < FACEHIT) hang(P, u);
  else peel(P, u);
}
// It holds. Two good tugs. Then the winch turns, and he skids after it on his heels.
function tugAtIt(P, u, tug, lean, after) {
  const { F } = P,
    sit = ease(u / 0.3),
    proud = beat(u, 0.05, 0.25, 0.75, 0.95),
    see = beat(u, 1.88, 1.98, 2.12, 2.25),
    pull = clamp01((u - 2.25) / 0.72),
    dz = 2.7 * pull ** 1.8,
    on = ease((u - 2.16) / 0.12);
  P.z = AHEAD + mix(0.26, -0.15, sit) - 0.75 * tug + 0.3 * lean - 0.45 * on + dz;
  P.y = mix(0.21, 0.02, sit) + 0.14 * proud * abs(sin(u * 11)) - 0.42 * tug - 0.08 * lean - 0.3 * on;
  P.rx = mix(0.42, 0.02, sit) - 0.1 * proud - 0.5 * tug + 0.26 * lean + 0.16 * see - 0.5 * on;
  P.knees = 0.25 * tug;
  P.loose = 0.3;
  for (const i of [0, 1]) P['p' + i] = -0.26 * min(1.3, tug);
  P.hx = -0.06 - 0.22 * proud - 0.1 * lean + 0.5 * tug + 0.5 * see + 0.28 * on;
  P.hz = 0.13 * sin(u * 11) * proud;
  P.shake = 0.8 * tug + 0.7 * on;
  P.sq = -0.5 + 0.75 * tug + 0.55 * on;
  P.py = CUPY + 0.42 * tug + 0.3 * on;
  P.pa = PI / 2 - 0.3 * tug - 0.45 * on;
  P.sag = 0.6 * (1 - ease((u - 0.88) / 0.14));
  const round = ease((u - 1.9) / 0.7);
  P.ty0 = mix(-0.66, TY, round);
  P.tr = TR * round;
  P.wind = mix(-0.85, -0.5, ease((u - 1.8) / 0.3)) + 0.16 * sin(u * 11) * proud + 0.14 * after + 1.35 * pull;
  P.ta = mix(0.75, 0.3, ease((u - 1.8) / 0.8)) + 0.45 * after;
  if (on > 0) {
    const e = clamp01((u - 2.12) / 0.14);
    for (const i of [0, 1])
      put(
        P,
        i,
        mix(i ? L1 : R1, 1.95 - 0.22 * i, ease(e)) + dz,
        0.045 + 0.3 * sin(PI * e) + 0.4 * ease((pull - 0.72) / 0.28),
        -0.36 * on,
        sides[i] * 0.12 * on,
      );
    for (let i = 0; i < 9; i++) cue(P, 'skid' + i, pull > i / 9);
  }
  F.mood = u < 0.95 ? 'haha' : u < 0.98 ? 'idle' : u < 1.36 ? 'grit' : u < 1.48 ? 'idle' : u < 1.88 ? 'grit' : 'shock';
  F.brow = u > 1.8 ? 1 : u > 0.95 ? 0.4 : -0.4;
  F.up = see > 0.3 ? -1 : 0;
  cue(P, 'tug1', u > 1.06);
  cue(P, 'tug2', u > 1.56);
  cue(P, 'whirr', u > 2.2);
  for (let i = 0; i < 3; i++) cue(P, 'click' + i, u > 1.8 + i * 0.12);
}
// Off his feet, chin onto the cup: nose down, tail end up, boots scrabbling for the floor behind him. The pin stands open to the side.
function hang(P, u) {
  const { F } = P,
    a = clamp01((u - HOOK) / 0.26),
    s = u - HOOK - 0.26,
    back = ease((u - OVER) / 0.34),
    th = -0.46 * (1 - a) + 0.96 * ease(a) + (s > 0 ? 0.3 * sin(min(PI, s * 11)) * exp(-s * 4) : 0),
    k = 1 - back;
  P.z = mix(AHEAD - 0.6 + 2.7, SEAT, max(back, a));
  P.y = -0.3 * (1 - a) + 0.9 * hop(back);
  P.rx = mix(th, -0.32, back);
  P.hx = (mix(0.2, -0.62, ease(a)) + 0.05 * sin(s * 15) * a) * k + 0.25 * back;
  P.hz = 0.05 * sin(s * 9) * a * k;
  P.rz = 0.06 * sin(max(0, s) * 6.3) * k;
  P.hook = ease(a) * k;
  P.air = ease(a * 1.3) * (1 - ease((u - OVER - 0.2) / 0.14));
  P.sq = -0.3 - 0.25 * beat(s, 0, 0.05, 0.08, 0.3) + 0.1 * sin(s * 12);
  P.py = mix(CUPY + 0.3, 0.6, ease(a * 1.6)) - 0.06 * beat(s, 0, 0.05, 0.08, 0.3);
  P.pa = PI / 2 - 0.45 * (1 - ease(a * 1.6));
  P.pz = SPOT;
  for (const i of [0, 1]) put(P, i, 1.95 - 0.22 * i + 2.7, 0.445, -0.36, 0, sides[i] * 0.3); // the boots leave from where they skidded to
  for (const i of [0, 1]) {
    const q = sin(u * 17 + i * PI);
    dangle(
      P,
      i,
      0.1,
      -1.15 + 0.2 * q * k + 0.45 * back + 0.5 * hop(back) + 0.45 * (1 - ease(a)),
      -1.2 + 0.45 * q * k + 1.9 * back,
      0.25 - 0.45 * q * k - 0.25 * back,
    );
  }
  if (back > 0) seat(P, ease((u - OVER - 0.12) / 0.2), SEAT);
  if (back > 0 && back < 1) for (const i of [0, 1]) P['y' + i] += 0.55 * (1 - ease((u - OVER - 0.24) / 0.2));
  P.wind = 0.85 + 0.12 * sin(u * 14) * k;
  const e = ease(a) * k;
  P.ta = 0.3 + 0.15 * e;
  P.ty0 = mix(TY, 0.1, e);
  P.tr = mix(TR, 0, e);
  // The floor lets go of the plunger only now.
  const f = clamp01((u - OVER - 0.12) / (FACEHIT - OVER - 0.12)),
    gaze = ease((u - OVER - 0.28) / 0.22);
  if (f > 0) comeOff(P, u, f, gaze);
  F.mood = back > 0.4 && u < OVER + 0.44 ? 'stun' : 'shock';
  F.up = u > OVER + 0.44 ? 1 : 0;
  F.brow = 1;
  cue(P, 'chin', a >= 1);
  cue(P, 'letgo', f > 0);
  cue(P, 'seat', u > OVER + 0.32);
}
// The plunger: up in front of him, higher than his hood, a moment of hanging there while he looks up after it, then down on his eye at once.
function comeOff(P, u, f, gaze) {
  const rise = clamp01((u - OVER - 0.12) / 0.5),
    tip = clamp01((u - FACEHIT + 0.12) / 0.05),
    drop = clamp01((u - FACEHIT + 0.075) / 0.075);
  target(
    P,
    0.45 * rise,
    0.6 + 7.0 * (1 - (1 - rise) ** 2.2) + 0.12 * sin(tip * PI),
    mix(SPOT, 7.9, 1 - (1 - rise) ** 2),
    PI / 2 + 0.5 * ease(rise) + 0.5 * tip,
  );
  P.stuck = drop ** 1.5;
  P.sq = 0.4 * (1 - f) + 0.2 * drop;
  P.loop = 0;
  P.sag = 0.6 * hop(rise);
  P.hx -= 0.3 * gaze;
}
// Right on one eye. The other one and the mouth can say what they think of it. One good pull, plop.
function peel(P, u) {
  const { F } = P,
    s = u - FACEHIT,
    d = u - PLOP;
  u += LATER;
  const up = ease((u - 6.3) / 0.36),
    hit = beat(s, -0.03, 0.03, 0.07, 0.3),
    pull = 1.3 * beat(d, -0.3, -0.14, -0.04, 0),
    rec = beat(d, 0, 0.04, 0.08, 0.3);
  P.z = SEAT;
  both(P, SEAT);
  seat(P, 1 - up, SEAT);
  P.y = 0.5 * hop(up) * (up < 1 ? 1 : 0);
  P.stuck = d < 0 ? 1 : 1 - ease(d / 0.05);
  P.out = 0;
  P.sq = d < 0 ? -0.3 * snap(s, 0.04, 0.6, 34, 7) + 0.62 * pull : 0.5 * sin(d * 40) * exp(-d * 12);
  P.fb = -0.12;
  P.fa = -0.05 + 0.3 * pull + 0.1 * sin(s * 13) * exp(-s * 3);
  P.loop = d < 0 ? 1.0 - 0.75 * pull : 0;
  P.poke = d > 0 ? 0.6 * (1 - ease(d / 0.1)) : 0;
  P.rx = -0.32 * (1 - up) + 0.06 * up - 0.12 * hit - 0.14 * pull - 0.16 * rec;
  P.hx = 0.25 * (1 - up) - 0.06 * up - 0.46 * hit - 0.3 * (1 - ease(s / 0.12)) + 0.06 * pull - 0.5 * rec;
  P.hz = 0.1 * sin(s * 7) * exp(-s * 2) - 0.1 * pull;
  P.hy = 0.12 * sin(u * 30) * pull;
  P.shake = pull;
  P.wind = 0.45 + 0.5 * pull - 0.9 * rec * up;
  P.dizzy = 0.8 * beat(s, 0.05, 0.15, 0.5, 0.7);
  F.mood = s < 0.1 ? 'stun' : d < 0 ? (pull > 0.2 ? 'grit' : 'shock') : d < 0.2 ? 'stun' : u < 6.6 ? 'dazed' : 'sniff';
  F.look = d < 0 && s > 0.1 ? 0.8 : 0;
  F.up = 0;
  F.brow = 0.8;
  cue(P, 'face');
  cue(P, 'plop', d > 0);
  cue(P, 'dock', d > 0.1);
  if (up >= 1) {
    // Did anybody see that? Nobody saw that. Backwards on tiptoe, whistling.
    P.hy = 0.8 * (beat(u, 6.67, 6.75, 6.82, 6.9) - beat(u, 6.86, 6.95, 7.0, 7.1));
    P.hx = -0.06 - 0.3 * ease((u - 7) / 0.1) * (1 - ease((u - 8.36) / 0.14));
    F.up = u > 7 && u < 8.4 ? 1 : 0;
    F.look = u > 7 ? (u < 8.4 ? 0.8 * sin((u - 7) * 5) : 0) : P.hy;
    P.hz = 0.1 * sin((u - 7) * 12) * ease((u - 7) / 0.1) * (1 - ease((u - 8.3) / 0.14));
    P.wind = mix(0.45, 0.15 * sin(u * 12), ease((u - 6.66) / 0.3));
    tiptoe(P, u);
  }
}
// Three long steps, each one a quick swing, a stop, the weight over the boot that has just come down; the last one only closes up.
function tiptoe(P, u) {
  const { F } = P,
    at = [SEAT, SEAT],
    tip = ease((u - 6.72) / 0.12) * (1 - ease((u - 8.36) / 0.14));
  let sway = 0,
    dip = 0,
    lean = 0;
  STEPS.forEach(([i, from, a, b, long], n) => {
    const e = clamp01((u - from) / long),
      s = ease(e),
      land = u - from - long;
    if (u >= from) at[i] = mix(a, b, s);
    if (e > 0 && e < 1) {
      P['y' + i] = (n < 3 ? 0.75 : 0.4) * sin(PI * e);
      P['p' + i] = 0.35 * sin(PI * e);
    }
    sway -= sides[i] * (n < 3 ? 1 : 0.4) * sin(PI * e) * (e < 1 ? 1 : 0);
    lean += hop(e) * (e < 1 ? 1 : 0);
    dip += beat(land, 0, 0.05, 0.07, 0.17);
    cue(P, 'step' + n, land > 0);
  });
  for (const i of [0, 1]) {
    P['z' + i] = at[i];
    P['p' + i] += 0.42 * tip;
  }
  P.z = (at[0] + at[1]) / 2;
  P.x = 0.24 * sway;
  P.rz = -0.1 * sway;
  P.y = 0.1 * tip + 0.12 * lean - 0.14 * dip;
  P.rx = 0.06 - 0.12 * lean + 0.06 * dip;
  const done = beat(u, 8.36, 8.46, 9, 9.2);
  P.hy += 0.35 * done;
  P.hz -= 0.12 * done;
  P.hx -= 0.04 * done;
  F.look -= 0.7 * done;
  if (done > 0.3) F.mood = 'smug';
}
