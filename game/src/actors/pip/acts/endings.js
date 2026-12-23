// What has the last word: a hit, a rest, the end of him, and the crown.
import { clamp01, ease, mix } from '../../../core/math.js';
import { beat } from '../../kit/builder.js';
import { look } from '../parts.js';
import { PAIR, both } from '../pose.js';

const { PI, sin, abs, max, exp } = Math,
  R = look.reach;
// He takes the crown on his head this long after `win` begins.
const CROWN_AT = 1.4;

// A star for two frames, so the hit reads, then heels over head.
export function hurt(P, { to, boot1, mitt1, fingers, mood }, { reduce }, { age: t }) {
  const star = 1 - ease((t - 0.1) / 0.16),
    k = reduce ? 0 : 1;
  P.pivot = 0.75;
  P.rx = -0.25 * star - 2 * PI * k * ease((t - 0.08) / 0.42) - (1 - k) * 0.4 * beat(t, 0.05, 0.15, 0.25, 0.45);
  P.mp = 1;
  P.sq = 0.17 * star - 0.14 * beat(t, 0.15, 0.25, 0.35, 0.5);
  both(boot1, 1, 0.15 + 0.17 * star, 0.06 * star + 0.1, 0.06 + 0.1 * star, -0.6 * star, 0.7 * star);
  both(mitt1, 1, R - 0.05 + 0.2 * star, 0.75 + 0.52 * star, 0.15, -1.1 * star, -0.6 * star, 0.2);
  both(fingers, 1, 'flat');
  P.hz = 0.2 * sin(t * 30) * star;
  P.bel = 1.5 * star - 0.2;
  P.bhook = -1.4 * star;
  P.brow = -0.6;
  mood('shock', star);
  to('strain', 1, ease((t - 0.12) / 0.1) * (1 - ease((t - 0.44) / 0.1)));
}

export function rest(P, { to, boot1, mitt1 }, { clock }, { age: t }) {
  const slow = sin(clock * 1.6),
    tap = max(0, sin(clock * 3.4)) * 0.12 * (sin(clock * 0.7) > 0),
    doze = (t % 9) - 6;
  P.py = -0.135;
  P.sq = -0.05 + 0.02 * slow;
  P.lean = -0.07 + 0.02 * slow;
  P.hx = 0.09 + 0.05 * slow;
  P.hz = 0.1 * sin(clock * 0.55);
  P.hy = 0.22 * sin(clock * 0.37);
  boot1(0, 1, 0.17, 0.13, 0.36, -1.15 - tap, 0.32);
  boot1(1, 1, 0.17, 0.13, 0.36, -1.15 + tap * 0.2, 0.32);
  mitt1(0, 1, 0.27, 0.4 + 0.012 * slow, 0.47, 0.25, 0.85, 0.05);
  mitt1(1, 1, 0.2, 0.47 + 0.012 * slow, 0.45, 0.25, 0.85, 0.05);
  to('lid', 0.14, 1);
  if (doze > 0) to('blink', 1, beat(doze, 0, 0.35, 1.6, 1.75));
}

// The knees go, he goes over backwards, boots in the air. One fist still wants
// to argue, and then that is down too.
export function dead(P, { to, boot1, mitt1, fingers, mood }, me, { age: t }) {
  const wob = beat(t, 0, 0.1, 0.16, 0.34),
    u = clamp01((t - 0.18) / 0.4),
    fall = u * u * (0.55 + 0.45 * u),
    hit = t - 0.58;
  const knock = hit > 0 ? abs(sin(hit * 12)) * exp(-hit * 6) * 0.13 : 0;
  P.stick = 1;
  P.pivot = 0;
  P.rx = -(PI / 2 - 0.3) * (fall - knock) + 0.14 * wob * sin(t * 30);
  P.rz = 0.16 * wob * sin(t * 23);
  P.ry = 0.18 * ease(hit / 0.3);
  P.sq = 0.1 * beat(t, 0, 0.07, 0.12, 0.25) - 0.12 * beat(t, 0.18, 0.26, 0.3, 0.45) - 0.09 * beat(t, 0.56, 0.6, 0.63, 0.8);
  const up = beat(t, 0.34, 0.6, 0.72, 1.12);
  for (const i of PAIR)
    boot1(
      i,
      1,
      0.15 + 0.08 * fall,
      -0.02 + 0.1 * up,
      0.05 + 0.42 * up + (i ? 0.03 : -0.02) * sin(t * 20) * up,
      -0.5 * up + 0.1 * fall,
      0.25 + 0.3 * fall,
    );
  P.hx = 0.3 * wob - 0.12 * beat(t, 0.56, 0.62, 0.66, 0.9);
  P.hy = 0.35 * ease((t - 1.5) / 0.3);
  // The hands let go of the idea of floating and drop a beat later.
  for (const i of PAIR) {
    const n = t - 0.32 - 0.09 * i,
      g = clamp01(n / 0.34),
      y = mix(1.15, 0.17, g * g) + (n > 0.34 ? abs(sin((n - 0.34) * 15)) * exp(-(n - 0.34) * 9) * 0.16 : 0);
    mitt1(i, 1, i ? 0.8 : 0.92, mix(y, 0.9, 1 - ease(t / 0.14)), -0.62 - 0.2 * i, 0.1 + 0.4 * (1 - g), -0.3 - 0.5 * i, 0.05);
  }
  both(fingers, 1 - 0.6 * ease((t - 0.7) / 0.3), 'flat');
  const last = beat(t, 0.95, 1.2, 1.42, 1.6);
  if (last > 0) {
    mitt1(0, last, 0.8, 0.72 + 0.03 * sin(t * 31), -0.5, -1.3, -0.2, 0.2);
    fingers(0, last, 'fist');
  }
  // Even the blade gives up.
  P.blimp = ease((t - 0.2) / 0.4);
  P.bel = 0.4;
  P.brow = -0.5;
  mood('shock', 1 - ease((t - 0.56) / 0.05));
  to('dizzy', 1, ease((t - 0.6) / 0.07) * (1 - ease((t - 1.6) / 0.15)));
  to('blink', 1, ease((t - 1.6) / 0.15));
}

// He sees it, he reaches, and he shuffles until he is right under it.
function awaitCrown(P, { boot1, mitt1, fingers }, t) {
  const w = ease(t / 0.25) * (1 - ease((t - CROWN_AT) / 0.06)),
    shuffle = sin(t * 17) * beat(t, 0.25, 0.4, CROWN_AT - 0.35, CROWN_AT - 0.1);
  P.px += 0.05 * sin(t * 5.6) * w;
  P.roll += 0.06 * sin(t * 5.6) * w;
  P.hx -= 0.52 * w;
  P.gy += 0.024 * w;
  P.pupil += 0.35 * w;
  P.lean -= 0.1 * w;
  P.slope += 0.7 * w;
  P.brow -= 0.7 * w;
  boot1(0, w, 0.16, max(0, shuffle) * 0.07, 0.03, 0, 0.2);
  boot1(1, w, 0.16, max(0, -shuffle) * 0.07, 0.03, 0, 0.2);
  // One hand shades his eyes. Two beside his head would be ears.
  mitt1(1, w, 0.24, 1.5, 0.4, -0.15, 1.35, 0.3);
  fingers(1, w, 'flat');
  mitt1(0, w, R - 0.02, 0.6, 0.1, 1.2, 0.1, 0.22);
}

// Three hops with both hands in the air.
function cheerOn(P, { boot1, mitt1, fingers }, t, w, reduce) {
  const k = (t - 0.34) / 0.42,
    on = k > 0 && k < 3,
    air = w > 0 && on ? abs(sin(PI * k)) : 0;
  P.py += 0.42 * air * (reduce ? 0.3 : 1) * w;
  P.sq += (0.13 * air - 0.16 * on * (1 - air) ** 4) * w;
  for (const i of PAIR) {
    const flick = sin(t * 15 + i * 2) * 0.05;
    mitt1(i, w, 0.88 + flick, 1.98 + 0.16 * air, 0.05, -1.35, -0.15 + flick, 0.3);
    fingers(i, w, air > 0.5 ? 'flat' : 'fist');
    boot1(i, w * air, 0.24, 0.05, 0.06 * (i ? 1 : -1), 0.4, 0.4);
  }
  P.hx -= 0.16 * w;
  P.roll += 0.07 * sin(PI * k) * w * (k < 3);
}

// Then one thumb for you.
function thumbUp(P, { mitt1, fingers }, t, w, clock) {
  const snap = beat(t, 1.74, 1.88, 1.92, 2.1);
  mitt1(1, w, 1.0, 0.84 + 0.09 * snap + 0.015 * sin(clock * 3), 0.32, -0.05, 0.35, PI / 2 - 0.1);
  fingers(1, w, 'up');
  P.ms1 += 0.16 * snap + 0.1 * w;
  mitt1(0, w, 0.5, 0.62, 0.1, 0.3, 0.6, 0.6);
  fingers(0, w, 'fist');
  P.hz += 0.13 * w;
  P.roll -= 0.05 * w;
  P.lean -= 0.07 * w;
  P.sq += 0.04 * w + 0.05 * snap;
}

// Promotion. It lands, and he is somebody else.
export function win(P, words, me, { age }) {
  const { to, mitt1, fingers, mood } = words,
    t = age - CROWN_AT;
  awaitCrown(P, words, age);
  if (t < 0) return;
  // The weight of it.
  const thud = beat(t, -0.01, 0.04, 0.09, 0.26),
    pop = beat(t, 0.2, 0.3, 0.32, 0.45);
  P.sq += -0.3 * thud + 0.1 * pop;
  P.hup -= 0.05 * thud;
  to('strain', 1, thud);
  both(mitt1, 1 - ease((t - 0.12) / 0.12), R + 0.1, 0.95, 0.12, -0.5, -0.2, 0.3);
  both(fingers, 1 - ease((t - 0.1) / 0.1), 'flat');
  const cheer = beat(t, 0.24, 0.34, 1.55, 1.8),
    thumb = ease((t - 1.72) / 0.16);
  cheerOn(P, words, t, cheer, me.reduce);
  thumbUp(P, words, t, thumb, me.clock);
  P.mask = max(cheer, thumb);
  P.brow = -0.6 * P.mask;
  // The crown gets the middle, so the blade flies out beside it.
  P.front = P.mask;
  P.baz += 0.5 * P.mask;
  P.bel -= 0.3 * P.mask;
  P.bess += 0.5 * P.mask;
  P.long = 0.2 * P.mask;
  mood('happy', max(cheer, ease((t - 1.8) / 0.07) * (1 - ease((t - 3.1) / 0.1) * (sin(t * 1.3) > 0))));
  P.wink = beat(t, 2.04, 2.12, 2.95, 3.05);
}
