// On his feet: running, braking, ploughing the floor, and coming down on it.
import { clamp01, clampSym, ease } from '../../../core/math.js';
import { beat } from '../../kit/builder.js';
import { look } from '../parts.js';
import { BOOT, MITT, PAIR, both } from '../pose.js';
import { idle } from './idle.js';

const { PI, sin, cos, abs, max, min } = Math,
  R = look.reach;

function running(P, { to, boot1, mitt1, fingers }, { stride, cheat }, w) {
  const sn = sin(stride),
    bob = abs(cos(stride));
  // Contact squashes, the pass between steps floats.
  P.py += (0.035 + 0.085 * (1 - bob ** 1.6)) * w;
  P.sq += (0.06 - 0.115 * bob ** 3) * w;
  P.lean += 0.2 * w;
  P.roll += 0.085 * sn * w;
  P.twist += 0.17 * sn * w;
  P.hx -= 0.1 * w;
  P.hy -= 0.15 * sn * w;
  P.hz -= 0.07 * sn * w;
  P.hup += 0.018 * cos(2 * stride + 0.7) * w;
  for (const i of PAIR) {
    const k = stride + (i ? PI : 0),
      swing = cos(k),
      lift = max(0, -sin(k));
    boot1(i, w, 0.135, 0.21 * lift, 0.33 * swing - 0.04, -0.4 * swing * (1 - lift) + lift * (0.6 - 0.6 * swing), 0.1);
    // Counter-swing in an arc: up and in at the front, low and wide behind.
    const g = -cos(k - 0.35);
    mitt1(i, w, R - 0.05 - 0.07 * g, 0.62 + 0.16 * g * g + 0.09 * g, 0.03 + 0.35 * g, 0.85 - 0.7 * g, 0.25 + 0.25 * g, 0.62);
    fingers(i, 0.72 * w, 'fist');
  }
  to('slope', -0.35, 0.6 * w);
  to('lid', 0.1, w);
  // Flat out the blade lies on the wind, off to one side so it draws a slash
  // across the picture and never hides his feet.
  P.stream += 0.92 * w;
  P.hy += 0.34 * cheat * w;
  P.brow += 0.25 * w;
}

function skidding(P, { to, boot1, mitt1, fingers }, w) {
  boot1(0, w, 0.2, 0.02, 0.3, -0.5, 0.25);
  boot1(1, w, 0.18, 0, 0.16, -0.3, 0.25);
  P.lean -= 0.16 * w;
  P.py -= 0.05 * w;
  P.hx += 0.2 * w;
  both(mitt1, 0.85 * w, R + 0.12, 0.86, 0.24, -0.55, 0, 0.3);
  both(fingers, w, 'flat');
  to('slope', -0.6, w);
  to('lid', 0.2, w);
  P.bel += 0.5 * w;
  P.baz -= 0.5 * w;
}

// One knee deep, one fist ploughing the floor, and out of it at a run.
function sliding(P, { to, boot1, mitt1, fingers }, w) {
  P.py -= 0.15 * w;
  P.lean += 0.3 * w;
  P.sq -= 0.06 * w;
  P.hx -= 0.42 * w;
  P.roll -= 0.1 * w;
  boot1(0, w, 0.26, 0, -0.34, 0.6, 0.2);
  boot1(1, w, 0.18, 0, 0.36, -0.12, 0.2);
  mitt1(0, w, 0.66, 0.17, 0.2, 0.35, 0.2, 0.1);
  fingers(0, w, 'fist');
  mitt1(1, w, 0.86, 0.95, -0.42, -0.5, -0.3, 0.6);
  fingers(1, w, 'flat');
  to('slope', -0.7, w);
  to('lid', 0.18, w);
  P.brow += 0.5 * w;
}

export function ground(P, words, me, h) {
  const run = me.pace,
    { surge, ahead } = me;
  const calm =
    clamp01(1 - run * 8) * ease((h.land - 0.35) / 0.4) * ease((h.clap - 0.6) / 0.5) * ease((min(h.punch[0], h.punch[1]) - 0.6) / 0.5) * (1 - me.big);
  if (calm > 0 && !h.carry) idle(P, words, me, h, ease(h.age / 0.6) * calm);
  if (run > 0) running(P, words, me, run);
  // Speed changes throw his weight about.
  P.lean += clampSym(surge * 0.075, 0.42);
  P.roll += clampSym(me.sway * -0.055, 0.3) * (1 - 0.2 * (1 - run));
  const skid = clamp01((-surge - 0.8) / 1.5) * clamp01(ahead / 2);
  if (skid > 0) skidding(P, words, skid);
  // Down at more than running speed.
  const slide = beat(h.land, -0.02, 0.05, 0.2, 0.46) * clamp01((ahead - 7.8) / 4) * (h.carry ? 0 : 1);
  if (slide > 0) sliding(P, words, slide);
  // Lean into a turn, head first.
  const turn = clampSym(me.rate, 9);
  P.roll += -0.024 * turn * run;
  P.hy += 0.05 * turn;
  P.twist += 0.018 * turn;
}

// Squash, scaled by the drop, with one rebound.
export function landing(P, { to }, me, h) {
  const k = me.impact,
    t = h.land,
    down = beat(t, -0.012, 0.035, 0.07, 0.21),
    up = beat(t, 0.16, 0.25, 0.27, 0.45);
  P.sq += k * (-0.4 * down + 0.12 * up);
  P.lean += 0.1 * k * down;
  P.hx += k * (0.24 * beat(t, 0.02, 0.08, 0.1, 0.25) - 0.12 * up);
  P.hup -= 0.05 * k * beat(t, 0.01, 0.07, 0.09, 0.2);
  for (const i of PAIR) {
    P[BOOT[i].x] += 0.07 * k * down * (1 - me.pace);
    P[MITT[i].x] += 0.1 * k * down;
    P[MITT[i].y] += k * (-0.26 * beat(t, 0.02, 0.1, 0.12, 0.27) + 0.12 * up);
    P[MITT[i].pitch] += 0.4 * k * down;
  }
  if (k > 0.65) to('strain', 1, down);
}
