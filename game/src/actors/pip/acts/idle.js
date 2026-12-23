// At ease, never at rest: what he does with nothing to hit, and the grin for a
// friend who is free.
import { clampSym, mix } from '../../../core/math.js';
import { beat } from '../../kit/builder.js';
import { both } from '../pose.js';
import { JOY } from '../motion.js';

const { sin, cos, sign, max } = Math;

// A look back at whoever holds the controller. One lid drops.
function lookBack(P, t, w, camera) {
  const peek = beat(t, 2.4, 2.62, 3.7, 3.95),
    back = clampSym(camera, 2.2),
    way = sign(back || 1);
  P.hy += back * 0.8 * peek * w;
  P.twist += back * 0.2 * peek * w;
  P.hx -= 0.12 * peek * w;
  P.hz -= 0.12 * way * peek * w;
  P.smirk = way * beat(t, 2.8, 2.9, 3.5, 3.62) * w;
  P.hx += 0.2 * beat(t, 3.0, 3.12, 3.16, 3.36) * w;
  P.bel += 0.3 * beat(t, 3.5, 3.62, 3.7, 4.1) * w;
  P.baz -= 0.7 * way * beat(t, 2.4, 2.7, 3.6, 4.1) * w;
}

// Rolls a fist at the wrist, twice round, and watches it.
function rollFist(P, { mitt1, fingers }, t, w) {
  const k = beat(t, 0, 0.2, 1.35, 1.6) * w;
  if (k <= 0) return;
  mitt1(1, k, 0.62, 0.92, 0.42, -0.5 + 0.3 * sin(t * 9.5), 0.25, 0.3 + 0.45 * cos(t * 9.5));
  fingers(1, k, 'fist');
  P.hy += 0.35 * k;
  P.hx += 0.1 * k;
  P.twist += 0.1 * k;
}

// Palm over fist, neck to the left, to the right.
function crackKnuckles(P, { mitt1, fingers }, t, w) {
  const k = beat(t, 0, 0.22, 1.35, 1.6) * w,
    squeeze = beat(t, 0.35, 0.42, 0.5, 0.62) + beat(t, 0.85, 0.92, 1, 1.15);
  if (k <= 0) return;
  mitt1(0, k, 0.2 - 0.03 * squeeze, 0.72, 0.6, -0.25, -1.2, 0.2);
  fingers(0, k, 'fist');
  mitt1(1, k, 0.2 - 0.05 * squeeze, 0.72, 0.6, -0.4, -0.9, 0.9);
  fingers(1, k, 'grip');
  P.hz += k * (0.24 * beat(t, 0.3, 0.42, 0.6, 0.78) - 0.24 * beat(t, 0.78, 0.92, 1.1, 1.3));
  P.sq -= 0.05 * squeeze;
  P.lid += 0.12 * k;
  P.bel -= 0.25 * squeeze;
}

// Tugs the knot tight behind his head. The blade snaps to attention.
function tugKnot(P, { mitt1, fingers }, t, w) {
  const k = beat(t, 0, 0.24, 1.05, 1.35) * w,
    pull = beat(t, 0.34, 0.42, 0.46, 0.62) + beat(t, 0.68, 0.76, 0.8, 1);
  if (k <= 0) return;
  both(mitt1, k, 0.2 + 0.13 * pull, 1.03 + 0.03 * pull, -0.62, -0.2, -2.5, 0.3);
  both(fingers, k, 'grip');
  P.hx += 0.22 * k - 0.1 * pull;
  P.bel += 0.35 * pull;
  P.bhook -= 0.5 * pull;
  P.lid += 0.1 * k;
  P.brow += 0.5 * pull;
}

export function idle(P, words, me, h, w) {
  // Weight on one leg, chin up, and every seventeen seconds the whole routine.
  const sway = sin(me.clock * 0.9),
    t = h.age % 17;
  P.roll += 0.045 * sway * w;
  P.px += 0.018 * sway * w;
  P.hz -= 0.05 * sway * w;
  P.hx -= 0.05 * w;
  P.bhook += 0.25 * sway * w;
  words.boot1(1, 0.8 * w, 0.2, 0, 0.1, 0, 0.5);
  lookBack(P, t, w, me.back);
  rollFist(P, words, t - 5.2, w);
  crackKnuckles(P, words, t - 8.6, w);
  tugKnot(P, words, t - 12.4, w);
}

// Bandana down, a grin over the shoulder, a nod, bandana up. It lies on top of
// whatever he is doing and never costs him a step.
export function grin(P, { mitt1, fingers, mood }, me, h) {
  const t = me.joy;
  if (t >= JOY) return;
  const s = h.state,
    k = beat(t, 0.02, 0.16, 0.96, 1.18),
    nod = beat(t, 0.42, 0.54, 0.58, 0.74),
    back = clampSym(me.back, 2.35);
  P.mask = k;
  P.hy += (back - P.hy) * k * (s === 'ground' || s === 'air' ? 1 : 0.6);
  P.hx += -0.1 * k + 0.34 * nod;
  P.hz += 0.14 * k * sign(back || 1);
  mood('happy', k);
  P.brow = mix(P.brow, -0.8, k);
  P.bel += 0.5 * beat(t, 0.1, 0.22, 0.5, 0.9);
  if (h.carry) return;
  // The hand that pulls it down, and up.
  const tug = max(beat(t, -0.02, 0.08, 0.14, 0.3), beat(t, 0.86, 0.98, 1.04, 1.2)) * (s === 'ground' ? 1 - 0.55 * me.pace : 0.35);
  mitt1(1, tug, 0.14, 0.86, 0.62, 0.3, -0.9, 0.2);
  fingers(1, tug, 'grip');
}
