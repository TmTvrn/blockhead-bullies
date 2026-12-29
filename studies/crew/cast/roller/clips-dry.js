// Spin dry! He shuts his cap first. He is no fool.
import { PI, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { R, rnd } from './numbers.js';
import { cue, roll, spill } from './pose.js';
const { exp, floor } = Math;

export function dry(P, u) {
  const { F, t, calm } = P;
  // First a gulp: drawer out, half a turn in the green, up again, drawer in. Only then has he something to throw.
  const up = ease((u - 0.44) / 0.2),
    s = u - 0.95,
    on = clamp01(s / 0.3) * (1 - ease((u - 2.3) / 0.35)),
    end = 1 - ease((u - 2.75) / 0.25),
    dip = ease((u - 0.17) / 0.1) * (1 - ease((u - 0.44) / 0.1)),
    hop1 = ease(u / 0.12) * (1 - ease((u - 0.56) / 0.12)),
    gulp = R * PI * ease((u - 0.22) / 0.26),
    turns =
      (s < 0
        ? 0
        : 26 * (min(s, 1.35) - 0.35 * (1 - exp(-s * 3)) * 0.8) +
          (s > 1.35 ? 26 * 0.18 * (1 - exp(-(s - 1.35) * 5)) : 0)) + gulp;
  P.out = ease((u - 0.03) / 0.13) * (1 - ease((u - 0.54) / 0.14));
  P.level = 0.72 - 0.3 * ease((u - 0.24) / 0.22) + 0.3 * ease((u - 3) / 1.2);
  P.dip = min(1, dip * 7);
  P.dy = max(0.98 * hop1 - 1.34 * dip, 0.85 * up) * end;
  if (dip > 0.3 && up < 0.3) P.dy = 0.98 * hop1 - 1.34 * dip;
  P.dz = max(0.12 * hop1, 0.75 * up) * end;
  P.wet = u < 0.95 ? mix(-0.72, 1.3, ease((u - 0.22) / 0.24)) : mix(1.3, -1.3, clamp01((s - 0.12) / 1.25));
  P.swell = 0.14 * ease((u - 0.44) / 0.16) * (1 - clamp01(s / 1.3)) + (0.17 + 0.03 * sin(t * 31)) * on;
  P.whirl = 30 * on;
  P.shiver = max(on, 0.6 * dip);
  P.drip = ease((u - 0.46) / 0.08) * (1 - clamp01(s / 0.2));
  cue(P, 'dip', dip > 0.6);
  cue(P, 'slurp1', u > 0.36);
  cue(P, 'drawer', u > 0.66);
  roll(P, -0.55 * on);
  P.dr = turns;
  P.rx = -0.06 * up * (1 - on) - (0.1 + 0.03 * sin(t * 27)) * on;
  P.rz = 0.055 * sin(t * 19) * on * calm;
  P.tilt = 0.05 * sin(t * 23 + 1) * on * calm;
  P.lean = 0.2 * sin(t * 21) * on;
  P.shake = 2.4 * on * calm;
  P.smoke = 0.3 + 0.7 * on;
  P.y = -0.06 * on - 0.1 * dip;
  P.rx += 0.07 * dip;
  const shut = snap(u - 0.72, 0.07, 0.12) * (1 - ease((u - 2.72) / 0.16));
  P.cap = 0.24 * shut + 0.025 * sin(t * 60) * on;
  F.up = s > 0 && u < 2.75 ? -1 : 0;
  F.look = 0.5 * sin(t * 5) * on;
  F.mood = u < 0.5 ? 'manic' : u < 2.8 ? 'grit' : u < 3.45 ? 'smug' : 'shock';
  F.brow = u < 0.5 ? -1 : 0.2;
  cue(P, 'clap', u > 0.78);
  cue(P, 'whirl' + floor(u * 8), on > 0.5);
  if (s > 0) throwsOff(P, s);
  if (s > 0.4) {
    P.way.splat = [0, 5.7, 2.1 * ease((s - 0.4) / 1.3), 0.9];
    P.way.dry = ease((u - 3.3) / 1.1);
  }
  if (u > 2.72) lastDrop(P, u);
}
// The slime leaves the drum on a tangent, off its back shoulder where that still rises: it flies in an arc, splats two steps in front of him, and a puddle grows there.
function throwsOff(P, s) {
  for (let i = 0; i < 96; i++) {
    const T0 = 0.72,
      a = s / T0 + i / 96,
      n = floor(a),
      q = (a - n) * T0,
      born = s - q,
      m = i * 3 + n * 7;
    if (born < 0.08 || born > 1.42) continue;
    const x = rnd(m) * 2 - 1,
      an = -0.35 - 0.5 * rnd(m + 13),
      v = 9 + 3 * rnd(m + 5);
    spill(
      P,
      q,
      x * 1.4,
      R + 0.85 + cos(an) * R,
      2.7 + sin(an) * R,
      x * 2.6,
      -sin(an) * v,
      cos(an) * v,
      0.1 + 0.1 * rnd(m + 70),
      0.34,
    );
  }
}
// Not a drop on him. Look at that drum. Look at that brim. Then the last drop comes home.
function lastDrop(P, u) {
  const { F } = P,
    a = beat(u, 2.8, 2.95, 3.4, 3.5),
    d = u - 3.62;
  P.rx = -0.08 * a - 0.06 * (1 - ease((u - 2.72) / 0.2));
  P.y = 0.08 * a;
  P.dy += 0.35 * a;
  P.tilt = 0.08 * sin(u * 9) * a;
  F.look = 0.5 * sin(u * 8) * a;
  F.up = u > 3.42 ? 1 : -0.4;
  F.brow = u > 3.42 ? 1 : 0.2;
  if (u > 3.2 && d < 0) {
    const q = (u - 3.2) / 0.42;
    P.sp.push([0.25, mix(11, 5.75, q * q), 0.5, 0.42, 1.35]);
  }
  if (d > 0) {
    const j = snap(d, 0.05, 0.12),
      o = ease((d - 0.5) / 0.14);
    P.cap = 0.44 * j * (1 - 0.35 * o) * (1 - ease((d - 0.92) / 0.14));
    P.y = -0.22 * beat(d, 0, 0.04, 0.06, 0.24);
    P.pop = 0.6 * beat(d, 0.02, 0.07, 0.1, 0.3);
    P.rx = 0.08 * beat(d, 0, 0.04, 0.08, 0.3) - 0.06 * o;
    F.mood = o > 0.2 ? 'dazed' : 'stun';
    F.up = -0.6;
    F.look = 0;
    cue(P, 'plop', true);
    for (let i = 0; i < 12; i++) {
      const g = i * 0.55;
      spill(
        P,
        d,
        0.25,
        5.6,
        0.7,
        5 * cos(g) * (0.6 + rnd(i)),
        4 + 5 * rnd(i + 8),
        5 * sin(g) * (0.6 + rnd(i)) + 1,
        0.1 + 0.08 * rnd(i + 4),
        0.4,
      );
    }
  }
}
