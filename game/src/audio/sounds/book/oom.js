// The biggest Hum of all, asleep under the fortress, and the day he wakes up.
import { hz } from '../signal.js';
import { kick, rubber, swish } from '../tricks.js';

export const TAKES = {
  gale: [0.24, 2.6, 1, (k) => { k.air(0, 0.5, 1.1, [5200, 1500], { q: 0.6, attack: 0.004, decay: 3 }); kick(k, 0.01, 1.2, 0.7); k.thud(0.01, 46, 1.2, 0.6); k.clip(0.01, 'bark', 0.4, 0.55); k.clip(0.06, 'blatLow', 0.35, 0.7); k.air(0.1, 2.4, 0.8, [2400, 900, 300], { q: 0.6, attack: 0.05, decay: 2.4, rough: 0.5 }); }],
  hatSlide: [0.15, 3.6, 1, (k) => { k.creak(0, 2.7, 0.9, [9, 46], 170, 'girder', { ring: 0.5 }); k.air(0, 3.2, 0.6, [200, 520, 160], { q: 0.7, attack: 0.3, decay: 1, rough: 0.8 }); k.tumble(0.3, 12, 2.4, 420, 'girder', 0.3); k.tumble(0.6, 16, 2.4, 1300, 'link', 0.2); k.tone(2.4, 520, 130, 1.1, 0.35, { partials: rubber, attack: 0.1, decay: 1 }); }],
  rumble: [0.16, 4, 1, (k) => { k.air(0, 3.8, 1, [90, 190, 110], { q: 0.8, attack: 1, decay: 0.8, rough: 0.6 }); k.air(0, 3.8, 0.4, [380, 520, 300], { q: 0.8, attack: 1.2, decay: 1, rough: 0.9 }); k.tumble(0.8, 16, 2.6, 560, 'stone', 0.25); }],
  blast: [0.15, 1.8, 2, (k) => { swish(k, 0, 1.4, 0.8, 300, 3200, 1400); k.clip(0, 'siren', 0.5, 0.9, { from: 0.1, dur: 1.6 }); }],
  // Up, up, and that is them gone for today.
  star: [0.1, 1.9, 1, (k) => { k.struck(0, hz(96), 'bell', 0.6, { ring: 1.4 }); k.clip(0.02, 'twinkle', 0.5, 1); }, 96],
  toy: [0.085, 0.45, 4, (k) => { const f = k.rnd(0.94, 1.08); k.tone(0, 720 * f, 1240 * f, 0.1, 0.8, { attack: 0.006, partials: [1, 0.5, 0.45, 0.2], decay: 0.6 }); k.tone(0.12, 1080 * f, 620 * f, 0.17, 0.6, { attack: 0.012, partials: [1, 0.5, 0.4, 0.2], decay: 1.3 }); k.air(0, 0.25, 0.16, [2600, 1500], { q: 1.4 }); }],
};

export const CUES = {
  oomBreath: (a) => a.say('oom', 'breath', { wet: 0.5, prio: 2, carry: 0.25 }),
  oomStir: (a, e) => a.say('oom', e.finale ? 'inhale' : 'stir', { wet: e.finale ? 0.15 : 0.5, gain: e.finale ? 0.55 : 1, prio: e.finale ? 9 : 6, force: !!e.finale, carry: 0.2 }),
  // FINALE in beats.js keeps the time: he goes, they fly, the hat slides for
  // three seconds. Once it is quiet up there, the yawn of a hundred years.
  oomWake: (a) => {
    a.hit('gale', { carry: 0.15, prio: 10, wet: 0.6 });
    a.say('oom', 'sneeze', { prio: 10, force: true, wet: 0.5, carry: 0.15 });
    a.hit('hatSlide', { delay: 0.3, gain: 0.5, carry: 0.3, prio: 8, wet: 0.4 });
    for (const delay of [1.1, 1.45]) a.hit('bounce', { tune: [0, 54], delay, gain: 0.5, carry: 0.2 }); // blink, blink
    a.hit('rumble', { delay: 2.8, gain: 0.35, carry: 0.3, prio: 7 });
    a.say('oom', 'yawn', { delay: 3.3, gain: 0.55, prio: 9, force: true, wet: 0.6, carry: 0.2 });
    a.hit('petal', { tune: [4, 65], delay: 3.4, prio: 7, carry: 0.2, wet: 0.5 }); // a flower, out of his head
    for (let i = 0; i < 5; i++) a.hit('flop', { delay: 6.45 + i * 0.22, bend: i % 2 ? -5 : -3, gain: 0.55 - i * 0.06, side: i % 2 ? 0.4 : -0.4, carry: 0.2, prio: 5 }); // ears
    a.duck(0.25, 3);
  },
  oomSmile: (a) => { a.say('oom', 'content', { prio: 8, force: true, wet: 0.5, carry: 0.2 }); a.duck(0.6, 1.4); },
  bump: (a) => { a.hit('flop', { prio: 8, gain: 1.4 }); a.hit('heavy', { prio: 7, gain: 0.7 }); a.say('king', 'hurt', { delay: 0.03, prio: 7 }); a.say('queen', 'gasp', { delay: 0.12, prio: 8, force: true }); a.duck(0.5, 0.4); },
  chainsOff: (a) => { [0, 0.14, 0.36].forEach((delay, i) => a.hit('chainSnap', { delay, gain: 0.6 - 0.1 * i, bend: -2 * i, carry: 0.4, prio: 8, wet: 0.4 })); a.duck(0.45, 1.6); },
  // Over the horizon. `twinkle` is the last word.
  blastOff: (a, e) => {
    // All four of them. The sneeze has already made the bang.
    if (e.who === 'all') {
      a.say('king', 'fall', { prio: 8, force: true, carry: 0.2 });
      a.say('nut', 'fall', { delay: 0.12, prio: 7, force: true, carry: 0.2 }); a.say('bolt', 'fall', { delay: 0.2, prio: 7, force: true, carry: 0.2 });
      a.hit('blast', { prio: 7, gain: 0.6, carry: 0.2 });
      return;
    }
    a.hit('massive', { prio: 10, wet: 0.6 }); a.hit('blast', { delay: 0.1, prio: 7 });
    a.say('queen', 'shriek', { delay: 0.2, prio: 8 }); a.duck(0.3, 1.8);
    if (e.who !== 'trio') return;
    a.say('nut', 'fall', { delay: 0.28, prio: 8 });
    a.say('bolt', 'fall', { delay: 0.36, prio: 8 });
  },
  twinkle: (a) => a.hit('star', { tune: [4, 96], prio: 9, wet: 0.7, carry: 0.1 }),
  squeak: (a) => a.hit('toy', { prio: 9, wet: 0.7, carry: 0.1 }),
};
