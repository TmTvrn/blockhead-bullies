// Hanging from something, or leaning against it: hooks, swings, cables, slings.
import { clamp01, clampSym, ease, mix, wrapAngle } from '../../../core/math.js';
import { beat } from '../../kit/builder.js';
import { PAIR, both } from '../pose.js';

const { sin, cos, abs, max, exp, atan2 } = Math;

// Hung from the mittens: the bell swings like the clapper it nearly is.
function dangle(P, { to, boot1 }, me, t, kick, wind) {
  const { clock } = me,
    k = sin(clock * 24) * kick;
  P.pivot = 1.35;
  P.rx = clampSym(me.surge * 0.09 + wind, 0.75) + 0.06 * sin(clock * 2.3) + 0.3 * exp(-3.2 * t) * sin(8 * t);
  P.rz = clampSym(me.sway * -0.08, 0.5) + 0.05 * sin(clock * 1.7);
  P.sq = 0.09 + 0.06 * exp(-7 * t) * cos(16 * t);
  boot1(0, 1, 0.12, -0.05 + 0.1 * max(0, k), 0.03 + 0.13 * k, 0.55 + 0.5 * k, 0.1);
  boot1(1, 1, 0.12, -0.05 + 0.1 * max(0, -k), 0.03 - 0.13 * k, 0.55 - 0.5 * k, 0.1);
  P.hx = -0.42;
  P.hup = -0.01;
  P.gy = 0.022;
  P.bel = -0.5 + 0.5 * exp(-5 * t);
  P.bhook = 0.9;
  P.baz = 0.45;
  to('slope', 0.3 * kick, 1);
  to('pupil', 0.2 * kick, 1);
}
export const hang = (P, words, me, { age: t }) => dangle(P, words, me, t, max(1 - ease((t - 0.35) / 0.4), beat(t % 4, 2.6, 2.7, 3.1, 3.3)), 0);
export function ride(P, words, me, { age: t }) {
  dangle(P, words, me, t, 0.35, me.ahead * 0.035);
  P.hx = -0.18;
  P.hy = 0.25 * sin(me.clock * 1.3);
  P.bel = 0.35;
  words.to('slope', 0.1, 1);
  P.smirk = ease((t - 0.45) / 0.15);
  P.brow = -0.3;
}

// The whole of him hangs in line with his arms and kicks the swing on.
export function swing(P, { to, boot1, mitt1, fingers }, { yaw, cheat }, h) {
  const g = h.swing,
    t = h.age,
    face = cos(wrapAngle(atan2(g?.dx ?? sin(yaw), g?.dz ?? cos(yaw)) - yaw));
  const an = (g?.a ?? 0) * face,
    go = clampSym((g?.w ?? 0) * face * 0.32, 1),
    front = max(0, go),
    rear = max(0, -go);
  P.pivot = 1.3;
  P.rx = -(an + 0.28 * go) * ease(t / 0.12);
  P.sq = 0.13 + 0.05 * abs(go) + 0.1 * exp(-7 * t) * cos(15 * t);
  P.lean = -0.1 * go;
  P.hx = 0.2 * go - 0.12;
  P.gy = 0.012;
  P.hup = 0.02;
  // Boots lead on the way out and trail on the way back.
  boot1(0, 1, 0.12, 0.02 + 0.16 * front, -0.03 + 0.36 * front - 0.2 * rear, -0.75 * front + 0.8 * rear, 0.08);
  boot1(1, 1, 0.12, -0.04 + 0.1 * front, -0.05 + 0.26 * front - 0.3 * rear, -0.55 * front + 0.95 * rear, 0.08);
  both(mitt1, 1, 0.25, 2, 0.05, -1.4, 0, 0.2);
  both(fingers, 1, 'grip');
  to('slope', -0.55, 1);
  to('lid', 0.1, 1);
  P.brow += 0.35;
  P.bel = 0.9;
  P.bhook = 0.5;
  P.baz = 0.6;
  P.stream = 0.85 * abs(go);
  P.hy += 0.5 * cheat;
}

// One fist does the work. Leaning back, boots out front, and the free hand has
// time to wave at the view or hit something.
export function cable(P, { to, boot1, mitt1, fingers }, { clock, reduce, cheat }, h) {
  const t = h.age,
    v = clamp01((h.line?.v ?? 9) / 16),
    in_ = ease(t / 0.14),
    hum = (reduce ? 0.3 : 1) * sin(clock * 47) * 0.008 * v,
    sw = sin(clock * 3.1);
  P.pivot = 1.25;
  P.rx = (-0.42 * v - 0.1) * in_ + 0.05 * sw + 0.3 * exp(-6 * t) * cos(13 * t) * (1 - in_);
  P.rz = 0.1 * sin(clock * 2.3) + hum;
  P.sq = 0.1 + hum;
  P.hx = 0.24 * v - 0.05;
  P.hz = -0.1 * sw;
  P.lean = 0.06 * sw;
  boot1(0, 1, 0.13, 0.1 + 0.03 * sw, 0.34, -0.75, 0.1);
  boot1(1, 1, 0.13, 0.02 - 0.03 * sw, 0.22, -0.6, 0.14);
  for (const i of PAIR) mitt1(i, 1, 0.98, 0.98 + 0.05 * sin(clock * 4.3 + i), -0.12, -0.35, -0.35, 0.35);
  both(fingers, 1, 'flat');
  to('slope', -0.5, 1);
  to('lid', 0.08, 1);
  P.brow += 0.3;
  P.stream = 0.95;
  P.hy += 0.5 * cheat;
}

// Heels in, toes up. The boots stay flat to the floor as the body goes.
function strain(P, { to, boot1, mitt1, fingers }, { clock, reduce }, x, heave) {
  const shake = (reduce ? 0.25 : 1) * x * x * sin(clock * 61) * 0.014;
  P.pivot = 0.1;
  P.rx = -(0.12 + 0.5 * x) - 0.12 * heave;
  P.px = shake;
  P.pz = -0.05 * x;
  P.rz = shake * 1.5;
  P.sq = -0.09 * x - 0.06 * heave + shake;
  P.lean = 0.12 + 0.1 * x;
  P.hx = 0.26 * x - 0.08 * heave;
  P.hz = shake * 3;
  P.brow += 0.6 * x;
  boot1(0, 1, 0.2, 0.0, 0.2 + 0.1 * x, -0.35 - 0.25 * x, 0.3);
  boot1(1, 1, 0.17, 0.0, 0.05 + 0.08 * x, -0.1 - 0.3 * x, 0.3);
  both(mitt1, 1, 0.5, 0.75, 0.5, 0.1, 0.1, 0.4);
  both(fingers, 1, 'grip');
  to('slope', -0.5, 1);
  to('lid', 0.16, 1);
}
export function sling(P, words, me, h) {
  const x = clamp01(h.stretch);
  strain(P, words, me, x, 0);
  P.bcoil = ease(x * 1.15);
  P.bel = mix(1.1, 0.35, x);
  words.to('lid', 0.24, x);
}
export function tug(P, words, me, h) {
  const x = clamp01(h.stretch),
    heave = 0.5 + 0.5 * sin(me.clock * 7.5);
  strain(P, words, me, x, heave);
  P.bel = 1.1 - 0.8 * heave;
  P.bhook = 0.3;
  words.mood('strain', ease((x - 0.45) / 0.2 + 0.4 * heave * (x > 0.3)));
}
