// Hums. `e.note` is the MIDI note of this one, if it has its own.
import { hz } from '../signal.js';
import { every } from '../tricks.js';

export const TAKES = {
  petal: [0.07, 1.5, 3, (k) => { const f = hz(72); k.tone(0, f * 0.94, f, 1.3, 0.8, { bend: 0.02, attack: 0.006, decay: 5.5, partials: [1, 0.2, 0.06] }); k.struck(0.004, f, 'mallet', 0.5, { ring: 1.2 }); k.struck(0.012, f * 2, 'bell', 0.13, { ring: 1.3, spread: 0.002 }); k.air(0, 0.16, 0.12, [1400, 4200], { q: 0.8, attack: 0.03 }); }, 72],
  blossom: [0.06, 2.4, 1, (k) => { const f = hz(53); for (const [d, g] of [[1, 1], [1.004, 0.8], [2.003, 0.4], [0.5, 0.5]]) k.tone(0, f * d, f * d, 2.3, g * 0.4, { attack: 0.45, decay: 2.4, partials: [1, 0.3, 0.1] }); k.air(0.05, 1.6, 0.12, [500, 2600, 5200], { q: 0.7, attack: 0.5, decay: 2 }); }, 53],
};

export const CUES = {
  hum: (a, e) => a.say('hum', 'hum', { note: e.note }),
  humCurious: (a, e) => a.say('hum', 'curious', { note: e.note }),
  humHit: (a, e) => a.say('hum', 'squeak', { note: e.note, force: true }),
  humToss: (a, e) => a.say('hum', a.chance(0.4) ? 'whee' : 'squeak', { note: e.note }),
  humStartle: (a, e) => a.say('hum', 'startle', { note: e.note }),
  whimper: every(0.35, (a, e) => a.say('hum', a.chance(0.75) ? 'whimper' : 'sob', { note: e.note })),
  humFree: (a, e, kind, p) => { a.say('hum', 'joy', { note: e.note, prio: 9, force: true, delay: 0.1, wet: 0.3 }); a.bloom(p); a.duck(0.45, 1.5); },
  bloom: (a, e, kind, p) => a.bloom(p),
  humCheer: (a, e) => a.say('hum', a.chance(0.5) ? 'joy' : 'giggle', { note: e.note }),
  humSleep: (a, e) => a.say('hum', 'sleep', { note: e.note }),
};
