// Hums as furniture.
import { ease, hop, mix } from '../../../core/math.js';
import { HOLD } from '../teasing.js';
import { bump, does, feels, is, over } from './script.js';

const { sin, cos, PI } = Math;

// A very good trampoline takes a very deep breath.
export const trampoline = {
  time: 10,
  foes: ['boing', 'boing'],
  hums: 1,
  large: true,
  cues: [[0.5, 'boing', 0], [1, 'boing', 1], [1.5, 'boing', 0], [2, 'boing', 1], [2.5, 'boing', 0], [3, 'boing', 1], [3.5, 'boing', 0], [4.1, 'inhale', 0], [5.2, 'whoosh', 0], [7, 'thump', 0], [7.15, 'thump', 1], [7.4, 'giggle', 0]],
  play(t, foe, hum) {
    const TALL = 1.9;
    const land = t < 4.2 ? bump((t * 2) % 1, 0, 0.34) + bump((t * 2) % 1, 1, 0.34) : t > 9.83 ? bump(t, 10, 0.17) : 0;
    const breath = ease(over(t, 4, 5.05)) * (1 - over(t, 5.15, 5.25));
    const puff = 0.3 * bump(t, 5.27, 0.2);
    const splat = 0.2 * bump(t, 9.5, 0.17);
    const squash = 0.2 * land - 0.3 * breath + puff + splat;
    const top = TALL * (1 - squash) - 0.05;
    const [t0, t1] = [5.2, 7];
    for (let i = 0; i < 2; i++) {
      const d = i ? 1 : -1;
      const late = i * 0.15;
      const u = over(t, t0, t1 + late);
      const yaw = -0.35 * d;
      if (t < 4) does(foe, i, d * 0.4, top, 0, yaw, 'bounce', (t + i * 0.5) % 1);
      else if (t < 5.2) does(foe, i, d * 0.4, top, 0, yaw, t < 4.5 ? 'idle' : 'gasp', (t - 4.5) / 0.7);
      else if (u < 1) does(foe, i, d * mix(0.4, 2.3, u), mix(top, 0, u) + 5.2 * hop(u), 0, yaw, 'thrown', u);
      else if (t < 8.75) does(foe, i, d * 2.3, 0, 0, yaw, 'stun', (t - t1 - late) / (1.75 - late));
      else if (t < 9.2) feels(foe, i, d * 2.3, 0, mix(yaw, -1.3 * d, ease(over(t, 8.75, 8.95))), 'fume', (t - 8.75) * 2);
      else {
        const v = over(t, 9.2 + i * 0.4, 9.5 + i * 0.5);
        does(foe, i, d * mix(2.3, 0.4, v), mix(0, top, v) + 1.1 * hop(v), 0, mix(-1.3 * d, yaw, ease(over(t, 9.2, 9.4))), 'bounce', (t + i * 0.5) % 1);
      }
    }
    // Left. Right. Lovely evening.
    const looks = t > 7 && t < 9 ? 0.7 * sin((t - 7) * PI) : 0;
    is(hum, 0, 0, 0, 0, looks, t < 4 ? 'squashed' : t < 5.2 ? 'strain' : t < 6.9 ? 'hum' : t < 9 ? 'smug' : 'startled', squash, looks * 0.12);
  },
};

// A rolling Hum gathers no Boing.
export const ball = {
  time: 9,
  foes: ['boing'],
  hums: 1,
  cues: [[0.5, 'boing', 0], [1.5, 'boing', 0], [2.5, 'boing', 0], [3.5, 'boing', 0], [4.2, 'ouch', 0], [4.8, 'squeak', 0], [5.3, 'giggle', 0], [7.6, 'fume', 0], [8.8, 'boing', 0]],
  play(t, foe, hum) {
    const x = 1.6 * sin(t * PI / 2);
    if (t < 4) {
      does(foe, 0, x, 0.92 - 0.1 * bump(t % 1, 0.5, 0.15), 0, 0.25, 'bounce', t % 1);
      is(hum, 0, x, 0, 0, 0, 'ball', 0.15 * bump(t % 1, 0.5, 0.15), -x / 0.45);
      return;
    }
    const slip = over(t, 4, 4.35);
    const run = 1.3 + 1.1 * sin(over(t, 4.9, 7.5) * 4 * PI);
    const top = HOLD.boing.toss[1];
    if (t < 4.35) does(foe, 0, 1.3 * slip, mix(0.92, 0, slip) + 0.5 * hop(slip), 0, 0.25, 'ouch', slip * 0.5);
    else if (t < 4.8) feels(foe, 0, 1.3, 0, 0.25, 'gasp', t - 4.35);
    else if (t < 7.5) does(foe, 0, run, 0, 0, 0.25 + 1.1 * cos(over(t, 4.9, 7.5) * 4 * PI) * ease(over(t, 4.8, 5.1)) * (1 - ease(over(t, 7.2, 7.5))), 'panic', ((t - 4.8) / 1.35) % 1);
    else if (t < 8.4) feels(foe, 0, 1.3, 0, 0.25, 'fume', t - 7.5);
    else {
      const u = over(t, 8.4, 8.9);
      does(foe, 0, mix(1.3, 0, u), 0.92 * u + 0.9 * hop(u), 0, 0.25, 'bounce', u < 1 ? 0.2 * u : 0);
    }
    if (t < 4.8) {
      const u = over(t, 4.35, 4.8);
      is(hum, 0, 1.3 * u, top * u + 1.2 * hop(u), 0, 0, 'curious');
    } else if (t < 7.5) is(hum, 0, run, top + 0.12 * Math.abs(sin(t * 8)), 0, 0, 'cheer', 0, 0.15 * sin(t * 8));
    else {
      const u = over(t, 7.8, 8.2);
      is(hum, 0, mix(1.3, 0, u), mix(top, 0, u) + 0.8 * hop(u), 0, 0, t < 8.2 ? 'startled' : 'scared', 0.15 * bump(t, 8.93, 0.1));
    }
  },
};

// The cushion sits on him.
export const cushion = {
  time: 10,
  foes: ['bomb'],
  hums: 1,
  large: true,
  cues: [[0.2, 'thump', 0], [2.8, 'inhale', 0], [4.2, 'whoosh', 0], [5.1, 'ouch', 0], [6.3, 'thump', 0], [6.8, 'panic', 0], [9.7, 'thump', 0]],
  play(t, foe, hum) {
    const breath = ease(over(t, 2.8, 4.05)) * (1 - over(t, 4.15, 4.25));
    const squash = 0.16 * (1 - over(t, 2.7, 3)) * (t < 4) - 0.32 * breath + 0.25 * bump(t, 4.27, 0.2) + (t > 9.5 ? 0.16 * ease(over(t, 9.65, 9.8)) : 0);
    const seat = 1.9 * (1 - squash) - 0.06;
    const out = 2.2;
    if (t < 4.2) does(foe, 0, 0, seat, 0, 0, t > 3 ? 'gasp' : 'idle', (t - 3) / 1.2);
    else if (t < 5.1) {
      const u = (t - 4.2) / 0.9;
      does(foe, 0, 0, mix(seat, 0, u) + 1.8 * hop(u), out * u, 0, 'thrown', u * 0.91);
    } else if (t < 6.3) does(foe, 0, 0, 0, out, 0, 'stun', (t - 5.1) / 1.7);
    else if (t < 8.6) does(foe, 0, 0, 0, out, 0, 'panic', ((t - 6.3) / 1.15) % 1);
    else if (t < 9.1) feels(foe, 0, 0, out, PI * ease(over(t, 8.6, 8.8)), 'fume', (t - 8.6) * 1.8);
    else {
      const u = over(t, 9.1, 9.7);
      does(foe, 0, 0, seat * u + 1.3 * hop(u), out * (1 - u), PI * (1 - ease(u)), 'bounce', 0);
    }
    const on = over(t, 5.7, 6.3);
    const off = over(t, 8.4, 9);
    const z = out * (on - off);
    const BACK = 2;
    if (t < 5.7) is(hum, 0, 0, 0, 0, 0, t < 2.8 ? 'squashed' : t < 4.2 ? 'strain' : 'smug', squash);
    else if (off <= 0) is(hum, 0, 0, BACK * on + 1.3 * hop(on), z, 0, 'smug', on >= 1 ? 0.12 + 0.05 * sin(t * 7) : -0.1, on >= 1 ? 0.06 * sin(t * 7) : 0);
    else is(hum, 0, 0, BACK * (1 - off) + 0.7 * hop(off), z, 0, t < 9 ? 'cheer' : 'startled', squash);
  },
};
