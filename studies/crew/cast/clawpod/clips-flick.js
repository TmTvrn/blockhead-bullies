// His second trick: his dearest ball, one finger cocked like a trigger, and so much backspin that it comes home by itself.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { DEG, OUT, SX } from './hand.js';
import { BALL, POCKET } from './model.js';
import { ball, bend, cue, free, plant } from './pose.js';
import { aimed, blend, d4, touch, wrap } from './shapes.js';
import { BACK, OUTS } from './times.js';
const { PI, floor, max, min, sin } = Math;

const AT = 3.35;
// ---- second trick: his dearest ball, one finger cocked like a trigger, and so much backspin that it comes home by itself
export function flick(him, u) {
  const { P } = him,
    { F } = P;
  const s = u - OUTS,
    slip = beat(u, 1.36, 1.385, 1.4, 1.46),
    more = clamp01((u - 0.95) / (OUTS - 0.95)),
    gone = 1 - ease((s + 0.0) / 0.03),
    load = (0.42 * ease((u - 0.72) / 0.28) + 0.58 * more - 0.24 * slip) * gone,
    jit = more * more * gone * (s < 0 ? 1 : 0),
    kick = beat(s, 0, 0.04, 0.12, 0.45);
  P.spin = 1.5;
  rollBall(P, u, s, jit);
  plant(P, 2, 0, 0, 0.5 * beat(u, 0.06, 0.13, 0.17, 0.28), 0);
  P.rx = 0.06 + 0.17 * load;
  P.z = -0.85 * load;
  P.y = -0.95 * load;
  P.shake = 1.6 * jit;
  // Cocked: curled up tight behind the ball, tighter and tighter, held by the other one, which bends under the load and lets go.
  const cock = [wrap(6 * DEG - OUT[0]), ...d4([mix(84, 70, load), mix(34, 2, load), mix(-44, -92, load)])],
    shot = [wrap(8 * DEG - OUT[0]), ...d4([96, 78, 84])];
  free(
    P,
    0,
    ease((u - 0.6) / 0.25) * (1 - ease((s - 0.5) / 0.25)),
    s < 0 ? cock : blend(cock, shot, snap(s, 0.045, 0.3)),
  );
  bend(P, 0, 0.02 * jit * sin(u * 67), -0.05 * jit * sin(u * 67), -0.14 * jit * sin(u * 67 - 0.5));
  const hold = beat(u, 0.62, 0.85, OUTS, OUTS + 0.12);
  if (hold > 0)
    plant(
      P,
      1,
      -1.05 * hold,
      (0.95 + 0.3 * load - 0.14 * slip) * hold,
      0.35 * sin(PI * min(1, hold)) * (hold < 1 ? 1 : 0),
      (0.12 + 0.4 * load + 0.05 * jit * sin(u * 67)) * hold,
    );
  P.rx += -0.2 * kick;
  P.z -= 0.35 * kick;
  P.ry = 0.14 * load - 0.2 * kick;
  P.nod = 0.2 * kick + 0.09 * jit * sin(u * 63);
  F.mood = u < 0.7 ? 'smug' : s < 0 ? (slip > 0.3 ? 'shock' : 'grit') : s < 0.3 ? 'bellow' : 'manic';
  F.up = -0.4;
  F.brow = s < 0 ? -0.8 : 0.4;
  F.glow = 0.4 * jit;
  cue(P, 'shoot', s > 0);
  cue(P, 'push', u > 0.13);
  cue(P, 'slip', u > 1.37);
  if (s > 0.42) comeHome(him, u);
}

// Out of the pocket behind the palm it drops, a back finger gives it a push. Later it trembles behind the trigger.
function rollBall(P, u, s, jit) {
  const drop = clamp01(u / 0.13),
    roll = ease((u - 0.1) / 0.46);
  if (s < 0)
    ball(
      P,
      0.05 * sin(u * 67) * jit,
      mix(POCKET[0], AT, roll) + 0.05 * jit,
      u < 0.13 ? 2.72 * (1 - drop * drop) : 0.22 * hop(clamp01((u - 0.13) / 0.14)),
      mix(POCKET[0], AT, roll) / BALL + 0.16 * sin(u * 61) * jit,
    );
  else {
    const k = clamp01(s / (BACK - OUTS)),
      z =
        k < 0.24 ? mix(AT, 6.9, 1 - (1 - k / 0.24) ** 2) : k < 0.42 ? 6.9 : mix(6.9, AT - 0.2, ease((k - 0.42) / 0.58));
    ball(P, 0.12 * sin(k * PI), z, 0.35 * hop(clamp01(k / 0.12)), AT / BALL - 26 * (1 - (1 - k) ** 1.6));
    if (k > 0.22 && k < 0.5) cue(P, 'spin' + floor(u * 16), true);
  }
}

// Parted already? Both arms out for it: come here!
function comeHome(him, u) {
  const { P } = him,
    { F, calm } = P;
  const miss = beat(u, 2.05, 2.25, 2.95, 3.25),
    beck = sin(u * 17);
  P.rx += 0.14 * miss;
  P.z += 0.35 * miss;
  P.y -= 0.35 * miss;
  for (const i of [0, 1]) {
    free(P, i, miss, aimed(i, SX[i] * 12, 100, 88, 92));
    bend(P, i, 0, 0.12 * miss * beck, 0.55 * miss * beck);
  }
  F.mood = u < 2.3 ? 'shock' : u < BACK ? 'dazed' : 'chuckle';
  F.brow = 1;
  F.up = u < BACK ? -0.1 : -0.8;
  // The left one catches it, the right one closes in, up it goes before his eyes, and he rocks it. Then down, under him, and a back finger tips it into the pocket.
  const c1 = beat(u, 3.1, 3.28, 4.42, 4.6),
    c0 = beat(u, 3.34, 3.5, 4.4, 4.56),
    up = ease((u - 3.52) / 0.2) * (1 - ease((u - 4.28) / 0.16)),
    rock = 1.25 * beat(u, 3.66, 3.76, 4.2, 4.34),
    hug = max(c0, c1);
  for (const [i, c] of [
    [1, c1],
    [0, c0],
  ]) {
    const x = SX[i] * (0.74 - 0.1 * up);
    free(P, i, c, blend(touch(i, x, 1.32, 3.1, -14), touch(i, x, 2.95, 3.2, -6, -1), up));
  } // knuckles down, so that he and we can see it
  cue(P, 'hug', u > BACK - 0.04);
  cue(P, 'hug1', u > 3.48);
  P.rx += 0.12 * hug - 0.16 * up;
  P.rz = 0.24 * sin(((u - 3.72) * 2 * PI) / 0.3) * rock * calm;
  P.x = 0.3 * sin(((u - 3.72) * 2 * PI) / 0.3) * rock * calm;
  P.y -= 0.2 * hug;
  P.nod -= 0.3 * sin(((u - 3.8) * 2 * PI) / 0.3) * rock * calm;
  if (u > BACK) putAway(him, u, up, rock);
}

function putAway(him, u, up, rock) {
  const { P } = him,
    { F } = P;
  const under = ease((u - 4.5) / 0.18),
    toss = clamp01((u - 4.68) / 0.13);
  ball(
    P,
    0.06 * ease((u - BACK) / 0.05) * (1 - ease((u - 3.4) / 0.1)),
    mix(AT - 0.2 + 0.05 * up, POCKET[0], under),
    1.63 * up + 2.75 * ease(toss),
    (AT - 0.2) / BALL - 26 - 9 * under + 0.5 * rock * sin(u * 9),
  );
  P.bhold = up;
  if (toss >= 1) P.ball = 0;
  const tip = beat(u, 4.38, 4.64, 4.84, 5.06);
  if (tip > 0) P.y2 = 0.9 * sin(PI * tip);
  free(
    P,
    2,
    tip,
    touch(
      2,
      -0.15,
      mix(1.95 + 0.6 * (1 - ease((u - 4.52) / 0.14)), 3.0, ease((u - 4.67) / 0.13)),
      mix(-1.9, -1.75, ease((u - 4.67) / 0.13)),
      52,
    ),
  );
  P.y -= 0.5 * beat(u, 4.5, 4.66, 4.72, 4.88);
  P.y += 0.16 * beat(u, 4.78, 4.84, 4.87, 5.0);
  cue(P, 'pocket', toss >= 1);
  if (toss >= 1) {
    F.mood = 'smug';
    F.up = 0;
  }
}
