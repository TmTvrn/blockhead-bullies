// The front of house: card, ink, punch and bolts.
import { every, kick, rubber } from '../tricks.js';

export const TAKES = {
  'ui:move': [0.05, 0.12, 4, (k) => { k.struck(0, k.near(900, 0.03), 'stone', 0.8); k.struck(0.001, 340, 'crate', 0.4); k.snap(0, 0.25, 4200); }],
  'ui:select': [0.13, 0.5, 3, (k) => { k.snap(0, 0.4, 3600); k.struck(0, 260, 'crate', 0.9); k.thud(0, 98, 0.7, 0.1); k.clip(0.058, 'slapB', 0.35, 1.3); k.clip(0.058, 'tink', 0.13, 1.3, { tail: 0.06 }); }],
  'ui:back': [0.08, 0.35, 3, (k) => { k.air(0, 0.13, 0.8, [3000, 1100], { q: 0.9, rough: 0.5 }); k.struck(0.1, 230, 'crate', 0.7); k.thud(0.1, 120, 0.4, 0.07); }],
  'ui:slide': [0.07, 0.5, 4, (k) => { k.air(0, 0.26, 1, [900, 3400, 1500], { q: 0.8, attack: 0.05, decay: 1.5, rough: 0.35 }); for (let i = 0; i < 6; i++) k.struck(0.05 + i * 0.03, 1250, 'link', 0.12, { ring: 0.4 }); k.struck(0.26, 300, 'crate', 0.6); k.thud(0.26, 110, 0.4, 0.07); }],
  'ui:slam': [0.2, 0.8, 3, (k) => { k.snap(0, 0.5, 3000); kick(k, 0, 0.9, 1.1); k.struck(0, 200, 'crate', 1, { ring: 1.6 }); k.clip(0, 'drumA', 0.22, 0.6, { tail: 0.12 }); k.thud(0, 72, 0.9, 0.2); k.tumble(0.06, 4, 0.2, 1200, 'link', 0.18); }],
  // Ka-chunk.
  'ui:stamp': [0.16, 0.5, 4, (k) => { k.struck(0, 620, 'link', 0.35); k.snap(0.055, 0.5, 2600); k.thud(0.055, 84, 1, 0.13); k.struck(0.055, 240, 'crate', 0.8); k.air(0.06, 0.07, 0.3, [1500, 600], { rough: 0.5 }); k.struck(0.2, 760, 'link', 0.14); }],
  'ui:tick': [0.042, 0.08, 5, (k) => { k.struck(0, k.near(1500, 0.03), 'link', 0.7, { ring: 0.5 }); k.snap(0, 0.3, 5000); }],
  // The bullies' posters: slapped up wet, and they do not come off politely.
  'ui:paste': [0.17, 0.6, 4, (k) => { k.clip(0, 'slapA', 0.45, 0.75); k.thud(0, 90, 0.8, 0.12); k.air(0, 0.1, 0.8, [2400, 900], { q: 0.7, decay: 4 }); k.air(0.1, 0.3, 0.2, [1300, 2600], { q: 1.4, attack: 0.05, rough: 0.6 }); k.struck(0, 220, 'crate', 0.4); }],
  'ui:tear': [0.13, 0.75, 4, (k) => { const d = k.rnd(0.36, 0.5); k.air(0, d, 0.9, [1500, 4600, 6200], { q: 0.8, attack: 0.02, rough: 0.95, decay: 0.8 }); for (let t = 0; t < d; t += k.rnd(0.003, 0.013)) k.air(t, 0.006, k.rnd(0.3, 1.2), [k.rnd(1800, 5500), 1500], { q: 0.8, attack: 0.0004, decay: 5 }); k.snap(d, 0.8, 4000); k.air(d, 0.16, 0.25, [900, 300], { q: 0.7, flutter: 0.8, rate: 24 }); }],
  'ui:peel': [0.075, 0.95, 3, (k) => { let t = 0; while (t < 0.75) { k.air(t, 0.012, k.rnd(0.4, 1), [1700 + 2600 * t, 1300], { q: 1.6, attack: 0.0006, decay: 4 }); t += (0.034 - 0.032 * t) * k.rnd(0.6, 1.3); } k.air(0, 0.8, 0.2, [1000, 3600], { q: 1.4, attack: 0.2, decay: 0.3, rough: 0.8 }); k.snap(0.78, 0.7, 3200); }],
  // Knuckles first, then the paper finds out.
  'ui:through': [0.23, 1, 3, (k) => { k.clip(0, 'slapA', 0.5, 0.75); kick(k, 0, 0.9, 1.2); k.thud(0, 80, 1, 0.16); k.snap(0, 0.6, 3400); k.air(0.005, 0.34, 0.9, [2600, 5600, 3200], { q: 0.7, rough: 0.95, decay: 2.2 }); for (let i = 0; i < 26; i++) k.air(0.01 + 0.4 * (i / 26) ** 1.5, 0.007, k.rnd(0.4, 1), [k.rnd(1800, 5000), 1500], { q: 0.8, attack: 0.0005, decay: 5 }); for (let i = 0; i < 4; i++) k.air(0.36 + i * 0.1, 0.09, 0.3 - i * 0.05, [900, 380], { q: 0.8, attack: 0.03 }); }],
  'ui:pause': [0.12, 0.7, 2, (k) => { k.clip(0, 'ratchet', 0.25, 1, { dur: 0.22 }); k.struck(0.2, 210, 'crate', 0.9); k.thud(0.2, 80, 0.8, 0.16); k.tone(0.02, 300, 90, 0.2, 0.3, { partials: rubber }); }],
  'ui:resume': [0.11, 0.5, 2, (k) => { k.tone(0, 90, 330, 0.16, 0.4, { partials: rubber }); k.clip(0, 'ratchet', 0.18, 1.3, { dur: 0.14 }); k.struck(0.15, 340, 'crate', 0.8); k.thud(0.15, 110, 0.6, 0.1); }],
};

export const CUES = {
  start: (a) => { a.hit('ui:slam', { prio: 9 }); a.stinger('round', 0.12); },
  select: (a) => a.hit('ui:select', { prio: 9 }),
  move: every(0.03, (a) => a.hit('ui:move', { prio: 8 })),
  back: (a) => a.hit('ui:back', { prio: 9 }),
  slide: (a) => a.hit('ui:slide', { prio: 7 }),
  uiSlam: (a) => a.hit('ui:slam', { prio: 8 }),
  paste: (a) => a.hit('ui:paste', { prio: 8 }),
  tear: (a) => a.hit('ui:tear', { prio: 8 }),
  peel: (a) => a.hit('ui:peel', { prio: 7 }),
  through: (a) => { a.hit('ui:through', { prio: 9, wet: 0.2 }); a.say('pip', 'hah'); },
  stamp: (a) => a.hit('ui:stamp', { prio: 8 }),
  tick: every(0.03, (a) => a.hit('ui:tick', { prio: 6 })),
  pause: (a) => a.hit('ui:pause', { prio: 9 }),
  resume: (a) => a.hit('ui:resume', { prio: 9 }),
  newBest: (a) => { a.hit('ui:stamp', { prio: 9 }); a.stinger('newBest', 0.12); a.duck(0.4, 1.4); },
};
