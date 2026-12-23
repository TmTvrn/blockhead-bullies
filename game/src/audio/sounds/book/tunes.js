// Short tunes for three players, rough, in tune, out of a tool shed.
import { hz } from '../signal.js';
import { kick } from '../tricks.js';

export const TAKES = {
  // Three players for the short tunes. Rough, in tune, out of a tool shed.
  'pit:horn': [0.12, 0.7, 2, (k) => { const f = hz(60); for (const r of [1, 1.006]) k.tone(0, f * 0.96 * r, f * r, 0.55, 0.5, { bend: 0.02, attack: 0.018, decay: 1.3, partials: [1, 0.85, 0.7, 0.5, 0.38, 0.25, 0.16, 0.1], vib: 0.006, vibRate: 5.5 }); k.air(0, 0.06, 0.15, [1500, 800], {}); }, 60],
  'pit:long': [0.12, 2, 1, (k) => { const f = hz(60); for (const r of [1, 1.005, 0.996]) k.tone(0, f * 0.97 * r, f * r, 1.9, 0.4, { bend: 0.03, attack: 0.025, decay: 1.6, partials: [1, 0.85, 0.65, 0.5, 0.35, 0.22, 0.14], vib: 0.008, vibRate: 5.6 }); }, 60],
  'pit:bar': [0.1, 0.9, 2, (k) => { k.struck(0, hz(72), 'mallet', 1, { ring: 1.3 }); k.struck(0, hz(72), 'bell', 0.25, { ring: 0.6 }); k.struck(0, hz(48), 'hollow', 0.2); }, 72],
  'pit:drum': [0.15, 0.5, 2, (k) => { kick(k, 0, 0.9, 1.25); k.struck(0, 230, 'crate', 0.7); k.thud(0, 74, 0.8, 0.16); k.clip(0, 'drumB', 0.14, 0.7, { tail: 0.08 }); }],
};

// name: [time in beats, chord step, base note, player, gain]. Steps count up the
// chord that is sounding, so the tune fits whatever the band is doing.
export const STINGERS = {
  checkpoint: [[0, 0, 64, 'bar', 1], [0.33, 1, 64, 'bar', 1], [0.67, 2, 64, 'bar', 1], [1, 3, 64, 'bar', 1.1], [1, 0, 52, 'horn', 0.8], [1, 2, 52, 'horn', 0.6], [0, 0, 0, 'drum', 0.5], [1, 0, 0, 'drum', 0.8]],
  open: [[0, 0, 60, 'bar', 0.9], [0.25, 2, 60, 'bar', 0.9], [0.5, 4, 60, 'bar', 1]],
  round: [[0, 0, 0, 'drum', 1], [0.5, 0, 0, 'drum', 0.9], [0.5, 0, 52, 'horn', 1], [1, 2, 52, 'horn', 1], [1, 0, 0, 'drum', 1.1]],
  // It tries to go up. It does not go up.
  dead: [[0, 2, 57, 'horn', 0.9], [0.5, 1, 57, 'horn', 0.9], [1, 0, 57, 'horn', 0.9], [1.75, -1, 52, 'long', 0.9]],
  newBest: [[0, 0, 64, 'bar', 0.8], [0.25, 1, 64, 'bar', 0.8], [0.5, 2, 64, 'bar', 0.9], [0.75, 3, 64, 'horn', 0.9], [1, 4, 64, 'long', 0.9], [0.75, 0, 0, 'drum', 0.6], [1, 0, 0, 'drum', 1]],
  win: [[0, 0, 60, 'horn', 1], [0.5, 0, 60, 'horn', 0.7], [0.75, 1, 60, 'horn', 0.8], [1, 2, 60, 'horn', 1], [1.5, 1, 60, 'horn', 0.8], [2, 3, 60, 'long', 1.1], [2, 1, 60, 'long', 0.7], [2, 0, 48, 'long', 0.9],
    [2, 3, 72, 'bar', 0.8], [2.25, 4, 72, 'bar', 0.7], [2.5, 5, 72, 'bar', 0.7], [2.75, 6, 72, 'bar', 0.7], [0, 0, 0, 'drum', 1], [1, 0, 0, 'drum', 0.9], [1.75, 0, 0, 'drum', 0.7], [2, 0, 0, 'drum', 1.2], [3, 0, 0, 'drum', 0.7], [3.5, 0, 0, 'drum', 1]],
};
