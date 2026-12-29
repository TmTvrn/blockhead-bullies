// What others do to him: fright, panic, a blow, dizzy, picked up and thrown.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { TAU, moves } from './clockwork.js';
import { REST, RING } from './model.js';
import { arms, face, go } from './pose.js';
const { abs, cos, max, min, sin } = Math;

const GASP_MOVES = moves([
  [0.12, { s: null, AL: null, AR: null }],
  [0.26, { s: 0.82, AL: 0.45, AR: 0.45 }, 'in'],
  [0.34, { s: 0.98 }, 'out'],
  [0.42, { s: 0.82 }, 'in'],
  [0.72, { s: 0.82 }],
  [0.9, { s: 1.82, AL: REST, AR: REST }, 'back'],
  [1, { s: RING }],
]);
const GASP_FACE = [
  [0, 'shock', 0, 0.4],
  [0.45, 'shock', 0, -1],
  [0.72, 'grit', 0.7, 0],
  [0.9, 'sniff', 0, 0],
];

// ---- the fright: his ring slides down round his boots like a pair of trousers. He pulls it up again.
export function gasp({ P, F }, p) {
  P.Y = 0;
  P.ry = 0;
  const up = beat(p, 0, 0.1, 0.55, 0.8);
  P.y = 0.27 * up;
  P.rx = -0.1 * up;
  go(P, p, GASP_MOVES);
  P.lid = 0.3 * beat(p, 0, 0.1, 0.2, 0.4);
  P.lt = 0.12 * beat(p, 0, 0.1, 0.2, 0.4);
  face(F, GASP_FACE, p);
  F.brow = p < 0.7 ? 1 : 0;
}

export function panic({ P, F }, p) {
  const { t } = P,
    on = ease(p / 0.1) * (1 - ease((p - 0.86) / 0.14)),
    a = p * TAU * 2,
    q = t * 22;
  P.Y = -TAU * 2 * ease(p);
  P.ry = 0.55 * sin(a * 1.5) * on;
  P.fy = 0.4 * sin(a * 1.5 - 0.5) * ease((on - 0.3) / 0.7);
  P.AL = REST - (0.55 + 0.4 * sin(q * 0.5)) * on;
  P.AR = REST - (0.55 - 0.4 * sin(q * 0.5)) * on;
  P.s = RING + (0.5 + 0.35 * sin(q * 0.5)) * on;
  P.y0 = 0.06 * min(1, 4 * on) + 0.32 * max(0, sin(q)) * on;
  P.y1 = 0.06 * min(1, 4 * on) + 0.32 * max(0, -sin(q)) * on;
  P.y = 0.1 * abs(sin(q)) * on;
  P.rz = 0.09 * sin(q) * on;
  P.rx = 0.07 * cos(a) * on;
  P.tx = 0.08 * sin(q * 0.5) * on;
  P.lid = 0.12 * abs(sin(q)) * on;
  P.key = -t * 9;
  F.mood = 'shock';
  F.look = sin(t * 9);
  F.up = 0;
  F.brow = 1;
}

export function ouch({ P, F }, p) {
  const h = beat(p, -0.02, 0.07, 0.16, 1);
  P.Y = 0;
  P.fx = P.fz = 0;
  P.rx = -0.33 * h;
  P.z = -0.34 * h;
  P.ry = 0.12 * h;
  P.p0 = -0.16 * h;
  P.p1 = -0.22 * h;
  P.s = RING + 0.3 * beat(p, 0.02, 0.18, 0.2, 0.6);
  P.AL = REST - 0.75 * beat(p, 0, 0.18, 0.25, 0.9);
  P.AR = REST - 0.6 * beat(p, 0.03, 0.22, 0.3, 0.95);
  P.lid = 0.25 * beat(p, 0.02, 0.14, 0.18, 0.5);
  P.lt = -0.14 * beat(p, 0.02, 0.14, 0.18, 0.5);
  F.mood = p < 0.7 ? 'stun' : 'grit';
  F.flinch = -h;
  F.look = F.up = 0;
}

// ---- dizzy: he keeps the ring up with his hips, round and round, like a hoop
export function dizzy({ P, F }, p) {
  const { t } = P,
    on = ease(p / 0.12) * (1 - ease((p - 0.86) / 0.13)),
    a = t * 5.6;
  P.Y = -(t * 5.6) * 0.0 - TAU * ease(p);
  P.ry = 0;
  P.fx = P.fz = 0;
  P.x = 0.2 * cos(a) * on;
  P.z = 0.16 * sin(a) * on;
  P.rz = 0.12 * cos(a) * on;
  P.rx = -0.1 * sin(a) * on;
  P.lv = 0;
  P.tx = 0.13 * cos(a - 0.5) * on;
  P.tz = 0.13 * sin(a - 0.5) * on;
  P.ox = -0.12 * cos(a) * on;
  P.oz = -0.1 * sin(a) * on;
  P.s = 1.8 + 0.12 * sin(a * 0.5);
  P.s = mix(RING, P.s, on);
  P.AL = P.AR = REST - 0.55 * on;
  P.lt = 0.1 * sin(a) * on;
  P.lid = 0.05 * on;
  P.dizzy = on;
  F.mood = p < 0.15 ? 'stun' : 'dazed';
  F.look = cos(a) * on;
  F.up = sin(a) * on;
}

// In somebody's hands, and through the air.
export function held({ P, F }) {
  const { t } = P;
  P.Y = 0;
  P.y = 1.1;
  P.hang = 1;
  P.rz = 0.2 * sin(t * 5);
  P.s = 2.3 + 0.2 * sin(t * 11);
  P.p0 = 0.6 * sin(t * 15);
  P.p1 = -P.p0;
  P.AL = 0.6 + 0.5 * sin(t * 13);
  P.AR = 0.6 - 0.5 * sin(t * 13);
  F.mood = 'shock';
}
export function thrown({ P, F }) {
  const { t } = P;
  P.Y = -t * 9;
  P.y = 1.6;
  P.hang = 1;
  P.rx = t * 7;
  P.lv = 1;
  P.s = 2.6;
  arms(P, 0.3);
  F.mood = 'shock';
}
