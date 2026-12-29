// MINE!  Crouch, screw himself up into the air, hang over you with a hand that cannot wait. Then drop and clap.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { ALL, FAR } from './numbers.js';
import { bend, cue, free, high, sagging, slips } from './pose.js';
import { HANG, OPEN, blend, fist } from './shapes.js';
const { abs, cos, exp, sin } = Math;

function hover(P, t, w = 1) {
  P.y += 0.12 * sin(t * 5.2) * w;
  P.x += 0.1 * sin(t * 2.6) * w;
  P.rz -= 0.05 * cos(t * 2.6) * w;
}

const wide = (P, i, k) => bend(P, i, 0.12 * k, 0.24 * k, 0.34 * k); // the last bit of stretch before the drop, more and more
export function wind(him, u) {
  const { P } = him,
    { t, F, calm } = P;
  const load = beat(u, 0, 0.38, 0.46, 0.62),
    up = ease((u - 0.46) / 0.42),
    go = ease((u - 0.62) / 0.6),
    over = ease((u - 1.12) / 0.3),
    hang = ease((u - 1.9) / 0.14),
    more = clamp01((u - 1.96) / 0.27),
    grow = more ** 1.4,
    quake = u < 2.235 ? (0.25 + 0.75 * more) * hang * calm : 0,
    dip = beat(u, 0.6, 0.78, 0.95, 1.15),
    brake = beat(u, 1.05, 1.2, 1.3, 1.5);
  P.spin = 6 + 30 * ease(u / 0.5) + 10 * hang;
  P.y = -0.95 * load + high(him) * up + 0.45 * snap(u - 1.9, 0.12, 0.2);
  P.z = FAR * go;
  P.rx = 0.12 * load + 0.38 * dip - 0.2 * brake + 0.26 * over * (1 - brake);
  P.nod = -0.03 * sin(t * 30) * up;
  P.air = up;
  if (up > 0) hover(P, t, up * (1 - hang));
  P.shake = 2.2 * quake;
  P.y += 0.3 * grow;
  P.rx -= 0.2 * grow;
  P.nod += 0.13 * quake * sin(u * 66);
  if (slips(him)) {
    P.spin *= 0.45;
    P.nod += 0.3 * up * sin(u * 13);
    P.rz += 0.09 * up * sin(u * 13 - 0.7);
  }
  // The fingers let go of the floor one by one, trail behind, then open like a flower and wiggle.
  for (const i of ALL) {
    free(P, i, ease((u - 0.46 - 0.05 * i) / 0.2), HANG);
    const o = ease((u - 1.12 - 0.09 * [1, 0, 2, 3][i]) / 0.22),
      w = o * (1 - hang) * calm;
    if (o > 0) free(P, i, o, OPEN);
    bend(
      P,
      i,
      0.16 * w * sin(t * 17 + i * 1.5),
      0.42 * w * sin(t * 17 + i * 1.5 - 0.7),
      0.7 * w * sin(t * 17 + i * 1.5 - 1.4),
    );
    bend(P, i, 0.12 * hang, 0.3 * hang, 0.55 * hang);
    wide(P, i, grow);
    bend(
      P,
      i,
      0.03 * quake * sin(u * 66 + i * 1.3),
      0.08 * quake * sin(u * 66 + i * 1.3 - 0.6),
      0.2 * quake * sin(u * 66 + i * 1.3 - 1.2),
    );
    P['q' + i] += 0.12 * w * sin(t * 8 + i * 2);
  }
  P.ring = ease((u - 0.95) / 0.25);
  P.ringK = ease((u - 1.1) / 0.85);
  P.grip = -0.12 * over;
  F.mood = u < 0.46 ? 'grit' : u < 1.15 ? 'angry' : hang > 0.4 ? 'rage' : 'manic';
  F.up = -0.5 * over;
  F.brow = -1;
  F.glow = 0.6 * hang;
  cue(P, 'spool', u > 0.05);
  cue(P, 'off', u > 0.52);
  for (let i = 0; i < 9; i++) cue(P, 'wash' + i, u > 0.5 + i * 0.09);
}

export function strike(him, u) {
  const { P } = him,
    { F } = P;
  const fall = clamp01((u - 0.03) / 0.21),
    shut = ease((u - 0.16) / 0.1),
    s = u - 0.24,
    r = s > 0 ? exp(-s * 9) : 0;
  P.z = FAR;
  P.air = 1 - ease(s / 0.1);
  P.spin = 3;
  P.hand = 1;
  P.rest = s > 0 ? 1 : fall * fall * fall;
  P.y = (high(him) + 0.75) * (1 - fall * fall) + (s > 0 ? 0.55 * hop(clamp01((s - 0.02) / 0.15)) : 0);
  P.rx = 0.06 * (1 - fall) + 0.08 * r * sin(s * 40);
  for (const i of ALL) {
    free(P, i, 1, blend(OPEN, fist(i, s > 0 ? 1.7 * r * abs(cos(s * 20)) : 0), shut));
    bend(P, i, 0.12 * (1 - shut), 0.3 * (1 - shut), 0.55 * (1 - shut));
    wide(P, i, 1 - shut);
  }
  sagging(him, shut);
  P.grip = shut * (1 + 0.35 * r);
  P.ring = 1 - ease(s / 0.1);
  P.ringK = 1;
  P.nod = 0.3 * r * sin(s * 30);
  F.mood = s < 0 ? 'bellow' : 'grit';
  F.brow = -1;
  F.glow = 1 - shut;
  cue(P, 'clap', s > 0);
  cue(P, 'land2', s > 0.17);
}
