// Without his tube: how it falls off his shoulder, and what he makes of it.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { snap } from '../../kit/fall.js';
import { a1, a2, bounce, cOf, head, long, way } from './balls.js';
import { BALL, onWay } from './model.js';
import { FAR, LOST } from './numbers.js';
import { cue, fling, hand, hang, lies, lift, roll, toHead } from './pose.js';
const { PI, cos, exp, max, min, sin } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

const YAW = 0.15;
export const LIE = { to: V(4.5, 0, -2.5), lie: lies(PI / 2 + 0.055, YAW, 0) },
  PIN = { to: V(3.0, 0, 3.4), lie: lies(PI / 2, 0.6, 0) };
// Pin and tube fly: so many seconds ago, 9 = they lie there.
export const broken = (P, tube = 9, pin = 9) => {
  fling(P, 'latch', pin, PIN.to, PIN.lie, 17, [1, 0, 0.3], 3);
  fling(P, 'tube', tube, LIE.to, LIE.lie, 3, [0, 0, 1], 0);
  P.off = tube > 0 ? 1 : 0;
};
// Out of the tube, off the gutter, away: ball r, which was at c when the tube went `s` seconds ago.
function spill(him, s, r, c, o) {
  const w = s - (c < 3 ? 0.28 + 0.08 * (3 - c) : 0.02 * r);
  if (w <= 0) return way(him, c, o);
  const k = 1 - exp(-1.5 * w);
  if (c < 3) {
    a1.copy(LIE.to);
    a1.x += 3.5 * sin(YAW);
    a1.z += 3.5 * cos(YAW);
    a1.y = 1.2;
  } else onWay(((min(6.4, max(3.5, c)) - 3.5) / 3) * long, a1);
  o.lerpVectors(a1, LOST[r], k);
  const [y] = bounce(w, a1.y - BALL, c < 3 ? 0 : 3, 0.5);
  o.y = BALL + y;
  const l = 1 - ease(w / 0.12);
  if (l > 0) {
    way(him, c, a2);
    o.lerp(a2, l);
  }
  return o;
}

const DROP = 0.5, // the tube falls
  TAKEN = 2.62, // he has the gold one in his hand
  THROW = 3.72,
  // Where it comes down.
  LANDS = V(-0.9, BALL, 4.1);
// The gold one: from his head into his hand, away it goes, plop, and it rolls on.
function thrownAway(him, u, o) {
  const { grasp } = him;
  if (u < THROW - 0.05) {
    head(him, a2, u < 0.45 ? 1.5 * hop(u / 0.45) : bounce(u - 0.45, 0, 6, 0.4)[0]);
    return o.lerpVectors(a2, grasp, ease((u - TAKEN) / 0.08));
  }
  const w = u - THROW + 0.05,
    [y] = bounce(w, 3.1, 1, 0.22),
    k = 1 - exp(-2.6 * w);
  a1.set(-1.6, 3.4, 2.6);
  o.lerpVectors(a1, LANDS, k);
  o.y = BALL + y;
  const away = ease((u - 5.0) / 1.0);
  o.x += (FAR.x - LANDS.x) * away;
  o.z += (FAR.z - LANDS.z) * away;
  const l = 1 - ease(w / 0.11);
  return l > 0 ? o.lerp(grasp, l) : o;
}
export function disarmed(him, u, T0) {
  const { P } = him,
    { F } = P,
    hit = snap(u, 0.05, 0) * (1 - ease((u - 0.14) / 0.4)),
    sag = ease((u - 0.1) / 0.4) ** 2;
  P.turns = T0;
  P.gold = 1;
  P.stance = ease((u - 0.75) / 0.2) * (1 - ease((u - 2.1) / 0.3));
  broken(P, u - DROP, u - 0.02);
  P.lid = 1.1 * ease((u - DROP) / 0.2) + 0.4 * hit;
  P.rx = -0.22 * hit;
  P.rz = 0.2 * hit - 0.16 * sag * (1 - ease((u - 0.7) / 0.3));
  P.x = -0.2 * hit;
  P.aim = 0.75 * sag;
  P.tip = 0.35 * sag;
  cue(P, 'pin', true);
  cue(P, 'tubedown', u > DROP + 0.32);
  F.mood = u < 0.3 ? 'stun' : 'shock';
  F.brow = 1;
  hand(P, 'b', hit, [-3.1, 3.7, 0.6], [-0.5, 0.7, 0.5], [0, 0.5, -0.8], 0.1, { spread: 0.4 });
  hang(P, ease((u - 0.3) / 0.3));
  grabs(P, u);
  throwsIt(P, u);
  if (u > 4.55) comeBack(P, u);
  P.armDown = 1;
  P.balls = (i, o) => (i ? spill(him, u - (DROP - 0.12), i - 1, cOf(P, i, T0), o) : thrownAway(him, u, o));
}
// Plop. Come? ... it does not come. It rolls away.
function comeBack(P, u) {
  const { F } = P,
    call = beat(u, 4.68, 4.9, 5.32, 5.5),
    c = 0.5 + 0.5 * sin((u - 4.85) * 13),
    half = beat(u, 5.42, 5.6, 5.82, 5.9),
    fall = u - 5.84,
    drop = fall > 0 ? ease(fall / 0.13) + 0.16 * sin(max(0, fall - 0.13) * 24) * exp(-max(0, fall - 0.13) * 9) : 0,
    last = ease((fall - 0.1) / 0.16),
    sigh = beat(u, 6.12, 6.26, 6.32, 6.62);
  hand(P, 'b', call, [-1.75, 2.9, 2.9], [0.25, 0.15, 0.95], [-0.1, -0.95, 0.2], 1.2 * c, { point: 0 });
  P.rx += 0.16 * call + 0.05 * (c - 0.5) * call;
  P.rz += 0.05 * call;
  // It rolls off. Once more the hand goes up, stops half way in the air ... and then all of him drops at once, the empty shoulder last.
  hand(P, 'b', half, [-2.35, 3.35, 2.35], [-0.1, 0.45, 0.9], [-0.3, -0.9, 0.4], 0.45, { spread: 0.15 });
  P.rx -= 0.08 * half;
  P.y += 0.1 * half;
  P.x += 0.05 * half;
  P.rx += 0.42 * drop - 0.09 * sigh;
  P.y -= 0.5 * drop - 0.13 * sigh;
  P.rz -= 0.15 * last;
  P.p0 -= 0.07 * drop;
  P.p1 -= 0.07 * drop;
  P.w0 += 0.14 * drop;
  P.w1 -= 0.14 * drop;
  P.shake += 0.55 * beat(u, 6.3, 6.36, 6.55, 6.68);
  cue(P, 'slump', fall > 0.1);
  cue(P, 'sigh', u > 6.32);
  F.look = -0.2 - 0.5 * ease((u - 5.3) / 0.5) * (1 - drop);
  F.up = -0.6 - 0.3 * drop;
  F.mood = u < 5.4 ? 'idle' : fall < 0.05 ? 'shock' : 'sleepy';
  F.brow = 1;
}
// No tube? No matter. There is one left, on his head as ever; and he has an arm.
function throwsIt(P, u) {
  const { F } = P,
    reach = ease((u - 2.28) / 0.28) * (1 - ease((u - TAKEN - 0.12) / 0.2)),
    load = beat(u, 2.78, 3.2, 3.52, THROW) * (1 + 0.35 * clamp01((u - 3.2) / 0.32) ** 2), // and further, and further
    go = beat(u, 3.52, THROW, THROW + 0.62, THROW + 0.98),
    sinks = ease((u - THROW - 0.3) / 0.5);
  if (u > 2.2) {
    F.mood = u < 2.6 ? 'idle' : u < 3.5 ? 'rage' : u < THROW + 0.2 ? 'bellow' : u < THROW + 0.72 ? 'shock' : 'idle';
    F.brow = u < THROW + 0.2 ? -1 : 1;
    F.up = u < TAKEN ? 1 : u > THROW + 0.2 ? -0.7 : 0;
    F.look = u > THROW + 0.2 ? 0.1 : 0;
  }
  toHead(P, reach, mix(0.3, 0.85, ease((u - TAKEN + 0.1) / 0.1)));
  hand(P, 'b', load, [-3.1, 5.2, -2.0], [-0.25, 0.85, -0.5], [0, -0.3, -1], 0.85, { hold: 1, thumb: 0.8 });
  P.rx += -0.42 * load + 0.42 * go;
  P.ry += -0.55 * load + 0.4 * go;
  P.rz += 0.16 * load - 0.1 * go;
  P.y += 0.1 * load - 0.2 * go;
  roll(P, -0.5 * load + 0.35 * go);
  lift(P, 1, 0.55 * load, -0.4 * load);
  P.x1 += 0.5 * load;
  P.shake = 0.9 * beat(u, 3.1, 3.5, 3.52, 3.6);
  hand(
    P,
    'b',
    go,
    [-1.7, 3.2 - 0.95 * sinks, 3.0 - 0.3 * sinks],
    [0.15, -0.35 - 0.4 * sinks, 0.95],
    [0, 0.95, 0.3],
    0.1 + 0.35 * sinks,
    { spread: 0.25 * (1 - sinks) },
  );
  // Plop: he feels it.
  const jerk = beat(u, THROW + 0.38, THROW + 0.42, THROW + 0.45, THROW + 0.6);
  P.y -= 0.12 * go * sinks + 0.1 * jerk;
  P.rx += 0.1 * sinks * go - 0.12 * jerk;
  P.rz -= 0.07 * sinks * go;
  cue(P, 'take', u > TAKEN);
  cue(P, 'heave', u > THROW - 0.04);
  cue(P, 'plop', u > THROW + 0.42);
}
// [when, where: x, z, how he turns for it and leans, where he looks]
const GRABS = [
  [0.95, -2.7, 2.9, -0.3, 0.1, -0.7],
  [1.38, -0.6, 3.6, 0.3, -0.05, 0.6],
  [1.81, -3.4, 1.9, -0.55, 0.12, -1],
];
// Come back! Left, right, left: always where the ball has just been.
function grabs(P, u) {
  const { F } = P;
  GRABS.forEach(([at, x, z, ry, rz, look], i) => {
    const w = beat(u, at - 0.2, at, at + 0.12, at + 0.36);
    if (w <= 0) return;
    const s = clamp01((u - at + 0.2) / 0.2);
    hand(P, 'a', w, [x, 0.75 + 1.1 * hop(s), z], [0.1, -0.5, 0.8], [0, 0.85, 0.5], u < at ? 0.1 : 1.3, {
      spread: u < at ? 0.35 : 0,
    });
    P.rx += 0.42 * w;
    P.y -= 0.42 * w;
    P.ry += ry * w;
    P.rz += rz * w;
    F.look = look;
    F.up = -0.8;
    cue(P, 'miss' + i, u > at);
  });
}
/** They have all run away, and lie where they stopped. */
export const lie =
  (gold = FAR) =>
  (i, o) =>
    o.copy(i ? LOST[i - 1] : gold);
