// Without his hoop: how it leaves him, that he can turn without one, that he can not, and how he gives up.
import { beat, span } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { fromFloor } from './clips-coin.js';
import { MID } from './model.js';
import { BEHIND, SIDE, TAU } from './numbers.js';
import { moodAt, out, tuck } from './pose.js';
import { DROP, FREE, HOME, SLIP, away, look } from './rolling.js';
import { LATE, LOOSE, LOST, SITS, SPUN, floorTime } from './times.js';
const { PI, abs, atan2, cos, exp, max, min, round, sin, sqrt } = Math;

function parked(P, u) {
  look(away, u, P);
  if (u > FREE + DROP) {
    P.x = HOME[0];
    P.z = HOME[1];
  }
  P.f -= 0.06;
}

const SEAT = -0.3;
const LEGL = [SIDE + 1.95, 0, 2.15, -0.95, 0.45];
const LEGR = [SIDE - 2.3, 0, 0.45, -0.95, -0.55];
// Sitting: on his bottom at SIDE, tilted back on the stump of his chin, boots before him with their toes up.
function sit(P, k) {
  P.by = mix(P.by, 0, k);
  P.brx = mix(P.brx, SEAT, k);
  for (const [i, l] of [
    [1, LEGL],
    [0, LEGR],
  ]) {
    P['fx' + i] = mix(P['fx' + i], l[0], k);
    P['fz' + i] = mix(P['fz' + i], l[2], k);
    P['fp' + i] = mix(P['fp' + i], l[3], k);
    let d = l[4] - P['fw' + i];
    d -= TAU * round(d / TAU);
    P['fw' + i] += d * k;
    P['fy' + i] += 0.3 * sqrt(max(0, sin(PI * k)));
  }
  P.kn = mix(P.kn, 1, k);
}

export function disarmed(him, t) {
  const { P } = him;
  // W: his clock. u: the same, but it runs slower before the pirouette, which leaves him LATE seconds to wind up for it.
  const W = him.fell ? floorTime(t) : t,
    u = W < 3 ? W : W < SPUN + LATE ? mix(3, SPUN, (W - 3) / (SPUN + LATE - 3)) : W - LATE,
    isDown = him.fell && W < LOOSE,
    spr = tween(u, 0.44, 0.56);
  if (isDown) fromFloor(him, t, W);
  P.capoff = t;
  P.fold0 = P.fold1 = 0.5 * spr * (1 + 0.5 * exp(-max(0, u - 0.56) * 5) * cos((u - 0.56) * 24));
  if (isDown) return;
  tuck(P, 0, beat(u, 0.06, 0.24, 0.48, 0.72), ...BEHIND);
  if (u < LOOSE) comeLoose(him, u);
  else withoutHoop(him, u, W);
}

// The blow shakes the block out of the hoop, he climbs back out of it with his right boot.
function comeLoose(him, u) {
  const { P } = him,
    { F } = P;
  const j = exp(-u * 5),
    r = -0.3 * j * sin(u * 21 + 0.9);
  P.slip = -SLIP * tween(u, 0.24, 0.54);
  P.x = 0;
  P.free = u > 0.2 ? 1 : 0;
  P.r = r;
  P.brz = r;
  P.f = 0.12 * sin(u * 34) * j - 0.06;
  P.shake = 1.2 * j;
  P.a = 0;
  P.by = MID - 0.3 * tween(u, 0.24, 0.5);
  F.mood = u < 0.3 ? 'stun' : 'angry';
  F.brow = -0.5;
}

const DOWN_MOODS = [
  [1, 'angry'],
  [2.05, 'shock'],
  [2.4, 'stun'],
  [SPUN, 'grit'],
  [SPUN + 0.75, 'smug'],
  [SITS, 'shock'],
  [5.6, 'dazed'],
];
function withoutHoop(him, u, W) {
  const { P } = him,
    { F } = P;
  P.free = 1;
  parked(P, W - LOOSE);
  lookAfter(him, u);
  stepAside(him, u);
  // The hoop lies still. Now, all eyes on him: down into his knees, turned the other way, arms in.
  const load = beat(W, 3.5, 3.72, 3.79, 3.9);
  P.by -= 0.42 * load;
  P.bry -= 0.33 * load;
  P.brx += 0.1 * load;
  P.brz += 0.07 * load;
  P.fold0 -= 0.38 * load;
  P.fold1 -= 0.38 * load;
  P.whirr = 26 * tween(u, 2.95, 4.75) ** 1.3;
  if (u > SPUN && u < LOST + 0.18) twirl(him, u, load);
  if (u > LOST) sitDown(him, u);
  F.mood = moodAt(u, DOWN_MOODS, u > 6.38 && u < 6.84 ? 'grit' : 'shock');
  F.brow = u > 1.0 && u < 2.4 ? 0.8 : u > 5.6 ? 1 : u > 2.4 && u < SPUN ? -0.8 : 0;
}

// The hoop runs by: eyes, head, and only then the face understands.
function lookAfter(him, u) {
  const { P } = him,
    { F } = P;
  const see = tween(u, 1.0, 1.15),
    follow = atan2(P.x, P.z + 0.01),
    g = see * out(u, 2.0, 2.25),
    yaw = max(-0.55, min(0.65, follow * 0.45)),
    down = span(u, 2.05, 2.35, 0.12);
  P.by = MID - 0.3;
  P.bry = yaw * g;
  F.look = max(-1, min(1, follow * 0.7)) * g;
  P.by -= 0.12 * see * out(u, 2.3, 2.5);
  P.brx = -0.08 * g + 0.22 * down;
  F.up = -0.8 * down;
}

// Steps aside with a stiff back. Who needs a hoop? He can turn without one.
const LEFT = [SIDE + 1.75, 0.95];
const RIGHT = [SIDE - 1.8, -0.95];
function stepAside(him, u) {
  const { P } = him;
  const go = tween(u, 2.3, 2.95);
  stepTo(P, 1, (u - 2.22) / (2.45 - 2.22), LEFT);
  stepTo(P, 0, (u - 2.45) / (2.72 - 2.45), RIGHT);
  P.bx = mix(0, SIDE, go);
  P.bz = 0;
  P.by += 0.16 * go * out(u, LOST - 0.1, LOST) + 0.12 * abs(sin(u * 20)) * tween(u, 3.0, 3.1) * out(u, 3.4, 3.5);
  P.brz = 0;
}

function stepTo(P, i, k, [X, Z]) {
  if (k <= 0) return;
  k = min(1, k);
  P['fx' + i] = mix(P['fx' + i], X, ease((k - 0.12) / 0.76));
  P['fz' + i] = mix(P['fz' + i], Z, ease((k - 0.12) / 0.76));
  if (k < 1) {
    P['fy' + i] = 0.35 * sin(PI * k);
    P['fp' + i] = -0.3 * sin(TAU * k);
  }
}

// When the pinion is gone he turns on a little, and comes back.
const overshoot = (u) => 15 * max(0, u - LOST) * exp(-12 * max(0, u - LOST)) * out(u, LOST + 0.1, SITS);
// On one toe, the other boot kicked out as high as it goes, spring arms flung wide; all of him goes round over the sole that stands.
function twirl(him, u, load) {
  const { P } = him;
  const sp = clamp01((u - SPUN) / (LOST - SPUN)),
    on = tween(u, SPUN, SPUN + 0.16) * out(u, LOST, LOST + 0.16),
    turn = 2 * TAU * (sp * sp * (1.6 - 0.6 * sp)) + overshoot(u),
    wob = tween(sp, 0.5, 1) * on,
    ox = -1.25,
    oz = -0.7;
  P.bry = turn - 0.33 * load;
  P.bx = mix(SIDE, LEFT[0] + ox * cos(turn) + oz * sin(turn), on);
  P.bz = mix(0, LEFT[1] + oz * cos(turn) - ox * sin(turn), on);
  P.fw1 = PI / 2 + turn;
  P.fp1 = 0.45 * on;
  P.fy1 = 0;
  tuck(P, 0, on, 2.55, -0.75, 1.1, -0.95);
  P.brz = -0.2 * on + 0.28 * wob * sin(u * 19);
  P.brx = 0.16 * wob * cos(u * 19);
  P.fold0 = P.fold1 = 0.5 + 0.5 * on - 0.38 * load;
}

// Plop, on his bottom. Both toys are gone: there the hoop, here the pinion, one turn of a wheel that carries nothing, and all of him sinks.
function sitDown(him, u) {
  const { P } = him,
    { F } = P;
  P.pop = u - LOST;
  const k = tween(u, LOST + 0.02, SITS),
    b = u - SITS;
  if (u > LOST + 0.18) {
    P.bx = SIDE;
    P.bz = 0;
    P.bry = overshoot(u) * (1 - k);
  } else {
    P.bx = mix(P.bx, SIDE, k);
    P.bry = mix(P.bry, 2 * TAU, k);
  }
  sit(P, k);
  P.brz = 0.26 * beat(u, LOST, LOST + 0.12, LOST + 0.2, SITS + 0.1);
  P.brx += b > 0 ? 0.14 * exp(-b * 5) * sin(b * 16) : 0;
  const hoop = tween(u, 5.62, 5.74) * out(u, 6.08, 6.2),
    pinion = tween(u, 6.1, 6.22) * out(u, 6.95, 7.3),
    sinks = tween(u, 6.92, 7.35);
  P.bry += -0.42 * hoop - 0.16 * pinion;
  P.brx += 0.05 * hoop + 0.24 * pinion - 0.12 * beat(u, 6.88, 6.98, 7.0, 7.2) + 0.2 * sinks;
  P.brz += 0.05 * beat(u, 6.46, 6.6, 6.75, 6.9) - 0.06 * sinks;
  P.whirr += 15.9 * tween(u, 6.5, 6.8);
  if (b > 0)
    for (const i of [0, 1]) {
      P['fp' + i] += 0.35 * sinks;
      P['fw' + i] += (i ? 0.14 : -0.14) * sinks;
    }
  P.dizzy = out(u, 5.5, 5.9) * tween(u, LOST + 0.2, SITS);
  F.look = u < 5.6 ? sin(u * 7) : -0.95 * hoop - 0.5 * pinion;
  F.up = u < 5.6 ? cos(u * 7) : -0.35 * hoop - 1 * pinion - 0.8 * sinks;
  P.fold0 = P.fold1 =
    mix(max(P.fold0, 0.5), 0.35, k) +
    0.25 * beat(u, 6.38, 6.5, 6.84, 7.1) -
    0.25 * sinks +
    (b > 0 ? 0.25 * exp(-b * 4) * cos(b * 20) : 0);
}

// A short bout of shivers from `a` on, `l` long. Ten to and fro a second.
const shivers = (u, a, l, k) => k * tween(u, a, a + 0.06) * out(u, a + l - 0.1, a + l);
const trembling = (v) => sin(TAU * 10 * v);
// The quiet one. He sinks back, pulls his legs in and folds the two spring arms before his face, one blue wheel over each eye. One rolls a little aside. Nobody hits him. Then both go back, slowly.
export function surrender(him, u) {
  const { P } = him;
  P.free = P.cover = 1;
  parked(P, 99);
  P.pop = P.capoff = 99;
  P.bx = SIDE;
  P.bz = 0;
  sit(P, 1);
  const c = P.calm,
    hide = tween(u, 0.02, 0.26),
    peek = tween(u, 1.5, 1.8) * out(u, 2.15, 2.25),
    again = tween(u, 2.15, 2.27),
    low = tween(u, 3.1, 4.0),
    sigh = tween(u, 4.15, 5.25),
    on = hide * (1 - tween(u, 3.35, 4.4));
  // The peek: the free eye looks out to one side, then at you; the wheel creeps on, his head comes round after the eye. He sees you: a start, and shut.
  const creep = tween(u, 1.78, 2.08) * peek,
    after = tween(u, 1.95, 2.08) * peek,
    startled = beat(u, 2.08, 2.12, 2.14, 2.24);
  // The left wheel sinks a little and stops: he looks. Nothing happens. It goes on down past his face, and the other one follows.
  const down1 = 0.3 * tween(u, 3.0, 3.24) + 0.7 * tween(u, 3.46, 4.2),
    down0 = tween(u, 3.62, 4.5),
    breath = sin(P.t * 2.3) * tween(u, 4.6, 5.2) * c;
  // He shivers in short bouts; between them he holds his breath and gets a little smaller. After the peek he presses harder than before.
  const bout = (a, l, k) => shivers(u, a, l, k),
    shiver =
      (bout(0.3, 0.32, 0.8) +
        bout(0.92, 0.36, 1) +
        bout(2.3, 0.4, 1.25) +
        bout(2.86, 0.22, 0.7) +
        bout(3.24, 0.24, 0.35)) *
      c,
    small =
      (0.35 * tween(u, 0.6, 0.86) + 0.65 * tween(u, 1.24, 1.46)) * out(u, 1.5, 1.8) +
      again * (0.8 + 0.5 * tween(u, 2.66, 2.84)),
    press = small * on;
  P.brx =
    SEAT +
    0.08 -
    0.3 * on -
    0.17 * press -
    0.07 * startled -
    0.05 * beat(u, 4.15, 4.4, 4.45, 4.8) +
    0.3 * sigh +
    0.02 * shiver * trembling(u) +
    0.03 * breath;
  P.brz = -0.1 * on + 0.1 * peek - 0.05 * press - 0.05 * sigh + 0.025 * shiver * trembling(u + 0.02);
  P.bry = 0.18 * on - 0.08 * peek - 0.05 * after - 0.2 * sigh + 0.07 * press;
  P.by = 0;
  P.quiver = shiver * trembling(u - 0.04);
  P.press = again * on;
  P.shake = 0;
  for (const [i, d] of [
    [1, 0],
    [0, 0.05],
  ]) {
    P['fold' + i] = mix(0.12, 2, clamp01(tween(u - d, 0.0, 0.26)));
    P['aside' + i] = i ? peek + 0.16 * creep : 0;
    const k = i ? down1 : down0;
    P['down' + i] =
      k +
      (0.16 * tween(u, 4.55 + 2 * d, 5.05 + 2 * d) +
        0.03 * exp(-max(0, u - 5.05) * 4) * sin(max(0, u - 5.05) * 16) +
        0.05 * breath) *
        tween(k, 0.9, 1);
  }
  kneesUp(him, u, on, press, shiver);
  P.whirr = 0;
  peekFace(him, u, peek, low, sigh);
}

// Knees up, boots close to him, closer each time; the tip of one rattles. At the very end its toe tips over outwards.
function kneesUp(him, u, on, press, shiver) {
  const { P } = him;
  for (const i of [0, 1]) {
    P['fx' + i] += (i ? -0.35 : 0.3) * on;
    P['fz' + i] += (i ? -0.55 : -0.1) * on;
    P['fp' + i] = mix(P['fp' + i], -0.1, on) - 0.12 * press;
    P['fy' + i] = 0.16 * sqrt(max(0, sin(PI * on)));
  }
  P.fp1 -= 0.1 * shiver * (0.5 + 0.5 * trembling(u - 0.06));
  P.fw1 += 0.34 * tween(u, 4.85, 5.2);
  P.fp1 += 0.1 * tween(u, 4.85, 5.2);
  P.fw0 -= 0.12 * tween(u, 4.55, 5.05);
}

function peekFace(him, u, peek, low, sigh) {
  const { F } = him.P;
  F.mood = u > 4.2 && u < 4.95 ? 'soft' : 'shock';
  F.look =
    peek > 0.2
      ? u < 1.92
        ? -0.95 * tween(u, 1.66, 1.78)
        : mix(-0.95, 0.55, tween(u, 1.92, 1.99))
      : u > 4.9
        ? -0.25
        : u > 3.2
          ? mix(-0.5, 0.35, tween(u, 3.32, 3.4))
          : 0;
  F.up = 0.35 * peek + (u > 4.9 ? 0.45 : u > 4.1 ? -0.3 * sigh : 0.15 * low);
  F.brow = 1;
}
