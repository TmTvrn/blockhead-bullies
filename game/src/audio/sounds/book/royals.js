// The King, the Queen and what comes off them.
import { semis } from '../signal.js';
import { rubber, sproing, swish } from '../tricks.js';

export const TAKES = {
  fistOff: [0.17, 0.7, 2, (k) => { k.tone(0, 420, 130, 0.12, 0.6); k.struck(0.03, 300, 'hollow', 1); k.clip(0.03, 'slapA', 0.35, 0.7); sproing(k, 0.05, 190, 0.45, 0.5); }],
  fistOut: [0.18, 0.7, 2, (k) => { sproing(k, 0, 130, 0.4, 0.6); swish(k, 0, 0.45, 1, 200, 1800, 400); k.thud(0, 70, 0.8, 0.16); }],
  chainSnap: [0.2, 1.1, 1, (k) => { k.clip(0, 'anvil', 0.4, 0.8, { tail: 0.2 }); k.snap(0, 0.6, 4000); k.thud(0, 80, 0.8, 0.14); k.tumble(0.02, 12, 0.8, 1200, 'link', 0.45); }],
  fan: [0.1, 0.4, 3, (k) => { for (let i = 0; i < 7; i++) k.struck(i * 0.009, 1150 * semis(i * 0.8), 'wood', 0.45, { ring: 0.6 }); k.clip(0.064, 'slapB', 0.5, 1.45); k.air(0.05, 0.1, 0.4, [3600, 1500], { q: 0.8 }); }],
  gust: [0.15, 1.1, 3, (k) => { k.clip(0, 'slapB', 0.35, 1); swish(k, 0, 1, 1, 260, 2100, 500); k.air(0, 0.9, 0.35, [1500, 4200, 1800], { q: 1.6, attack: 0.08, flutter: 0.4, rate: 11 }); }],
  hairOff: [0.21, 1.3, 2, (k) => { k.tone(0, 300, 1500, 0.09, 0.7, { attack: 0.002, decay: 1 }); k.struck(0.08, 520, 'hollow', 0.9); k.clip(0.08, 'slapA', 0.35, 1.2); k.thud(0.08, 100, 0.8, 0.12); k.air(0.09, 0.45, 0.4, [3400, 1100], { q: 0.7, decay: 2 }); for (let i = 0; i < 7; i++) k.struck(0.3 + i * 0.09 * (1 - i * 0.05), k.near(2300, 0.2), 'bell', 0.16, { ring: 0.12 }); k.tone(0.3, 760, 300, 0.5, 0.25, { partials: rubber, vib: 0.06, vibRate: 8 }); }],
  shoe: [0.13, 1, 1, (k) => { for (const [t, f, g] of [[0, 900, 1], [0.2, 760, 0.7], [0.34, 840, 0.45]]) { k.struck(t, f, 'wood', g, { ring: 1.4 }); k.thud(t, 170, 0.4 * g, 0.05); } }],
};

export const CUES = {
  roar: (a, e, kind) => {
    a.say(kind === 'king' || !kind ? 'king' : kind, kind === 'king' || !kind ? 'roar' : 'cheer', { prio: 9, force: true, wet: 0.5 });
    a.duck(0.4, 0.7);
  },
  // His fists send their own `slam`s. This is only the noise he makes about it.
  tantrum: (a) => { a.say('king', 'tantrum', { prio: 8, force: true }); a.say('king', 'tantrum', { delay: 1.75, bend: 2, prio: 8, id: 'king again' }); },
  sulk: (a) => a.say('king', 'sulk', { force: true }),
  cry: (a) => a.say('king', 'cry', { force: true, prio: 8 }),
  spin: (a) => { a.hit('sweep', { bend: -3, prio: 6 }); a.hit('sweep', { delay: 0.3, bend: -1, prio: 5 }); },
  fistOff: (a) => { a.hit('fistOff', { prio: 7 }); a.say('king', 'laugh', { delay: 0.3 }); },
  fistOut: (a) => a.hit('fistOut', { prio: 7 }),
  fistBack: (a) => a.hit('kick', { bend: -5, prio: 5 }),
  snap: (a) => { a.hit('chainSnap', { prio: 8, wet: 0.5 }); a.say('king', 'hurt', { delay: 0.1 }); },
  bossPhase: (a, e, kind, p) => { a.hit('massive', { prio: 9, gain: 0.8 }); a.say('king', p >= 3 ? 'tantrum' : 'roar', { delay: 0.3, prio: 9, force: true }); a.duck(0.3, 1); },
  hoho: (a) => { a.say('queen', 'hoho', { prio: 9, force: true, wet: 0.6 }); a.duck(0.45, 1.6); },
  // Three on their own, as she throws her head back. The third is the big one.
  ho: (a, e, kind, p) => {
    // From somewhere over the hills, and higher up every time.
    if (e.far) { a.say('queen', 'ho2', { prio: 9, force: true, wet: 0.7, carry: 0.1, gain: 0.7 + 0.2 * p, bend: 5 - p }); return; }
    const n = Math.min(3, Math.max(1, Math.round(p)));
    a.say('queen', `ho${n}`, { prio: 9, force: true, wet: 0.35 + n * 0.12 });
    a.duck(0.5, n === 3 ? 0.9 : 0.4);
  },
  // Wheee... and it comes down where it belongs.
  crownOff: (a) => { a.hit('pop2', { prio: 6 }); a.hit('fly', { gain: 0.7, bend: 5 }); },
  crownLand: (a) => { a.hit('crown', { tune: [0, 79], gain: 0.7, prio: 7 }); a.hit('dock', { gain: 1.6 }); },
  shriek: (a) => { a.say('queen', 'shriek', { prio: 8, force: true }); a.hit('fan', { delay: 0.1 }); },
  order: (a) => { a.hit('fan', { prio: 5 }); a.say('queen', 'order', { delay: 0.12 }); },
  fan: (a, e, kind, p) => a.hit('fan', { prio: 6, gain: p > 1 ? 1.35 : 1 }),
  gust: (a) => { a.hit('gust', { prio: 8, wet: 0.3 }); a.say('queen', 'huff', { gain: 0.8 }); a.duck(0.6, 0.3); },
  hairOff: (a, e, kind, p) => { a.hit('hairOff', { bend: p * 2 - 3, prio: 9, wet: 0.3 }); a.say('queen', 'shriek', { delay: 0.25, prio: 9, force: true }); a.duck(0.4, 0.8); },
  // Everything has gone quiet. Then the shoe.
  shoeOff: (a) => a.hit('fly', { gain: 0.4, bend: 7, carry: 0.2 }),
  queenDown: (a) => a.hit('shoe', { prio: 8, wet: 0.4, carry: 0.3 }),
};
