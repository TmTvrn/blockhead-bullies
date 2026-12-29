// After it he runs out like a dropped coin, lies there flat and dizzy, and gets up at the second try. Also what a blow does to him while he lies there.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { R } from './model.js';
import { BEHIND, F0, FLUSH, FOLDED, IN_AIR, TAU } from './numbers.js';
import { between, moodAt, out, put, putAt, spotOf, tuck } from './pose.js';
import { LOOP, SLIP, SPIN, flatTurn, height, look, loop } from './rolling.js';
import { FEET, HEAVE, HIT, KICK, LIES, RATE, TOTAL, TRY, UPS } from './times.js';
const { PI, abs, cos, exp, max, min, sin } = Math;

// Where his left boot lies: x, y, z, pitch, turn, roll.
const LEG = [2.85, 1.42, -2.05, -0.55, 0.95, -0.25];
// The coin rings down, the block bumps up and comes to rest leaning on the hoop's rim, face and cap open to you. Up he gets, at the second try, and nobody has seen anything.
// short = a blow has come while he lay there: no second try.
export function coin(him, u, short) {
  if (u < LIES) ringDown(him, u);
  else getUp(him, u, short);
}

function ringDown(him, u) {
  const { P } = him,
    { F } = P;
  look(loop, LOOP + SPIN + u, P);
  P.f += F0;
  const k = u / LIES,
    flail = tween(k, 0, 0.12);
  tuck(
    P,
    1,
    1,
    2.45 + 0.15 * sin(u * 9),
    -1.55 + 0.35 * sin(u * 13) * flail * (1 - 0.6 * k),
    1.2,
    -0.45 + 0.4 * sin(u * 13 + 1) * flail,
  );
  tuck(P, 0, 1, ...FOLDED);
  P.un0 = 1;
  P.slide = FLUSH;
  P.prop = 0.3 * tween(k, 0.55, 0.95) + 0.05 * k ** 4 * sin(u * 60);
  F.mood = k < 0.4 ? 'shock' : k < 0.8 ? 'dazed' : 'stun';
  F.brow = 1;
  F.look = sin(P.w * 0.5) * 0.9;
  F.up = cos(P.w * 0.5) * 0.9;
  P.shake = 0.6 * k ** 4;
  P.dizzy = tween(k, 0.7, 0.9);
}

function getUp(him, u, short) {
  const { P } = him;
  // Up: he draws his legs in and presses his back on the rim, then sits up and throws both legs over it; that lifts the far edge. The first time no boot reaches the floor.
  const s = u - LIES,
    load = beat(u, TRY, TRY + 0.3, TRY + 0.36, TRY + 0.46) + beat(u, UPS - 0.42, UPS - 0.08, UPS, UPS + 0.1),
    throw1 = beat(u, TRY + 0.37, TRY + 0.52, TRY + 0.7, TRY + 1.2),
    throw2 = tween(u, UPS + 0.01, UPS + 0.17),
    n = u - FEET,
    H0 = UPS + 0.1,
    DOWN = u - HIT,
    still = tween(s, 0.3, 0.6) * out(u, TRY - 0.4, TRY - 0.22);
  P.a =
    PI / 2 -
    (0.98 + 0.05 * sin(u * 24)) * tween(u, TRY + 0.46, TRY + 0.76) * (1 - clamp01((u - TRY - 1.08) / 0.24) ** 2);
  if (u > H0)
    P.a =
      DOWN < 0
        ? PI / 2 - 0.62 * ((u - H0) / (HIT - H0)) ** 1.5
        : mix(PI / 2 - 0.62, 0, 1 - (1 - clamp01((DOWN - 0.03) / 0.52)) ** 2.4) -
          0.07 * exp(-max(0, DOWN - 0.5) * 5) * sin(max(0, DOWN - 0.4) * 13);
  const [x, z] = spotOf(P.a);
  P.x = x;
  P.z = z;
  P.f = F0 + flatTurn;
  const flop = tween(s, 0.04, 0.32),
    lies = flop * out(u, TRY, TRY + 0.25),
    sits = throw1 * out(u, TRY + 0.75, TRY + 1.1) + throw2 * out(u, HIT + 0.1, HIT + 0.42);
  P.prop =
    mix(0.3 * (1 - flop), 1, lies) +
    0.07 * lies * exp(-max(0, s - 0.3) * 5) * cos((s - 0.3) * 22) +
    (short ? 0 : 0.25 * beat(u, TRY + 1.32, TRY + 1.42, TRY + 1.42, TRY + 1.62));
  P.bump = 0.55 * beat(s, 0.02, 0.15, 0.17, 0.32);
  P.slide = FLUSH * (1 - tween(u, HIT + 0.25, HIT + 0.55));
  // Dizzy, his block rolls round on the rim, the left boot a moment behind it, and now and then a spring arm twitches. Then he goes quiet: now.
  const g = (TAU * s) / 1.2,
    round2 = (v) => [0.075 * cos(v) * still, 0.085 * sin(v) * still];
  [P.nod, P.tilt] = round2(g);
  P.nod += 0.5 * sits - 0.1 * load;
  P.fold1 = 0.34 * still * (beat(u, 3.2, 3.24, 3.25, 3.42) + 0.7 * beat(u, 3.47, 3.5, 3.51, 3.68));
  P.fold0 = 0.34 * still * beat(u, 3.75, 3.79, 3.8, 3.98);
  // His left leg flops out over the rim, the right one lies in the hoop with its knee up.
  const [, lag] = round2(g - 0.55),
    [lag0] = round2(g - 0.55);
  putAt(
    P,
    1,
    LEG[0] + 1.2 * lag,
    LEG[1] + 1.6 * lag0 - 0.8 * lag,
    LEG[2],
    LEG[3] + 1.7 * lag0,
    LEG[4] + 1.2 * lag,
    LEG[5] - lag,
  );
  putAt(P, 0, -1.3, 0.5 * (1 - lies) ** 0.6, -2.35, 0, -0.1 + 0.1 * sin(u * 2));
  legsOver(him, u, load, lies, throw1, throw2);
  P.r = 0.12 * sin(n * 9) * exp(-max(0, n) * 3) * tween(n, 0, 0.1);
  P.dizzy = out(u, TRY - 0.35, TRY - 0.1);
  P.shake = 0.6 * exp(-s * 9) + 0.5 * load;
  P.sag = 0.14 * beat(u, HIT + 0.45, HIT + 0.58, HIT + 0.6, HIT + 0.85);
  const proud = tween(u, FEET + 0.5, FEET + 0.75);
  if (proud) {
    const q = sin((u - FEET - 0.5) * 5) * proud * out(u, TOTAL.recover - 0.4, TOTAL.recover - 0.05);
    P.x += 0.3 * q;
    P.f -= (0.3 * q) / R;
    P.r += 0.06 * q;
  }
  coinFace(him, u);
}

// The left boot strikes the floor first, half way up, and pushes him the rest; the right one goes through behind him and lands last.
function legsOver(him, u, load, lies, throw1, throw2) {
  const { P } = him;
  const foot1 = tween(u, HIT - 0.12, HIT),
    foot0 = tween(u, FEET - 0.18, FEET);
  if (u > HIT - 0.13) {
    const q = tween(u, FEET - 0.06, FEET + 0.12);
    put(P, 1, -0.12 * (1 - q), 0.12 * (1 - q), 0.12 * sin(PI * q), 0);
  }
  if (foot0 > 0) put(P, 0, 0, 0, 0.3 * (1 - foot0));
  const k1 = throw1 + throw2,
    paddle = throw1 * sin(u * 24);
  tuck(
    P,
    1,
    1 - max(lies, foot1),
    2.45 - 0.45 * load - 0.25 * k1,
    -1.6 + 1.0 * load - 0.6 * k1 + 0.2 * paddle,
    1.2 + 0.5 * load - 0.2 * k1,
    -0.45 - 0.8 * load + 0.55 * k1 + 0.3 * paddle,
  );
  const R0 = between(
    between(FOLDED, [2.05, 0.05, 0.2, -PI / 2, 0], load),
    [2.0, -1.5, 0.3, -1.1, 0],
    max(throw1, throw2 * out(u, HIT, HIT + 0.2)),
  );
  tuck(P, 0, 1 - max(lies, foot0), ...between(R0, IN_AIR, tween(u, HIT + 0.1, HIT + 0.36)));
  P.un0 = out(u, HIT + 0.1, HIT + 0.36);
}

const COIN_MOODS = [
  [TRY - 0.35, 'dazed'],
  [TRY, 'stun'],
  [TRY + 0.42, 'grit'],
  [TRY + 0.8, 'manic'],
  [UPS - 0.36, 'shock'],
  [HIT + 0.45, 'grit'],
  [FEET + 0.5, 'dazed'],
  [FEET + 1.2, 'smug'],
];
function coinFace(him, u) {
  const { F } = him.P;
  F.mood = moodAt(u, COIN_MOODS, 'wink');
  F.look = u < TRY - 0.3 ? 0.8 * sin(u * 5) : u > FEET - 0.05 && u < FEET + 0.45 ? (u < FEET + 0.2 ? -1 : 1) : 0;
  F.up = u < TRY - 0.3 ? 0.8 * cos(u * 5) : 0;
  F.brow = u < UPS ? 0.8 : 0;
}

// Hit on the floor: the blow drives the block into the rim, it bounces, his left boot flies up. t = seconds since the blow.
export function jolted(him, t) {
  const { P } = him,
    { F } = P;
  const j = exp(-t * 7),
    b = j * sin(min(t, 0.6) * 30);
  coin(him, TRY, true);
  P.nod -= 0.2 * b;
  P.bump = 0.3 * j * abs(sin(t * 15));
  P.tilt = 0.07 * j * sin(t * 24);
  P.fy1 += 0.5 * j * abs(sin(t * 15));
  P.fp1 -= 0.4 * j * sin(t * 15);
  P.fold0 = 0.5 * j * abs(sin(t * 15));
  P.fold1 = 0.7 * P.fold0;
  P.shake = 1.3 * j;
  P.dizzy = 1;
  F.mood = 'stun';
  F.look = F.up = 0;
}

// Disarmed on the floor: jolt, legs in, over the boot, and up; the hoop comes up after him and keeps going, off his back. t = seconds since the blow, W = his clock.
export function fromFloor(him, t, W) {
  const { P } = him,
    { F } = P;
  if (t < KICK) {
    jolted(him, t);
    return;
  }
  const c = t < HEAVE ? TRY + 0.36 * ((t - KICK) / (HEAVE - KICK)) : UPS + (t - HEAVE) * RATE,
    j = exp(-t * 7);
  coin(him, c, true);
  P.nod -= 0.2 * j * sin(min(t, 0.6) * 30) * out(t, 0.3, 0.45);
  P.shake += 1.3 * j;
  const pull = tween(c, HIT, HIT + 0.45),
    slip = tween(W, 0.24, 0.54);
  P.slide = FLUSH * out(c, HIT + 0.08, HIT + 0.42);
  if (c > HIT) {
    tuck(P, 0, 1, ...between(between(FOLDED, [2.0, -1.5, 0.3, -1.1, 0], out(c, HIT, HIT + 0.2)), BEHIND, pull));
    P.un0 = 1 - pull;
    // Round the hip, not through it.
    const o = 4 * pull * (1 - pull);
    P.tx0 += 0.3 * o;
    P.ty0 += -0.9 * o;
    put(P, 0, 0);
  }
  if (W > 0.24) {
    P.free = 1;
    P.bx = P.x;
    P.bz = P.z + P.slide;
    P.by = height(P.a) - P.sag - 0.3 * tween(W, 0.24, 0.5);
    P.brx = -P.a;
    P.slip = -SLIP * slip;
    P.f -= 0.06 * slip;
    tuck(P, 0, out(W, 0.48, 0.72), ...BEHIND);
  }
  P.dizzy = out(t, 0.1, 0.35);
  F.mood = t < 0.22 ? 'stun' : t < 0.92 ? 'grit' : 'angry';
  F.brow = -0.5;
  F.look = F.up = 0;
}
