// What they do to each other when there is nobody else to do it to.
import { ease, hop, mix } from '../../../core/math.js';
import { climb, does, feels, lay, over, tumble } from './script.js';

const { sin, cos, PI } = Math;

// The two who call him, in front of him and behind: where they stand, and how
// far into a turn the girder finds them, there and back.
const AT = 1.2;
const CALLERS = [{ a: -0.3, there: 0.515, back: 0.32 }, { a: 2.2, there: 0.376, back: 0.392 }];

// "Oi!" He turns round. He always turns round.
export const girder = {
  time: 13,
  foes: ['boing', 'boing', 'boing'],
  cues: [[0.1, 'laugh', 1], [1, 'notice', 0], [1.76, 'knock', 2], [1.9, 'knock', 1], [2.6, 'gasp', 0], [5.2, 'laugh', 1], [6, 'notice', 0], [6.36, 'hop', 2], [6.5, 'hop', 1], [7.6, 'laugh', 2], [8.37, 'knock', 1], [8.43, 'knock', 2], [9.4, 'gasp', 0]],
  play(t, foe, hum, prop) {
    const R = 2.35;
    // Once round, once back to where he was, and once more by surprise.
    const g = PI * (ease(over(t, 1.4, 2.4)) + ease(over(t, 6.3, 7.3)) - 2 * ease(over(t, 8.1, 9)));
    const yaw = AT + g;
    const bob = 0.05 * Math.abs(sin(t * 9));
    if ((t > 1 && t < 1.4) || (t > 5.9 && t < 6.3)) feels(foe, 0, 0, 0, yaw, 'notice', t < 2 ? t - 1 : t - 5.9);
    else if ((t > 2.6 && t < 3.15) || (t > 9.4 && t < 9.95)) feels(foe, 0, 0, 0, yaw, 'gasp', t < 4 ? t - 2.6 : t - 9.4);
    else does(foe, 0, 0, 0, 0, yaw, 'idle', 0, 1);
    const jump = 0.2 * (hop(over(t, 2.6, 3.15)) + hop(over(t, 9.4, 9.95)));
    lay(prop, 'girder', 0, 1.55 + bob + jump, 0, yaw - PI / 2);
    for (let i = 0; i < 2; i++) {
      const c = CALLERS[i];
      const dx = sin(c.a);
      const dz = cos(c.a);
      const x = R * dx;
      const z = R * dz;
      const me = Math.atan2(-x, -z);
      const hit = 1.38 + c.there;
      const duck = 6.3 + c.there;
      const again = 8.08 + 0.9 * c.back;
      const n = i + 1;
      if (t < hit) feels(foe, n, x, z, me, 'laugh', t + i * 0.4);
      else if (t < hit + 1.3) tumble(foe, n, x, z, dx, dz, me, (t - hit) / 1.3);
      else if (t < 3.9 + i * 0.35) does(foe, n, x + dx * 1.7, -14, z + dz * 1.7, me, 'idle');
      else if (t < 4.7 + i * 0.35) climb(foe, n, x, z, dx, dz, me, (t - 3.9 - i * 0.35) / 0.8);
      else if (t < 5.95) feels(foe, n, x, z, me, 'laugh', t - 4.7);
      else if (t < 7.45) {
        // They have seen this one. Up, and it goes by underneath.
        const u = over(t, duck - 0.32, duck + 0.32);
        does(foe, n, x, 1.9 * hop(u), z, me, u > 0 && u < 1 ? 'ouch' : 'idle', 0.4);
      } else if (t < again) feels(foe, n, x, z, me, 'laugh', t - 7.45);
      else if (t < again + 1.3) tumble(foe, n, x, z, dx, dz, me, (t - again) / 1.3);
      else if (t < 11 + i * 0.35) does(foe, n, x + dx * 1.7, -14, z + dz * 1.7, me, 'idle');
      else if (t < 11.8 + i * 0.35) climb(foe, n, x, z, dx, dz, me, (t - 11 - i * 0.35) / 0.8);
      else feels(foe, n, x, z, me, 'fume', t - 11.85 - i * 0.2);
    }
  },
};

// Rock, paper, scissors. They have one hand between them, and it is a hammer.
export const rock = {
  time: 11.8,
  foes: ['bonk', 'bonk'],
  cues: [[0.4, 'tap', 0], [1.2, 'tap', 1], [2, 'clink', 0], [2.5, 'gasp', 0], [3.6, 'tap', 0], [4.4, 'tap', 1], [5.2, 'clink', 0], [5.7, 'gasp', 1], [6.4, 'fume', 0], [8.15, 'slam', 0], [8.3, 'ouch', 1], [9.95, 'laugh', 0], [10, 'laugh', 1]],
  play(t, foe) {
    const X = 1.75;
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      const yaw = -d * 1.15;
      const x = d * X;
      const u = t < 3.2 ? t : t - 3.2;
      if (t < 5.6 && u < 2.4) does(foe, i, x, 0, 0, yaw, 'poke', (u % 0.8) / 0.8);
      else if (t < 5.6 || t < 6.35) feels(foe, i, x, 0, yaw, 'gasp', (t < 3.2 ? t - 2.4 : t - 5.6) * 0.7);
      else if (t < 7.3) feels(foe, i, x, 0, yaw, 'fume', t - 6.35);
      else if (t < 8) does(foe, i, x, 0, 0, yaw, 'wind', (t - 7.3) / 0.7);
      else if (t < 8.24) does(foe, i, x, 0, 0, yaw, 'strike', (t - 8) / 0.24);
      else if (t < 9.94) feels(foe, i, x, 0, yaw, 'stun', t - 8.24);
      else if (t < 11.6) feels(foe, i, x, 0, yaw, 'laugh', t - 9.94);
      else does(foe, i, x, 0, 0, yaw, 'poke', 0);
    }
  },
};

// Will he, will he not. He will not. He will.
export const sneeze = {
  time: 11.6,
  foes: ['achoo', 'boing', 'boing', 'boing'],
  cues: [[0.3, 'ah', 0], [0.8, 'panic', 2], [1.1, 'ah', 0], [2.6, 'laugh', 1], [2.8, 'laugh', 3], [4.3, 'ah', 0], [4.8, 'achoo', 0], [4.9, 'knock', 1], [5, 'knock', 2], [5.1, 'knock', 3], [7, 'gasp', 0], [9.6, 'fume', 2], [10, 'laugh', 0]],
  play(t, foe) {
    const ax = 2.3;
    const yaw = -PI / 2 + 0.8;
    if (t < 1.7) does(foe, 0, ax, 0, 0, yaw, 'wind', 0.57 * t / 1.7);
    else if (t < 4.2) does(foe, 0, ax, 0, 0, yaw, 'idle');
    else if (t < 4.8) does(foe, 0, ax, 0, 0, yaw, 'wind', 0.6 + 0.4 * (t - 4.2) / 0.6);
    else if (t < 5.4) does(foe, 0, ax, 0, 0, yaw, 'strike', (t - 4.8) / 0.6);
    else if (t < 7) does(foe, 0, ax, 0, 0, yaw, 'recover', (t - 5.4) / 1.6);
    else if (t < 7.6) feels(foe, 0, ax, 0, yaw, 'gasp', t - 7);
    else if (t < 9.9) does(foe, 0, ax, 0, 0, yaw, 'idle');
    else feels(foe, 0, ax, 0, yaw, 'laugh', t - 9.9);
    for (let i = 1; i < 4; i++) {
      const x = 1.35 - i * 1.15;
      const z = i === 2 ? 0.5 : -0.15;
      const me = 1.05;
      const gone = 4.8 + i * 0.09;
      const back = 7.2 + i * 0.4;
      if (t < 0.4) does(foe, i, x, 0, z, me, 'idle');
      else if (t < 0.95) feels(foe, i, x, z, me, 'gasp', t - 0.4);
      else if (t < 2.1) feels(foe, i, x, z, me, 'panic', t - 0.95);
      else if (t < 2.4 + i * 0.1) does(foe, i, x, 0, z, me, 'idle');
      else if (t < 4.6) feels(foe, i, x, z, i === 2 ? me : mix(me, 0.4, ease(over(t, 2.4 + i * 0.1, 2.65 + i * 0.1)) - ease(over(t, 4.35, 4.6))), 'laugh', t - 2.4 + i * 0.5);
      else if (t < gone) does(foe, i, x, 0, z, me, 'gasp', 0.3);
      else if (t < gone + 1.4) tumble(foe, i, x, z, -1, 0.15 * (i - 2), me, (t - gone) / 1.4);
      else if (t < back) does(foe, i, x, -14, z + 2.4, me, 'idle');
      else if (t < back + 0.8) climb(foe, i, x, z, 0, 1.2, me, (t - back) / 0.8);
      else if (t < 9.4) does(foe, i, x, 0, z, me, 'idle');
      else if (t < 10.35) feels(foe, i, x, z, me, 'fume', t - 9.4);
      else does(foe, i, x, 0, z, me, 'idle');
    }
  },
};
