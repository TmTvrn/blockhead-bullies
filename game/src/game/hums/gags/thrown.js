// Hums in the air.
import { ease, hop, mix } from '../../../core/math.js';
import { HOLD } from '../teasing.js';
import { bump, does, feels, HIT, is, juggle, KEEP, lay, OUT, over, spot, TOSS } from './script.js';

const { sin, cos, max, PI } = Math;

// Over his head, for ever, until he remembers that he can hover.
export const keepaway = {
  time: 8.4,
  foes: ['boing', 'boing'],
  hums: 1,
  cues: [[0.3, 'toss', 0], [1.15, 'catch', 1], [1.63, 'toss', 1], [2.48, 'catch', 0], [2.96, 'toss', 0], [3.81, 'catch', 1], [4.29, 'toss', 1], [5.3, 'gasp', 0], [7.25, 'squeak', 0]],
  play(t, foe, hum) {
    const X = 1.9;
    const top = HOLD.boing.toss[1];
    const a = 0.95;
    const looks = t > 5.2;
    if (t < 5.2) {
      does(foe, 0, -X, 0, 0, a, 'toss', t < 1.4 ? juggle(t, -0.18, 0.3) : juggle(t, 2.48, 2.96));
      does(foe, 1, X, 0, 0, -a, 'toss', t < 2.7 ? juggle(t, 1.15, 1.63) : juggle(t, 3.81, 4.29));
    } else if (t < 7.25) {
      // Look at him. Look at each other. Look at him.
      const each = ease(over(t, 5.75, 6)) - ease(over(t, 6.3, 6.6));
      for (let i = 0; i < 2; i++) {
        const d = i ? 1 : -1;
        if (t < 5.75) feels(foe, i, d * X, 0, -d * a, 'gasp', t - 5.2);
        else does(foe, i, d * X, 0, 0, -d * mix(a, PI / 2, each), each > 0.3 ? 'idle' : 'toss', 0.5);
      }
    } else {
      if (t < 7.55) feels(foe, 0, -X, 0, a, 'squash', t - 7.25);
      else does(foe, 0, -X, 0, 0, a, 'toss', max(0, (t - 8.4 + KEEP - 0.3) / TOSS));
      if (t < 8.1) feels(foe, 1, X, 0, -a, 'laugh', t - 7.25);
      else does(foe, 1, X, 0, 0, -a, 'toss', 0.5);
    }
    const fly = (from, u, high) => is(hum, 0, from * X * (1 - 2 * u), top + high * hop(u), 0, 0, 'ball', 0, from * u * 2 * PI);
    if (t < 0.3) is(hum, 0, -X, top, 0, 0, 'scared');
    else if (t < 1.15) fly(-1, (t - 0.3) / 0.85, 1.5);
    else if (t < 1.63) is(hum, 0, X, top - 0.2 * bump(t, 1.2, 0.15), 0, 0, 'caught');
    else if (t < 2.48) fly(1, (t - 1.63) / 0.85, 1.5);
    else if (t < 2.96) is(hum, 0, -X, top - 0.2 * bump(t, 2.53, 0.15), 0, 0, 'caught');
    else if (t < 3.81) fly(-1, (t - 2.96) / 0.85, 1.5);
    else if (t < 4.29) is(hum, 0, X, top - 0.2 * bump(t, 3.86, 0.15), 0, 0, 'caught');
    else if (t < 4.72) fly(1, (t - 4.29) / 0.86, 1.5);
    else if (t < 6.7) {
      const up = ease((t - 4.72) / 0.6);
      const down = t > 6.2;
      is(hum, 0, 0, top + 1.5 + 0.35 * up + 0.1 * sin(t * 9) * up, 0, 0, down ? 'startled' : looks ? 'joy' : 'curious', down ? -0.1 : 0, 0.12 * sin(t * 5) * up);
    } else if (t < 7.25) {
      const u = (t - 6.7) / 0.55;
      is(hum, 0, -X * u, mix(top + 1.85, top - 0.25, u * u), 0, 0, 'startled', -0.15);
    } else is(hum, 0, -X, top - 0.3 * bump(t, 7.33, 0.2) + 0.3 * hop(over(t, 7.45, 7.9)), 0, 0, t < 8.1 ? 'joy' : 'scared', 0.2 * bump(t, 7.33, 0.15));
  },
};

// The last swing goes all the way round.
export const pinata = {
  time: 8.4,
  foes: ['bonk', 'bonk'],
  hums: 1,
  cues: [[0.56, 'thump', 0], [1.26, 'thump', 1], [1.96, 'thump', 0], [2.66, 'thump', 1], [3.36, 'whoosh', 0], [4.26, 'ouch', 0], [4.5, 'laugh', 1], [5.6, 'ouch', 1], [8.26, 'thump', 1]],
  play(t, foe, hum, prop) {
    const X = 2.55;
    const HOOK = 3.95;
    const R = 3.2;
    const rest = 0.27;
    const a = 1.2;
    if (t < 4.26) does(foe, 0, -X, 0, 0, a, 'shove', t < 3.92 ? (t % 1.4) / 1.4 : 0.8 + (t - 3.92) / 1.4);
    else if (t < 5.96) feels(foe, 0, -X, 0, a, 'stun', t - 4.26);
    else if (t < 6.9) feels(foe, 0, -X, 0, a, 'fume', t - 5.96);
    else does(foe, 0, -X, 0, 0, a, 'shove', 0);
    if (t < 3.4) does(foe, 1, X, 0, 0, -a, 'shove', ((t + 0.7) % 1.4) / 1.4);
    else if (t < 3.72) does(foe, 1, X, 0, 0, -a, 'squash', 0.5);
    else if (t < 4.05) feels(foe, 1, X, 0, -a, 'gasp', t - 3.72);
    else if (t < 5.6) feels(foe, 1, X, 0, -a, 'laugh', t - 4.05);
    else if (t < 5.94) feels(foe, 1, X, 0, -a, 'ouch', t - 5.6);
    else if (t < 6.9) feels(foe, 1, X, 0, -a, 'fume', t - 5.94);
    else does(foe, 1, X, 0, 0, -a, 'shove', max(0, (t - 7.7) / 1.4));
    let th;
    if (t < 3.36) th = -rest * cos(PI * (t - 0.56) / 0.7);
    else if (t < 4.26) th = mix(-rest, 2 * PI - 0.95, over(t, 3.36, 4.26) ** 0.9);
    else th = -mix(0.95, rest, over(t, 4.26, 8.26)) * cos(3 * PI * (t - 4.26) / 4);
    is(hum, 0, R * sin(th), HOOK - R * cos(th), 0, 0, t < 3.36 ? 'scared' : t < 4.3 ? 'ball' : t < 7 ? 'cheer' : 'scared', 0, th);
    lay(prop, 'rope', 0, HOOK, 0);
  },
};

// Tea break. The nose was a mistake.
export const tea = {
  time: 8.6,
  foes: ['achoo', 'boing'],
  hums: 1,
  cues: [[0.3, 'toss', 0], [1.02, 'catch', 0], [1.5, 'toss', 0], [2.22, 'catch', 0], [2.7, 'toss', 0], [3.42, 'catch', 0], [3.7, 'ah', 0], [4.3, 'ah', 0], [4.8, 'achoo', 0], [4.95, 'gasp', 1], [6.6, 'squeak', 0], [7.4, 'toss', 1], [8.42, 'catch', 0]],
  play(t, foe, hum, prop) {
    const ax = -1.5;
    const bx = 1.7;
    const ay = 0.4;
    const by = -0.55;
    if (t < 3.6) does(foe, 0, ax, 0, 0, ay, 'toss', (t % TOSS) / TOSS);
    else if (t < 4.8) does(foe, 0, ax, 0, 0, ay, 'wind', (t - 3.6) / 1.2);
    else if (t < 5.4) does(foe, 0, ax, 0, 0, ay, 'strike', (t - 4.8) / 0.6);
    else if (t < 7.4) does(foe, 0, ax, 0, 0, ay, 'recover', (t - 5.4) / 2);
    else does(foe, 0, ax, 0, 0, ay, 'toss', (t - 7.4) / TOSS);
    if (t < 4.85) feels(foe, 1, bx, 0, by, 'laugh', t);
    else if (t < 5.4) feels(foe, 1, bx, 0, by, 'gasp', t - 4.85);
    else if (t < 6.6) does(foe, 1, bx, 0, 0, by, 'toss', 0.5);
    else if (t < 6.9) feels(foe, 1, bx, 0, by, 'squash', t - 6.6);
    else if (t < 7.9) does(foe, 1, bx, 0, 0, by, 'toss', juggle(t, 6.7, 7.4));
    else feels(foe, 1, bx, 0, by, 'laugh', t - 8.6 + 1.7);
    const h = spot('achoo', 'toss', ax, 0, ay);
    const p = (t % TOSS) / TOSS;
    if (t < 3.6) {
      const air = over(p, OUT, HIT);
      is(hum, 0, h.x, h.y + 1.5 * hop(air) - 0.35 * bump(p, 0.93, 0.07) - 0.3 * bump(p, 0.12, 0.1), h.z, ay, p > OUT && p < HIT ? 'ball' : 'caught', 0, 0, 2 * PI * air);
    } else if (t < 4.8) {
      // He sits down on the warm red thing and dangles.
      const u = ease(over(t, 3.6, 3.9));
      const nx = ax + 1.1 * sin(ay);
      const nz = 1.1 * cos(ay);
      is(hum, 0, mix(h.x, nx, u), mix(h.y, 1.42 + 0.35 * ease(over(t, 4.2, 4.6)), u), mix(h.z, nz, u), ay, 'peek', 0, 0.2 * sin(t * 6));
    } else if (t < 6.6) {
      const u = (t - 4.8) / 1.8;
      is(hum, 0, mix(ax + 0.45, bx, u), mix(1.77, HOLD.boing.toss[1] - 0.2, u) + 5.4 * hop(u), mix(1.0, 0, u), mix(ay, by, u), u < 0.35 ? 'startled' : 'cheer', 0, -6 * PI * u);
    } else if (t < 7.4) is(hum, 0, bx, HOLD.boing.toss[1] - 0.45 * bump(t, 6.68, 0.18), 0, by, 'smug', 0.2 * bump(t, 6.68, 0.15));
    else if (t < 8.42) {
      const u = (t - 7.4) / 1.02;
      is(hum, 0, mix(bx, h.x, u), mix(HOLD.boing.toss[1], h.y, u) + 1.4 * hop(u), mix(0, h.z, u), mix(by, ay, u), 'ball', 0, 2 * PI * u);
    } else is(hum, 0, h.x, h.y - 0.35 * bump(t, 8.52, 0.09), h.z, ay, 'caught');
    lay(prop, 'cup', 0.1, 0, 0.9);
  },
};
