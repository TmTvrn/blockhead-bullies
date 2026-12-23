// What his hands do to the rest of him: load, swell, hit, clap, and gloat.
import { ease, mix } from '../../../core/math.js';
import { beat, sides } from '../../kit/builder.js';
import { look } from '../parts.js';
import { MITT, PAIR, both } from '../pose.js';

const { PI, sin, abs, max } = Math,
  R = look.reach;

export function carry(P, { to, boot1, mitt1, fingers }, { clock, stride, pace }, h) {
  const w = sin(clock * 6.1) * 0.045 + sin(stride) * 0.05 * pace,
    stand = (1 - pace) * (h.state === 'ground');
  P.sq -= 0.085;
  P.lean -= 0.15 * (1 - 0.4 * pace);
  P.roll += w;
  P.hx -= 0.06;
  P.hz -= 0.7 * w;
  P.gy += 0.02;
  both(boot1, stand, 0.21, 0, 0.04, 0, 0.35);
  both(mitt1, 1, 0.33, 1.86, 0.02, -0.2, 0.25, PI - 0.35);
  both(fingers, 1, 'flat');
  to('slope', -0.3, 1);
  to('lid', 0.1, 1);
  if (h.carry.kind !== 'bully') return;
  // This one kicks. Wide hands, wide stance, quite a grin in the eyes.
  const k = sin(clock * 15) * 0.05;
  P.roll += k;
  P.px += 0.4 * k;
  P.hz -= 1.2 * k;
  P.sq -= 0.04;
  P.smirk = 1;
  both(boot1, 0.6 * stand, 0.27, 0, 0.05, 0, 0.45);
}

// Big Mitts: fists up, chest out, bouncing on his toes.
export function fists(P, { to, mitt1, fingers }, { clock, pace, big }, h) {
  const j = sin(clock * 9);
  for (const i of PAIR) {
    const hop = i ? j : -j;
    P[MITT[i].x] += 0.12 * big;
    P[MITT[i].y] += (0.1 + 0.025 * hop) * big;
    fingers(i, 0.95 * big, 'fist');
    if (h.state === 'ground') mitt1(i, 0.85 * (1 - pace) * big, R + 0.1, 0.8 + 0.045 * hop, 0.26, -0.35, 0.32, 0.75);
  }
  P.py += 0.03 * abs(j) * (1 - pace) * big;
  P.lean -= 0.06 * (1 - pace) * big;
  to('slope', -0.6, big);
  to('lid', 0.14, big);
}

function twinPunch(P, { boot1 }, t, hit, grounded) {
  P.lean += 0.34 * beat(t, -0.02, 0.03, 0.06, 0.15) - 0.42 * beat(t, 0.06, 0.13, 0.18, 0.46);
  P.sq += -0.2 * beat(t, -0.03, 0.02, 0.05, 0.13) + 0.13 * beat(t, 0.05, 0.11, 0.15, 0.36);
  P.pz -= 0.16 * beat(t, 0.04, 0.11, 0.16, 0.45);
  P.hx -= 0.2 * hit;
  if (grounded) {
    boot1(0, hit, 0.22, 0, 0.2, 0, 0.25);
    boot1(1, hit, 0.22, 0, -0.14, 0.25, 0.25);
  }
}

function onePunch(P, { boot1, mitt1, fingers }, pace, i, hit, back, grounded) {
  const d = sides[i];
  P.twist += -d * (0.95 * hit - 0.3 * back);
  P.lean += 0.17 * hit - 0.1 * back;
  P.roll += d * 0.13 * hit;
  P.sq += -0.08 * hit + 0.05 * back;
  P.hy += d * (0.8 * hit - 0.2 * back);
  P.pz += 0.05 * hit - 0.05 * back;
  if (grounded) {
    boot1(i, hit * (1 - pace), 0.16, 0, 0.24, 0, 0.1);
    boot1(1 - i, hit * (1 - pace), 0.17, 0, -0.17, 0.35, 0.35);
  }
  // The hand that stays home winds up for its turn.
  mitt1(1 - i, 0.85 * hit, R - 0.06, 0.78, -0.2, -0.1, 0.3, 0.7);
  fingers(1 - i, hit, 'fist');
}

// The bell is the counterweight: shoulder in, then flung back.
export function punch(P, words, me, h) {
  const twin = abs(h.punch[0] - h.punch[1]) < 0.04 && h.punch[0] < 1,
    grounded = h.state === 'ground';
  for (const i of PAIR) {
    const t = h.punch[i],
      d = sides[i];
    if (t > 0.6 || (twin && i)) continue;
    const hit = beat(t, -0.03, 0.035, 0.075, 0.27),
      back = beat(t, 0.13, 0.26, 0.3, 0.55);
    if (twin) twinPunch(P, words, t, hit, grounded);
    else onePunch(P, words, me.pace, i, hit, back, grounded);
    words.to('slope', -0.65, hit);
    words.to('lid', 0.17, hit);
    P.brow += 0.7 * hit;
    P.baz += 0.9 * d * hit - 0.5 * d * back;
    P.bhook += 0.8 * back;
  }
}

// Knees soft, chin down, arms do the work. Then see if it stuck.
export function clap(P, { to, boot1, mitt1, fingers }, me, h) {
  const t = h.clap,
    hit = beat(t, -0.03, 0.03, 0.1, 0.3),
    ring = beat(t, 0.05, 0.08, 0.1, 0.24) * sin(t * 70);
  P.sq -= 0.15 * hit - 0.05 * ring;
  P.lean += 0.12 * hit - 0.16 * beat(t, 0.05, 0.1, 0.16, 0.4);
  P.hx += 0.1 * hit;
  if (h.state === 'ground') {
    boot1(0, hit, 0.24, 0, 0.13, -0.05, 0.35);
    boot1(1, hit, 0.22, 0, -0.12, 0.1, 0.35);
  }
  const gap = mix(0.62, 0.1, ease(t / 0.05)) + 0.5 * ease((t - 0.17) / 0.16),
    w = 1 - ease((t - 0.2) / 0.2);
  both(mitt1, w, max(gap, 0.14), 0.8, 0.62, -0.55, 0.1, PI / 2);
  both(fingers, w, 'flat');
  to('blink', 1, beat(t, 0.02, 0.05, 0.08, 0.15));
  to('slope', -0.5, hit);
  to('lid', 0.14, hit);
}

// Got it. Chest out, chin up, and a hop he can not quite hide.
export function caught(P, t) {
  const w = beat(t, 0.1, 0.2, 0.5, 0.72);
  P.sq += 0.11 * w - 0.1 * beat(t, 0, 0.03, 0.06, 0.14);
  P.lean -= 0.2 * w;
  P.hx -= 0.16 * w;
  P.py += 0.13 * max(0, sin((PI * (t - 0.14)) / 0.24)) * (t > 0.14 && t < 0.38);
  P.smirk = w;
  P.bel += 0.3 * w;
}
