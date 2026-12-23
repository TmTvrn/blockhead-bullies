// How she leaves: on her own, or with him.
import { ease } from '../../../core/math.js';
import { sin, half, beat } from '../../kit/curves.js';
import { REST, lerp3 } from './rest.js';

export function huff(t, p) {
  // Chin first. The last one comes out wrong and she hides it behind the fan.
  const up = ease(p / 0.16),
    oops = ease((p - 0.56) / 0.04) * (1 - ease((p - 0.86) / 0.1)),
    ho = beat(p, 0.17, 0.2, 0.22, 0.32) + beat(p, 0.33, 0.36, 0.38, 0.48);
  return {
    mood: oops > 0.5 ? 'shock' : ho > 0.4 ? 'ho' : 'pout',
    open: 1,
    lean: -0.12 * up - 0.12 * ho,
    tilt: -0.42 * up + 0.35 * oops - 0.1 * ho,
    squash: 0.15 * ho - 0.12 * oops,
    hand: [0.72, -0.12, 0.2],
    handRot: [0, 0, 2.8],
    pole: [1, 0.1, -0.4],
    fanAt: lerp3(REST.fanAt, [-0.2, 0.85, 0.7], oops),
    fanRot: lerp3(REST.fanRot, [0, 0.1, 0], oops),
    crownUp: 0.12 * ho + 0.2 * oops,
  };
}

export function leave(t, p, c) {
  // The fan is a propeller. Of course it is.
  return {
    mood: 'pout',
    tip: -0.12,
    open: 1,
    tilt: -0.45,
    lean: -0.05,
    sway: 0.05 * sin(t * 6),
    hand: [0.72, -0.12, 0.2],
    handRot: [0, 0, 2.8],
    pole: [1, 0.1, -0.4],
    fanAt: [-0.45, 1.35, 0.1],
    fanRot: [-half, t * 26 * (c.reduce ? 0.2 : 1), 0],
    fanPole: [-1, 0, -0.4],
  };
}

export function gone(t) {
  return {
    mood: 'shock',
    open: 1,
    lean: -0.3,
    tip: -0.35,
    hand: [1.2, 0.9, 0.2],
    handRot: [0, 0, -0.8],
    fanAt: [-1.25, 0.85, 0.1],
    fanRot: [0, 0.2, 1.1 + 0.3 * sin(t * 21)],
    pop: [0.1, 0.2, 0.32],
    crownUp: 0.5,
    sway: 0.2 * sin(t * 13),
  };
}
