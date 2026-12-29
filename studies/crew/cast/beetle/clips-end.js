// His end. It builds up, and then he comes apart; the fans have not heard about it.
import { PI, abs, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { Q, TOUCH } from './numbers.js';
import { fall, foot } from './pose.js';
import { BURST } from './times.js';
const { exp } = Math;

// It builds: a rattle; the cases jump, left, right, left, right, higher each time; the horns shake out of step, the feet drum; and in the last .08 s everything is sucked in.
export function shiver(P, t, now, calm) {
  const { F } = P,
    u = clamp01(t / BURST),
    q = clamp01((t - BURST + 0.11) / 0.07),
    suck = q * (2 - q),
    on = 1 - suck,
    kick = (a, big) => (t > a ? big * tween(t, a, a + 0.03) * exp(-(t - a) * 11) : 0),
    g = u ** 1.3 * calm * on;
  P.shake = (0.3 + 1.8 * u) * on;
  const jump = kick(0.1, 0.35) - kick(0.19, 0.5) + kick(0.28, 0.7) - kick(0.38, 0.9);
  P.cL = (0.05 + kick(0.1, 0.5) + kick(0.28, 1.0)) * on;
  P.cR = (0.05 + kick(0.19, 0.7) + kick(0.38, 1.3)) * on;
  P.y += -0.3 * tween(t, 0, 0.1) + (0.15 + 0.75 * u * u) * tween(t, 0.06, 0.3) + 0.15 * abs(jump) * on - 1.0 * suck;
  P.rz += 0.13 * jump * on * calm;
  P.rx += -0.14 * u * on + 0.06 * suck;
  P.k = 0.1 - 0.45 * u * on + 0.3 * g * sin(t * 47) + 0.5 * suck;
  P.qL = mix(0.06 + 1.0 * g * abs(sin(t * 29)), TOUCH, suck);
  P.qR = mix(0.06 + 1.0 * g * abs(sin(t * 23 + 1)), TOUCH, suck);
  P.hood = 0.5 * g * abs(sin(t * 31)) + 0.45 * suck;
  P.hx = 0.25 * u * on - 0.75 * suck;
  P.hrz = 0.1 * g * sin(t * 41);
  for (let i = 0; i < 4; i++) {
    const b = max(0, sin(t * 34 + [0, 3.14, 4.4, 1.3][i])) * tween(t, 0.08, 0.2) * on;
    foot(P, i, 0.12 * b, (0.35 + 0.8 * u) * b, 0.2 * b, -0.4 * b * u);
  }
  F.mood = suck > 0.3 ? 'grit' : 'shock';
  F.glow = u * u;
  F.brow = 1;
  P.fan = 40 * u;
}

export const SPOTS = {
  caseL: [[5.0, -3.2], Q(-0.35, 0.9, 0.5), 9.5, [2, 1, 5]],
  caseR: [[-5.0, -2.4], Q(0.2, -0.7, PI * 0.96), 10.5, [1, -1, 4]],
  hood: [[-2.9, 4.6], Q(-1.9, 0.7, 0), 11, [7, 1, 0]],
  head: [[-1.2, 4.7], Q(-0.35, -0.25, 1.25), 6, [-6.0, 0, 0]],
  yoke: [[0.6, -4.9], Q(-1.2, 0.15, 0), 9, [0, 0, 0]],
  hornL: [[5.2, 1.9], Q(-PI / 2, 0, 0).premultiply(Q(0, -0.4, 0)), 12.5, [3, 5, -6]],
  hornR: [[-4.6, 1.4], Q(-PI / 2, 0, 0).premultiply(Q(0, 2.2, 0)), 13.5, [2, -4, 7]],
  thighFL: [[2.6, 5.0], Q(0, 0.4, PI / 2), 8, [3, 0, 6]],
  thighFR: [[-5.9, 3.7], Q(0, 1.2, PI / 2), 9, [5, 0, 4]],
  thighBL: [[6.7, -0.5], Q(0, 2.4, PI / 2), 9, [1, 0, 7]],
  thighBR: [[-2.4, -5.6], Q(0, 0.3, PI / 2), 10, [6, 0, 2]],
  shinFL: [[4.0, 4.4], Q(0, 1.9, PI / 2), 10, [2, 0, 6]],
  shinFR: [[-1.2, 6.1], Q(0, 0.2, PI / 2), 11, [4, 0, 6]],
  shinBL: [[2.7, -5.3], Q(0, 1.1, PI / 2), 11, [5, 0, 1]],
  shinBR: [[-6.7, -0.4], Q(0, 2.8, PI / 2), 8, [4, 0, 3]],
  footFL: [[2.3, 6.3], Q(0, 0, 0), 7, [6.28, 0, 0]],
  footFR: [[-4.4, 5.4], Q(PI * 0.62, 0.5, 0), 8, [6, 0, 3]],
  footBL: [[5.6, 4.6], Q(0, 0.6, 0), 9, [0, 0, 6.28]],
  footBR: [[-5.6, -5.0], Q(PI, 0.6, 0), 10, [4, 0, 3]],
};
export function die(him, t) {
  const { P } = him,
    { t: now, F, calm } = P;
  shiver(P, min(t, BURST), t < BURST ? now : 0, calm);
  if (t < BURST) return;
  const s = t - BURST;
  P.gone = 3;
  P.loose = {};
  P.shake = 0;
  P.fan = 34;
  F.mood = 'ko';
  F.glow = exp(-s * 3);
  F.brow = 0;
  for (const n in SPOTS) {
    const [xz, q, v, spin] = SPOTS[n];
    P.loose[n] = { s, v: v * (him.asked.reduce ? 0.7 : 1), spin, to: [xz, q] };
  }
  // The tub drops on its belly and stays.
  P.y = mix(P.y, -1.7, fall(s, 0, 0.22));
  P.ry = 2.45 * ease(s / 0.75);
  P.rx = 0;
  P.rz = 0.07 * ease(s / 0.2);
}
