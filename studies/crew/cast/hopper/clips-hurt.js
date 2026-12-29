// It hurts: a blow, a fright, panic, dizzy.
import { beat, sides } from '../../../../game/src/actors/kit/curves.js';
import { tween } from '../../kit/fall.js';
import { HIGH } from './model.js';
import { REST, TAU } from './numbers.js';
import { both, put } from './pose.js';
const { PI, abs, cos, exp, max, min, sin } = Math;

// Over backwards on his axle, and up again.
export function ouch({ P, asked }, u) {
  const { F } = P,
    r = beat(u, -0.01, 0.06, 0.12, 0.42);
  P.rx = -1.15 * r + 0.3 * beat(u, 0.3, 0.42, 0.45, 0.6);
  P.ry = -0.3 * sin(asked.extra?.from ?? 0) * r;
  P.h -= 0.35 * r;
  P.L0 = P.L1 = REST - 0.3 * r;
  P.z = -0.35 * r;
  P.rat = 0.8 * r;
  both(P, { p: -0.22 * beat(u, 0, 0.07, 0.12, 0.3) });
  F.mood = u < 0.34 ? 'stun' : 'dazed';
}
// Lifted off the floor he kicks; thrown he turns over. p = how far he has flown.
export function held({ P }) {
  const { t } = P;
  P.h = 3.4;
  for (const i of [0, 1]) {
    const s = sin(t * 13 + i * PI);
    put(P, i, { y: 1.0 + 0.4 * s, z: 0.7 * s, p: 0.5 * s, L: REST + 0.5 * s });
  }
  P.rx = 0.4 * sin(t * 7);
  P.F.mood = 'shock';
}
export function thrown(him, p) {
  held(him);
  him.P.rx = -p * TAU;
}
// The fright shoots his legs out: he is suddenly twice as tall, and that is worse.
export function gasp(him, u) {
  const { P } = him,
    { F } = P,
    g = tween(u, 0.03, 0.12) * (1 - tween(u, 0.66, 0.84)),
    r = exp(-max(0, u - 0.12) * 7);
  P.h = HIGH + 3.3 * g + 0.5 * sin((u - 0.12) * 32) * r * g - 0.6 * beat(u, 0.76, 0.86, 0.88, 1.0);
  P.L0 = P.L1 = REST + 0.75 * g;
  P.rx = 0.42 * tween(u, 0.3, 0.42) * g;
  P.pad = -0.25 * beat(u, 0.03, 0.12, 0.16, 0.3) + 0.4 * beat(u, 0.76, 0.86, 0.88, 1.0);
  P.shake = g;
  F.mood = 'shock';
  F.up = u > 0.3 && u < 0.7 ? -1 : 0.4;
  F.brow = 0.9;
  if (u > 0.9) F.mood = 'stun';
}

// Panic: every rod for itself.
export function panic(him, u) {
  const { P } = him,
    { F } = P,
    on = min(1, u * 8) * (1 - tween(u, 1.25, 1.4)),
    a = u * 24;
  P.h = HIGH + 0.05 * on + 0.3 * abs(sin(a / 2)) * on;
  P.rz = 0.09 * sin(a / 2) * on;
  P.x = 0.4 * sin(u * 9) * on;
  P.ry = 0.3 * sin(u * 9) * on;
  P.rx = 0.2 * sin(a) * on;
  for (const i of [0, 1]) {
    const s = max(0, sides[i] * sin(a)) ** 1.6;
    put(P, i, {
      y: 0.42 * s * on,
      z: 0.2 * s * on,
      p: 0.4 * s * on,
      L: REST + 0.45 * sides[i] * sin(a) * on,
      jet: 0.5 * s,
    });
  }
  F.mood = 'shock';
  F.look = sin(u * 9);
  F.brow = 1;
}

// Dizzy: once over the top, then he swings between legs that cannot agree how long they are.
export function dizzy(him, u) {
  const { P } = him,
    { F } = P,
    over = tween(u, 0, 0.5),
    k = tween(u, 0.35, 0.6) * (1 - tween(u, 2.1, 2.5)),
    a = (u - 0.5) * 5.6;
  P.rx = -TAU * over + 0.75 * sin(a + 0.4) * k * (1 - 0.25 * u);
  P.h = HIGH - 0.35 * k + 0.12 * sin(2 * a) * k;
  P.x = 0.4 * sin(a / 2) * k;
  P.rz = 0.13 * sin(a / 2 + 0.5) * k;
  P.ry = 0.22 * sin(a * 0.75) * k;
  P.L0 = REST + 0.45 * sin(a / 2) * k;
  P.L1 = REST - 0.45 * sin(a / 2) * k;
  P.dizzy = tween(u, 0.3, 0.55) * (1 - tween(u, 2.1, 2.45));
  P.rat = beat(u, 0, 0.05, 0.1, 0.3);
  for (const i of [0, 1])
    put(P, i, { y: 0.22 * max(0, sides[i] * sin(a / 2)) * k, r: -0.1 * max(0, sides[i] * sin(a / 2)) * k });
  F.mood = u < 0.5 ? 'stun' : u < 2.3 ? 'dazed' : 'blink';
  F.look = 0.8 * sin(a);
  F.up = 0.5 * cos(a);
}
