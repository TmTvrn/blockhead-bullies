// Hired for the city: a megaphone, a net and a ball on a chain.
import { hz } from '../signal.js';
import { kick, rubber, swish } from '../tricks.js';

export const TAKES = {
  megaphone: [0.14, 0.75, 2, (k) => { k.thud(0, 120, 0.7, 0.1); k.clip(0, 'blat', 0.35, 1.05, { dur: 0.5 }); k.struck(0, 540, 'hollow', 0.5, { ring: 1.2 }); k.air(0, 0.6, 0.5, [900, 1700, 700], { q: 1, attack: 0.005, rough: 0.6, decay: 2 }); }],
  // His own voice comes home. Low enough to be funny and not a dentist's drill.
  feedback: [0.1, 1.15, 2, (k) => { k.tone(0, 420, 1180, 1, 0.8, { bend: 0.16, attack: 0.03, decay: 0.7, partials: [1, 0.25, 0.1], vib: 0.02, vibRate: 13 }); k.tone(0.04, 432, 1205, 0.96, 0.6, { bend: 0.16, attack: 0.05, decay: 0.7, partials: [1, 0.2] }); k.tone(0.95, 900, 180, 0.17, 0.5, { partials: rubber }); k.struck(0, 540, 'hollow', 0.3); }],
  ladder: [0.13, 1, 2, (k) => { k.creak(0, 0.24, 0.6, [40, 90], 520, 'link', { ring: 0.4 }); for (const t of [0.26, 0.31]) { k.struck(t, k.near(410, 0.1), 'iron', 0.7, { ring: 0.6 }); k.clip(t, 'anvil', 0.1, 0.8, { tail: 0.15 }); } k.thud(0.27, 95, 0.8, 0.14); k.tumble(0.36, 6, 0.4, 900, 'link', 0.3); }],
  net: [0.13, 0.55, 3, (k) => { k.clip(0, 'slapB', 0.4, 0.7); k.thud(0, 115, 0.6, 0.1); k.air(0, 0.2, 0.9, [3200, 900], { q: 0.6, rough: 0.9, decay: 3 }); k.struck(0, 420, 'wood', 0.4); k.tumble(0.04, 5, 0.2, 1100, 'crate', 0.15); }],
  hooded: [0.11, 0.6, 2, (k) => { swish(k, 0, 0.16, 0.7, 600, 2600, 900); k.air(0.13, 0.2, 0.8, [1900, 500], { q: 0.7, rough: 0.8, decay: 3 }); k.tone(0.14, 640, 150, 0.22, 0.5, { partials: rubber }); k.struck(0.14, 240, 'hollow', 0.5); }],
  // Fist against iron: it rings, it goes, it arrives.
  ballPunch: [0.24, 1.7, 2, (k) => { const f = hz(60); k.clip(0, 'slapA', 0.4, 0.8); kick(k, 0, 1, 1); k.thud(0, 72, 1, 0.2); k.struck(0.002, f, 'bell', 0.75, { ring: 1.3, spread: 0.01 }); k.struck(0.002, f / 2, 'girder', 0.4, { ring: 0.8 }); swish(k, 0.03, 0.27, 0.6, 500, 3200, 1800); k.tumble(0.03, 7, 0.24, 1300, 'link', 0.18); }, 60],
  helmet: [0.22, 1.4, 2, (k) => { const f = hz(67); k.thud(0, 84, 1, 0.16); k.clip(0, 'cowbell', 0.35, 0.7); k.struck(0, f, 'bell', 0.8, { ring: 1.1, spread: 0.01 }); k.tone(0.02, f, f, 0.9, 0.3, { vib: 0.03, vibRate: 11, decay: 3, partials: [1, 0.3] }); k.struck(0, 260, 'hollow', 0.5); }, 67],
  chainOut: [0.1, 0.6, 3, (k) => { swish(k, 0, 0.45, 0.8, 260, 1500, 600); k.tumble(0, 12, 0.45, 1250, 'link', 0.4); }],
};

export const CUES = {
  // Oi has a megaphone. Clap at the right moment and it is his problem.
  inhale: (a, e, kind) => { a.hit('sniff', { bend: -3, prio: 5 }); a.say(kind === 'oi' ? 'oi' : kind, kind === 'oi' ? 'breathe' : 'effort', { prio: 5, force: true }); },
  shout: (a) => { a.hit('megaphone', { prio: 7, wet: 0.4 }); a.say('oi', 'shout', { prio: 8, force: true, wet: 0.4 }); a.duck(0.5, 0.4); },
  feedback: (a) => { a.hit('feedback', { prio: 8, wet: 0.3 }); a.say('oi', 'yelp', { delay: 0.5, prio: 7, force: true }); a.duck(0.4, 0.8); },
  ladder: (a) => { a.hit('ladder', { prio: 6 }); a.say('oi', 'yelp', { delay: 0.28, force: true }); },
  net: (a) => { a.hit('net', { prio: 6 }); },
  hooded: (a) => { a.hit('hooded', { prio: 7 }); a.say('yoink', 'muffled', { delay: 0.35, prio: 6, force: true }); },
  // The best thing you can do to a wrecking ball.
  conkBack: (a) => {
    a.hit('ballPunch', { tune: [0, 60], prio: 9, wet: 0.4 }); a.say('pip', 'haa');
    a.hit('helmet', { tune: [4, 67], delay: 0.3, prio: 9, wet: 0.5 });
    a.say('conk', 'yelp', { delay: 0.36, prio: 8, force: true });
    a.duck(0.35, 0.7);
  },
};
