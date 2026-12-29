// Without his drum. It looks at the door, and goes.
import { abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { ARM, SIDE } from './model.js';
import { ARM_R } from './numbers.js';
import { cue, fling, lose, roll } from './pose.js';
const { exp, floor } = Math;

const FALL = 4.12; // his right arm falls off
export function disarmed(P, u) {
  const { F } = P,
    hit = snap(u, 0.05, 0) * (1 - ease((u - 0.14) / 0.4)),
    g = clamp01((u - 0.42) / 1.35),
    way01 = 1 - (1 - g) ** 2.2,
    rock = u > 1.77 ? 0.12 * sin((u - 1.77) * 7) * exp(-(u - 1.77) * 2.5) : 0;
  lose(P, way01, 3.66 * way01 + rock, u - 0.02);
  cue(P, 'pins');
  P.wet = -0.72;
  // He notices by the draught. After it! Two arms, nothing in them. A drum on wheels is faster than a roller without a drum.
  const run = beat(u, 0.98, 1.5, 1.85, 2.5),
    stop = beat(u, 1.45, 1.55, 1.62, 1.9);
  roll(P, 1.7 * run - 0.25 * hit);
  P.rx = -0.12 * hit - 0.05 * beat(u, 0.98, 1.06, 1.3, 1.5) + 0.09 * stop;
  P.cap = 0.35 * hit;
  P.pop = 0.6 * beat(u, 0, 0.06, 0.1, 0.35) + 0.6 * beat(u, 0.82, 0.9, 0.94, 1.1);
  cue(P, 'toot4', u > 0.85);
  cue(P, 'go1', u > 1.0);
  cue(P, 'stop', u > 1.52);
  const grab = beat(u, 1.0, 1.2, 1.3, 1.4) + beat(u, 1.4, 1.55, 1.7, 1.85),
    drop = snap(u - 0.36, 0.1, 0.2);
  for (const [n, s] of SIDE) {
    P['a' + n] = -0.58 + 0.12 * drop + 0.4 * grab + 0.1 * s * sin(u * 25) * grab;
    P['l' + n] = ARM + 0.8 * grab;
    P['i' + n] = 0;
  }
  F.mood = u < 0.4 ? 'stun' : u < 0.8 ? 'idle' : u < 1.95 ? 'shock' : u < 2.35 ? 'dazed' : 'angry';
  F.look = u > 0.5 ? -0.6 * ease(g * 3) : 0;
  F.up = -0.6;
  F.brow = u < 2.35 ? 0.9 : -1;
  if (u > 2.3) snips(P, u);
}
// Then with the fork. Look, how terrible: snip, snap. He rears up. He strikes!
function snips(P, u) {
  const { F, calm } = P,
    on = ease((u - 2.4) / 0.3) * (1 - ease((u - 3.9) / 0.12)),
    sn = u > 2.75 && u < 3.5 ? sin((u - 2.75) * 17) : 0,
    rear = ease((u - 3.3) / 0.35) * (1 - ease((u - 3.9) / 0.12)),
    strike = u - 4.0;
  P.shake = 0.7 * rear * calm;
  P.smoke = 0.7 * on;
  P.rx = -0.06 * on - 0.3 * rear;
  roll(P, P.z - 0.3 * rear);
  F.look = 0;
  for (const [n, s] of SIDE) {
    P['a' + n] = mix(-0.46, 1.12 + 0.24 * s * sn + 0.25 * rear, on);
    P['l' + n] = mix(ARM, 2.95 + 0.4 * s * sn, on);
    P['i' + n] = s * on * (0.42 - 0.26 * abs(sn));
    if (strike > 0) {
      const h = snap(strike, 0.05, 0.1);
      P['a' + n] = mix(1.3, -0.62, min(1, h)) + 0.12 * exp(-strike * 9) * sin(strike * 45);
      P['l' + n] = mix(3.2, ARM + 0.3, h);
    }
  }
  cue(P, 'snip' + floor((u - 2.75) / 0.185), u > 2.75 && u < 3.5);
  cue(P, 'clank', strike > 0.04);
  F.mood = u < 2.6 ? 'angry' : u < 3.95 ? 'rage' : 'bellow';
  F.up = 0;
  if (u > FALL) looksAtIt(P, u, u - FALL);
}
// One arm has had enough. He looks at it. He looks at the other one.
function looksAtIt(P, u, bad) {
  const { F } = P;
  fling(P, 'armR', bad, ...ARM_R, 7, [0, 0, 1], 0);
  P.offR = min(1, bad * 6);
  const sh = beat(u, 4.72, 4.8, 4.98, 5.06) + beat(u, 5.3, 5.38, 5.48, 5.58),
    fl = beat(u, 5.0, 5.08, 5.3, 5.38),
    a = max(sh, fl),
    b = beat(u, 5.52, 5.64, 5.86, 5.98),
    sad = ease((u - 5.98) / 0.45),
    sway = exp(-bad * 1.5) * sin(bad * 13);
  P.offA = 0.42 * exp(-bad * 2.2) * cos(bad * 10) - 0.18 * ease(bad / 0.8);
  P.by = -0.26 * sh - 0.4 * fl + 0.2 * b;
  P.rz = 0.05 * sh + 0.13 * fl - 0.07 * b;
  P.y = 0.05 * sh - 0.03 * fl - 0.16 * sad;
  P.rx = -0.05 * beat(u, 4.4, 4.46, 4.66, 4.76) - 0.02 * sh + 0.09 * fl + 0.05 * b + 0.05 * sad;
  F.mood = u < 4.32 ? 'bellow' : u < 4.46 ? 'stun' : u < 5.9 ? 'shock' : 'sleepy';
  F.look = -a + b;
  F.up = fl > 0.5 || b > 0.3 ? -1 : sh > 0.3 ? 0.1 : -0.2;
  F.brow = 1;
  P.aL = -0.52 + 0.5 * b * (1 - sad) - 0.06 * sad;
  P.lL = ARM + 0.3 * (1 - sad);
  P.lean = 0.3 * sway + 0.34 * sad;
  F.sad = sad;
  P.smoke = 0.4 * beat(u, 6.1, 6.2, 6.4, 6.6);
  P.cap = 0.14 * sad;
  for (let i = 1; i < 3; i++) cue(P, 'clang' + i, bad > 0.26 + i * 0.16);
  cue(P, 'sigh', u > 6.12);
}
