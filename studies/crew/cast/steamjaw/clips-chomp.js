// CHOMP!  Notch by notch, each with a toot; he gets up on his boots and leans over you. Then one leap, and shut.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { FAR, JAM, LOWER, WIDE } from './numbers.js';
import { askew, cue, jam, put, shock, suck } from './pose.js';
import { NOTCH } from './times.js';
const { PI, abs, max, min, sin } = Math;

export function wind(him, u) {
  const { P } = him,
    { t, F, calm } = P;
  let g = 0,
    jolt = 0,
    n = 0;
  NOTCH.forEach((at, i) => {
    g += snap(u - at, 0.08, 0.3) / NOTCH.length;
    jolt += beat(u, at, at + 0.05, at + 0.06, at + 0.17) * (i % 2 ? 1 : -1);
    if (u > at) {
      n = i + 1;
      cue(P, 'notch' + i, true);
    }
  });
  const hang = ease((u - 1.36) / 0.12),
    load = ease((u - 1.62) / 0.3),
    climb = u / 1.4,
    tr = hang * calm * (0.6 + 0.6 * load);
  P.gape = WIDE * g;
  P.share = LOWER;
  P.rx = 0.2 * ease(climb) + 0.04 * load;
  P.y = 0.85 * ease(climb) + 0.08 * abs(jolt) - 0.45 * load;
  P.key = -1.3 * g;
  P.z = 0.15 * climb - 0.45 * load;
  P.rz = 0.07 * jolt;
  P.ry = 0.05 * jolt;
  P.press = 0.15 + 0.85 * ease(climb);
  P.lid = 0.4 * abs(jolt) + 0.14 * hang * abs(sin(t * 47));
  P.shake = 0.7 * tr;
  P.heat = 0.2 * climb + 0.8 * hang;
  P.valve = 0.45 * hang;
  // Feet apart, one after the other, on notch two and three.
  for (const [i, at] of [
    [0, 0.55],
    [1, 0.8],
  ]) {
    const s = clamp01((u - at) / 0.22);
    P['x' + i] = sides[i] * 0.24 * ease(s);
    P['z' + i] = -0.4 * ease(s);
    P['y' + i] = 0.3 * sin(PI * s);
    cue(P, 'stamp' + i, s >= 1);
  }
  if ((P.throat = ease((u - 1.0) / 0.6))) P.roll += 0.5 * P.throat;
  P.hk =
    1 +
    NOTCH.reduce(
      (a, at) =>
        a -
        0.65 * beat(u, at, at + 0.03, at + 0.08, at + 0.12) +
        0.45 * beat(u, at + 0.1, at + 0.14, at + 0.15, at + 0.24),
      0,
    ); // a side without its cap drops a notch behind
  suck(P, u);
  F.mood = n < 2 ? 'grit' : n < 4 ? 'angry' : hang > 0.5 ? 'rage' : 'manic';
  F.brow = -1;
  F.glow = min(1, 0.15 * climb + 0.8 * hang);
  F.up = -0.3 * hang;
}

// One leap forward, and shut.
export function strike(him, u) {
  const { P } = him,
    { F } = P;
  const go = clamp01((u - 0.07) / 0.25),
    shut = u < 0.27 ? 0 : ease((u - 0.27) / 0.055),
    s = u - 0.325,
    z = FAR * (go < 1 ? 0.35 * go + 0.65 * go * go : 1),
    air = hop(go);
  P.gape = (WIDE + 0.08 * ease(u / 0.1)) * (1 - shut);
  P.share = LOWER;
  P.press = mix(1, 0.05, shut);
  P.gape = max(P.gape, JAM);
  P.cr = askew(him) * shut;
  jam(P, 0);
  P.jam = u < 0.1 ? 0 : ease((u - 0.1) / 0.17);
  P.throat = 1 - P.jam;
  P.hk = 1 + 0.9 * beat(u, 0.27, 0.31, 0.375, 0.395) - 0.75 * beat(u, 0.375, 0.395, 0.405, 0.46);
  cue(P, 'late', u > 0.39);
  P.z = z - 0.45 * (1 - ease(go * 2));
  P.y = mix(0.27, 0, ease(go * 1.2)) + 0.85 * air - (s > 0 ? 0.42 * beat(s, 0, 0.03, 0.05, 0.16) : 0);
  P.rx = mix(0.22, 0.1, ease(go * 1.3)) + 0.1 * air + 0.12 * shut * (1 - ease(s / 0.2));
  P.cig = 0;
  for (const i of [0, 1])
    put(
      P,
      i,
      z * (i ? 1 : ease(go * 1.1)) - 0.4 * (1 - ease(go * 2)),
      0.55 * air,
      0.7 * air * mix(1, -0.6, ease((go - 0.4) / 0.4)),
      sides[i] * 0.24,
    );
  if (s > 0) {
    shock(P, s);
    P.side = 1 - ease(s / 0.2);
    P.lid = 0.6 * beat(s, 0, 0.05, 0.08, 0.26);
    cue(P, 'snap', true);
    cue(P, 'land', go >= 1);
  }
  P.heat = 0.9 * (1 - shut);
  F.mood = shut < 0.6 ? 'bellow' : 'grit';
  F.glow = 1 - shut;
  F.brow = -1;
}
