// The crew at work. Square, heavy, proud of it.
import { semis } from '../signal.js';
import { BIG } from '../speakers.js';
import { every, kick, rubber, spring, swish } from '../tricks.js';

// Wind-ups have to be told apart with eyes shut.
const WIND = {
  queen: ['fan'], boing: ['coil'], bonk: ['windup'], timber: ['timber'], saw: ['sawRev'], bomb: ['fuse'], imp: ['flap'],
  achoo: ['sniff'], blockade: ['windup'], thud: ['coil'], walker: ['far:crane', 1.6], crane: ['far:crane', 1.6], king: ['windup', 1.3],
};
const STRIKE = {
  boing: ['boing'], bonk: ['lash'], timber: ['lash'], saw: ['sawGo'], imp: ['lash'], thud: ['coilDrop'], blockade: ['lash'],
  queen: ['sweep'], conk: ['chainOut'], yoink: ['throw'], king: ['fistOut'], fist: ['lash'], bomb: ['hop'], crane: ['sweep'],
};

export const TAKES = {
  slam: [0.21, 0.9, 4, (k) => { const f = k.rnd(0.9, 1.08); k.snap(0, 0.4, 2400); kick(k, 0, 1, f); k.thud(0, 58 * f, 1, 0.24); k.struck(0, 210 * f, 'stone', 0.8, { ring: 1.8 }); k.air(0.005, 0.4, 0.6, [1300, 190], { q: 0.6, decay: 3, rough: 0.4 }); k.tumble(0.07, 7, 0.4, 900, 'stone', 0.28); }],
  slamHuge: [0.24, 1.6, 2, (k) => { k.snap(0, 0.5, 2200); kick(k, 0, 1.2, 0.72); k.thud(0, 40, 1.2, 0.55); k.thud(0.03, 72, 0.6, 0.25); k.struck(0, 130, 'girder', 0.4, { ring: 0.5 }); k.clip(0, 'drumA', 0.2, 0.42, { tail: 0.25 }); k.air(0.005, 0.9, 0.8, [1500, 130], { q: 0.6, decay: 3.4, rough: 0.4 }); k.tumble(0.12, 12, 0.85, 780, 'stone', 0.3); }],
  hammer: [0.18, 0.75, 4, (k) => { const f = k.rnd(0.9, 1.1); k.clip(0, 'drumA', 0.4, 0.62 * f); k.clip(0, 'anvil', 0.12, 0.6 * f, { tail: 0.15 }); k.thud(0, 74, 1, 0.2); k.struck(0, 230 * f, 'crate', 0.6); }],
  windup: [0.07, 0.6, 4, (k) => { k.creak(0, 0.4, 0.5, [26, 80], k.near(280, 0.1), 'wood'); swish(k, 0.05, 0.45, 0.5, 220, 900, 1100); }],
  lash: [0.12, 0.45, 4, (k) => { swish(k, 0, 0.3, 1, 240 * k.rnd(0.9, 1.1), 1700, 380); k.thud(0, 120, 0.3, 0.08); }],
  coil: [0.085, 0.6, 3, (k) => { for (let i = 0; i < 9; i++) k.struck(0.36 * (i / 9) ** 0.8, 560 * semis(-i * 1.1), 'iron', 0.13, { ring: 0.2 }); k.tone(0, 340, 150, 0.4, 0.4, { partials: [1, 0.3, 0.4], vib: 0.05, vibRate: 26, attack: 0.04, decay: 0.8 }); }],
  boing: [0.12, 0.7, 4, (k) => { spring(k, 0, 150 * k.rnd(0.92, 1.1), 430, 0.5, 0.7); k.thud(0, 110, 0.5, 0.08); k.clip(0, 'flexa', 0.12, 0.8, { from: 0.5, dur: 0.4 }); }],
  timber: [0.12, 0.8, 3, (k) => { k.creak(0, 0.6, 0.9, [12, 46], 210, 'crate', { ring: 1.8 }); k.creak(0.1, 0.5, 0.3, [20, 60], 520, 'wood'); }],
  timberFall: [0.235, 1.5, 2, (k) => { for (let i = 0; i < 4; i++) { const t = i * 0.052; k.struck(t, 210 - i * 22, 'crate', 0.8, { ring: 1.8 }); k.thud(t, 82 - i * 9, 0.8, 0.22); } kick(k, 0.15, 1.1, 0.85); k.air(0.15, 0.7, 0.6, [1200, 160], { q: 0.6, rough: 0.5 }); k.tumble(0.25, 8, 0.7, 420, 'crate', 0.3); }],
  sawRev: [0.1, 0.9, 2, (k) => { for (const r of [1, 1.013]) k.tone(0, 62 * r, 212 * r, 0.8, 0.4, { partials: [1, 0.7, 0.55, 0.42, 0.33, 0.25, 0.2, 0.14], attack: 0.05, decay: 0.3, vib: 0.05, vibRate: 13 }); k.air(0, 0.8, 0.35, [900, 3600], { q: 1.6, attack: 0.2, decay: 0.4, flutter: 0.6, rate: 31 }); }],
  sawGo: [0.14, 0.9, 2, (k) => { for (const r of [1, 1.017]) k.tone(0, 224 * r, 150 * r, 0.8, 0.4, { partials: [1, 0.6, 0.55, 0.4, 0.33, 0.25, 0.2], attack: 0.01, decay: 1.6 }); k.struck(0, 1100, 'iron', 0.2, { ring: 0.7 }); k.air(0, 0.8, 0.5, [3400, 1500], { q: 1.4, flutter: 0.6, rate: 36, decay: 1.8 }); }],
  sawStop: [0.12, 1, 2, (k) => { k.tone(0, 180, 40, 0.7, 0.5, { partials: [1, 0.6, 0.5, 0.35, 0.25], decay: 1.4 }); for (let i = 0; i < 9; i++) k.struck(0.08 * i * (1 + i * 0.06), 900, 'link', 0.3 - i * 0.025); k.clip(0.62, 'drumB', 0.2, 0.7); }],
  scrabble: [0.09, 0.8, 2, (k) => { for (let i = 0; i < 12; i++) k.struck(i * 0.055, k.near(480 + 160 * (i % 2), 0.05), 'wood', 0.6); k.tone(0.55, 700, 520, 0.12, 0.2); }],
  flap: [0.06, 0.2, 5, (k) => { k.air(0, 0.11, 1, [320, 780, 260], { q: 0.9, attack: 0.03, decay: 2 }); k.thud(0.02, 90, 0.4, 0.07); k.struck(0, 520, 'link', 0.1); }],
  fuse: [0.075, 0.8, 3, (k, v) => { k.air(0, 0.7, 1, [4600, 6000], { q: 0.9, rough: 0.9, decay: 0.7 }); for (let i = 0; i < 14; i++) k.snap(k.rnd(0, 0.6), 0.5, 5000); k.struck(0, 620 * semis(v * 5), 'hollow', 0.8); }],
  boom: [0.24, 1.7, 3, (k) => { const f = k.rnd(0.9, 1.1); k.snap(0, 0.6, 2800); kick(k, 0, 1.2, 0.8 * f); k.thud(0, 44 * f, 1.2, 0.5); k.air(0, 1.2, 1, [2400, 420, 110], { q: 0.55, type: 'low', decay: 4, rough: 0.5 }); k.tumble(0.2, 9, 0.9, 700, 'crate', 0.25); k.clip(0.02, 'blatLow', 0.12, 0.8); }],
  achoo: [0.22, 0.9, 2, (k) => { k.air(0, 0.32, 0.9, [5000, 1400], { q: 0.7, decay: 3 }); k.clip(0, 'bark', 0.5, 1.1); kick(k, 0.01, 0.9, 1.2); k.thud(0.01, 70, 0.9, 0.22); k.clip(0.03, 'blat', 0.22, 0.75); }],
  sniff: [0.05, 0.5, 2, (k) => { k.air(0, 0.18, 1, [1200, 2600], { q: 2.4, attack: 0.08, decay: 0.5, flutter: 0.4, rate: 28 }); k.air(0.24, 0.14, 0.7, [1500, 2900], { q: 2.4, attack: 0.05, decay: 0.5 }); }],
  door: [0.2, 0.8, 3, (k) => { k.clip(0, 'drumA', 0.35, 0.48); k.struck(0, 150, 'crate', 1, { ring: 2 }); kick(k, 0, 0.8, 1); k.thud(0, 74, 0.8, 0.2); }],
  doorOff: [0.15, 1, 2, (k) => { k.tone(0, 160, 700, 0.12, 0.5, { partials: rubber }); k.struck(0.1, 180, 'crate', 1, { ring: 1.8 }); swish(k, 0.1, 0.6, 0.8, 300, 1700, 500); for (let i = 0; i < 5; i++) k.struck(0.16 + i * 0.09, 900 + 90 * (i % 2), 'link', 0.22); }],
  coilDrop: [0.12, 0.6, 2, (k) => { swish(k, 0, 0.4, 0.9, 1800, 700, 260); k.tone(0, 520, 130, 0.4, 0.5, { partials: [1, 0.3, 0.4], vib: 0.08, vibRate: 24 }); }],
  sweep: [0.13, 0.6, 3, (k) => { swish(k, 0, 0.42, 1, 180, 1300, 260); swish(k, 0.03, 0.34, 0.3, 1200, 4600, 1500); k.tone(0, 85, 150, 0.36, 0.4, { partials: rubber, attack: 0.08 }); }],
  hop: [0.06, 0.3, 4, (k) => { spring(k, 0, 200 * k.rnd(0.9, 1.15), 420, 0.22, 0.6); k.thud(0, 130, 0.4, 0.06); }],
  kick: [0.15, 0.5, 3, (k) => { k.struck(0, 250, 'crate', 1, { ring: 1.3 }); k.thud(0, 96, 0.8, 0.13); k.clip(0, 'slapB', 0.4, 0.8); swish(k, 0.02, 0.3, 0.4, 400, 2000); }],
  shock: [0.13, 0.9, 3, (k) => { k.air(0, 0.7, 1, [260, 800, 200], { q: 0.7, attack: 0.12, decay: 2, rough: 0.4 }); k.thud(0, 52, 0.8, 0.35); }],
};

export const CUES = {
  wind: (a, e, kind) => { const [name, gain = 1] = WIND[kind] ?? ['windup']; a.hit(name, { gain, prio: 5 }); if (BIG.has(kind) || a.chance(0.5)) a.say(kind, 'effort', { gain: 0.8 }); },
  lock: every(0.06, (a) => a.hit('ui:tick', { bend: -7, gain: 2.5, prio: 7 })),
  strike: (a, e, kind) => { const [name] = STRIKE[kind] ?? ['lash']; a.hit(name, { prio: 6 }); if (kind !== 'fist' && a.chance(0.6)) a.say(kind, 'strike', { gain: 0.8 }); },
  slam: (a, e, kind, p) => {
    if (kind === 'bonk') a.hit('hammer', { prio: 7, wet: 0.3 });
    else a.hit(p >= 2.5 ? 'slamHuge' : 'slam', { prio: 7, wet: 0.4, gain: kind === 'boing' || kind === 'imp' ? 0.75 : 1 });
    if (p >= 2.5) a.duck(0.5, 0.2);
  },
  sweep: (a, e, kind) => { a.hit('sweep', { prio: 6 }); a.say(kind, 'strike'); },
  hop: (a, e, kind) => a.hit('hop', { gain: BIG.has(kind) ? 1.2 : 0.9 }),
  drop: (a, e, kind) => { a.hit('far:crane', { gain: 1.6, prio: 4 }); a.say(kind, 'grunt', { delay: 0.5 }); },
  foeDrop: (a) => a.hit('coilDrop', { gain: 0.9 }),
  kick: (a, e, kind) => { a.hit('kick', { prio: 6 }); a.say(kind, 'grunt'); },
  wave: every(0.1, (a) => a.hit('shock', { gain: 0.8, prio: 4 })),
  timberFall: (a, e) => { a.hit('timberFall', { prio: 8, wet: 0.5 }); if (e) a.duck(0.5, 0.25); },
  topple: (a) => { a.hit('timberFall', { prio: 8, wet: 0.5 }); a.say('king', 'hurt'); },
  thudSlam: (a) => { a.hit('slamHuge', { prio: 8, wet: 0.5, bend: 3 }); a.duck(0.5, 0.2); },
  ah: (a, e, kind, p) => { a.hit('sniff', { bend: p * 2, prio: 6 }); a.say('achoo', 'effort', { bend: p * 3, force: true }); },
  achoo: (a) => a.hit('achoo', { prio: 8, wet: 0.3 }),
  cube: (a) => a.hit('clank'),
  sawRev: (a) => a.hit('sawRev', { prio: 5 }),
  sawGo: (a) => { a.hit('sawGo', { prio: 6 }); a.say('saw', 'laugh', { delay: 0.1 }); },
  sawStop: (a) => a.hit('sawStop', { prio: 4 }),
  edge: (a, e, kind) => { a.hit('scrabble', { prio: 5 }); a.say(kind || 'saw', 'notice', { bend: 5 }); a.say(kind || 'saw', 'fall', { delay: 0.75, force: true }); },
  flap: every(0.1, (a) => a.hit('flap', { group: 'foot', prio: 1 })),
  fuse: (a, e, kind, p) => { a.hit('fuse', { take: Math.max(0, Math.min(2, Math.round(p) - 1)), prio: 7 }); if (p >= 3) a.say('bomb', 'yelp'); },
  boom: (a) => { a.hit('boom', { prio: 9, wet: 0.6 }); a.duck(0.35, 0.35); },
  rocket: (a) => a.hit('fly', { gain: 1.3, bend: -4 }),
  buckle: (a) => { a.hit('far:groan', { gain: 2.4, prio: 7 }); a.hit('coilDrop'); a.say('walker', 'yelp'); },
  doorBash: (a) => a.hit('door', { prio: 7 }),
  doorOff: (a) => { a.hit('doorOff', { prio: 7 }); a.say('blockade', 'yelp', { delay: 0.2 }); },
};
