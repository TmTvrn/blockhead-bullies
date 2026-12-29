// While nobody fights: the chimney is not straight. And the drum is damp.
import { abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { rnd } from './numbers.js';
import { cue, roll, spill } from './pose.js';
const { exp, floor } = Math;

const BENT = 0.78,
  WRINGS = 4.7;
export function fidget(P, u) {
  roll(P, 0);
  P.smoke = 0.1;
  if (u < WRINGS) straightens(P, u);
  else wrings(P, u);
}
// It sinks over, bent like a wet candle. He turns round to it and bends the whole house as far, to compare. One jerk: too far. One more: nearly. One hair, with precision. There.
function straightens(P, u) {
  const { F } = P,
    see = u - 0.45,
    turn = ease((u - 0.7) / 0.25) * (1 - ease((u - 3.35) / 0.3)),
    k1 = u - 1.72,
    k2 = u - 2.35,
    k3 = u - 3.0,
    hit = (k) => beat(k, -0.02, 0.04, 0.09, 0.32),
    load = (k, a = 0.24) => beat(k, -a, -0.08, -0.04, 0.03);
  P.lean =
    BENT * ease(u / 0.38) -
    (BENT + 0.55) * snap(k1, 0.06, 0.12) +
    (0.55 + 0.16) * snap(k2, 0.06, 0.1) -
    0.16 * snap(k3, 0.04, 0.12);
  const cmp = beat(u, 0.95, 1.2, 1.42, 1.56);
  P.ry = 0.12 * turn;
  P.by = 0.2 * turn;
  P.rz =
    -0.2 * cmp -
    0.1 * load(k1) +
    0.24 * hit(k1) +
    0.1 * load(k2) -
    0.21 * hit(k2) -
    0.03 * load(k3, 0.35) +
    0.05 * hit(k3);
  P.y =
    0.09 * beat(see, 0, 0.06, 0.1, 0.25) - 0.13 * (load(k1) + load(k2)) + 0.2 * (hit(k1) + hit(k2)) + 0.04 * hit(k3);
  P.dy = 0.12 + 0.5 * (hit(k1) + hit(k2)) + 0.3 * cmp;
  P.dy *= turn;
  P.cap = -0.09 * beat(see, 0, 0.08, 1, 1.2) + 0.22 * (hit(k1) + hit(k2)) + 0.12 * beat(k3, -0.5, -0.35, 0, 0.1);
  P.rx = -0.04 * turn;
  // Straight. He lets go of the breath and is pleased, with his nose in the air.
  const ok = ease((u - 3.4) / 0.25) * (1 - ease((u - 4.4) / 0.25));
  P.rx -= 0.13 * ok;
  P.y += 0.08 * ok;
  P.rz += 0.04 * sin((u - 3.4) * 7) * ok;
  P.pop = 0.35 * beat(u, 3.6, 3.7, 3.75, 3.95);
  F.mood =
    u < 0.45
      ? 'idle'
      : u < 0.85
        ? 'stun'
        : u < 1.5
          ? 'wink'
          : u < 1.78
            ? 'grit'
            : u < 2.15
              ? 'shock'
              : u < 2.42
                ? 'grit'
                : u < 2.62
                  ? 'shock'
                  : u < 3.05
                    ? 'wink'
                    : u < 3.4
                      ? 'smug'
                      : 'chuckle';
  F.up = u > 0.45 && u < 3.3 ? 1 : 0;
  F.look = u > 0.45 && u < 3.3 ? (u > 1.78 && u < 2.42 ? 0.1 : 0.85) : 0;
  F.brow = u < 1.5 ? 0.6 : u < 3 ? -0.4 : 0.4;
  cue(P, 'knock1', k1 > 0);
  cue(P, 'knock2', k2 > 0);
  cue(P, 'knock3', k3 > 0);
  cue(P, 'sigh', u > 3.62);
}
// The drum: up, wrung like a cloth, both fists against each other; the last drop is the hardest.
function wrings(P, u) {
  const { F, calm } = P,
    s = u - WRINGS,
    up = ease(s / 0.35) * (1 - ease((s - 3.55) / 0.3)),
    w1 = beat(s, 0.5, 0.85, 1.0, 1.15),
    w2 = beat(s, 1.2, 1.6, 2.35, 2.42),
    tw = 2.1 * w1 + 2.9 * w2,
    f = s - 2.38;
  P.wet =
    s < 0.5
      ? mix(-0.72, 0.4, ease(s / 0.3))
      : mix(0.4, -1.3, 0.35 * ease((s - 0.6) / 0.4) + 0.65 * ease((s - 1.4) / 0.9));
  if (u > 8.3) P.wet = mix(-1.3, -0.72, ease((u - 8.3) / 0.6));
  P.dy = 0.62 * up;
  P.dz = 0.5 * up;
  P.twist = tw;
  P.tilt = 0.11 * w2 * sin(s * 13) + 0.1 * w1;
  P.rx = -0.06 * up;
  P.rz = 0.07 * w2 * sin(s * 13);
  P.shake = 1.0 * w2 * calm;
  P.y = 0.06 * w2;
  P.pop = 0.2 * w2 * abs(sin(s * 24));
  P.cap = 0.14 * w2;
  drips(P, s);
  P.way.dab = [0, 3.0, 1.25 * ease((s - 0.9) / 1.5), 0.9];
  P.way.dry = ease((s - 3.0) / 0.9);
  if (f > 0) whips(P, f);
  const eye = beat(s, 2.75, 2.95, 3.35, 3.5);
  P.dy += 0.15 * eye;
  P.rx += 0.06 * eye;
  F.mood =
    s < 0.45 ? 'sniff' : s < 2.38 ? (w2 > 0.4 ? 'grit' : 'angry') : s < 2.75 ? 'shock' : s < 3.8 ? 'chuckle' : 'smug';
  F.up = -0.8;
  F.brow = s < 2.38 ? -0.8 : 0.4;
  cue(P, 'squeeze1', s > 0.75);
  cue(P, 'squeeze2', s > 1.5);
  if (eye > 0.5) F.look = 0.5 * sin(s * 9);
  // The engine picks up again.
  const hum = beat(s, 3.75, 3.85, 4.15, 4.3);
  P.pop += 0.16 * hum * max(0, sin((s - 3.75) * 21));
  P.y += 0.03 * hum * abs(sin((s - 3.75) * 10.5));
}
// What comes out of it.
function drips(P, s) {
  for (let i = 0; i < 16; i++) {
    const a = s / 0.42 + i / 16,
      n = floor(a),
      q = (a - n) * 0.42;
    const b = s - q,
      k = max(beat(b, 0.7, 0.85, 1.0, 1.15), beat(b, 1.35, 1.6, 2.0, 2.3));
    spill(
      P,
      q,
      (rnd(i + n) - 0.5) * 1.1,
      0.95,
      3.0 + 0.3 * (rnd(i * 2 + n) - 0.5),
      (rnd(i + n * 3) - 0.5) * 1.6,
      0.5,
      0,
      0.13 * k,
      0.18,
    );
  }
}
// It lets go and swings back.
function whips(P, f) {
  const r = exp(-f * 4.5);
  P.twist = -1.6 * r * cos(f * 20) * sin(min(1, f * 12) * 1.57);
  P.swell = 0.1 * r;
  P.shiver = r;
  P.tilt = 0.1 * r * sin(f * 30);
  for (let i = 0; i < 12; i++)
    spill(
      P,
      f,
      (rnd(i) * 2 - 1) * 1.3,
      1.8,
      3.0,
      (rnd(i + 2) - 0.5) * 9,
      6 + 5 * rnd(i + 6),
      (rnd(i + 9) - 0.2) * 9,
      0.08,
      0.3,
    );
  cue(P, 'whip', true);
}
