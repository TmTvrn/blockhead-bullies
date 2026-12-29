// "Pop pop pop": he tips the ring at you and becomes a cannon.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { blob, dot, splash } from './drops.js';
import { PLOP, most } from './numbers.js';
import { both, cheeks, put, ringless } from './pose.js';
import { AIM, DUD, FAIL, SHOTS, TOTAL } from './times.js';
const { PI, cos, max, min, sin } = Math;

// `k` = how low he bows, `kick` = a shot throws him back, `duck` = he gathers himself for the next.
function bow(P, k, kick = 0, duck = 0) {
  P.rx = 0.2 * k + 0.1 * duck - 0.36 * kick;
  P.z = -0.2 * k - 0.16 * kick;
  P.y = -0.22 * k - 0.42 * duck + 0.24 * kick;
  P.nod = 0.42 * k - 0.2 * kick;
  P.rise = 0.2 * k;
  P.spin = 2 * k;
  put(P, 0, 0.16, -0.5, 0, 0, 0.3);
  put(P, 1, 0.16, 0.45, 0, 0, 0.2);
  both(P, k, [1.75, -0.55, 1.35], [-0.35, -0.45, 0.8], [-0.3, -0.85, -0.4], 0.7);
  both(P, kick, [2.5, 0.45, 1.0], [0.4, 0.35, 0.8], [-0.2, -0.9, 0.3], 0.1, 0.35);
}

export function takeAim(him, u) {
  const { P } = him,
    { F } = P,
    back = beat(u, 0, 0.22, 0.3, 0.55),
    k = tween(u, 0.3, 0.6),
    duck = tween(u, 0.5, 0.75);
  bow(P, k, 0, duck);
  P.rx -= 0.34 * back;
  P.s1 = 0.4 * back + 0.06 * k;
  cheeks(P, 1.1 * max(back * tween(u, 0.08, 0.2), k));
  P.y += 0.1 * back;
  F.mood = u < 0.13 ? 'shock' : u < 0.36 ? 'grit' : 'idle';
  F.brow = u < 0.3 ? 0 : -1;
  F.up = 0.4;
  P.goo = 0.16 + 0.4 * k;
  P.dome = 1 - 0.75 * back - 0.3 * k * (1 - back);
  P.shake = 0.4 * k;
}

// Lobbed: they go up, take their time, and burst where you stand. Without the ring they are half as big and fall on his boots.
// `ring` = where cues.js draws the ring of the burst: how far from him, how high, so much nearer in z.
const FAR = {
    life: 1.3,
    size: 1,
    reach: 4.2,
    high: 5.9,
    up: 3.2,
    fall: 5.5,
    splash: 0.45,
    drops: 9,
    ring: [6.8, 0.7, 0.3],
  },
  NEAR = {
    life: 0.86,
    size: 0.5,
    reach: 0.9,
    high: 4.9,
    up: 1.4,
    fall: 8,
    splash: 0.2,
    drops: 5,
    ring: [2.12, 0.2, 0.2],
  };
export const flightOf = (him) => (ringless(him) ? NEAR : FAR);
function lob(him, u) {
  const how = flightOf(him);
  SHOTS.forEach((a, i) => {
    const s = u - a;
    if (s < 0 || s > how.life + 0.9) return;
    const f = min(s, how.life),
      d = 1.35 + how.reach * f,
      r = (0.34 + 0.26 * ease(f / 0.25)) * how.size,
      x = sin(AIM[i]) * d,
      z = cos(AIM[i]) * d - 0.2,
      y = how.high + how.up * f - how.fall * f * f;
    if (s < how.life) dot(him.P, x, y, z, r * (1 + 0.06 * sin(f * 30)));
    else splash(him.P, s - how.life, x, max(0.2, y), z, how.splash, how.drops, 0.9);
  });
}
// Every shot: duck with full cheeks, kick up with flat ones. The fourth is not one.
export function pops(him, u) {
  const { P } = him,
    { F } = P,
    kick = most(SHOTS, (a) => beat(u, a, a + 0.05, a + 0.12, a + 0.32)),
    n = SHOTS.findIndex((a) => u < a + 0.3),
    next = SHOTS[n],
    duck =
      n < 0
        ? 0
        : n === 0
          ? 1 - tween(u, next - 0.02, next + 0.05)
          : tween(u, next - 0.26, next - 0.06) * (1 - tween(u, next - 0.02, next + 0.05)),
    fail = u - FAIL,
    turn = AIM.reduce((a, b, i) => mix(a, b, i ? tween(u, SHOTS[i] - 0.28, SHOTS[i] - 0.1) : tween(u, 0, 0.12)), 0);
  bow(P, 1, kick, duck);
  P.ry = turn;
  P.s1 = 0.02 + 0.42 * kick;
  P.s2 = 0.24 * kick;
  cheeks(
    P,
    n < 0 ? 0 : 1.25 * (n === 0 ? 1 : tween(u, next - 0.3, next - 0.06)) * (1 - tween(u, next - 0.02, next + 0.1)),
  );
  P.goo = 0.2 + 0.4 * (1 - kick);
  F.mood = kick > 0.25 ? 'bellow' : 'idle';
  F.brow = kick > 0.25 ? 0 : -1;
  F.up = 0.3;
  P.shake = 0.4 * duck;
  // The slime on the ring swells as he ducks and is gone as he fires.
  P.dome =
    n < 0
      ? 0
      : 0.7 * (n === 0 ? 1 : tween(u, SHOTS[n - 1] + 0.3, next - 0.06)) * (1 - tween(u, next - 0.02, next + 0.03)) +
        0.25 * duck;
  lob(him, u);
  // The last one hangs on the ring, and lets itself down.
  if (fail > 0) dud(P, fail);
}

const FACEZ = 1.52,
  TRACES = [
    [-0.18, 0.55, 0.3],
    [0.24, 0.15, 0.22],
  ]; // what stays on his face: x, y, how long
function puddle(P, f) {
  const g = f - DUD.plop,
    e = 1 - tween(f, DUD.end - 0.5, DUD.end - 0.05),
    w = (0.3 + 0.34 * ease(g / 0.09)) * e;
  blob(P, 0, 0, PLOP, w, 0.05 * e + 0.26 * max(0, 1 - g / 0.12), w * 0.8);
  for (let i = 0; i < 6; i++) {
    const A = i * 1.05 + 0.4,
      u = min(g, 0.3),
      q = (0.075 + 0.03 * (i % 2)) * e;
    blob(
      P,
      cos(A) * 2.2 * u,
      0.1 + 3.4 * u - 11.4 * u * u,
      PLOP + sin(A) * 2.0 * u,
      q * (g < 0.3 ? 1 : 1.5),
      g < 0.3 ? q : 0.02,
      q * (g < 0.3 ? 1 : 1.5),
    );
  }
}
// `s` 0..1 it hangs over, `slip` 0..1 it slides down his face.
function berry(P, f, s, slip) {
  const fat = 0.2 + 0.32 * tween(f, 0.05, 0.4);
  if (f < DUD.drop) {
    const q = s * s * (3 - 2 * s) * 0.55 + 0.45 * s ** 3,
      over = tween(s, 0, 0.62),
      hang = tween(s, 0.5, 1) ** 1.3;
    P.ball = {
      up: 1,
      on: [
        0,
        3.42 + 0.22 * tween(f, 0.05, 0.4) + 0.12 * sin(PI * over) - 0.25 * over - 0.95 * hang,
        0.42 + 0.95 * over + 0.48 * hang,
      ],
      r: fat - 0.03 * q,
      re: 0.42 - 0.17 * hang,
      pinch: 0.93 * tween(f, DUD.drop - 0.22, DUD.drop),
    };
  } else if (f < DUD.plop) {
    const g = max(0, f - DUD.chin);
    P.ball = {
      on: [0, mix(2.44, -0.12, 0.35 * slip + 0.65 * slip * slip), mix(1.85, FACEZ + 0.26, tween(slip, 0, 0.3))],
      drop: 4.2 * g + 11.4 * g * g,
      r: 0.46,
      d: 0.46 + 0.42 * (1 - tween(slip, 0, 0.25)) + 0.16 * slip,
      re: 0,
      a: 0.1 + 0.12 * slip,
    };
  } else puddle(P, f);
  if (f > DUD.chin - 0.1)
    for (const [x, y, l] of TRACES) {
      const e = tween(f, DUD.chin - 0.1, DUD.chin) * (1 - tween(f, DUD.up - 0.2, DUD.end - 0.1));
      blob(P, x, y - 0.5 * tween(f, DUD.chin, DUD.end), FACEZ, 0.07 * e, l * e, 0.05, 'hood');
    }
}

// The fourth one: it grows like a berry, climbs over the front lip in no hurry, and his head goes down after it. It lets go as one blob, slides over
// his face, plop. `f` counts from the shot that is none and goes on in the recovery. Places are in the frame of his head.
function dud(P, f) {
  const { F } = P,
    push = beat(f, 0, 0.1, 0.3, 0.45),
    k = 1 - tween(f, DUD.up, DUD.end - 0.05),
    s = clamp01((f - DUD.sag) / (DUD.drop - DUD.sag)),
    lean = ease(s) * k,
    shy = tween(f, DUD.plop + 0.08, DUD.plop + 0.22),
    slip = clamp01((f - DUD.drop) / (DUD.chin - DUD.drop)),
    jolt = beat(f, DUD.drop, DUD.drop + 0.06, DUD.drop + 0.1, DUD.drop + 0.3),
    plop = beat(f, DUD.plop, DUD.plop + 0.05, DUD.plop + 0.08, DUD.plop + 0.3);
  bow(P, k, 0, push);
  P.ry = AIM[2] + 0.1 * shy * k;
  P.rx += 0.24 * lean - 0.1 * jolt - 0.05 * plop + 0.1 * shy * k;
  P.nod += 0.1 * lean + 0.12 * shy * k;
  P.y -= 0.22 * shy * k;
  P.rz = 0.1 * sin(s * PI) * k + 0.07 * shy * k;
  P.y += 0.05 * sin(f * 5) * lean + 0.1 * jolt + 0.1 * plop;
  P.s1 = 0.1 * push + 0.14 * jolt + 0.05 * plop;
  P.shake = push + 0.5 * tween(f, 1.1, 1.3) * (f < DUD.drop ? 1 : 0);
  cheeks(
    P,
    0.3 * (1 - tween(f, 0, 0.4)) - 0.5 * push - 0.35 * lean + 0.6 * shy * (1 - tween(f, DUD.up - 0.08, DUD.up + 0.12)),
  );
  P.dome = tween(f, DUD.up + 0.05, DUD.end);
  both(P, 0.8 * tween(f, 0.5, 1.0) * k, [2.35, -0.35, 0.95], [0.25, -0.2, 0.95], [-0.3, -0.9, 0.2], 0.15, 0.3);
  both(P, shy * k, [1.0, -0.62, 1.6], [-0.7, -0.2, 0.55], [-0.1, 0.2, -1], 0.6, 0.05);
  F.brow = f < 0.45 ? 0 : 0.9 * k;
  F.mood =
    push > 0.2
      ? 'bellow'
      : f < 0.95
        ? 'dazed'
        : f < DUD.drop + 0.1
          ? 'shock'
          : until(f, 'blink', DUD.chin, 'stun', DUD.plop + 0.14, 'grit', DUD.up + 0.16, 'idle');
  F.up = f < 0.4 ? 0.5 : f < DUD.chin ? mix(1, -0.2, s) : -0.9 * k;
  F.look = shy * k * (f < DUD.plop + 0.3 ? 0.9 : 0.9 - 1.8 * tween(f, DUD.plop + 0.34, DUD.plop + 0.44));
  berry(P, f, s, slip);
}

// The clip after the shots goes on with the fourth.
export function ashamed({ P }, u) {
  dud(P, u + TOTAL.strikespit - FAIL);
}
