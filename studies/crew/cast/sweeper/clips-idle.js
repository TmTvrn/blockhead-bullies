// What he does when nobody fights: ticks on, walks, looks for specks, laughs, sleeps.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { Q, TAU, V, part, toss, moves } from './clockwork.js';
import { NUT, REST, RING } from './model.js';
import { WALK, flatNut, spot } from './numbers.js';
import { nut, nutHome, nutIn } from './nut.js';
import { FLICK, PUSH } from './times.js';
import { arms, face, go, lidPop } from './pose.js';
const { PI, abs, cos, floor, max, min, sin } = Math;

const STEP = 0.46;
const STANDS = 0.56;
// One boot after the other for `way` units of floor, `long` units to a round of both.
function shuffle(P, way, long, k = 1, lift = 0.2) {
  const a = (long * STANDS) / 2,
    u = way / long;
  for (let i = 0; i < 2; i++) {
    const w = (((u + i / 2) % 1) + 1) % 1;
    if (w < STANDS) P['z' + i] = a * k * (1 - (2 * w) / STANDS);
    else {
      const v = (w - STANDS) / (1 - STANDS);
      P['z' + i] = -a * k * cos(PI * v);
      P['y' + i] = lift * k * sin(PI * v);
      P['p' + i] = 0.25 * k * sin(TAU * v);
    }
  }
  return u * TAU;
}

// He stands with his heels together and ticks on, a sixtieth of a turn each second, staring at one speck on the floor. After five of them he whirs back.
export function ticking({ P, F }) {
  const { t, calm } = P,
    n = floor(t),
    f = t - n,
    i = ((n % 5) + 5) % 5,
    e = ease(f / 0.07),
    whir = i === 0 ? 5 * ease(f / 0.35) : 0;
  P.Y = i === 0 ? -0.105 * (5 - whir) : -0.105 * (i - 1 + e);
  P.key = -(n - 1 + e) * (PI / 4) - 0;
  P.ry = -0.05 * beat(f, 0, 0.06, 0.1, 0.4) * calm;
  P.lid = 0.04 * beat(f, 0, 0.05, 0.06, 0.16) * calm;
  P.rx = 0.035;
  P.y = 0.012 * sin(t * 2.1) * calm;
  F.look = 0.35;
  F.up = -0.7;
  F.mood = 'idle';
}

export function sleep({ P, F }) {
  const b = sin(P.t * 1.7);
  P.s = 0.95 + 0.04 * b;
  P.y = -0.12 + 0.03 * b;
  P.rx = 0.09;
  P.Y = 0;
  arms(P, 1.2);
  F.mood = 'sleepy';
}
export function nod({ P, F }, p) {
  P.rx = 0.12 * abs(sin(p * PI * 4));
  F.mood = 'smug';
}
export function walk(him, m) {
  const { P, F } = him;
  if (m < 0.01) return;
  const { t } = P,
    v = him.speed ?? m * WALK,
    k = min(1, m * 1.5),
    long = v * STEP,
    a = shuffle(P, (t / STEP) * long, long, min(1, k), 0.2 * k),
    c = cos(a - 0.9);
  // He holds the ring up like a skirt and waddles; it swings against him. Is there a speck on the left? On the right?
  const g = t * 0.62,
    side = sin(TAU * g) > 0 ? 1 : -1,
    peer = ease(abs(sin(TAU * g)) * 2.2) * k;
  P.fx = P.fz = 0;
  P.Y *= 1 - k;
  P.Y += 0.1 * k * sin(a);
  P.AL = P.AR = mix(REST, 1.42, k);
  P.rx = (0.06 + 0.07 * peer) * k;
  P.rz = 0.125 * k * c;
  P.x = -0.17 * k * c;
  P.y = 0.09 * k * abs(sin(a - 0.9)) - 0.04 * k;
  P.s = mix(RING, 1.8, k) + 0.06 * k * abs(cos(a));
  P.tz = -0.09 * k * cos(a - 1.7);
  P.lv = mix(0.4, 0, k);
  P.ry = 0.05 * k * sin(a) + 0.26 * side * peer;
  P.key = -t * 3;
  P.RL = 0.3 * sin(a) * k;
  P.RR = -0.3 * sin(a) * k;
  P.lid = 0.03 * k * abs(sin(a));
  F.look = mix(F.look, 0.9 * side * peer, k);
  F.up = -0.3 - 0.6 * peer;
  if (peer > 0.6) F.mood = 'grit';
}

const NOTICE_MOVES = moves([
  [0.6, { rx: 0.035 }],
  [0.7, { rx: -0.13, y: 0.13, s: 1.95 }, 'out'],
  [0.9, { rx: -0.05, y: 0, s: RING }],
  [1.12, { rx: 0.2, z: 0.12, ry: 0.2 }],
  [1.45, { rx: 0.22 }],
  [1.7, { rx: 0.06, z: 0, ry: 0 }],
]);
const NOTICE_FACE = [
  [0, 'idle', -0.4, 0.2],
  [0.1, 'wink', -0.4, 0.4],
  [0.28, 'idle', -0.3, 0],
  [0.64, 'shock', 0.35, -1],
  [1.0, 'grit', 0.4, -1, 0.7],
  [1.2, 'sniff', 0.4, -1],
  [1.45, 'angry', 0.2, -0.3],
];

// ---- Something falls out from under his lid, and he goes on ticking. Tink. A speck! He stares at it. He leans over. It is really there.
export function notice(him, s) {
  const { P, F } = him;
  P.Y *= 1 - ease(s / 0.3);
  P.ry = 0;
  nutIn(him, s);
  lidPop(P, s);
  go(P, s, NOTICE_MOVES);
  P.fx = P.fz = 0;
  P.lid += 0.14 * beat(s, 0.62, 0.72, 0.76, 0.95);
  face(F, NOTICE_FACE, s);
  F.brow = s < 0.62 ? 0 : s < 1.0 ? 0.8 : -0.5;
}

// ---- laugh: the ring clatters up and down on its rails, the logs flap like the elbows of somebody who holds his belly
// Two short ones, a big one with a hang that lifts his lid, and two that die away. [when, how long, how high]
const HA = [
  [0.1, 0.24, 0.6],
  [0.34, 0.24, 0.72],
  [0.62, 0.56, 1.5],
  [1.22, 0.3, 0.66],
  [1.54, 0.24, 0.32],
];
const bounceAt = (s) => {
  for (let i = 0; i < 5; i++) {
    const [a, d, k] = HA[i],
      u = (s - a) / d;
    if (u > 0 && u < 1)
      return [k * (1 - abs(2 * u - 1) ** (k > 1 ? 2.6 : 2)), (i % 2 ? -1 : 1) * sin(PI * u) * min(1, k)];
  }
  return [0, 0];
};
export function laugh({ P, F }, p) {
  const s = 2 * p,
    [h, a] = bounceAt(s),
    [hr] = bounceAt(s - 0.03),
    [hl, al] = bounceAt(s - 0.08),
    on = ease(p / 0.06) * (1 - ease((p - 0.9) / 0.1)),
    gather = beat(s, 0.5, 0.6, 0.62, 0.7);
  P.Y = 0.1 * al * on;
  P.ry = 0;
  P.s = RING - 0.35 * on + 0.5 * hr * on;
  P.AL = P.AR = REST - 0.3 * on + 0.45 * hl * on;
  P.y = (0.15 * h - 0.07 - 0.1 * gather) * on;
  P.rx = (-0.09 - 0.075 * h + 0.12 * gather) * on;
  P.rz = 0.06 * a * on;
  P.lid = 0.17 * h * h * on;
  P.lt = 0.07 * h * on;
  P.tz = 0.09 * al * on;
  P.p0 = -0.25 * max(0, a) * on;
  P.p1 = -0.25 * max(0, -a) * on;
  P.RL = 0.8 * hl;
  P.RR = -0.8 * hl;
  F.mood = s < 1.78 ? 'haha' : 'chuckle';
  F.up = 0.4;
  F.look = 0;
}

// ---- Idle, two things. The speck must lie right: one hair, no, one hair more. So. And folding up he sweeps it across the room.
// Then the logs: this one hangs a finger lower. Now that one does. Now both.
const nutAt = (him, s) => {
  const { F } = him,
    lie = V(6.6, NUT[1], 3.2);
  s < 7.95 ? nut(F, lie) : nutHome(him, lie, (s - 7.95) / 0.85);
};

export function fidget(him, s) {
  const { lost, P } = him;
  // Without the left log there is nothing to push the nut with: he only ticks on.
  const none = lost.L && lost.R;
  if (none || (lost.L && s < 5)) return;
  const one = lost.L !== lost.R,
    g = lost.L ? -1 : 1;
  P.ry = 0;
  if (s < 5) speck(him, s);
  else heavyLogs(him, s, one, g);
}

const REACH = [-0.53, -1.5], // where the ring and the left log go for it
  WAY = V(-0.4, 0, 0.92), // which way he pushes it
  AWAY = V(6.6, 0, 3.2);
const SPECK_MOVES = moves([
  [0.4, { AL: null }],
  [0.95, { AL: REACH[1] - 0.1 }],
  [3.5, { AL: REACH[1] - 0.1 }],
  [3.95, { AL: REACH[1] - 0.24 }],
  [4.12, { AL: 0.1 }, 'in'],
  [4.4, { AL: REST }, 'back'],
]);
const SPECK_FACE = [
  [0, 'idle', -0.4, 0.2],
  [0.66, 'shock', 0.4, -1],
  [0.95, 'grit', 0.4, -1, 0.7],
  [1.7, 'sniff', 0.4, -1],
  [2.45, 'grit', 0.4, -1, 0.7],
  [2.9, 'idle', 0.4, -1],
  [3.35, 'smug', 0.35, -0.7],
  [3.75, 'smug', 0.1, 0.3],
  [4.12, 'shock', 0.9, 0],
  [4.55, 'sniff', -0.8, 0.3],
];
function speck(him, s) {
  const { P, F, hull } = him;
  lidPop(P, s);
  const q = beat(s, 0.3, 0.85, 3.95, 4.15),
    tap = (a) => beat(s, a, a + 0.1, a + 0.12, a + 0.3),
    d1 = 0.16 * ease((s - PUSH.one) / 0.1),
    d2 = 0.1 * ease((s - PUSH.other) / 0.08),
    k = ease(s / 0.4);
  P.Y = mix(P.Y * (1 - k), REACH[0], q);
  P.s = mix(RING, 0.83, q);
  P.AR = mix(REST, 0.6, q);
  go(P, s, SPECK_MOVES);
  P.AL += 0.17 * (tap(PUSH.one) + tap(PUSH.other));
  P.rx = 0.1 * q;
  P.ry = 0.2 * q;
  const cock = beat(s, 1.7, 1.9, 2.3, 2.45) - beat(s, 2.85, 3.05, 3.3, 3.45);
  P.rz = 0.11 * cock;
  P.lv = 0.2;
  P.shake = 0.3 * (beat(s, 1.1, 1.2, 1.35, 1.4) + beat(s, 2.35, 2.45, 2.55, 2.6));
  {
    const proud = beat(s, 3.38, 3.95, 4.02, 4.16);
    P.y = 0.24 * proud;
    P.rx -= 0.14 * proud;
    P.lid += 0.1 * beat(s, 3.6, 3.95, 4.0, 4.1);
    P.s += 0.12 * proud;
  }
  const gone = s - FLICK,
    base = spot.clone().addScaledVector(WAY, d1 + d2 - 0.26);
  if (s < 1.25) nutIn(him, s);
  else if (gone < 0) nut(F, base.lerp(spot, 1 - ease((s - PUSH.one) / 0.1)), Q(0, 0.3 + 1.2 * d1 - 2 * d2, 0));
  else {
    const o = toss(gone, base, AWAY, 7, 0.8, hull('nut'), flatNut, 18);
    nut(F, o.at, o.q);
  }
  face(F, SPECK_FACE, s);
}

// Shoulders up, both logs level, very proud. Clunk: the left one. He heaves it up. Clunk: the right one. Up. Level at last ... clunk, clunk. He lets them. g: -1 his left log is gone
function heavyLogs(him, s, one, g) {
  const { P, F, lost } = him,
    fall = (a) => ease((s - a) / 0.13),
    up = (a) => ease((s - a) / 0.28),
    sag = one ? 0.22 * part(s, 6.75, 7.45) ** 2 : 0,
    A = fall(5.5) - up(6.12) + sag + (1 - sag) * fall(7.45),
    B = one ? 0 : fall(6.44) - up(6.98) + fall(7.45),
    L = lost.L ? 0 : A,
    R = lost.L ? A : B,
    back = ease((s - 8.5) / 0.4),
    on = ease((s - 5) / 0.35) * (1 - back);
  if (!lost.L) nutAt(him, s);
  P.Y = lost.L ? mix(P.Y, 0, on) : 0;
  P.AL = P.AR = mix(REST, 0.12, on);
  P.dL = mix(0, -0.2 + 0.44 * L, on);
  P.dR = mix(0, -0.2 + 0.44 * R, on);
  const heave = beat(s, 6.08, 6.22, 6.3, 6.42) - (one ? 0 : beat(s, 6.94, 7.08, 7.16, 7.28)),
    lop = (L - R) * on,
    tired = ease((s - 7.48) / 0.14) * (1 - back);
  P.rz = -0.15 * lop + 0.06 * heave * g;
  P.tz = -0.07 * lop;
  P.lv = 0.6;
  P.x = 0.16 * lop;
  P.fx = P.fz = 0;
  P.s = mix(RING, 1.86, on) - 0.32 * tired;
  P.y = 0.1 * abs(heave) + 0.05 * on * (1 - tired) - 0.12 * beat(s, 7.6, 7.9, 8.3, 8.8);
  P.rx = -0.05 * on * (1 - tired) + 0.17 * beat(s, 7.62, 7.9, 8.3, 8.8);
  P.ry = 0.16 * lop;
  if (one) P.shake = 1.4 * beat(s, 6.7, 7.3, 7.42, 7.5);
  P.lid = 0.07 * beat(s, 8.0, 8.08, 8.2, 8.45);
  face(
    F,
    [
      [5, 'smug', 0, 0.2],
      [5.54, 'shock', 0.5 * g, 0],
      [5.72, 'grit', g, -0.6],
      [6.36, 'smug', 0.2, 0],
      ...(one
        ? []
        : [
            [6.5, 'shock', -0.4, 0],
            [6.66, 'grit', -1, -0.6],
          ]),
      [7.2, 'smug', 0, 0.2],
      [7.47, 'stun', 0, 0, 0.7],
      [7.72, 'dazed', 0, -0.8],
      [8.0, 'yawn', 0, -0.5, 0.6],
      [8.55, 'idle', 0.3, -0.7],
    ],
    s,
  );
}
