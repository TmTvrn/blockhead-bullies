// Fists, and what they do to wood, iron and faces.
import { hz, semis } from '../signal.js';
import { BIG } from '../speakers.js';
import { every, kick, rubber, sproing, swish } from '../tricks.js';

// Whoever sits in one of these speaks for himself, see `blastOff`.
const MACHINES = new Set(['crane', 'airship', 'muncher']);

export const TAKES = {
  whoosh: [0.062, 0.24, 6, (k) => { const f = k.rnd(0.86, 1.16); swish(k, 0, k.rnd(0.12, 0.16), 1, 420 * f, 2300 * f, 700); k.tone(0, 210 * f, 420 * f, 0.09, 0.22, { partials: rubber, decay: 2 }); k.snap(0, 0.12, 2500); }],
  whooshBig: [0.12, 0.5, 3, (k) => { swish(k, 0, 0.34, 1, 180, 1500, 260); swish(k, 0.05, 0.28, 0.35, 900, 4200, 1300); k.tone(0, 95, 210, 0.3, 0.5, { partials: rubber, attack: 0.05, decay: 1 }); }],
  // Leather on a crate: slap, knock, and the crate gives a little.
  connect: [0.17, 0.4, 7, (k, v) => {
    const f = k.rnd(0.9, 1.12);
    k.clip(0, v % 2 ? 'slapA' : 'slapB', 0.42, 0.78 * f, { tail: 0.05 });
    k.snap(0, 0.4, 3000 * f); k.thud(0, 84 * f, 1, 0.15);
    k.struck(0.002, 330 * f, 'crate', 0.6); k.struck(0.004, 165 * f, 'hollow', 0.4);
    k.air(0.006, 0.12, 0.4, [900, 260], { q: 0.6, decay: 3 });
  }],
  heavy: [0.21, 0.75, 4, (k) => {
    const f = k.rnd(0.92, 1.08);
    k.clip(0, 'slapA', 0.55, 0.62 * f); k.snap(0, 0.5, 3400); kick(k, 0, 1, 1.15 * f); k.thud(0, 62 * f, 1, 0.26);
    k.struck(0.003, 236 * f, 'crate', 0.9, { ring: 1.5 }); k.clip(0.004, 'drumB', 0.2, 0.55 * f, { tail: 0.12 });
    k.air(0.01, 0.3, 0.5, [1600, 180], { q: 0.6, decay: 3 }); k.tumble(0.09, 5, 0.3, 520, 'crate', 0.22);
  }],
  // The one they will talk about. Everything in the drawer, then the pieces come down.
  massive: [0.25, 1.7, 2, (k) => {
    k.clip(0, 'slapA', 0.7, 0.5); k.snap(0, 0.6, 3800); kick(k, 0, 1.1, 0.85); k.thud(0, 46, 1.1, 0.5); k.thud(0.045, 60, 0.7, 0.3);
    k.clip(0, 'gong', 0.34, 1.3, { from: 0.25, dur: 1.5, tail: 0.5 }); k.clip(0.002, 'anvil', 0.16, 0.7, { tail: 0.2 });
    k.struck(0.004, 170, 'crate', 1, { ring: 2 }); k.air(0.01, 0.8, 0.7, [2600, 700, 120], { q: 0.6, decay: 3.4 });
    k.tumble(0.18, 11, 0.95, 480, 'crate', 0.34); k.tumble(0.3, 6, 0.9, 900, 'iron', 0.1, { ring: 0.4 });
  }],
  // One coconut note on top. It climbs with the streak and is the reason to swing again.
  pop: [0.085, 0.3, 3, (k) => { const f = hz(72); k.tone(0, f * 0.82, f, 0.18, 0.9, { bend: 0.009, attack: 0.001, decay: 5.5, partials: [1, 0.12, 0.2] }); k.struck(0, f, 'mallet', 0.5, { ring: 0.6 }); k.snap(0, 0.12, 4200); }, 72],
  counter: [0.16, 0.6, 2, (k) => { k.clip(0, 'clapB', 0.5, 0.8); k.struck(0, hz(79), 'bell', 0.5); k.struck(0.03, hz(86), 'bell', 0.35); k.thud(0, 90, 0.7, 0.14); }, 79],
  double: [0.13, 0.5, 3, (k) => { swish(k, 0, 0.2, 0.8, 380, 2600); for (let i = 0; i < 3; i++) k.struck(i * 0.038, 250 * semis(i * 4), 'hollow', 0.5 + i * 0.15); k.thud(0.076, 90, 0.7, 0.14); }],
  // Fist on wall: ting, and then the glove shakes the sting out.
  clink: [0.1, 0.62, 4, (k) => { const f = k.rnd(0.9, 1.15); k.clip(0, 'tink', 0.35, 0.8 * f); k.struck(0, 700 * f, 'iron', 0.2, { ring: 0.6 }); k.thud(0, 140, 0.3, 0.06); sproing(k, 0.05, 300 * f, 0.4, 0.16); }],
  clank: [0.11, 0.5, 4, (k) => { const f = k.rnd(0.85, 1.15); k.struck(0, 420 * f, 'stone', 0.9); k.thud(0, 130, 0.4, 0.08); k.tumble(0.04, 4, 0.18, 1500, 'stone', 0.25); }],
  dock: [0.035, 0.12, 5, (k) => { k.air(0, 0.05, 0.8, [1400, 700], { q: 0.7, attack: 0.001, decay: 5 }); k.struck(0.002, k.near(270, 0.1), 'hollow', 0.4); }],
  // Real hands, made bigger.
  clap: [0.17, 0.4, 5, (k, v) => { k.clip(0, v % 2 ? 'clapA' : 'clapB', 0.9, k.rnd(0.72, 0.84)); k.struck(0.002, k.near(520), 'hollow', 0.35); k.air(0, 0.09, 0.4, [1500, 700], { q: 0.8, decay: 4 }); k.thud(0, 150, 0.35, 0.07); }],
  // Caught. The blow goes in, nothing comes out, and then it rings.
  caught: [0.21, 1, 2, (k) => { k.clip(0, 'clapB', 1, 0.62); kick(k, 0, 0.8, 1); k.thud(0, 74, 0.9, 0.2); k.air(0, 0.16, 0.5, [2400, 300], { q: 0.6, decay: 3 }); k.clip(0.05, 'cowbell', 0.08, 1.7); }],
  shine: [0.09, 1, 2, (k) => { k.struck(0, hz(84), 'bell', 0.5, { ring: 1.3 }); k.struck(0.03, hz(91), 'bell', 0.32); k.struck(0.055, hz(96), 'bell', 0.2); }, 84],
  power: [0.13, 0.9, 1, (k) => { k.tone(0, 110, 440, 0.5, 0.6, { partials: [1, 0.5, 0.35, 0.2, 0.1], attack: 0.08, decay: 0.6, vib: 0.05, vibRate: 14 }); swish(k, 0, 0.5, 0.5, 300, 3000, 2600); k.thud(0.46, 70, 1, 0.22); k.struck(0.46, 220, 'crate', 0.6); sproing(k, 0.48, 240, 0.35, 0.3); }],
  // Sent flying. A cartoon owes you the whistle.
  fly: [0.085, 0.9, 4, (k) => { const f = k.rnd(0.85, 1.2); swish(k, 0, 0.6, 0.8, 500 * f, 2400, 700); k.tone(0.02, 420 * f, 1350 * f, 0.6, 0.35, { decay: 2.2, bend: 0.25, vib: 0.05, vibRate: 11 }); }],
  // Bullies make fine skittles.
  bowl: [0.2, 1.1, 3, (k) => { k.thud(0, 88, 0.9, 0.16); k.clip(0, 'slapA', 0.35, 0.8); for (const [i, f] of [820, 1010, 700, 930, 1180, 760, 880].entries()) k.struck(i * 0.022 + k.rnd(0, 0.015), f, 'wood', 0.75 - i * 0.05, { ring: 1.7 }); k.tumble(0.17, 8, 0.6, 850, 'wood', 0.5, { ring: 1.6 }); }],
  // Blocks again: he was only ever blocks.
  bits: [0.17, 1, 5, (k) => { const f = k.rnd(0.85, 1.2); k.tone(0, 190 * f, 60, 0.12, 0.5, { decay: 2 }); k.struck(0, 260 * f, 'crate', 0.9, { ring: 1.3 }); k.air(0, 0.12, 0.4, [2000, 600], { q: 0.7 }); k.tumble(0.03, 10, 0.62, 560 * f, 'crate', 0.55); k.tumble(0.1, 4, 0.5, 950, 'hollow', 0.25); }],
};

export const CUES = {
  punch: (a, e, kind, p) => {
    a.hit('whoosh', { bend: [0, 2, 4][(Math.max(1, p) - 1) % 3], prio: 3 });
    if (a.chance(0.45)) a.say('pip', 'hah');
  },
  double: (a, e, kind, p) => {
    a.hit(p > 1 ? 'whooshBig' : 'whoosh', { prio: 4 });
    a.hit('double', { gain: 0.8, prio: 4 });
    a.say('pip', p > 1 ? 'haa' : 'hah');
  },
  mittBack: (a) => a.hit('dock', { group: 'foot', prio: 1 }),
  hit: every(0.035, (a, e, kind, p) => {
    a.streak(1);
    const heavy = p > 1 || e.charged;
    a.hit(heavy ? 'heavy' : 'connect', { prio: 8, wet: heavy ? 0.5 : 0.2 });
    a.hit('pop', { tune: [a.combo - 1, 69, true], gain: heavy ? 1 : 0.85, prio: 7 });
    if (heavy) a.duck(0.5, 0.14);
    if (kind && a.chance(0.55)) a.say(kind, 'yelp', { delay: 0.05, gain: 0.75 });
  }),
  counter: (a, e, kind, p) => { a.hit('counter', { tune: [4, 79], prio: 8 }); a.hit('heavy', { prio: 8, gain: p > 1 ? 1 : 0.8, wet: 0.5 }); a.duck(0.4, 0.2); },
  ouch: (a, e, kind) => a.say(kind, 'yelp', { force: true }),
  knock: (a, e, kind, p) => a.hit('fly', { gain: Math.min(1, 0.5 + p / 20), prio: 4 }),
  bowl: (a, e, kind) => { a.hit('bowl', { prio: 8, wet: 0.4 }); a.streak(1); a.hit('pop', { tune: [a.combo + 1, 69, true], prio: 6 }); a.say(kind, 'yelp', { delay: 0.04 }); },
  ko: every(0.06, (a, e, kind) => {
    a.streak(1);
    a.hit(BIG.has(kind) ? 'massive' : 'heavy', { prio: 9, wet: 0.5, gain: BIG.has(kind) ? 0.85 : 0.9 });
    a.hit('bits', { delay: 0.06, prio: 6 });
    a.hit('pop', { tune: [a.combo + 1, 69, true], prio: 7 });
    a.say(kind, 'ko', { delay: 0.05, force: true });
    a.duck(0.45, 0.2);
  }),
  bossKO: (a, e, kind) => {
    a.hit('massive', { prio: 10, wet: 0.8 });
    if (!MACHINES.has(kind)) a.say(kind === 'king' || !kind ? 'king' : kind, 'fall', { delay: 0.12, prio: 9, force: true });
    a.hit('bits', { delay: 0.5 }); a.hit('bits', { delay: 0.8, bend: -5 });
    a.duck(0.2, 0.9);
  },
  clink: every(0.06, (a, e, kind) => a.hit(kind === 'stone' ? 'clank' : 'clink', { prio: 5 })),
  clap: (a) => a.hit('clap', { prio: 7, wet: 0.35 }),
  catch: (a, e, kind, p) => {
    a.hit('caught', { prio: 10, wet: 0.5 });
    a.hit('shine', { tune: [Math.min(6, Math.max(0, p - 1) * 2), 81], prio: 9, delay: 0.03 });
    a.duck(0.3, 0.28);
  },
  bigmitts: (a) => { a.hit('power', { prio: 7 }); a.say('pip', 'strain', { delay: 0.05 }); },
};
