// Off his feet: jumping, falling, hauling himself up, and flying as an arrow.
import * as T from 'three';
import { clamp01, clampSym, ease, mix } from '../../../core/math.js';
import { beat } from '../../kit/builder.js';
import { look } from '../parts.js';
import { both } from '../pose.js';

const { PI, sin, cos, abs, max, min, hypot, atan2 } = Math,
  R = look.reach;
const e = new T.Euler(),
  q = new T.Quaternion();

// Mittens high, boots paddling for the floor.
function dropping(P, { boot1, mitt1, fingers }, { clock }, w) {
  const k = sin(clock * 21) * 0.09 * w,
    flap = sin(clock * 17) * 0.05;
  boot1(0, w, 0.14, -0.03 + k, 0.05 - k, 0.5 + 2 * k, 0.15);
  boot1(1, w, 0.14, -0.03 - k, 0.05 + k, 0.5 - 2 * k, 0.15);
  mitt1(0, w, R + 0.12, 1.3 + flap, -0.05, -1.05 - flap * 2, -0.35, 0.5);
  mitt1(1, w, R + 0.12, 1.3 - flap, -0.05, -1.05 + flap * 2, -0.35, 0.5);
  both(fingers, w, 'flat');
  P.hx += 0.2 * w;
  P.hup += 0.03 * w;
  P.gy -= 0.022 * w;
  P.pupil += 0.25 * w;
}

// Thrown by his own hands: crouch on the palms, then unwind like a top.
function thrown(P, { to, boot1, mitt1, fingers }, { reduce }, t) {
  const sit = beat(t, -0.02, 0.045, 0.075, 0.14),
    go = beat(t, 0.08, 0.16, 0.2, 0.5),
    tuck = max(sit, go * 0.8);
  P.sq += -0.3 * sit + 0.24 * go;
  P.py -= 0.05 * sit;
  boot1(0, tuck, 0.13, 0, 0.05 * sit, 0.1 * go, 0.1);
  boot1(1, tuck, 0.13, 0, 0.05 * sit, 0.35 * go, 0.1);
  P.hx += 0.2 * sit - 0.35 * go;
  to('strain', 1, sit);
  to('slope', -0.7, go);
  P.bcoil += 0.5 * sit;
  P.stream = 0.9 * go;
  if (!reduce && t > 0.09) P.ry += 2 * PI * (1 - ease((t - 0.09) / 0.46));
  both(mitt1, 0.8 * go, R + 0.1, 0.4, -0.05, 1.35, -0.1, 0.2);
  both(fingers, 0.9 * go, 'flat');
}

// Takeoff: boots trail, mittens whip up. Apex: everything floats up and tucks.
export function air(P, words, me, h) {
  const { boot1, mitt1, fingers } = words;
  const rise = clamp01(h.vy / 8),
    fall = clamp01((-h.vy - 1) / 9),
    apex = (1 - rise) * (1 - fall);
  const pop = beat(h.air, -0.01, 0.05, 0.09, 0.34) * clamp01(h.vy / 4);
  P.sq += 0.2 * pop + 0.07 * rise - 0.035 * apex + 0.075 * fall;
  P.lean += 0.1 * me.pace * rise - 0.08 * fall + clampSym(me.ahead * 0.012, 0.14);
  boot1(0, 1, 0.125, 0.02 + 0.13 * apex - 0.02 * rise, -0.11 * rise + 0.13 * apex, 0.75 * rise - 0.25 * apex, 0.12);
  boot1(1, 1, 0.125, 0.2 * apex + 0.05 * rise, 0.1 * rise + 0.02 * apex, 0.2 * rise + 0.3 * apex, 0.12);
  both(mitt1, 1, R - 0.03 + 0.07 * apex, 0.62 + 0.26 * pop + 0.13 * rise + 0.24 * apex, 0.06 - 0.05 * rise, 0.75 - 1.05 * apex, 0, 0.4);
  if (fall > 0) dropping(P, words, me, fall);
  P.hx -= 0.16 * rise;
  P.gy += 0.016 * rise;
  P.hup += 0.02 * apex;
  P.bel += -0.5 * rise + 0.2 * apex + 0.35 * fall;
  P.baz -= 0.3 * fall;
  P.bhook -= 0.3 * rise;
  both(fingers, 0.6 * rise * (1 - fall), 'fist');
  if (h.handup < 0.7) thrown(P, words, me, h.handup);
}

// Haul, tuck the knees over the lip, stand.
export function hoist(P, words, me, h) {
  air(P, words, me, h);
  const { to, boot1, mitt1, fingers, mood } = words,
    t = h.age,
    pull = beat(t, -0.02, 0.07, 0.13, 0.3),
    tuck = beat(t, 0.1, 0.2, 0.26, 0.42);
  P.sq = 0.17 * pull - 0.2 * tuck;
  P.lean = 0.12 * pull + 0.42 * tuck;
  P.hx = -0.3 * pull - 0.2 * tuck;
  boot1(0, 1, 0.15, 0.04 + 0.3 * tuck, 0.3 * tuck - 0.1 * pull, -0.3 * tuck + 0.6 * pull, 0.15);
  boot1(1, 1, 0.15, 0.18 * tuck, 0.08 * tuck - 0.05 * pull, 0.5 * pull, 0.15);
  both(mitt1, 1, 0.5, mix(1.1, 0.32, ease(t / 0.2)), 0.42 - 0.2 * ease((t - 0.2) / 0.2), 0.2, 0.1, 0.1);
  both(fingers, 1, 'flat');
  mood('strain', pull);
  to('slope', -0.4, 1);
  to('lid', 0.1, 1);
}

// His long axis follows the flight, so he is an arrow and never a chair.
function arrow(P, { boot1 }, me, h, boast) {
  const t = h.age,
    dive = atan2(max(hypot(h.vx, h.vz), 0.01), h.vy),
    k = sin(me.clock * 26);
  P.pivot = 0.75;
  P.rx = min(dive, 1.75) * ease(t / 0.13 + 0.12);
  P.sq = 0.13 + 0.15 * beat(t, -0.01, 0.05, 0.1, 0.3);
  P.mp = 1;
  // Neck back first, then round to the lens, so his eyes stay level.
  const side = me.cheat * min(1.4, 0.63 * abs(me.back));
  e.set(-mix(1.02, 1.32, abs(me.cheat)) * sin(min(dive, PI / 2)), mix(side, clampSym(me.back, 2.3), boast), 0, 'XYZ');
  e.setFromQuaternion(q.setFromEuler(e), 'YXZ');
  P.hx = e.x;
  P.hy = e.y;
  P.hz = e.z;
  P.hup = 0.02;
  P.stream = ease(t / 0.06);
  boot1(0, 1, 0.1, -0.06, -0.02 + 0.07 * k, 1.05 + 0.3 * k, 0.05);
  boot1(1, 1, 0.1, -0.06, -0.02 - 0.07 * k, 1.05 - 0.3 * k, 0.05);
}

export function zip(P, words, me, h) {
  arrow(P, words, me, h, 0);
  const { to, boot1, mitt1, fingers } = words,
    g = h.zip?.grip;
  P.rz = 0.06 * sin(me.clock * 19);
  to('slope', -0.6, 1);
  to('lid', 0.06, 1);
  P.brow += 0.4;
  if (g?.kind === 'foe') {
    // After his own fist, and over the top of it: boots first.
    const near = ease(1 - clamp01((hypot(g.x - h.x, g.y - h.y - 0.9, g.z - h.z) - 0.8) / 2.6));
    P.rx += PI * near * (me.reduce ? 0.6 : 1);
    P.hx = mix(P.hx, 0.5, near);
    P.sq -= 0.1 * near;
    to('lid', 0.2, near);
    boot1(0, near, 0.12, 0.0, 0.02, 0.2, 0.05);
    boot1(1, near, 0.12, -0.02, 0.05, 0.1, 0.05);
  }
  both(mitt1, 1, 0.3, 1.9, 0.05, -1.4, 0, 0.2);
  both(fingers, 1, 'grip');
}

// Superhero: one fist leads, the other a hand behind it.
export function fly(P, words, me, h) {
  // With the lens behind him he looks over his shoulder once: did you see that?
  const t = h.age,
    boast = beat(t, 0.5, 0.64, 1, 1.16) * ease((-cos(me.lens - me.yaw) - 0.1) / 0.5);
  arrow(P, words, me, h, boast);
  const { to, mitt1, fingers } = words;
  mitt1(0, 1, 0.33, 2.02, 0.1, -1.5, 0.05, 0.3);
  mitt1(1, 1, 0.36, 1.72, 0.1, -1.5, 0.05, 0.3);
  both(fingers, 1, 'fist');
  // One roll for a camera behind him. From the side it would only hide his
  // face, and that is where the great moments are filmed from.
  if (t < 0.05) me.rolls = !me.reduce && abs(me.cheat) < 0.5;
  if (me.rolls) P.ry = 2 * PI * (1 - ease(t / 0.5));
  to('slope', -0.55, 1);
  to('lid', 0.12, 1);
  P.smirk = boast;
}
