// Frightened, hit, dizzy.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { cOf, loop, queue } from './balls.js';
import { cue, hand, lift, roll } from './pose.js';
const { PI, abs, cos, exp, floor, max, sin } = Math;

// What lies on the gutter leaps up.
function leaps(him, q, i, o) {
  const { P } = him,
    c = cOf(P, i, P.turns);
  loop(him, i, o);
  if (c > 3.5 && c < 6.5) o.y += (1.1 + 0.4 * sin(i * 2.6)) * hop(q) ** 0.6;
  return o;
}
export function gasp(him, s, T0) {
  const { P } = him,
    { F } = P,
    d = snap(s, 0.08, 0.2) * (1 - ease((s - 0.62) / 0.18));
  P.turns = T0;
  const q = clamp01(s / 0.55);
  P.balls = (i, o) => leaps(him, q, i, o);
  P.y = 0.2 * d;
  P.hop = 0.42 * hop(clamp01(s / 0.3));
  P.rx = -0.22 * d;
  P.aim = -0.16 * d;
  P.lid = 0.75 * d;
  P.p0 = P.p1 = -0.12 * d;
  hand(P, 'b', d, [-1.75, 3.0, 2.25], [0.93, 0.36, 0], [0, 0, 1], 0.1, { thumb: 0 });
  F.mood = 'shock';
  F.brow = 1;
  cue(P, 'jolt', s > 0.02);
}
export function panic(him, s, T0) {
  const { P } = him,
    { t, F, calm } = P,
    q = t * 7.4,
    z = sin(q);
  P.turns = T0 + 0.35 * sin(s * 15);
  P.balls = queue(him, T0, 0);
  P.ry = 0.34 * z;
  P.x = 0.3 * z;
  P.rz = -0.12 * cos(q);
  P.aim = 0.16 * sin(t * 21);
  P.bump = 0.35;
  P.rattle = 1;
  P.lid = 0.5 * abs(sin(t * 18));
  for (const i of [0, 1]) {
    const u = sin(t * 24 + i * PI);
    lift(P, i, 0.3 * max(0, u) * calm, 0.12 * u);
  }
  hand(P, 'b', 1, [-2.44, 4.72 + 0.07 * sin(t * 30), 0.95], [0.1, 1, 0.04], [-1, 0.12, 0.1], 0.45, { spread: 0.25 });
  F.mood = 'shock';
  F.look = z;
  F.up = 0.5;
  cue(P, 'clatter' + floor(t * 6), true);
}
export function ouch(him, s, T0) {
  const { P, asked } = him,
    { F } = P,
    r = snap(s, 0.05, 0) * (1 - ease((s - 0.12) / 0.34)),
    a = asked.extra?.from ?? 0,
    w = sin(a) >= 0 ? 1 : -1;
  P.turns = T0;
  P.rx = -0.34 * r;
  P.rz = 0.16 * r * w;
  P.y = -0.12 * r;
  roll(P, -0.4 * ease(s / 0.12) * (1 - ease((s - 0.25) / 0.25)));
  P.p0 = P.p1 = -0.2 * beat(s, 0.02, 0.09, 0.13, 0.3);
  P.aim = 0.2 * r * cos(s * 26);
  P.lid = 0.6 * beat(s, 0, 0.06, 0.1, 0.32);
  P.bump = 0.6 * r;
  P.rattle = r;
  hand(P, 'b', r, [-3.1, 3.7, 0.6], [-0.5, 0.7, 0.5], [0, 0.5, -0.8], 0.1, { spread: 0.4 });
  F.mood = s < 0.3 ? 'stun' : 'dazed';
  cue(P, 'ring', true);
}
export function dizzy(him, u, T0) {
  const { P } = him,
    { F, calm } = P,
    w = ease(u / 0.2) * (1 - ease((u - 1.68) / 0.3)),
    q = u * 6.6,
    far = exp(-u * 0.5);
  P.turns = T0;
  P.balls = queue(him, T0, 0);
  P.rx = w * (0.08 + 0.22 * cos(q) * far) * calm;
  P.rz = w * 0.26 * sin(q) * far * calm;
  P.x = 0.35 * w * sin(q) * far;
  P.y = -0.3 * w;
  P.ry = 0.2 * w * sin(q * 0.5);
  P.aim = w * (0.32 + 0.3 * sin(q - 1.1));
  P.lid = w * (0.3 + 0.3 * sin(q * 2));
  P.rattle = 0.8 * w;
  P.bump = 0.1 * w;
  lift(P, 0, 0, -0.15 * w * max(0, sin(q)));
  lift(P, 1, 0, -0.15 * w * max(0, -sin(q)));
  hand(
    P,
    'b',
    w,
    [-2.8, 2.55, 0.2 + 0.4 * sin(q - 1.4)],
    [-0.15 - 0.2 * sin(q - 1), -1, 0.5 * sin(q - 1.6)],
    [-1, 0.1, 0.2],
    0.3,
    { spread: 0.1 },
  );
  P.dizzy = w;
  F.mood = u < 0.4 ? 'stun' : 'dazed';
  F.look = sin(q) * w;
  F.up = cos(q) * w;
  cue(P, 'ring', true);
}
