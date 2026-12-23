// Pip's hands when they hold on: hooks, cables, slings, cages.
import { semis } from '../signal.js';
import { every, kick, rubber, sproing, swish } from '../tricks.js';

export const TAKES = {
  grab: [0.09, 0.3, 4, (k) => { k.clip(0, 'slapB', 0.35, 1.2); k.air(0, 0.07, 0.6, [1000, 420], { q: 0.7, decay: 4 }); k.tone(0.01, 240, 330, 0.16, 0.35, { partials: rubber, vib: 0.05, vibRate: 24 }); k.thud(0, 150, 0.35, 0.07); }],
  zip: [0.09, 0.42, 4, (k) => { const f = k.rnd(0.94, 1.08); k.tone(0, 190 * f, 980 * f, 0.3, 0.5, { partials: rubber, decay: 1.6, vib: 0.02, vibRate: 30 }); for (let i = 0; i < 16; i++) k.struck(0.27 * (i / 16) ** 0.75, 1100 * semis(i * 0.9), 'link', 0.09, { ring: 0.4 }); swish(k, 0, 0.32, 0.45, 600, 3800, 1800); }],
  cable: [0.1, 0.9, 3, (k) => { for (let i = 0; i < 30; i++) k.struck(0.8 * (i / 30) ** 0.8, k.near(1250, 0.08), 'link', 0.3 * (1 - i / 40), { ring: 0.8 }); k.air(0, 0.8, 0.8, [900, 2800, 2200], { q: 2, attack: 0.06, decay: 1 }); k.tone(0, 300, 640, 0.75, 0.16, { partials: rubber, attack: 0.08, decay: 1 }); }],
  fling: [0.095, 0.45, 3, (k) => { k.tone(0, 820, 230, 0.2, 0.4, { partials: rubber, decay: 2 }); swish(k, 0, 0.34, 1, 700, 3000, 420); k.struck(0, 340, 'hollow', 0.4); }],
  throw: [0.1, 0.45, 3, (k) => { swish(k, 0, 0.3, 1, 300, 1900, 420); k.thud(0, 130, 0.35, 0.1); k.tone(0, 160, 330, 0.18, 0.35, { partials: rubber }); }],
  // Four stages of a rope that is not sure about this.
  slingPull: [0.075, 0.34, 4, (k, v) => { k.creak(0, 0.24, 0.8, [34 + v * 12, 70 + v * 26], 300 * semis(v * 3.5), 'wood', { ring: 1.4 }); k.tone(0, 130 * semis(v * 3.5), 150 * semis(v * 3.5 + 2), 0.28, 0.35, { partials: rubber, attack: 0.05, vib: 0.03 + v * 0.012, vibRate: 16 + v * 4, decay: 1 }); }],
  slingGo: [0.2, 1.1, 2, (k) => { k.clip(0, 'slapA', 0.45, 0.7); kick(k, 0, 0.8, 1.2); k.thud(0, 70, 0.8, 0.2); sproing(k, 0, 175, 0.6, 0.62); swish(k, 0, 0.8, 0.9, 260, 3600, 500); k.tone(0.02, 260, 1250, 0.5, 0.2, { decay: 2 }); }],
  tug: [0.06, 0.3, 4, (k) => { k.creak(0, 0.2, 0.7, [40, 75], k.rnd(320, 420), 'wood'); k.tone(0, 150, 190, 0.22, 0.4, { partials: rubber, attack: 0.03, vib: 0.05, vibRate: 22 }); }],
  yank: [0.13, 0.45, 3, (k) => { k.tone(0, 200, 760, 0.16, 0.6, { partials: rubber, decay: 1.5 }); k.struck(0.1, 280, 'crate', 0.8); k.thud(0.1, 88, 0.8, 0.16); k.clip(0.1, 'slapB', 0.3, 0.8); }],
};

export const CUES = {
  grab: (a) => a.hit('grab', { prio: 5 }),
  zip: (a) => { a.hit('grab', { gain: 0.6 }); a.hit('zip', { prio: 4 }); },
  hook: (a) => { a.hit('step:chain', { gain: 2.6, prio: 4 }); a.hit('grab', { gain: 0.7, prio: 4 }); },
  cable: (a) => { a.hit('grab', { gain: 0.6 }); a.hit('cable', { prio: 5 }); },
  fling: (a, e, kind) => { a.hit('fling', { prio: 4, bend: kind === 'cable' ? 3 : 0 }); if (kind === 'hook' || kind === 'cable') a.hit('step:chain', { gain: 2, bend: 3 }); a.hit('crack', { delay: 0.06, gain: 0.7 }); a.say('pip', 'hah'); },
  throw: (a) => { a.hit('throw', { prio: 5 }); a.say('pip', 'hah'); },
  // Straight after him through the air, boots first.
  follow: (a) => { a.hit('whooshBig', { prio: 7 }); a.hit('kick', { prio: 7 }); a.say('pip', 'haa', { force: true }); },
  haul: (a, e, kind) => { a.hit('grab', { prio: 5 }); a.hit('hoist', { delay: 0.04 }); a.say('pip', 'strain'); a.say(kind, 'notice', { bend: 5, delay: 0.08, force: true }); },
  tug: every(0.16, (a) => { a.hit('tug'); if (a.chance(0.3)) a.say('pip', 'strain'); }),
  tugStart: (a) => { a.hit('grab'); a.say('king', 'notice'); },
  yank: (a) => { a.hit('yank', { prio: 6 }); a.say('pip', 'hah'); },
  rope: every(0.12, (a, e, kind, p) => a.hit('slingPull', { take: Math.min(3, Math.max(0, Math.round((p - 6) / 1.5))), choke: 'pull' })),
  slingPull: every(0.1, (a, e, kind, p) => a.hit('slingPull', { take: Math.min(3, Math.round(p * 3)), choke: 'pull', prio: 4 })),
  slingGo: (a) => { a.hush('pull'); a.hit('slingGo', { prio: 8, wet: 0.4 }); a.say('pip', 'haa', { delay: 0.04 }); a.duck(0.5, 0.2); },
  cageGrab: (a) => { a.hit('grab', { prio: 5 }); a.hit('far:chain', { gain: 1.2, prio: 4 }); a.say('pip', 'strain'); },
  cageRip: (a) => { a.hit('yank', { prio: 6 }); a.hit('cage', { prio: 7, wet: 0.3 }); a.say('pip', 'hah'); },
};
