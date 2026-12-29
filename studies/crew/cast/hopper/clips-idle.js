// Nobody hits him: he hops along, stands about, sees somebody, laughs, sleeps.
import { beat, sides, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { until } from '../../kit/cues.js';
import { FOOT, HIGH, SOLE } from './model.js';
import { BELLY, PACE, REST, SHORT, STAND, TAU, WALK, WIDE, frac } from './numbers.js';
import { LEG, both, buzz, fade, jets, put, soft } from './pose.js';
import { LATE, PUMP, ROAR } from './times.js';
const { PI, abs, cos, floor, max, min, sin } = Math,
  HEEL = -SOLE[1]; // so far behind his ankle

// He does not walk, he hops: down on the rods, up, and the body swings on its axle against it.
export function walk(him, m) {
  const { P } = him,
    { t } = P;
  if (m < 0.01) return;
  const a = min(0.95, ((him.speed ?? m * WALK) * STAND) / PACE / 2),
    up = min(1, m * 1.4),
    c = t * PACE;
  for (const i of [0, 1]) {
    const u = frac(c + 0.07 * i);
    if (u < STAND) put(P, i, { z: a * (1 - (2 * u) / STAND) });
    else {
      const s = (u - STAND) / (1 - STAND),
        j = soft(s, 0.7);
      put(P, i, {
        z: -a * cos(PI * s),
        y: 0.75 * up * sin(PI * j),
        k: 0.9 * up * sin(PI * j),
        p: 0.75 * up * sin(TAU * j) * (s < 0.5 ? 1 : 0.7),
      });
    }
  }
  const u = frac(c + 0.035),
    st = u < STAND ? sin((PI * u) / STAND) : 0,
    air = u < STAND ? 0 : sin((PI * (u - STAND)) / (1 - STAND));
  P.h = HIGH + up * (0.12 - 0.72 * st + 0.72 * air);
  P.L0 = P.L1 = REST + up * (0.45 * air - 0.5 * st);
  P.rx = up * (0.12 + 0.3 * sin(TAU * u - 0.5));
  P.rz = 0.03 * up * sin(PI * c);
  P.pad = 0.25 * st * up;
  P.F.up = 0.3 * air;
}

// Up with a start, then down to business.
export function notice({ P }, u) {
  const { F } = P,
    j = beat(u, 0.02, 0.1, 0.16, 0.36);
  P.h += 1.1 * j;
  P.L0 = P.L1 = REST + 0.8 * j;
  P.rx = -0.12 * j + 0.12 * tween(u, 0.3, 0.45);
  P.pad = 0.3 * beat(u, 0.3, 0.36, 0.38, 0.5);
  F.mood = u < 0.27 ? 'shock' : 'angry';
  F.brow = u < 0.27 ? 0.6 : -0.7;
}
export function sleep({ P }) {
  const b = 0.5 + 0.5 * sin(1.5 * P.t);
  both(P, { x: WIDE });
  P.h = BELLY + 0.1 + 0.25 * b;
  P.L0 = P.L1 = SHORT + 0.2 * b;
  P.rx = 0.12;
  P.F.mood = 'sleepy';
}
// Stamps, left and right.
export function fume({ P }, u) {
  put(P, floor(u) % 2, { y: 0.8 * sin(PI * frac(u)) });
  P.h = 2.2;
  P.L0 = P.L1 = 3.8;
  P.rx = 0.15;
  jets(P, 0.7);
  P.seam = 0.7;
  P.F.mood = 'rage';
}

const WIG = [0.62, 0.86]; // the boot waggles
// Out with the leg. Down goes the look, along the boot; it waggles left and right; click, click, the rod goes in; chest out: what a leg.
function showLeg(P, u) {
  const { F } = P,
    w = tween(u, 0.1, 0.4),
    l = tween(u, 0.1, 0.4),
    wig = WIG.reduce((k, a) => k + beat(u, a, a + 0.07, a + 0.1, a + 0.2), 0),
    n = PUMP.reduce((k, a) => k + 0.5 * tween(u, a, a + 0.06), 0),
    click = PUMP.reduce((k, a) => k + beat(u, a, a + 0.05, a + 0.07, a + 0.2), 0),
    look = tween(u, 0.36, 0.52) * (1 - tween(u, 1.68, 1.8)),
    proud = tween(u, 1.72, 1.84),
    tell = tween(u, 2.0, 2.28),
    ohoh = tween(u, 2.04, 2.16);
  P.x = -0.95 * w + 0.2 * n * (1 - proud);
  P.rz = 0.06 * w - 0.08 * look + 0.05 * proud - 0.05 * wig;
  P.L0 = mix(REST, 3.95, w);
  P.h = 2.5 + 0.6 * sin(PI * l) + 0.42 * w - 0.12 * look - 0.14 * click + 0.3 * proud - 0.4 * ohoh;
  P.ry = 0.3 * look + 0.15 * ohoh * (1 - tell) + 0.05 * wig;
  P.rx = 0.42 * look + 0.12 * click - 0.32 * proud + 0.42 * ohoh + 0.03 * tell * buzz(u, 0.03, 12);
  put(P, 1, {
    po: l,
    x: 0.85 * l,
    al: 0.68 + 0.2 * wig - 0.06 * click + 0.09 * tell * buzz(u, 0, 12),
    re: mix(1.3, 0.75, n) + 0.12 * tell,
    L: mix(4.0, SHORT + 0.35, n),
    z: 0,
    jet: 0.45 * click + 1.1 * tell,
  });
  P.rat = 0.6 * tell + 0.4 * click;
  P.pad = 0.25 * click;
  F.mood =
    u < 0.4 ? 'idle' : wig > 0.3 ? 'chuckle' : until(u, 'smug', 1.15, 'grit', 1.7, 'smug', 2.04, 'idle', 2.14, 'shock');
  F.look = 0.8 * (look + ohoh);
  F.up = -0.9 * look + 0.7 * proud - 1.6 * ohoh;
  F.brow = u > 1.15 && u < 1.7 ? -0.8 : 0.2;
}
// Then it goes off, pushes like a rocket and carries him once round on his other boot.
function goOff(P, u) {
  const { F } = P,
    w = tween(u, 0.1, 0.4) * (1 - tween(u, 3.0, 3.3)),
    l = beat(u, 0.1, 0.4, 2.5, 2.72),
    FIRE = 1.95,
    f = ease((u - FIRE) / 0.06) * (1 - tween(u, 2.5, 2.72)),
    k = clamp01((u - FIRE - 0.03) / 0.66),
    spin = TAU * (1 - (1 - k) ** 1.8);
  P.x = -0.95 * w;
  P.rz = 0.06 * w - 0.16 * f;
  P.L0 = mix(REST, 3.8, w);
  P.h =
    2.45 +
    0.5 * beat(u, FIRE, FIRE + 0.04, FIRE + 0.1, FIRE + 0.3) -
    0.25 * beat(u, FIRE + 0.1, FIRE + 0.3, 2.3, 2.45) +
    0.65 * beat(u, 2.35, 2.48, 2.6, 2.74);
  put(P, 1, {
    po: l,
    x: 0.85 * (1 - f) * l,
    al: mix(0.68, 1.74, min(1, 2.5 * f)),
    re: mix(0.75, 5.2, f),
    L: mix(SHORT + 0.35, SHORT + 0.1, f),
    z: 0,
    jet: 0.7 * f,
  });
  P.rx = 0.1 * (1 - tween(u, 1.95, 2.0)) - 0.7 * f + 0.25 * span(u, 2.95, 3.9, 0.2);
  P.gw = u < 2.75 ? spin : 0;
  // Round on his heel, toes up.
  put(P, 0, { p: -0.3 * f });
  P.kn = 0.6 * f;
  const px = HEEL * sin(P.fw0) - FOOT,
    pz = -HEEL * cos(P.fw0);
  P.gx = px - px * cos(P.gw) - pz * sin(P.gw);
  P.gz = pz + px * sin(P.gw) - pz * cos(P.gw);
  P.rat = 0.6 * f;
  const thud = beat(u, 2.7, 2.75, 2.8, 3.0),
    tw1 = beat(u, 3.62, 3.65, 3.68, 3.8);
  P.h -= 0.4 * thud;
  P.pad = 0.4 * thud;
  if (u > 3.3) {
    put(P, 0, { y: 0.35 * tw1 });
    P.rz += 0.08 * tw1;
  }
  F.mood = until(u, 'idle', 0.5, 'smug', FIRE, 'shock', 2.6, 'dazed', 3.0, 'angry', 3.6, 'shock', 3.85, 'grit');
  F.look = u < FIRE || (u > 2.9 && u < 3.55) ? 0.7 : u > 3.55 ? -0.8 : 0;
  F.up = u < FIRE || u > 2.9 ? -0.8 : 0;
  F.brow = u > 3 && u < 3.6 ? -1 : 0.2;
}
// Up, notch by notch, higher than is good for him.
const UP = [
  [0.15, 0.2],
  [0.5, 0.25],
  [0.85, 0.3],
  [1.15, 0.25],
];
function lookOver(P, u) {
  const { F } = P,
    s = u - 4.6,
    FALL = 3.3;
  let n = 0,
    j = 0;
  UP.forEach(([a, by]) => {
    n += tween(s, a, a + 0.2) * by;
    j += beat(s, a, a + 0.12, a + 0.2, a + 0.32);
  });
  const down =
      tween(s, FALL, FALL + 0.1) * 0.28 +
      tween(s, FALL + 0.24, FALL + 0.34) * 0.27 +
      tween(s, FALL + 0.44, FALL + 0.6) * 0.45,
    k = n * (1 - down),
    top = span(s, 1.4, FALL, 0.2),
    sq = beat(s, FALL + 0.52, FALL + 0.62, FALL + 0.66, FALL + 0.95),
    seen = tween(s, 2.5, 2.62);
  P.h = mix(HIGH, 7.0, k) - 0.75 * sq;
  P.L0 = P.L1 = mix(REST, 5.2, k) - 0.8 * sq;
  P.pad = 0.7 * sq + 0.2 * j;
  const left = beat(s, 1.45, 1.6, 1.85, 2.0),
    right = beat(s, 1.95, 2.1, 2.35, 2.5);
  P.ry = 0.42 * left - 0.42 * right;
  P.rx = -0.12 * j - 0.1 * top * (1 - seen) + 0.55 * seen * (1 - tween(s, FALL, FALL + 0.2));
  P.x = 0.24 * sin(s * 2.8) * top * P.calm;
  P.kn = 0.6 * tween(s, 0.5, 1.3) * (1 - tween(s, FALL, FALL + 0.4));
  P.rz = -0.05 * sin(s * 2.8) * top;
  P.shake = 1.5 * seen * (1 - tween(s, FALL, FALL + 0.1));
  P.rat = 0.8 * sq;
  jets(P, 0.7 * span(s, FALL, FALL + 0.6, 0.1));
  F.mood = s < 1.35 ? 'smug' : seen < 0.3 ? 'idle' : s < FALL + 0.7 ? 'shock' : s < FALL + 1.0 ? 'stun' : 'idle';
  F.look = 0.9 * (left - right);
  F.up = seen > 0.5 && s < FALL + 0.5 ? -1 : s < 1.3 ? 0.8 : 0.1;
  F.brow = seen;
  if (s > FALL + 1) F.look = 0.8 * sin((s - FALL) * 9);
}
// Two gags while nobody fights: the knee that needs a test, and a look over the edge of the world.
export function fidget({ P }, u) {
  if (u < 1.95 + LATE) {
    showLeg(P, u);
    return;
  }
  const s = max(1.9, u - LATE),
    late = s - 4.4;
  if (late < 0) goOff(P, s);
  else if (late >= 0 && late < 0.25) {
    const old = { ...P, F: {} };
    goOff(old, s);
    lookOver(P, s);
    fade(P, old, 1 - ease(late / 0.25));
  } else lookOver(P, s);
}

// How far the laugh throws him back.
const ringing = (u) => {
  const env = tween(u, ROAR, ROAR + 0.08) * (1 - tween(u, 1.45, 2.1)),
    one = beat(u, 0.08, 0.17, 0.2, 0.33),
    two = beat(u, 0.35, 0.44, 0.47, 0.62),
    big = beat(u, 0.66, 0.84, 1.0, ROAR + 0.03);
  return {
    env,
    one,
    two,
    big,
    all: -0.17 * one - 0.25 * two - 0.66 * big + env * (0.05 + 0.3 * sin((u - ROAR) * TAU * 5)),
  };
};

// Laughs himself warm: two chuckles, one that throws him right back and leaves him no breath, then it shakes him until he runs down.
export function laugh(him, u) {
  const { P } = him,
    { F } = P,
    { env, one, two, big, all } = ringing(u),
    late = ringing(u - 0.05),
    a = (u - ROAR) * TAU * 5,
    held = span(u, 0.86, 1.0, 0.04);
  P.rx = all;
  P.h = HIGH - 0.14 * (one + two) + 0.45 * big - 0.12 * env + 0.12 * env * abs(sin(a));
  P.L0 = P.L1 = REST + 0.35 * big - 0.12 * env;
  P.rz = 0.05 * env * sin(a / 2) + 0.012 * held * buzz(u);
  P.kn = 0.2 * late.all;
  P.pad = 0.3 * (late.one + late.two) - 0.2 * late.big + 0.35 * late.env * max(0, sin(a - 1.5));
  P.rat = 0.3 * (one + two) + 0.5 * env + 0.3 * held;
  for (const i of [0, 1]) {
    const s = max(0, sides[i] * sin(a / 2 + 0.6));
    put(P, i, { y: 0.36 * s * env, p: -0.22 * s * env - 0.42 * beat(u, 0.72, 0.86, 1.0, ROAR) });
    P[LEG[i].L] -= 0.3 * s * env;
    P.x -= 0.22 * sides[i] * s * env; // he leans over the one that stands
  }
  F.mood = u < 0.08 || u > 2.05 ? 'smug' : u < 0.62 || u > 1.75 ? 'chuckle' : 'haha';
  F.up = 0.7 * big;
  F.brow = 0.4;
}
