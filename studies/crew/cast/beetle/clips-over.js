// His own swing takes him over. On his round back; the wing cases try to help; the last pop does.
import { PI, abs, beat, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { teeter } from './clips-sumo.js';
import { cases, fall, horns, paddle, ring } from './pose.js';
import { ON_ROOF, POP } from './times.js';
const { exp } = Math;

// He rocks on the flat of his roof: the long edge he stands on keeps its place on the floor. The cap under him is squashed flat, and pops up again when he has shaken himself.
const rolled = (a) => -2.3 * sin(a) - (a < 0 ? -1 : 1) * 1.5 * (1 - cos(a));
const JUMP = 3.14,
  FEET = 3.56; // and on his feet again
export function over({ P }, t) {
  P.k = -0.42;
  horns(P, -0.05);
  const was = 1 - tween(t, 0, 0.42);
  P.z -= 1.15 * was;
  P.rx -= 0.1 * was;
  P.hrx -= 0.12 * was;
  P.hood += 0.1;
  if (t < 0.42) falls(P, t);
  else if (t < JUMP) liesOnHisBack(P, t);
  else if (t < FEET) springsUp(P, t);
  else standsAgain(P, t);
}

function falls(P, t) {
  const { t: now, F, calm } = P;
  teeter(P, 1, now);
  P.rz += (0.1 * sin(t * 15) * (1 - t) + 0.16 * fall(t, 0.2, 0.42)) * calm;
  P.k = mix(-0.42, 0.5, tween(t, 0, 0.4));
  F.mood = 'shock';
  F.look = -0.8 + 1.0 * tween(t, 0.05, 0.2);
  F.brow = 1;
  P.qL = 0.4 * tween(t, 0, 0.3);
  P.qR = 0.1;
}

function liesOnHisBack(P, t) {
  const { t: now, F, calm } = P,
    roll = clamp01((t - 0.42) / 0.26);
  const l = max(0, t - ON_ROOF),
    r = exp(-l * 1.15),
    w1 = l * 5.6,
    grow = tween(t, 2.3, 3.0),
    c = (0.3 * tween(t, 1.34, 1.45) + 0.7 * tween(t, 1.42, 1.74)) * (1 - fall(t, 1.98, 2.09)),
    at0 = 1 - tween(t, 0.42, 0.6),
    g = sin((t - 2.3) * 8.2) * grow * (t > 2.3 ? 1 : 0);
  P.knot = 1 - 0.94 * fall(t, 0.6, 0.7);
  if (at0 > 0) teeter(P, 1, now);
  P.over = 1 - at0;
  P.rz =
    mix(1.18, PI, roll ** 1.4) +
    (t > ON_ROOF ? (0.24 * r * sin(w1) * (1 - grow) * (1 - 0.75 * c) + 0.46 * g) * calm : 0);
  P.rx = t > ON_ROOF ? 0.09 * r * sin(w1 * 0.73 + 0.6) * (1 - grow) * calm - 0.145 + 0.06 * (1 - grow) : 0;
  P.ry = 0.35 * l * 0.35 * (1 - grow) * calm;
  P.x = mix(-0.9, 0, ease(roll)) + (t > ON_ROOF ? rolled(P.rz - PI) : 0);
  P.y = 1.25 * at0;
  P.up = 1.3 * hop(roll) * 0.6 + (t > ON_ROOF ? 0.35 * max(0, sin(min(PI, l * 13))) : 0);
  P.k = mix(0.5, 2.3, tween(t, 0.42, 0.66)) + 0.12 * sin(now * 7) * (l > 0 ? r : 0);
  horns(P, 0.3 + 0.12 * sin(now * 5.2));
  P.qL = mix(P.qL, 0.4, at0);
  P.qR = mix(P.qR, 0.1, at0);
  paddle(P, tween(t, 0.42, 0.6), now, mix(17, 24, grow), 1 - 0.5 * beat(t, 1.42, 1.5, 2.0, 2.2));
  P.hood = 0.12;
  // One great push: the cases open below him and lift him like a jack, slowly; at the top he hangs trembling while the fans blow at the floor. Nothing. He lets go and drops.
  const top = beat(t, 1.66, 1.74, 1.97, 2.01);
  cases(P, 0.55 * c + 0.008 * sin(now * 58) * top * calm);
  P.rx += 0.16 * c;
  P.rz += 0.012 * sin(now * 37) * top * calm;
  P.up += 0.3 * hop(clamp01((t - 2.09) / 0.17));
  P.fan = 46 * beat(t, 1.44, 1.7, 1.98, 2.4);
  P.shake = 0.6 * top;
  F.mood =
    t < ON_ROOF + 0.35
      ? 'stun'
      : t < 1.42
        ? 'dazed'
        : t < 1.72
          ? 'grit'
          : t < 1.98
            ? 'manic'
            : t < 2.36
              ? 'dazed'
              : 'grit';
  F.look = -sin(w1) * 0.7;
  F.brow = t > 2.02 && t < 2.4 ? 1 : 0;
  P.dizzy = t > ON_ROOF && t < 1.4 ? 1 : 0;
}
// The click of a real beetle: both cases slam open against the floor and throw him up and round.
function springsUp(P, t) {
  const { t: now, F, calm } = P,
    jump = clamp01((t - JUMP) / 0.42);
  P.over = 1 - jump;
  P.rz = PI + 0.262 + (PI - 0.262) * ease(jump * 1.05);
  P.up = 2.1 * hop(jump) * calm + 0.2 * hop(jump);
  P.x = rolled(0.262) * (1 - jump);
  P.rx = -0.145 * (1 - jump);
  P.knot = 0.06;
  cases(P, tween(t, 3.12, 3.17) * (1 - tween(t, 3.24, 3.5)));
  P.k = mix(2.3, 0.3, jump);
  horns(P, 0.2);
  paddle(P, 1 - tween(t, 3.36, 3.54), now, 10, 0.6);
  F.mood = 'shock';
  P.y = 0;
  P.fan = 20 * (1 - jump);
}

function standsAgain(P, t) {
  const { F, calm } = P,
    l = t - FEET;
  const r = exp(-l * 7) * tween(l, 0, 0.06);
  P.y -= 0.7 * r * cos(l * 17);
  P.k += 0.72 * (1 - tween(l, 0, 0.26));
  horns(P, 0.02 + 0.18 * (1 - tween(l, 0, 0.12)) + 0.3 * r * cos(l * 15));
  cases(P, 0.2 * r * abs(sin(l * 18)));
  P.hood += 0.5 * r;
  P.k += 0.5 * r * cos(l * 13);
  const s = beat(t, 3.68, 3.74, 3.92, 4.0);
  P.rz += 0.12 * sin(l * 34) * s * calm;
  P.hry += 0.12 * sin(l * 34 + 1) * s;
  F.mood = l < 0.16 ? 'shock' : t < 3.95 ? 'grit' : 'smug';
  const pr = tween(t, 3.9, 4.05);
  P.rx -= 0.08 * pr * (1 - tween(t, 4.1, 4.2));
  P.knot = 0.06 + 0.94 * tween(t, POP, POP + 0.06) + 0.6 * ring(t, POP + 0.03, 40, 12);
  if (t > POP && t < POP + 0.12) {
    F.mood = 'blink';
    P.hood += 0.12;
  }
  P.hrx += 0.1 * beat(t, POP, POP + 0.03, POP + 0.05, POP + 0.18);
}
