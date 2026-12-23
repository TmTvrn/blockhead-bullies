// A pose is one flat list of numbers. All acting is written in the few words
// below, and every word blends what is there so far towards something new.
import { ease, wrapAngle } from '../../core/math.js';
import { SHAPES } from './parts.js';

// Everything his face can do besides looking at you.
export const FACES = ['blink', 'happy', 'strain', 'shock', 'dizzy'];
export const PAIR = [0, 1];
const named = (keys) => PAIR.map((i) => Object.fromEntries(Object.entries(keys).map(([name, k]) => [name, k + i])));
// Where to find boot or mitt number i in the list: P[MITT[i].x].
export const BOOT = named({ x: 'fx', y: 'fy', z: 'fz', pitch: 'fp', turn: 'fr' });
export const MITT = named({ x: 'mx', y: 'my', z: 'mz', pitch: 'ma', turn: 'mb', roll: 'mc', size: 'ms' });
export const GRIP = PAIR.map((i) => SHAPES.map((k) => k + i));

const KEYS = [
  ...(
    'px py pz rx ry rz pivot lean roll twist sq hx hy hz hup stick mp '
    + 'lid slope gx gy pupil smirk brow mask bel baz bhook bess bcoil blimp stream front long wink'
  ).split(' '),
  ...FACES,
  ...PAIR.flatMap((i) => [...Object.values(BOOT[i]), ...Object.values(MITT[i]), ...GRIP[i]]),
];
const TURNS = new Set(['rx', 'ry', ...PAIR.flatMap((i) => [MITT[i].pitch, MITT[i].turn, MITT[i].roll])]);

export const both = (word, a, b, c, d, e, f, g) => {
  word(0, a, b, c, d, e, f, g);
  word(1, a, b, c, d, e, f, g);
};

export function makePose() {
  const P = {},
    was = {},
    off = {};
  for (const k of KEYS) P[k] = was[k] = off[k] = 0;
  let since = 9;

  const to = (k, x, w) => {
    P[k] += (x - P[k]) * w;
  };
  const words = {
    to,
    boot1(i, w, x, y, z, pitch = 0, turn = 0) {
      const k = BOOT[i];
      to(k.x, x, w);
      to(k.y, y, w);
      to(k.z, z, w);
      to(k.pitch, pitch, w);
      to(k.turn, turn, w);
    },
    mitt1(i, w, x, y, z, pitch = 0.6, turn = 0, roll = 0.25) {
      const k = MITT[i];
      to(k.x, x, w);
      to(k.y, y, w);
      to(k.z, z, w);
      to(k.pitch, pitch, w);
      to(k.turn, turn, w);
      to(k.roll, roll, w);
    },
    fingers(i, w, id) {
      for (let n = 0; n < SHAPES.length; n++) to(GRIP[i][n], SHAPES[n] === id ? 1 : 0, w);
    },
    mood(id, w = 1) {
      for (const m of FACES) to(m, m === id ? 1 : 0, w);
    },
  };

  // Poses are exact functions of time. Only the seam between two of them is
  // bridged, so contact frames never arrive late.
  function bridge(seam, cut, dt) {
    since += dt;
    if (seam) {
      for (const k of KEYS) {
        const d = was[k] - P[k];
        off[k] = TURNS.has(k) ? wrapAngle(d) : d;
      }
      since = 0;
    }
    if (cut) since = 9;
    const w = 1 - ease(since / 0.09);
    for (const k of KEYS) {
      if (w > 0) P[k] += off[k] * w;
      was[k] = P[k];
    }
  }
  const clear = () => {
    for (const k of KEYS) P[k] = 0;
  };

  return { P, words, clear, bridge };
}
