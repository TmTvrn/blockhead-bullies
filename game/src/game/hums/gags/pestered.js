// Hums who are poked, led about and robbed of a hat.
import { ease, hop, mix } from '../../../core/math.js';
import { DIP, offer } from '../teasing.js';
import { bump, does, feels, is, lay, over, spot } from './script.js';

const { sin, cos, max, PI } = Math;

// Tap, tap, tap. Then the peg is next to him, watching too.
export const peg = {
  time: 10.5,
  foes: ['bonk'],
  hums: 1,
  cues: [[0.5, 'tap', 0], [1.5, 'tap', 0], [2.5, 'tap', 0], [3.2, 'gasp', 0], [4.1, 'pop', 0], [6, 'gasp', 0], [6.4, 'pop', 0], [7.2, 'fume', 0], [8.85, 'slam', 0], [9.4, 'giggle', 0]],
  play(t, foe, hum) {
    const front = 0.35;
    const round = ease(over(t, 5.6, 5.95)) - ease(over(t, 6.75, 7.1));
    const yaw = front + PI * round;
    if (t < 3) does(foe, 0, 0, 0, 0, yaw, 'poke', t % 1);
    else if (t < 3.2) does(foe, 0, 0, 0, 0, yaw, 'poke', 0);
    else if (t < 3.75) feels(foe, 0, 0, 0, yaw, 'gasp', t - 3.2);
    else if (t > 6 && t < 6.55) feels(foe, 0, 0, 0, yaw, 'gasp', t - 6);
    else if (t < 7.2) does(foe, 0, 0, 0, 0, yaw, 'idle');
    else if (t < 8.05) feels(foe, 0, 0, 0, yaw, 'fume', (t - 7.2) * 1.1);
    else if (t < 8.7) does(foe, 0, 0, 0, 0, yaw, 'wind', (t - 8.05) / 0.65);
    else if (t < 8.94) does(foe, 0, 0, 0, 0, yaw, 'strike', (t - 8.7) / 0.24);
    else does(foe, 0, 0, 0, 0, yaw, 'recover', (t - 8.94) / 1.56);
    const h = spot('bonk', 'poke', 0, 0, front);
    if (t < 3.6) {
      const taps = t < 0.5 ? 0 : t < 1.5 ? 1 : t < 2.5 ? 2 : 3;
      const since = t < 0.5 ? 9 : (t - 0.5) % 1;
      const sunk = taps && since < 0.12 && t < 2.7 ? taps - 1 + since / 0.12 : taps;
      const gone = 1.1 * ease(over(t, 3.2, 3.55));
      is(hum, 0, h.x, -0.28 * sunk - gone, h.z, front + PI, taps ? 'squashed' : 'scared', 0.3 * max(0, 1 - since / 0.3));
    } else if (t < 6.1) {
      // Beside you.
      const up = ease(over(t, 4, 4.25)) * (1 - ease(over(t, 5.75, 5.95)));
      is(hum, 0, -1.55, mix(-1.95, 0, up), 0.15, front, t < 5.6 ? 'peek' : 'startled', -0.15 * bump(t, 4.25, 0.2), 0.22 * sin(t * 4) * up);
    } else {
      const duck = ease(over(t, 8.55, 8.7)) * (1 - ease(over(t, 9.2, 9.45)));
      const up = ease(over(t, 6.35, 6.6)) * (1 - duck);
      is(hum, 0, h.x, mix(-1.95, 0, up) + 0.18 * hop(over(t, 9.6, 9.9)) + 0.18 * hop(over(t, 9.9, 10.2)), h.z, front + PI * ease(over(t, 7, 7.35)), t < 7.1 ? 'smug' : t < 8.5 ? 'cheer' : t < 10.2 ? 'cheer' : 'scared', -0.15 * bump(t, 6.6, 0.2));
    }
  },
};

// Two dig their heels in. On the way back it is them who do the pulling.
export const gang = {
  time: 12.4,
  foes: ['saw'],
  hums: 2,
  cues: [[0.5, 'clink', 0], [1.5, 'clink', 0], [2.5, 'clink', 0], [3.5, 'clink', 0], [4.7, 'yank', 0], [5, 'giggle', 0], [6.6, 'fume', 0], [7.6, 'panic', 0], [11.4, 'ouch', 0]],
  play(t, foe, hum, prop) {
    const FAR = 5.2;
    // Across the picture, or nobody sees who is on the chain.
    const go = PI / 2 - 0.6;
    const sx = sin(go);
    const sz = cos(go);
    let k = FAR * over(t, 0, 4);
    if (t > 4.7) k = FAR - 0.7 * ease(over(t, 4.7, 5));
    if (t > 7.6) k = mix(FAR - 0.7, 0, over(t, 7.6, 11.2));
    const x = (k - FAR / 2) * sx;
    const z = (k - FAR / 2) * sz;
    const fall = hop(over(t, 4.7, 5.05));
    if (t < 4.7) does(foe, 0, x, 0, z, go, 'march', t < 4 ? t % 1 : ((t - 4) * 2.2) % 1);
    else if (t < 6.4) does(foe, 0, x, 0.5 * fall, z, go, 'stun', (t - 4.7) / 1.7);
    else if (t < 7.6) feels(foe, 0, x, z, go + PI * ease(over(t, 6.4, 6.65)) * (1 - ease(over(t, 7.45, 7.6))), 'fume', (t - 6.5) * 0.9);
    else if (t < 11.2) does(foe, 0, x, 0.05 * Math.abs(sin(t * 9)), z, go, 'panic', ((t - 7.6) / 1.2) % 1);
    else if (t < 11.54) feels(foe, 0, x, z, go, 'ouch', t - 11.2);
    else does(foe, 0, x, 0, z, go, 'march', 0);
    const home = t > 7.6 && t < 11.2;
    const about = ease(over(t, 7.35, 7.6)) * (1 - ease(over(t, 11.3, 11.6)));
    for (let i = 0; i < 2; i++) {
      // The chain is tight exactly when they lean on it.
      const dig = over(t, 4, 4.2) * (1 - over(t, 4.7, 4.8));
      const pace = home || t < 4 ? 0.1 * Math.abs(sin((t + i * 0.25) * 2 * PI)) : 0;
      const glee = t > 4.8 && t < 6.35 ? 0.3 * Math.abs(sin((t + i * 0.17) * 9)) : 0;
      const mood = t < 4 ? 'march' : t < 4.75 ? 'strain' : t < 6.35 ? 'cheer' : t < 7.35 ? 'hum' : home ? 'joy' : 'scared';
      // They stay where they dug in, and he comes to them.
      const far = 0.7 * ease(over(t, 4.7, 5)) * (1 - over(t, 7.6, 11.2)) - 2.3 - i * 1.15;
      is(hum, i, x + far * sx, pace + glee, z + far * sz, go + PI * about, mood, 0.12 * dig, 0, 0);
    }
    const h = spot('saw', 'march', x, z, go);
    lay(prop, 'chain', h.x, h.y, h.z);
  },
};

// He holds it up. He holds it up a bit too long.
export const hat = {
  time: 9.8,
  foes: ['blockade'],
  hums: 1,
  cues: [[1, 'squeak', 0], [1.3, 'laugh', 0], [3, 'squeak', 0], [3.3, 'laugh', 0], [6.6, 'snatch', 0], [6.75, 'gasp', 0], [7.5, 'fume', 0], [9.1, 'tap', 0]],
  play(t, foe, hum, prop) {
    const yaw = 0.3;
    let p = 0;
    if (t < 4) p = (t % 2) / 2;
    else if (t < 6.7) p = mix(0.12, 0.475, ease(over(t, 5.4, 5.9))) * ease(over(t, 4, 4.24));
    if (t < 6.7) does(foe, 0, 0, 0, 0, yaw, 'tease', p);
    else if (t < 7.5) feels(foe, 0, 0, 0, yaw, 'gasp', (t - 6.7) * 0.8);
    else if (t < 8.6) feels(foe, 0, 0, 0, yaw, 'fume', t - 7.5);
    else if (t < 9.6) does(foe, 0, 0, 0, 0, yaw, 'poke', t - 8.6);
    else does(foe, 0, 0, 0, 0, yaw, 'tease', 0);
    const poke = spot('blockade', 'poke', 0, 0, yaw);
    const hx = poke.x + 0.45 * sin(yaw);
    const hz = poke.z + 0.45 * cos(yaw);
    const h = spot('blockade', 'tease', 0, 0, yaw);
    const low = h.y - DIP.blockade * offer(p);
    const hopping = t < 4 ? hop(over(t % 2, 0.95, 1.4)) : t < 6.8 ? hop(over(t, 6.45, 6.8)) : t < 8.6 ? 0.5 * Math.abs(sin((t - 6.8) * 7)) : 0;
    const away = ease(over(t, 4.1, 4.4)) * (1 - ease(over(t, 6.3, 6.6)));
    const y = 0.75 * hopping;
    const mood = t < 4 ? 'reach' : t < 6.4 ? 'sad' : t < 8.9 ? 'cheer' : t < 9.3 ? 'startled' : 'sad';
    is(hum, 0, hx, y, hz, yaw + PI + PI * away, mood, 0.15 * bump(t, 9.15, 0.15));
    if (t < 6.62) lay(prop, 'hat', h.x, low, h.z, yaw);
    else if (t < 9.1) lay(prop, 'hat', hx, y + 1, hz, yaw + PI);
    else {
      const u = over(t, 9.1, 9.7);
      lay(prop, 'hat', mix(hx, h.x, u), mix(1, h.y, u) + 1.1 * hop(u), mix(hz, h.z, u), yaw, 2 * PI * u);
    }
  },
};
