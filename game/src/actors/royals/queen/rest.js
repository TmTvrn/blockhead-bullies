// Fan by the cheek, hand on the hip. Everything else has to wait.
import { mix } from '../../../core/math.js';
import { sin } from '../../kit/curves.js';

export const REST = {
  open: 1,
  sway: 0.07,
  roll: 0.03,
  fanAt: [-1.02, 0.22, 0.36],
  fanRot: [-0.1, 0.35, 0.42],
  hand: [0.62, -0.13, 0.18],
  handRot: [0, 0, 2.7],
  pole: [1, 0.15, -0.3],
};

export const lerp3 = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
// Less of everything that shakes, for who asked for it.
export const calm = (c) => (c.reduce ? 0.25 : 1);

export function idle(t, p, c, nod) {
  const flap = sin(t * 5.2) * 0.1;
  return {
    ...REST,
    nod,
    mood: t % 3.7 < 0.11 ? 'blink' : 'idle',
    sway: 0.07 + 0.03 * sin(t * 1.7),
    squash: 0.03 * sin(t * 2.1),
    fanAt: [-1.02 + 0.03 * flap, 0.22 + 0.03 * sin(t * 2.1), 0.36],
    fanRot: [-0.1, 0.35 + flap, 0.42 + 0.35 * flap],
    crownRoll: -0.16 + 0.02 * sin(t * 1.7),
  };
}
