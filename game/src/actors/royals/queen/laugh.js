// The laugh, one row for every pose. The third HO is the one that gets away.
import { clamp01, mix } from '../../../core/math.js';
import { LAUGH } from '../../../game/beats.js';
import { max } from '../../kit/curves.js';
import { track } from '../../kit/track.js';
import { lerp3 } from './rest.js';

const {
  fan: flick,
  breath,
  ho: [one, two, three],
  hold,
  snap,
  land,
} = LAUGH;
const KEY = [
  // time      lean  tilt  sq   lift  tower open h1   h2   h3   crown tip  cheek fan  sway  roll  mood
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'idle'],
  [flick, 0.04, 0.1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0.1, 0.05, 'sly'],
  [0.12, 0.04, 0.08, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0.1, 0.05, 'sly'],
  [breath, 0.3, 0.3, 0.55, 0, 0.1, 1, 0, 0, 0, 0, 0, 0.3, 0.1, 0.12, 0.04, 'gasp'],
  [one - 0.035, 0, -0.05, -0.1, 0, 0.08, 1, 0.02, 0.02, 0.02, 0, 0, 1, 0, -0.1, -0.06, 'gasp'],
  [one, -0.18, -0.42, 0.2, 0, -0.05, 1, 0.22, 0.04, 0.02, 0.02, 0, 1, 0, -0.16, -0.08, 'ho'],
  [mix(one, two, 0.55), -0.1, -0.3, -0.1, 0, 0.06, 1, 0, 0.1, 0.04, 0.04, 0, 1, 0, -0.08, -0.06, 'hoo'],
  [two, -0.25, -0.56, 0.24, 0, -0.07, 1, 0.1, 0.32, 0.1, 0.08, 0, 1, -0.1, -0.18, -0.1, 'ho'],
  [mix(two, three, 0.55), -0.14, -0.36, -0.12, 0, 0.06, 1, 0, 0.02, 0.14, 0.1, 0, 1, -0.1, -0.08, -0.06, 'hoo'],
  [three, -0.34, -0.66, -0.2, 0.04, -0.1, 1, 0.3, 0.42, 0.56, 0.5, -0.16, 1, -0.4, -0.12, -0.08, 'HO'],
  [three + 0.06, -0.38, -0.74, -0.2, 0.06, -0.12, 1, 0.24, 0.34, 0.46, 1.15, -0.24, 1, -0.5, -0.12, -0.08, 'HO'],
  [hold - 0.035, -0.4, -0.76, -0.2, 0.07, -0.13, 1, 0.22, 0.32, 0.44, 1.35, -0.28, 1, -0.5, -0.1, -0.08, 'HO'],
  [hold, -0.36, -0.6, -0.2, 0.07, -0.16, 1, 0.1, 0.1, 0.12, 1.3, -0.36, 0, -1, 0.06, 0.06, 'shock'],
  [snap, 0.26, 0.2, 0.45, 0, 0.16, 0.1, 0, 0, 0, 1.25, 0, 0.1, 0.2, 0.1, 0.06, 'pout'],
  [land, 0.1, 0.06, 0.3, 0, 0.04, 0, 0, 0, 0, 0, 0, 0, 0, 0.08, 0.04, 'blink'],
  [land + 0.05, 0, 0, -0.06, 0, 0, 0, 0, 0, 0, 0.06, 0, 0, 0, 0.04, 0.02, 'idle'],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'idle'],
];
const CHANNELS = ['lean', 'tilt', 'squash', 'lift', 'tower', 'open', 'ho1', 'ho2', 'ho3', 'crownUp', 'tip', 'cheek', 'fanUp', 'sway', 'roll'];
const MOOD = CHANNELS.length + 1;
const now = new Float64Array(CHANNELS.length),
  v = {};

export function laugh(t, p, c, nod) {
  const mood = track(KEY, p, now)[MOOD];
  CHANNELS.forEach((name, i) => (v[name] = now[i]));
  const f = max(0, v.fanUp),
    low = max(0, -v.fanUp),
    cheek = max(0, v.cheek),
    fling = v.tip < -0.2 ? clamp01((-v.tip - 0.2) * 7) : 0;
  const hand = lerp3([0.66, -0.15, 0.3], [0.8, 0.98 - 0.3 * (v.tilt + 0.3), 0.34 + 0.6 * (v.tilt + 0.3)], cheek);
  return {
    ...v,
    mood,
    nod: nod * (1 - clamp01(p * 6) + clamp01(p * 8 - 7)),
    pop: [v.ho1, v.ho2, v.ho3],
    hand: lerp3(hand, [1.25, 0.95, 0.1], fling),
    handRot: lerp3(lerp3([0, 0, 2.6], [0.05, -0.15, 0.5], cheek), [0, 0, -0.9], fling),
    pole: [1, -0.75, -0.1],
    fanAt: lerp3(lerp3([-1.0, 0.12, 0.3], [-0.28, 0.52, 0.8], f), [-1.3, 0.75, 0.0], low),
    fanRot: lerp3(lerp3([0.1, 0.35, 0.5], [0.05, 0.25, -0.05], f), [-0.3, 0.2, 1.1], low),
    crownRoll: -0.16 + v.crownUp * 0.5,
    ears: max(0, v.ho1 + v.ho2 + v.ho3) * 0.6,
  };
}
