// What every bully feels in the same way: the same joke, told by a hammer, a
// tower or a beanie. A rig hands over its body and adds its own limbs on top.
import { ease } from '../../core/math.js';
import { PI, abs, beat, cos, sin } from './curves.js';

// In the units of his own body. `on` is set while he laughs, `ha` and `back`
// say how: with every ha, and with his head back or doubled over.
const F = { on: 0, ha: 0, back: 0, hop: 0, squash: 0, lean: 0, roll: 0, look: 0, mood: '' };

const FEELINGS = {
  // Head back for the big one, then doubled over and pointing.
  laugh(t, p, c, calm, rate, size) {
    F.on = 1;
    F.ha = abs(sin(t * rate)) * size;
    F.back = 0.5 + 0.5 * sin(t * 3.7);
    F.lean = (-0.24 * F.back + 0.2 * (1 - F.back)) * size - 0.05 * F.ha;
    F.squash = 0.1 * F.ha - 0.05 * size;
    F.hop = 0.09 * F.ha * calm;
    F.roll = 0.07 * sin(t * 3.7 + 1) * size;
    F.mood = sin(t * rate * 2) > -0.2 ? 'haha' : 'chuckle';
  },
  notice(t, p, c) {
    const up = beat(p, 0.02, 0.2, 0.5, 0.95),
      rush = c.extra.rush;
    F.squash = 0.2 * beat(p, 0, 0.05, 0.07, 0.18) - (rush ? 0.26 : 0.14) * up;
    F.lean = (rush ? -0.26 : 0.1) * up;
    F.mood = rush || p < 0.45 ? 'shock' : 'smug';
  },
  gasp(t, p) {
    const up = beat(p, 0, 0.16, 0.6, 1);
    F.squash = -0.2 * up;
    F.lean = -0.17 * up;
    F.look = 0.6 * sin(p * PI * 3) * up;
    F.mood = 'shock';
  },
  // Nobody left. Nobody left. Left, right, left.
  panic(t, p, c, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
      turn = (t * 1.9) % 1;
    F.look = on * 0.62 * (ease(turn / 0.16) - ease((turn - 0.5) / 0.16) - 0.5) * 2;
    F.roll = 0.035 * sin(t * 47) * on * calm;
    F.squash = (0.05 + 0.05 * sin(t * 31)) * on;
    F.hop = 0.1 * abs(sin(t * 17)) * on * calm;
    F.lean = -0.08 * on;
    F.mood = (t * 3) % 1 < 0.6 ? 'shock' : 'stun';
  },
  // Three stamps.
  fume(t, p, c, calm) {
    const up = beat(p, 0.08, 0.2, 0.22, 0.3) + beat(p, 0.38, 0.5, 0.52, 0.6) + beat(p, 0.66, 0.78, 0.8, 0.88);
    const land = beat(p, 0.27, 0.31, 0.33, 0.4) + beat(p, 0.57, 0.61, 0.63, 0.7) + beat(p, 0.85, 0.89, 0.9, 0.98);
    F.hop = 0.26 * up;
    F.squash = 0.17 * land - 0.07 * up;
    F.lean = 0.14 * beat(p, 0, 0.1, 0.85, 1);
    F.roll = 0.05 * sin(t * 38) * calm * beat(p, 0, 0.1, 0.8, 1);
    F.mood = up > 0.4 ? 'grit' : 'angry';
  },
  // Overhead, against his will, and he wants somebody's name.
  held(t) {
    const u = (t * 1.7) % 1;
    F.roll = 0.1 * sin(t * 13);
    F.squash = 0.05 * sin(t * 21);
    F.look = 0.35 * sin(t * 5.2);
    F.mood = u < 0.45 ? 'bellow' : u < 0.7 ? 'stun' : 'angry';
  },
  thrown() {
    F.mood = 'shock';
  },
  ouch(t, p, c) {
    const hit = beat(p, -0.02, 0.06, 0.24, 1),
      a = c.extra.from || 0;
    F.lean = 0.42 * hit * cos(a);
    F.roll = -0.42 * hit * sin(a);
    F.squash = 0.2 * beat(p, -0.01, 0.02, 0.1, 0.4) - 0.12 * beat(p, 0.15, 0.35, 0.45, 0.8);
    F.mood = 'stun';
  },
};

// `rate` is how fast he laughs, `size` how much of him joins in. The answer is
// the same object every time, so use it before the next one asks.
export function feel(t, k, p, c, rate = 11, size = 1) {
  F.on = F.ha = F.back = F.hop = F.squash = F.lean = F.roll = F.look = 0;
  F.mood = '';
  FEELINGS[k]?.(t, p, c, c.reduce ? 0.35 : 1, rate, size);
  return F;
}
