// Frightened, hit, dizzy.
import { PI, abs, beat, cos, max, sin } from '../../../../game/src/actors/kit/curves.js';
import { ease } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { cue, reach, roll } from './pose.js';
const { floor } = Math;

export function gasp(P, s, p) {
  const { F } = P,
    d = snap(s, 0.08, 0.25) * (1 - ease((s - 0.58) / 0.22));
  P.rx = -0.34 * d + 0.03 * sin(s * 47) * d;
  // All of him leaves the floor, and comes down with a bump.
  P.kick = 0.6 * beat(s, 0.02, 0.14, 0.18, 0.32);
  P.y = 0.12 * d - 0.2 * beat(s, 0.3, 0.36, 0.38, 0.54);
  P.cap = -0.1 * d + 0.24 * beat(s, 0.32, 0.38, 0.4, 0.54);
  P.pop = 0.9 * beat(s, 0.02, 0.1, 0.16, 0.4);
  reach(P, 0.9, 0.3, d);
  P.tilt = 0.12 * sin(s * 50) * d * (1 - p);
  roll(P, -0.7 * d * ease(s / 0.5));
  P.dr = 0;
  F.mood = 'shock';
  F.brow = 0.9;
  cue(P, 'toot1', s > 0.05);
  cue(P, 'tipL', s > 0.31);
  cue(P, 'tipR', s > 0.31);
}
// Forwards, backwards, forwards, and the drum the other way round.
export function panic(P) {
  const { F, t, calm } = P,
    q = t * 9;
  roll(P, 0.45 * sin(q));
  P.rx = -0.13 * cos(q);
  P.rz = 0.05 * sin(t * 31) * calm;
  P.dy = 0.35 + 0.25 * sin(t * 23);
  P.dz = 0.2;
  P.dr = -2.4 * t;
  P.tilt = 0.18 * sin(t * 19);
  P.cap = 0.28 * abs(sin(t * 15));
  P.pop = 0.3 * abs(sin(t * 21));
  P.smoke = 0.9;
  P.shiver = 1;
  P.ry = 0.14 * sin(t * 5.1);
  F.mood = 'shock';
  F.brow = 1;
  F.look = sin(t * 9.5);
  cue(P, 'toot' + floor(t * 4));
  cue(P, 'skid' + floor(q / PI));
}
// The face takes it with the brim up; the cap comes down late, on the way home, and bounces.
export function ouch(P, s, p, asked) {
  const { F } = P,
    r = snap(s, 0.05, 0.05) * (1 - ease((s - 0.15) / 0.3)),
    a = asked.extra?.from ?? 0,
    sd = sin(a) >= 0 ? 1 : -1;
  roll(P, -0.9 * r);
  P.dr = 0;
  P.rx = -0.46 * r + 0.07 * beat(s, 0.3, 0.38, 0.4, 0.5);
  P.rz = 0.15 * r * sd;
  P.y = 0.1 * beat(s, 0, 0.05, 0.1, 0.24) - 0.07 * beat(s, 0.26, 0.33, 0.35, 0.48);
  P.dy = 0.55 * beat(s, 0, 0.07, 0.12, 0.28);
  P.dz = 0.3 * beat(s, 0, 0.07, 0.12, 0.28);
  P.tilt = 0.14 * r * sd;
  P.cap =
    -0.11 * beat(s, 0, 0.03, 0.15, 0.2) + 0.5 * beat(s, 0.17, 0.22, 0.24, 0.32) + 0.2 * beat(s, 0.32, 0.37, 0.38, 0.45);
  P.capHeld = 1 - ease((s - 0.15) / 0.05);
  P.lean = -0.25 * sd * r;
  P.pop = 0.6 * beat(s, 0, 0.06, 0.1, 0.3);
  F.mood = s < 0.3 ? 'stun' : 'dazed';
  F.brow = 1;
}
// One wheel off the floor, then the other; the chimney goes round in circles.
export function dizzy(P, u) {
  const { F, calm } = P,
    w = ease(u / 0.2) * (1 - ease((u - 1.85) / 0.3)),
    q = u * 6.4;
  P.rz = 0.13 * w * sin(q) * calm;
  P.tip = 0.13 * w * sin(q) * calm;
  P.rx = w * (-0.05 + 0.07 * cos(q));
  P.lean = 0.3 * w * sin(q - 0.9);
  P.nodd = 0.22 * w * cos(q - 0.9);
  P.ry = 0.2 * w * sin(q * 0.5);
  P.dy = 0.25 * w * max(0, cos(q));
  P.tilt = 0.16 * w * sin(q + 0.6);
  P.cap = w * (0.2 + 0.2 * sin(q * 1.5));
  P.dizzy = w;
  P.pop = 0.2 * beat(u, 0, 0.08, 0.12, 0.3);
  P.smoke = 0.35 * w;
  F.mood = u < 0.45 ? 'stun' : 'dazed';
  F.look = sin(q) * w;
  F.up = cos(q) * w;
  cue(P, 'tipL', sin(q) > 0.95);
  cue(P, 'tipR', sin(q) < -0.95);
}
