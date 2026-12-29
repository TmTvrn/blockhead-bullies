// Tick, tock: the other attack, six exact ticks and the whole half hour back.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { V, part, toss, moves } from './clockwork.js';
import { NUT, REST, RING } from './model.js';
import { DRAW, FAR, LOW, OVER, flatNut, spot } from './numbers.js';
import { nut, nutHome } from './nut.js';
import { arms, face, go } from './pose.js';
import { FOLD, TICK, WINDTICK } from './times.js';
const { PI, floor, min, sin } = Math;

const RAISE_HAND_MOVES = moves([
  [0.1, { AL: null, AR: null }],
  [WINDTICK.out, { AL: 0, AR: 0 }, 'back'],
  [0.4, { s: null, y: 0.06 }],
  [WINDTICK.down, { s: LOW, y: -0.08 }, 'slam'],
  [0.7, { y: 0 }],
  [1.2, { rx: 0 }],
]);
const RAISE_HAND_FACE = [
  [0, 'grit', 0, 0],
  [0.6, 'smug', 0.3, 0],
  [0.9, 'smug', -0.7, 0.2],
];

export function raiseHand({ P, F, lost }, s) {
  P.Y = P.ry = P.key = 0;
  P.fx = P.fz = 0;
  nut(F);
  go(P, s, RAISE_HAND_MOVES);
  P.ry = 0.25 * ease((s - 0.6) / 0.3);
  P.lid = 0.06 * beat(s, 0.95, 1, 1.02, 1.12);
  face(F, RAISE_HAND_FACE, s);
  if (lost.L !== lost.R && s > 0.27 && s < 0.6) {
    const g = lost.L ? 1 : -1;
    F.mood = s < 0.45 ? 'shock' : 'grit';
    F.look = g;
    F.up = -0.6;
    P.ry += 0.2 * g * beat(s, 0.27, 0.35, 0.45, 0.6);
  }
  // The hand draws back a hair before the first tick, and the key trembles.
  const back = ease((s - 0.98) / 0.16);
  P.Y = DRAW * back;
  P.key = (0.12 + 0.05 * sin(P.t * 70)) * back;
  P.shake = 0.6 * back;
}

const SIXTH = PI / 6;
export function tickTock({ P, F, lost, hull }, s) {
  arms(P, 0);
  P.s = LOW;
  P.fx = P.fz = 0;
  const n = min(5.999, s / TICK),
    i = floor(n),
    e = ease((n - i) / 0.2),
    f = n - i;
  P.Y = -SIXTH * (i + e) + (i ? 0 : DRAW * (1 - e));
  P.key = -(PI / 4) * (i + e);
  P.ry = 0.25;
  P.rz = (i % 2 ? 1 : -1) * 0.07 * mix(i ? -1 : 0, 1, e);
  P.lid = 0.05 * beat(f, 0, 0.12, 0.16, 0.45);
  P.y = 0.05 * beat(f, 0, 0.1, 0.12, 0.4);
  F.look = i % 2 ? 0.7 : -0.7;
  F.mood = 'smug';
  const w = s - 6 * TICK;
  if (w > 0) {
    const hold = part(w, 0, 0.3),
      b = part(w, 0.34, 0.64);
    P.rz *= 1 - ease(w / 0.1);
    P.Y = -PI - 0.14 * ease(hold) + (PI + 0.14 + OVER) * b ** 1.4;
    P.key *= 1 - b ** 1.4;
    P.ry = 0.25 + 0.2 * ease(hold) - 0.6 * ease(b);
    P.shake = 1.1 * hold * (1 - b);
    P.y = -0.12 * ease(hold) * (1 - b);
    P.RL = P.RR = 6 * b;
    F.look = 0;
    F.mood = w < 0.32 ? 'manic' : w < 0.7 ? 'bellow' : 'grit';
    F.glow = 0.5 * ease(hold) * (1 - b);
  }
  // The nut goes with the first tick that meets it.
  if (lost.L && w < 0.3 && i > 1) {
    const see = beat(s, 0.86, 0.95, 1.6, 1.72);
    F.look = mix(F.look, 0.45, see);
    F.up = -see;
    if (see > 0.5) F.mood = 'grit';
    P.rx += 0.08 * see;
    P.ry += 0.12 * see;
  } // without the left log the nut only lies there: the right one never comes by
  const hitT = 2 * TICK + 0.05,
    h = lost.L ? -1 : s - hitT;
  if (h < 0) nut(F);
  else {
    const o = toss(h, spot, FAR, 16, 1.1, hull('nut'), flatNut, 16);
    nut(F, o.at, o.q);
  }
}

const EXACT_MOVES = moves([
  [0, { Y: OVER }],
  [0.3, { Y: OVER }],
  [0.37, { Y: -0.17 }, 'out'],
  [0.68, { Y: -0.17 }],
  [0.74, { Y: 0.05 }, 'out'],
  [1.02, { Y: 0.05 }],
  [1.07, { Y: 0 }],
]);
const EXACT_MOVES_2 = moves([
  [1.34, { AL: 0, AR: 0, s: LOW }],
  [FOLD, { AL: REST, AR: REST }, 'back'],
  [1.7, { s: RING }, 'back'],
]);
const EXACT_MOVES_3 = moves([
  [0, { ry: -0.15, rz: 0, rx: 0 }],
  [0.18, { ry: 0.3, rz: -0.13, rx: 0.02 }],
  [0.38, { ry: 0.3, rz: -0.13 }],
  [0.54, { ry: -0.2, rz: 0.12, rx: 0.1 }],
  [0.7, { ry: -0.2, rz: 0.12 }],
  [0.84, { ry: 0.12, rz: -0.06, rx: 0.14 }],
  [1.06, { ry: 0.12, rz: -0.06, rx: 0.14 }],
  [1.2, { ry: 0, rz: 0, rx: -0.06 }],
  [1.6, { rx: -0.05 }],
  [1.9, { rx: 0.035 }],
]);
const EXACT_FACE = [
  [0, 'grit', 0.4, -0.2],
  [0.1, 'shock', 1, -0.4, 0.6],
  [0.34, 'grit', 0.6, -0.4],
  [0.44, 'shock', -1, -0.4, 0.6],
  [0.68, 'grit', 0, -0.5],
  [0.82, 'wink', 0.6, -0.5],
  [1.08, 'smug', 0.3, 0.2],
  [1.75, 'smug', -0.6, 0.4],
  [2.48, 'shock', 0, 0.5, 0.5],
  [2.6, 'idle', 0, 0],
];

export function exact(him, s) {
  const { P, lost, F } = him;
  P.fx = P.fz = 0;
  arms(P, 0);
  P.s = LOW;
  go(P, s, EXACT_MOVES);
  go(P, s, EXACT_MOVES_2);
  go(P, s, EXACT_MOVES_3);
  P.y = 0.11 * beat(s, 1.1, 1.18, 1.2, 1.34);
  P.lid = 0.05 * (beat(s, 0.3, 0.36, 0.38, 0.5) + beat(s, 0.68, 0.73, 0.75, 0.86));
  P.key = (PI / 4) * (ease((s - 0.3) / 0.07) + ease((s - 0.68) / 0.06) + ease((s - 1.02) / 0.05));
  {
    const lie = lost.L ? spot.clone() : V(FAR.x, NUT[1], FAR.z);
    s < 1.75 ? nut(F, lie) : nutHome(him, lie, (s - 1.75) / 0.75);
  }
  P.lid += 0.18 * beat(s, 2.44, 2.5, 2.52, 2.64);
  P.ry -= 0.16 * beat(s, 1.75, 1.95, 2.3, 2.45);
  face(F, EXACT_FACE, s);
}
