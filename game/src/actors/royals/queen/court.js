// Her temper, for everybody in earshot.
import { PI, sin, abs, beat } from '../../kit/curves.js';
import { REST, calm, lerp3 } from './rest.js';

export function fan(t, p, c, nod) {
  const still = calm(c);
  // The fan smiles. She does not.
  const fume = still * sin(t * 38) * 0.02;
  return {
    nod,
    open: 1,
    mood: 'rage',
    fanAt: [-0.12, 0.62, 0.86],
    fanRot: [0, 0.12, -0.1 + fume],
    lean: 0.06,
    tilt: 0.03,
    roll: fume,
    hand: [0.72, -0.12, 0.2],
    handRot: [0, 0, 2.8],
    pole: [1, 0.1, -0.4],
    pop: [0.03, 0.05, 0.08].map((h) => h * (0.5 + 0.5 * abs(sin(t * 19))) * still),
  };
}

export function point(t, p, c, nod) {
  const a = beat(p, 0, 0.16, 0.72, 1),
    jab = a * abs(sin(p * PI * 4)) * 0.12;
  return {
    ...REST,
    nod,
    open: 1 - a,
    mood: a > 0.4 ? 'sly' : 'idle',
    lean: 0.16 * a,
    sway: -0.12 * a,
    squash: -0.12 * a,
    hand: lerp3(REST.hand, [0.95 + jab, 0.72, 1.15 + jab], a),
    handRot: lerp3(REST.handRot, [1.5, 0.5, 0], a),
    pole: [1, -0.4, 0],
  };
}

export function scold(t, p, c, nod) {
  const still = calm(c);
  const a = beat(p, 0, 0.1, 0.84, 1),
    stamp = still * abs(sin(p * PI * 6));
  return {
    nod,
    mood: 'rage',
    open: 1 - a,
    lean: 0.3 * a,
    tilt: 0.05 * a,
    squash: 0.2 * stamp * a,
    sway: 0.08 * sin(p * 40) * still * a,
    hand: lerp3(REST.hand, [0.95, 0.6 + 0.35 * stamp, 0.75], a),
    handRot: lerp3(REST.handRot, [0.3, 0, -0.2], a),
    fanAt: lerp3(REST.fanAt, [-0.95, 0.5 + 0.4 * (1 - stamp), 0.6], a),
    fanRot: [0.3 * a, 0, 0.3],
    pop: [0.05 * stamp, 0.1 * stamp, 0.16 * stamp],
    tower: 0.08 * a,
    crownUp: 0.22 * stamp * a,
  };
}

export function gasp(t, p, c, nod) {
  const a = beat(p, 0, 0.08, 0.9, 1);
  return {
    nod,
    mood: 'shock',
    open: 1,
    lean: -0.12 * a,
    tilt: -0.1 * a,
    squash: -0.2 * a,
    hand: lerp3(REST.hand, [0.3, 0.62, 0.72], a),
    handRot: lerp3(REST.handRot, [0, -0.4, 0.5], a),
    pole: [1, -0.6, 0],
    fanAt: lerp3(REST.fanAt, [-1.2, 0.7, 0.2], a),
    fanRot: [0, 0.2, 0.8],
    pop: [0.06 * a, 0.12 * a, 0.2 * a],
    crownUp: 0.4 * a,
  };
}
