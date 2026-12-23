// What Nut and Bolt build, drive and break. It runs on noise.
import { every, kick, rubber } from '../tricks.js';

export const TAKES = {
  claw: [0.22, 1.2, 2, (k) => { k.clip(0, 'drumA', 0.45, 0.42); k.clip(0, 'anvil', 0.12, 0.5, { tail: 0.2 }); kick(k, 0, 1, 0.9); k.thud(0, 56, 1, 0.3); k.struck(0.004, 150, 'girder', 0.45, { ring: 0.5 }); k.tumble(0.05, 8, 0.45, 1150, 'link', 0.3); k.creak(0.25, 0.6, 0.35, [44, 22], 230, 'girder', { ring: 0.12 }); }],
  loom: [0.07, 2.4, 1, (k) => { k.creak(0, 2, 0.6, [10, 17], 520, 'link', { ring: 1.6 }); k.tone(0, 62, 88, 2.1, 0.7, { partials: [1, 0.6, 0.7, 0.35, 0.3, 0.1], attack: 0.7, decay: 0.3, vib: 0.02, vibRate: 5 }); }],
  // Roots go first, one by one, and then the whole hill lets go.
  uproot: [0.23, 3.6, 1, (k) => { k.air(0, 3.3, 0.9, [120, 260, 150], { q: 0.7, attack: 0.5, decay: 1, rough: 0.7 }); k.creak(0, 1.5, 0.8, [7, 30], 230, 'crate', { ring: 2 }); for (let i = 0; i < 9; i++) { const t = 0.3 + 1.25 * (i / 9) ** 0.7; k.snap(t, 0.7, 2200); k.struck(t, k.near(240 + i * 20, 0.2), 'wood', 0.8, { ring: 1.4 }); k.tone(t, 260, 520, 0.09, 0.3, { partials: rubber }); } kick(k, 1.62, 1.2, 0.7); k.thud(1.62, 42, 1.2, 0.6); k.air(1.62, 1.6, 0.9, [1500, 200], { q: 0.6, rough: 0.8, decay: 3 }); k.tumble(1.75, 14, 1.4, 640, 'stone', 0.4); }],
  cough: [0.14, 1.5, 3, (k) => { let t = 0; for (let i = 0; i < 9; i++) { k.thud(t, 78 + i * 3, 0.8, 0.09); k.air(t, 0.07, 0.6, [900, 300], { q: 0.7 }); k.struck(t, k.near(310, 0.1), 'iron', 0.12, { ring: 0.2 }); t += i < 3 ? k.rnd(0.18, 0.3) : 0.2 - i * 0.012; } k.clip(0.5, 'blatLow', 0.12, 1.3); }],
  dying: [0.14, 1.9, 1, (k) => { let t = 0; for (let i = 0; i < 9; i++) { k.thud(t, 86 - i * 5, 0.8 - i * 0.05, 0.1); k.air(t, 0.08, 0.5, [800 - i * 50, 260], { q: 0.7 }); t += 0.07 + i * 0.026; } k.struck(1.5, 260, 'iron', 0.4); k.clip(1.52, 'cowbell', 0.12, 0.6); }],
  honk: [0.13, 0.7, 3, (k) => { const f = k.rnd(0.9, 1.1); for (const [t, m, d] of [[0, 330, 0.13], [0.17, 262, 0.36]]) k.tone(t, m * f, m * f * 0.97, d, 0.35, { partials: [0.6, 1, 0.9, 0.7, 0.5, 0.3], attack: 0.012, decay: 0.8 }); k.clip(0, 'blat', 0.5, 1.5 * f, { dur: 0.2 }); k.clip(0.17, 'blat', 0.6, 1.2 * f, { dur: 0.4 }); }],
  liftGo: [0.17, 1.5, 2, (k) => { k.struck(0, 200, 'crate', 0.8); k.clip(0, 'drumB', 0.3, 0.6); k.thud(0, 74, 0.8, 0.18); k.clip(0.15, 'ratchet', 0.35, 0.8); k.tone(0.1, 54, 108, 1.2, 0.5, { partials: [1, 0.7, 0.6, 0.35, 0.25], attack: 0.2, decay: 0.8 }); }],
  liftStop: [0.18, 0.9, 2, (k) => { k.tone(0, 104, 52, 0.4, 0.5, { partials: [1, 0.7, 0.5, 0.3], decay: 0.8 }); kick(k, 0.36, 0.9, 1); k.clip(0.36, 'drumA', 0.3, 0.5); k.struck(0.36, 170, 'girder', 0.4, { ring: 0.3 }); k.tumble(0.4, 5, 0.3, 1200, 'link', 0.2); }],
  leak: [0.09, 2.2, 3, (k) => { k.clip(0, 'tink', 0.25, 1.1); k.snap(0, 0.5, 3000); const f = k.rnd(1500, 1900); k.air(0, 2, 0.7, [f * 1.3, f, f * 0.7], { q: 5, attack: 0.02, decay: 1.4 }); k.air(0, 2, 0.35, [3200, 2000], { q: 0.7, attack: 0.02, decay: 1.8 }); k.tone(0.02, f * 0.62, f * 0.4, 1.8, 0.22, { vib: 0.05, vibRate: 9, attack: 0.05, decay: 1.4 }); }],
  // A balloon, let go of. It gets faster and higher and ruder.
  raspberry: [0.15, 2.95, 2, (k) => {
    let t = 0;
    while (t < 2.75) { const x = t / 2.75, g = 0.75 + 0.25 * Math.sin(t * 9); k.struck(t, k.near(260 + 420 * x, 0.05), 'hollow', 0.5 * g, { ring: 0.35 }); k.thud(t, 120 + 120 * x, 0.55 * g, 0.022); t += 1 / ((24 + 40 * x) * (1 + 0.22 * Math.sin(t * 7.3))); }
    k.tone(0, 105, 390, 2.75, 0.5, { partials: [1, 0.8, 0.7, 0.5, 0.4, 0.3, 0.2], vib: 0.12, vibRate: 1.9, attack: 0.05, decay: 0.2 });
    k.air(0, 2.8, 0.4, [900, 1700, 3000], { q: 0.8, attack: 0.05, decay: 0.1, flutter: 0.8, rate: 30 });
  }],
  // Road, by the mouthful. Heard five times a second, so it is only a biscuit.
  munch: [0.075, 0.24, 6, (k) => { const f = k.rnd(0.85, 1.15); k.thud(0, 100 * f, 0.7, 0.07); k.struck(0, 330 * f, 'stone', 0.9); k.air(0, 0.09, 0.7, [1500 * f, 600], { q: 0.7, rough: 0.9, decay: 3 }); for (let i = 0; i < 4; i++) k.struck(0.02 + 0.1 * k.rnd(0, 1), k.near(700 * f, 0.3), 'stone', 0.4); }],
  rattle: [0.1, 1.3, 2, (k) => { k.clip(0, 'vibra', 0.7, 0.8, { tail: 0.4 }); k.struck(0, 300, 'crate', 0.4); }],
};

export const CUES = {
  // The hill at the start. First the shadow, then the claw, then no hill.
  clawShade: (a) => { a.hit('loom', { prio: 7, wet: 0.5, carry: 0.5 }); a.duck(0.5, 1.5); },
  clawGrab: (a) => { a.hit('claw', { prio: 9, wet: 0.6, carry: 0.4 }); a.duck(0.35, 0.6); },
  hillLift: (a) => { a.hit('uproot', { prio: 9, wet: 0.4, carry: 0.4 }); a.hit('far:crane', { delay: 1.7, gain: 2.4, prio: 6, carry: 0.4 }); a.duck(0.35, 2.4); },
  // What Nut and Bolt drive, whichever it is this time.
  engineOn: (a) => { a.hit('cough', { prio: 7 }); a.say('nut', 'laugh', { delay: 1 }); },
  engineOff: (a, e, kind) => { a.hit('dying', { prio: 7 }); if (kind !== 'muncher') a.say('nut', 'huh', { delay: 1.7 }); },
  honk: (a) => a.hit('honk', { prio: 6 }),
  clawOpen: (a) => { a.hit('coilDrop', { bend: -5 }); a.hit('far:chain', { gain: 1.4, prio: 4 }); },
  clawShut: (a) => { a.hit('claw', { gain: 0.85, prio: 7, wet: 0.3 }); a.duck(0.55, 0.2); },
  foeOut: (a, e, kind) => { a.hit('pop2', { prio: 5 }); a.say(kind, 'fall', { gain: 0.7 }); },
  liftGo: (a) => a.hit('liftGo', { prio: 6, wet: 0.4 }),
  liftStop: (a) => a.hit('liftStop', { prio: 6, wet: 0.4 }),
  // The crane: Nut pulls the levers, Bolt has opinions.
  stuck: (a) => { a.hit('far:groan', { gain: 2, prio: 6 }); a.hit('coilDrop', { bend: -6 }); a.say('nut', 'huh', { delay: 0.25, force: true }); a.say('bolt', 'bicker', { delay: 0.75, force: true }); },
  unstuck: (a) => { a.hit('yank', { prio: 6 }); a.hit('far:chain', { gain: 1.6, prio: 4 }); a.say('bolt', 'laugh', { delay: 0.2 }); },
  bicker: (a) => {
    a.say('nut', 'bicker'); a.say('bolt', 'bicker', { delay: 0.62 }); a.say('nut', 'huh', { delay: 1.3 }); a.say('bolt', 'bicker', { delay: 1.62, bend: 3 });
    a.hit('dock', { delay: 2.2, gain: 2.4 }); a.say('nut', 'yelp', { delay: 2.24 });
  },
  boomDown: (a) => { a.hit('timberFall', { prio: 8, bend: -3, wet: 0.6 }); a.hit('chainSnap', { delay: 0.1, gain: 0.7, prio: 6 }); },
  leak: (a, e, kind, p) => { a.hit('leak', { bend: p * 2 - 2, prio: 7, wet: 0.2 }); a.say(p % 2 ? 'nut' : 'bolt', p > 1 ? 'yelp' : 'huh', { delay: 0.35 }); },
  airshipDown: (a) => a.hit('fizzle', { prio: 4 }),
  // One bite of road.
  munch: every(0.12, (a) => a.hit('munch', { prio: 4, group: 'foot' })),
  muncherDown: (a) => a.hit('fallAir', { delay: 0.4, bend: -4, prio: 7, wet: 0.5 }),
  haywire: (a, e, kind) => {
    if (kind === 'airship') {
      a.hit('raspberry', { prio: 9, wet: 0.2, carry: 0.5 });
      a.say('nut', 'ko', { delay: 0.3, prio: 7, force: true }); a.say('bolt', 'ko', { delay: 0.7, prio: 7, force: true });
      a.duck(0.45, 2.6);
      return;
    }
    a.hit('rattle', { prio: 7 }); a.hit('sawRev', { bend: -4, prio: 6 }); a.hit('steam', { delay: 0.5 }); a.hit('sawRev', { bend: 1, delay: 1, prio: 6 }); a.hit('steam', { delay: 1.4, bend: 4 });
    a.say('nut', 'yelp', { delay: 0.2, force: true }); a.say('bolt', 'ko', { delay: 0.6, force: true }); a.say('nut', 'ko', { delay: 1.5, force: true });
  },
};
