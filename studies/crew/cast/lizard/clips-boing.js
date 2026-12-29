// Boing! He sits down on his own spring. Getting off again is another matter.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { BODY } from './model.js';
import { both, cue, dangle } from './pose.js';
const { PI, cos, sin } = Math;

// [start of contact, deepest, take-off, height of the flight after it, how deep]
const BOUNCES = [
  [0.55, 0.72, 0.86, 0.5, 0.4],
  [1.27, 1.46, 1.6, 1.3, 0.9],
  [2.16, 2.62, 2.7, 4.2, 1.5],
  [3.5, 3.6, 3.72, 1.5, 1.35],
  [4.14, 4.22, 4.31, 0.55, 0.7],
  [4.56, 4.62, 4.7, 0, 0.35],
];

export function boing(him, u) {
  const { P } = him,
    { F, calm } = P;
  const sitOn = ease(u / 0.4),
    end = ease((u - 4.72) / 0.36),
    k = sitOn * (1 - end);
  const H = 3.3;
  let h = H,
    air = 0,
    press = 0,
    n = 0;
  BOUNCES.forEach(([a, b, c, up, deep], i) => {
    const next = BOUNCES[i + 1]?.[0] ?? 9;
    if (u >= a) n = i;
    if (u >= a && u < c) {
      press =
        u < b
          ? sin((PI / 2) * clamp01((u - a) / (i === 2 ? 0.2 : b - a)))
          : cos((PI / 2) * clamp01((u - b) / (c - b))) ** 0.7;
      h = H - deep * press;
    } else if (u >= c && u < next && up) {
      const e = (u - c) / (next - c);
      air = up * hop(e);
    }
  });
  P.sit4 = k;
  P.coil = mix(2.4, h, k);
  const body = 0.65 + h + air;
  P.y = mix(0.4 * hop(sitOn) - 0.25 * beat(u, 4.75, 4.95, 5.0, 5.2), body - BODY[1], k);
  P.air = k;
  both(P, 0, 0.9 * k);
  P.z = -0.1 * k;
  P.wind = 0.3 * (1 - k);
  const top = air > 2 ? ease((air - 2) / 2) : 0,
    flap = sin(u * 21);
  for (const i of [0, 1])
    dangle(
      P,
      i,
      0.5 + 0.2 * top,
      -1.05 + 0.75 * press - 0.4 * top,
      1.0 + 0.2 * press + (n > 2 ? 0.3 * flap * sides[i] : 0) - 0.5 * top,
      -0.45 + 0.6 * top,
    );
  P.hx = -0.06 + 0.22 * press - 0.15 * top + (air > 0.1 && u > 2.7 && u < 3.5 ? 0.35 * ease((u - 3.05) / 0.2) : 0);
  P.rx = 0.06 * (1 - k) - 0.06 * k + 0.12 * press;
  P.rz = n > 2 ? 0.1 * flap * k * calm : 0.05 * sin(u * 5) * k;
  P.shake = n === 2 && u > 2.36 && u < 2.63 ? 1 : 0;
  P.poke = 0.3 * beat(u, 2.7, 2.8, 3.1, 3.4);
  P.sq = -0.2 * press;
  F.mood = u < 1.27 ? 'smug' : u < 2.16 ? 'manic' : u < 2.66 ? 'grit' : u < 3.05 ? 'haha' : u < 4.6 ? 'shock' : 'dazed';
  F.brow = n === 2 && u < 2.7 ? -1 : n > 2 ? 1 : 0;
  F.up = u > 3.0 && u < 3.5 ? -1 : 0;
  F.glow = n === 2 && u < 2.7 ? 0.6 : 0;
  BOUNCES.forEach(([a, , c], i) => {
    cue(P, 'coil' + i, u > a);
    cue(P, 'jump' + i, u > c);
  });
}
