// His feet and the rest of him, and how it sounds when he gets going.
import { hz } from '../signal.js';
import { every, kick, rubber, sproing, swish } from '../tricks.js';

// What he stands on, as a foot hears it. w is the weight, 0 light to 1 heavy.
const GROUND = {
  land(k, w) { k.thud(0, 92 - 22 * w, 0.5 + 0.4 * w, 0.1 + 0.07 * w); k.air(0, 0.05 + 0.09 * w, 0.5, [1500, 500], { q: 0.6, decay: 4, rough: 0.7 }); k.air(0.012, 0.05 + 0.1 * w, 0.22, [5200, 3800], { q: 0.9, attack: 0.01, decay: 3, rough: 0.9 }); },
  stone(k, w) { k.struck(0, k.near(760 - 220 * w, 0.13), 'stone', 0.7); k.thud(0, 120 - 35 * w, 0.4 + 0.4 * w, 0.09); k.snap(0, 0.35, 3600); if (w > 0.6) k.tumble(0.05, 5, 0.22, 1300, 'stone', 0.25); },
  wood(k, w) { k.struck(0, k.near(300 - 90 * w, 0.13), 'crate', 0.9, { ring: 1.3 }); k.struck(0.004, k.near(180 - 40 * w, 0.13), 'hollow', 0.5); k.thud(0, 105 - 25 * w, 0.35 + 0.4 * w, 0.1); if (w > 0.6) k.creak(0.06, 0.16, 0.1, [90, 40], 620, 'wood'); },
  iron(k, w) { k.struck(0, k.near(410 - 130 * w, 0.13), 'iron', 0.32 + 0.12 * w, { ring: 0.32 + 0.25 * w }); k.struck(0, k.near(190 - 30 * w, 0.13), 'hollow', 0.6); k.thud(0, 100 - 25 * w, 0.4 + 0.4 * w, 0.1); if (w > 0.6) k.clip(0, 'drumB', 0.16, 0.62, { tail: 0.12 }); },
  grate(k, w) { for (let i = 0; i < 3 + 3 * w; i++) k.struck(i * k.rnd(0.007, 0.02), k.near(1050 + 330 * (i % 3), 0.08), 'link', 0.4 - 0.05 * i, { ring: 1.2 }); k.struck(0, k.near(260, 0.13), 'iron', 0.22, { ring: 0.4 }); k.thud(0, k.near(110 - 20 * w, 0.1), 0.3 + 0.35 * w, 0.08); },
  chain(k, w) { k.tumble(0, 5 + 5 * w, 0.14 + 0.16 * w, 1500, 'link', 0.5, { ring: 1.1 }); k.thud(0, 120, 0.2 + 0.3 * w, 0.08); },
};
const grounds = {};
for (const [name, build] of Object.entries(GROUND)) {
  grounds[`step:${name}`] = [0.028, 0.16, 6, (k) => { build(k, 0); k.data.forEach((v, i, d) => { d[i] = v * Math.exp(-i / 1500); }); }];
  grounds[`land:${name}:soft`] = [0.075, 0.4, 4, (k) => build(k, 0.35)];
  grounds[`land:${name}:hard`] = [0.14, 0.7, 3, (k) => { build(k, 1); kick(k, 0, 0.5, 1.1); }];
}

const SKINS = {
  lawn: 'land', clay: 'land', root: 'land', stone: 'stone', plank: 'wood', scaffold: 'wood', crate: 'wood',
  red: 'iron', blue: 'iron', gold: 'iron', lift: 'iron', swapRed: 'iron', swapBlue: 'iron', girder: 'iron', prop: 'iron', fortress: 'iron',
  grate: 'grate', chain: 'chain',
};
const ground = (e) => SKINS[e.skin] ?? 'land';

export const TAKES = {
  ...grounds,
  jump: [0.065, 0.3, 5, (k) => { const f = hz(64); k.tone(0, f, f * 2, 0.17, 0.6, { bend: 0.06, partials: [1, 0.15, 0.08], decay: 3.4, attack: 0.004 }); k.air(0, 0.1, 0.4, [700, 2400], { q: 0.9, decay: 3 }); k.thud(0, 160, 0.25, 0.05); }, 64],
  handup: [0.09, 0.4, 4, (k) => { const f = hz(71); k.clip(0, 'slapB', 0.35, 1.05); k.thud(0, 150, 0.4, 0.07); k.tone(0.008, f, f * 2, 0.2, 0.55, { bend: 0.05, partials: [1, 0.2, 0.1], decay: 3 }); swish(k, 0, 0.18, 0.4, 600, 3000); }, 71],
  ledge: [0.075, 0.3, 4, (k) => { k.clip(0, 'slapB', 0.3, 0.95); k.clip(0.05, 'slapB', 0.24, 1.15); k.struck(0, k.near(300), 'hollow', 0.4); k.air(0, 0.08, 0.3, [2600, 1200], { rough: 0.8 }); }],
  hoist: [0.065, 0.35, 3, (k) => { k.air(0, 0.18, 0.7, [500, 1600, 800], { q: 0.8, attack: 0.04, rough: 0.5 }); k.tone(0, 170, 300, 0.18, 0.3, { partials: rubber, attack: 0.02 }); k.thud(0.17, 130, 0.5, 0.08); }],
  skid: [0.06, 0.34, 4, (k) => { k.air(0, 0.24, 1, [2800, 1300], { q: 0.9, rough: 0.8, decay: 2.5, attack: 0.008 }); k.tone(0, k.near(920), 640, 0.12, 0.13, { partials: [1, 0.4, 0.3], vib: 0.02, vibRate: 40 }); }],
  bounce: [0.12, 0.6, 4, (k) => { k.thud(0, 110, 0.7, 0.1); k.struck(0, 260, 'hollow', 0.4); const f = hz(60); k.tone(0.01, f * 0.7, f * 2, 0.36, 0.7, { bend: 0.13, vib: 0.07, vibRate: 14, partials: [1, 0.25, 0.35, 0.08], decay: 2.6 }); }, 60],
  launch: [0.18, 0.9, 2, (k) => { k.thud(0, 80, 0.9, 0.18); kick(k, 0, 0.6, 1.3); sproing(k, 0, 230, 0.6, 0.6); swish(k, 0.02, 0.6, 0.6, 300, 3400, 700); }],
  roll: [0.05, 0.35, 3, (k) => { swish(k, 0, 0.26, 1, 350, 1600); k.thud(0.05, 150, 0.4, 0.08); }],
  hurt: [0.17, 0.5, 4, (k) => { const f = k.rnd(0.92, 1.1); k.clip(0, 'slapA', 0.5, 0.85 * f); k.thud(0, 88 * f, 1, 0.16); k.struck(0, 210 * f, 'hollow', 0.6); k.tone(0.02, 480 * f, 190 * f, 0.22, 0.3, { partials: rubber, vib: 0.09, vibRate: 19 }); }],
  fallAir: [0.075, 1.3, 2, (k) => { k.clip(0, 'siren', 0.3, 0.8, { from: 0.28, dur: 1.2 }); k.tone(0, 880, 210, 1.1, 0.5, { decay: 1.4, attack: 0.03, vib: 0.02 }); swish(k, 0, 1.1, 0.35, 500, 1300, 260); }],
  flop: [0.12, 0.7, 2, (k) => { k.thud(0, 78, 0.9, 0.2); k.air(0, 0.3, 0.5, [900, 220], { q: 0.6, rough: 0.6 }); k.clip(0.16, 'blatLow', 0.16, 1.1); }],
  pop2: [0.09, 0.4, 3, (k) => { k.tone(0, 260, 1100, 0.07, 0.8, { attack: 0.002, decay: 1 }); k.struck(0.055, 900, 'hollow', 0.5); swish(k, 0.02, 0.25, 0.4, 900, 4000, 2000); }],
  crack: [0.09, 0.35, 4, (k) => { k.clip(0.05, 'slapB', 0.35, 1.5); swish(k, 0, 0.24, 0.7, 500, 3600, 1500); k.snap(0.05, 0.25, 5000); }],
  ignite: [0.16, 1.2, 1, (k) => { k.thud(0, 66, 0.9, 0.24); k.air(0, 1, 0.9, [280, 2400, 900], { q: 0.7, attack: 0.03, decay: 2.4 }); k.tone(0, 98, 392, 0.4, 0.4, { partials: [1, 0.6, 0.4, 0.25, 0.15], decay: 1.2, attack: 0.02 }); k.clip(0.02, 'slapA', 0.3, 0.9); }],
  fizzle: [0.045, 0.6, 2, (k) => { k.tone(0, 420, 150, 0.35, 0.6, { partials: rubber, vib: 0.05, vibRate: 15, decay: 1.4 }); k.air(0, 0.3, 0.4, [1800, 500], { q: 0.8 }); }],
};

export const CUES = {
  jump: (a, e, kind) => {
    if (kind) { a.hit('launch', { gain: 0.7 }); a.say(kind, 'effort'); return; }
    a.hit('jump', { tune: [0, 64] });
    if (a.chance(0.3)) a.say('pip', 'hup');
  },
  handup: (a) => { a.hit('handup', { tune: [2, 71] }); if (a.chance(0.5)) a.say('pip', 'hup', { bend: 3 }); },
  step: every(0.07, (a, e) => a.hit(`step:${ground(e)}`, { group: 'foot', prio: 1 })),
  land: every(0.06, (a, e, kind, p) => {
    const hard = p >= 9;
    a.hit(`land:${ground(e)}:${hard ? 'hard' : 'soft'}`, { gain: hard ? 1 : Math.min(1, 0.45 + p / 14), group: 'foot', prio: hard ? 4 : 2 });
    if (!kind && hard) a.say('pip', 'puff');
  }),
  skid: every(0.14, (a) => a.hit('skid', { group: 'foot', prio: 1 })),
  ledge: (a) => { a.hit('ledge'); a.say('pip', 'puff', { gain: 0.8 }); },
  hoist: (a) => { a.hit('hoist'); if (a.chance(0.5)) a.say('pip', 'hup'); },
  roll: (a) => a.hit('roll'),
  bounce: (a, e, kind, p) => {
    a.hit('bounce', { tune: [[0, 2, 4][Math.min(3, Math.max(1, Math.round(p))) - 1], 60], prio: 5 });
    if (p >= 3) a.hit('launch', { prio: 5 });
  },
  hurt: (a, e) => {
    a.streak(0);
    a.hit('hurt', { prio: 9 });
    a.say('pip', 'hurt', { delay: 0.03, force: true });
    a.duck(0.45, 0.2);
    // Somebody always finds that funny.
    if (!e.quiet && a.chance(0.6)) a.crowdNear('snicker', 0.45);
  },
  fall: (a) => a.hit('fallAir', { prio: 6 }),
  dead: (a) => { a.hit('flop', { prio: 9 }); a.stinger('dead', 0.25); a.duck(0.25, 1.4); },
  respawn: (a) => { a.hit('pop2', { prio: 5 }); a.say('pip', 'puff', { delay: 0.2 }); },
  // Three gears. The last one catches fire.
  flowUp: (a, e, kind, p) => {
    a.hit('crack', { bend: p * 2 - 3, prio: 4, gain: 0.7 + p * 0.15 });
    for (let i = 0; i < p; i++) a.hit('pop', { tune: [p + i, 69, true], delay: 0.05 + i * 0.07, gain: 0.6, prio: 4 });
    if (p < 3) return;
    a.hit('ignite', { prio: 7 });
    a.hit('shine', { tune: [3, 84], delay: 0.2, gain: 0.7, prio: 5 });
    a.say('pip', 'haa', { delay: 0.05 });
    a.duck(0.6, 0.25);
  },
  flowDown: (a, e, kind, p) => a.hit('fizzle', { bend: p * 2, gain: p ? 0.7 : 1 }),
};
