// What there is to find, crack open and win.
import { hz } from '../signal.js';
import { every, kick, rubber } from '../tricks.js';

export const TAKES = {
  note: [0.06, 0.7, 2, (k) => { k.struck(0, hz(72), 'mallet', 0.9); k.struck(0, hz(84), 'bell', 0.16); k.snap(0, 0.06, 5000); }, 72],
  gem: [0.11, 1.4, 1, (k) => { for (const [i, m] of [72, 79, 84, 91].entries()) k.struck(i * 0.05, hz(m), 'bell', 0.5 - i * 0.07, { ring: 1.6 }); k.clip(0.12, 'twinkle', 0.1, 0.8); }, 72],
  yarn: [0.07, 0.45, 3, (k) => { const f = hz(76); k.tone(0, f / 2, f, 0.3, 0.6, { partials: rubber, bend: 0.05, vib: 0.03, vibRate: 12 }); k.air(0, 0.14, 0.3, [2200, 4200], { q: 0.8, attack: 0.03 }); }, 76],
  crate: [0.17, 0.9, 4, (k) => { const f = k.rnd(0.88, 1.12); k.snap(0, 0.5, 2600); k.struck(0, 300 * f, 'crate', 1, { ring: 1.4 }); k.thud(0, 96 * f, 0.7, 0.13); k.air(0.004, 0.16, 0.4, [2600, 800], { q: 0.7, rough: 0.8 }); k.tumble(0.05, 9, 0.5, 640 * f, 'crate', 0.4); }],
  wall: [0.21, 1.3, 1, (k) => { k.clip(0, 'slapA', 0.5, 0.55); kick(k, 0, 0.9, 0.95); k.struck(0, 190, 'crate', 1, { ring: 2 }); k.tumble(0.04, 14, 0.85, 460, 'crate', 0.5); k.tumble(0.1, 8, 0.8, 900, 'stone', 0.3); k.air(0.02, 0.7, 0.4, [1800, 250], { q: 0.6, rough: 0.6 }); }],
  drawer: [0.13, 0.55, 3, (k) => { k.creak(0, 0.13, 0.35, [120, 60], 420, 'wood'); k.struck(0.13, 240, 'crate', 0.9, { ring: 1.3 }); k.thud(0.13, 100, 0.7, 0.12); }],
  swap: [0.12, 0.4, 3, (k) => { k.struck(0, 380, 'crate', 0.7); k.struck(0.075, 520, 'crate', 0.9); k.clip(0.075, 'cowbell', 0.12, 0.7); k.thud(0.075, 110, 0.5, 0.1); }],
  // Locks and jars. Ends in a little ring, because somebody is free.
  cage: [0.19, 1.1, 3, (k) => { k.clip(0, 'drumA', 0.3, 0.9); k.snap(0, 0.4); k.struck(0, 300, 'crate', 0.8); k.thud(0, 90, 0.8, 0.14); k.tumble(0.03, 10, 0.55, 1400, 'link', 0.4); k.tumble(0.06, 5, 0.6, 520, 'crate', 0.3); }],
  jar: [0.15, 1, 3, (k) => { k.snap(0, 0.5, 6000); k.struck(0, 1300, 'hollow', 0.5); k.tumble(0.004, 14, 0.5, 2700, 'bell', 0.2, { ring: 0.14 }); k.air(0, 0.1, 0.4, [7000, 4000], { q: 0.8 }); k.tone(0, 260, 620, 0.09, 0.5); }],
  gate: [0.17, 1.6, 1, (k) => { k.clip(0, 'ratchet', 0.4, 0.75); k.creak(0.05, 0.7, 0.3, [28, 60], 210, 'girder', { ring: 0.2 }); k.struck(1, 130, 'girder', 0.7, { ring: 0.6 }); kick(k, 1, 0.9, 1); k.clip(1, 'drumA', 0.25, 0.5); }],
  crown: [0.1, 1.3, 1, (k) => { for (let i = 0; i < 6; i++) k.struck(0.13 * i * (1 - i * 0.06), hz(79) * (i % 2 ? 1.03 : 0.98), 'bell', 0.6 - i * 0.08, { ring: 0.7 }); }, 79],
};

export const CUES = {
  // Two octaves up, then round and round in the upper one.
  marble: every(0.035, (a, e, kind, p) => a.hit('note', { tune: [p <= 10 ? p - 1 : 5 + ((p - 11) % 5), 71, true], prio: 3, gain: 0.95 })),
  bigMarble: (a) => { a.hit('gem', { tune: [0, 72], prio: 7, wet: 0.5 }); a.duck(0.5, 0.5); },
  yarn: (a) => a.hit('yarn', { tune: [2, 76], prio: 4 }),
  crate: (a, e, kind) => { a.hit(kind === 'cube' ? 'clank' : 'crate', { prio: 6 }); a.hit('pop', { tune: [a.combo, 64, true], gain: 0.4 }); },
  wallBreak: (a) => { a.hit('wall', { prio: 8, wet: 0.5 }); a.duck(0.45, 0.4); },
  drawer: (a) => a.hit('drawer', { prio: 5 }),
  swap: (a) => a.hit('swap', { prio: 5 }),
  gateOpen: (a) => { a.hit('gate', { prio: 7, wet: 0.5 }); a.stinger('open', 1.05); },
  cageHit: (a, e) => { a.hit('clank', { prio: 5 }); a.say('hum', 'startle', { delay: 0.06, note: e.note }); },
  cageBreak: (a, e, kind) => a.hit(kind === 'jar' ? 'jar' : 'cage', { prio: 8, wet: 0.3 }),
  secret: (a) => { a.hit('gem', { tune: [1, 72], prio: 7, wet: 0.7 }); a.duck(0.5, 0.8); },
  checkpoint: (a) => { a.stinger('checkpoint'); a.duck(0.4, 0.8); },
  trialWon: (a) => { a.stinger('newBest'); a.duck(0.4, 1.2); },
  crown: (a) => { a.hit('crown', { tune: [0, 79], prio: 9, wet: 0.5 }); a.duck(0.4, 1); },
  round: (a) => { a.stinger('round'); a.duck(0.45, 0.8); },
  roundClear: (a, e, kind) => { a.stinger(kind === 'clean' ? 'newBest' : 'open'); a.duck(0.4, 1); },
  act: (a) => a.hit('ui:slam', { gain: 0.6, wet: 0.5 }),
  win: (a) => { a.stinger('win'); a.say('pip', 'haa', { delay: 0.2 }); a.duck(0.15, 3); },
};
