// Her duel: how she winds up, the four tricks and what they do to her.
import { ease, clamp01 } from '../../../core/math.js';
import { PI, sin, cos, abs } from '../../kit/curves.js';
import { REST, calm, lerp3 } from './rest.js';

export function wind(t, p, c, nod) {
  const still = calm(c);
  const a = ease(p / 0.6),
    trick = c.extra.act,
    shake = still * sin(t * 46) * 0.03 * clamp01((p - 0.68) / 0.1);
  if (trick === 'gust')
    return {
      nod,
      mood: 'rage',
      open: 1,
      lean: -0.18 * a,
      turn: -0.7 * a,
      squash: 0.15 * a,
      roll: shake,
      fanAt: lerp3(REST.fanAt, [-1.25, 0.75, -0.35], a),
      fanRot: lerp3(REST.fanRot, [-0.4, -0.5, 0.6], a),
      hand: lerp3(REST.hand, [0.8, 0.6, 0.8], a),
    };
  if (trick === 'shriek')
    return {
      nod,
      mood: 'gasp',
      open: 1,
      lean: -0.3 * a,
      tilt: -0.35 * a,
      squash: 0.5 * a,
      roll: shake,
      pop: [0.05 * a, 0.1 * a, 0.16 * a],
      hand: lerp3(REST.hand, [0.5, 0.8, 0.4], a),
      fanAt: lerp3(REST.fanAt, [-0.6, 0.8, 0.4], a),
    };
  if (trick === 'rush')
    return {
      nod,
      mood: 'rage',
      open: 1 - a,
      lean: 0.2 * a,
      roll: shake,
      hand: lerp3(REST.hand, [0.5, 0.75, 1.2], a),
      handRot: [1.5 * a, 0, 0],
      fanAt: lerp3(REST.fanAt, [-0.9, 0.9, -0.2], a),
      fanRot: [-0.5 * a, 0, 0.3],
    };
  return {
    nod,
    mood: 'sly',
    open: 1,
    squash: 0.35 * a,
    turn: -1.1 * a,
    roll: shake,
    hand: lerp3(REST.hand, [1.0, 0.95, 0.1], a),
    handRot: [0, 0, -0.7 * a],
    fanAt: lerp3(REST.fanAt, [-1.05, 0.8, 0.1], a),
    fanRot: [0, 0.2, 0.6],
  };
}

export function waltz(t, p) {
  return {
    mood: 'sly',
    open: 1,
    lift: 0.12 * abs(sin(p * PI * 6)),
    squash: -0.25,
    roll: 0.1 * sin(p * PI * 6),
    hand: [1.15, 0.55, 0],
    handRot: [0, 0, -1.3],
    fanAt: [-1.2, 0.5, 0],
    fanRot: [0, 0, 1.3],
    pop: [0.03, 0.06, 0.1],
    sway: 0.12,
  };
}

// Four feet under her and none of them hers.
export function rush(t, p, c, nod) {
  const j = abs(sin(t * 17));
  return {
    nod,
    mood: 'ho',
    lift: 0.1 * j,
    lean: 0.22,
    roll: 0.05 * sin(t * 17),
    hand: [0.5, 0.8 + 0.1 * j, 1.2],
    handRot: [1.5, 0, 0],
    fanAt: [-0.9, 1.0, -0.1],
    fanRot: [-0.5, 0, 0.3],
    pop: [0.03 * j, 0.06 * j, 0.1 * j],
  };
}

export function pant(t, p, c, nod) {
  const j = abs(sin(t * 7));
  return {
    nod,
    mood: 'pout',
    open: 1,
    lift: 0.1 * j,
    roll: 0.05 * sin(t * 7),
    hand: [0.72, -0.12, 0.2],
    handRot: [0, 0, 2.8],
    fanAt: [-0.5, 0.4, 0.7],
    fanRot: [0, 0.2, 0.3 * sin(t * 13)],
    pop: [0.03 * j, 0.06 * j, 0.1 * j],
  };
}

export function gust(t, p) {
  const a = 1 - ease((p - 0.5) / 0.5);
  return {
    mood: 'rage',
    open: 1,
    lean: 0.28 * a,
    turn: 0.5 * a,
    squash: -0.1 * a,
    fanAt: lerp3(REST.fanAt, [-0.3, 0.5, 1.0], a),
    fanRot: lerp3(REST.fanRot, [0.9, 0.2, 0], a),
    hand: lerp3(REST.hand, [0.9, 0.2, -0.5], a),
  };
}

export function shriek(t, p, c) {
  const still = calm(c);
  const u = (p / 0.36) % 1,
    a = 1 - ease(u / 0.7);
  return {
    mood: p < 0.95 ? 'HO' : 'pout',
    open: 1,
    lean: 0.3 * a,
    tilt: -0.2 * a,
    squash: 0.1 - 0.2 * a,
    pop: [0.08 * a, 0.16 * a, 0.26 * a],
    crownUp: 0.2 * a,
    hand: [1.1, 0.7, 0.2],
    handRot: [0, 0, -0.8],
    fanAt: [-1.2, 0.7, 0.2],
    fanRot: [0, 0.2, 0.9],
    roll: 0.03 * sin(t * 50) * still,
  };
}

export function dizzy(t, p, c) {
  const still = calm(c);
  // The room goes on dancing. The boxes come down to where he can reach.
  const tug = c.extra.tug || 0,
    r = 0.17 * (1 - 0.6 * tug) * still;
  return {
    mood: tug > 0.15 ? 'shock' : 'gasp',
    open: 0.45,
    lean: 0.42 + 0.4 * r * cos(t * 4.2) + 0.12 * tug,
    tilt: 0.22,
    roll: r * sin(t * 4.2),
    sway: r * 1.2 * sin(t * 4.2 + 1),
    tower: 0.12 + 0.12 * tug,
    pop: [0, 0.05 + 0.3 * tug, 0.05 + 0.1 * tug],
    hand: [0.9, 0.1, 0.5],
    handRot: [0, 0, 2.4],
    fanAt: [-1.05, -0.05, 0.5],
    fanRot: [0.6, 0.2, 1.4],
    crownUp: 0.05,
  };
}
