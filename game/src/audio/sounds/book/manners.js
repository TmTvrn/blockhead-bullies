// How the bullies behave when they are not hitting anybody.
import { every } from '../tricks.js';

const GAG = {
  toss: ['throw', 0.6, 4], catch: ['dock', 1.7], squeak: ['toy', 0.8], tap: ['dock', 1.3, 6], pop: ['pop2', 0.8], slam: ['land:wood:hard', 1], thump: ['land:land:hard', 0.8],
  whoosh: ['whooshBig', 0.9], clink: ['clink', 0.8], yank: ['yank', 0.8], boing: ['bounce', 0.7], inhale: ['sniff', 1, -4], knock: ['land:wood:soft', 1.2],
  hop: ['hop', 0.8], snatch: ['whoosh', 1, 3], ah: ['sniff', 0.8, 2], achoo: ['achoo', 0.9],
};

export const TAKES = {
  dizzy: [0.055, 1.1, 2, (k) => { const f = k.rnd(1100, 1400), hop = k.rnd(0.14, 0.18); for (let i = 0; i < 6; i++) k.tone(i * hop, f + 260 * ((i * (f > 1250 ? 2 : 1)) % 3), f * 1.2 + 260 * (i % 3), 0.13, 0.5, { partials: [1, 0.1], attack: 0.01 }); k.clip(0, 'flexa', 0.12, 0.6, { from: 0.4, dur: 0.9 }); }],
};

export const CUES = {
  entrance: (a, e) => {
    const who = e.who ?? e.kind;
    a.hit('ui:slam', { prio: 8, wet: 0.4 });
    // The Queen laughs on her own beat, see `ho`.
    if (who === 'queen') { a.duck(0.35, 0.8); return; }
    if (who === 'king') a.say('king', 'roar', { delay: 0.3, prio: 9, force: true, wet: 0.5 });
    else if (who === 'nut' || who === 'bolt') { a.say('nut', 'laugh', { delay: 0.3, prio: 8 }); a.say('bolt', 'laugh', { delay: 0.55, prio: 8 }); } else a.say(who, 'belly', { delay: 0.3, prio: 8 });
    a.duck(0.35, 1.8);
  },
  notice: (a, e, kind) => a.say(kind, 'notice', { force: true }),
  laugh: every(0.12, (a, e, kind, p) => {
    a.say(kind, p >= 2 ? 'belly' : 'laugh');
    // He always laughs himself into a sneeze.
    if (kind === 'achoo') a.hit('achoo', { delay: 1.35, gain: 0.45, bend: 5 });
  }),
  giggle: (a, e, kind) => a.say(kind, 'snicker'),
  gang: (a, e, kind, p) => a.gang(e.mood ?? 'laugh', p || 3),
  jeer: (a, e, kind) => a.say(kind, 'jeer'),
  // What they do to a Hum while they think nobody is looking. The Hums and the
  // faces answer for themselves, this is only the noise in between.
  gag: (a, e, kind) => { const g = GAG[kind]; if (g) a.hit(g[0], { gain: g[1], bend: g[2] ?? 0, carry: 0.6, prio: 3, group: 'gag' }); if (kind === 'laugh' || kind === 'notice') a.say(e.who, kind, { carry: 0.6 }); },
  gasp: (a, e, kind, p) => {
    if ((e.who ?? kind) !== 'queen') { a.say(kind, 'notice'); return; }
    a.say('queen', 'gasp', { force: true });
    if (p > 1) a.say('queen', 'shriek', { delay: 0.55, force: true, prio: 8 });
  },
  panic: (a, e, kind) => { a.say(kind, 'ko', { gain: 0.7 }); a.hit('scrabble', { gain: 0.6 }); },
  fume: (a, e, kind) => { a.hit('steam', { gain: 0.8 }); a.say(kind, 'grunt', { bend: 3 }); },
  shove: (a, e, kind) => { a.hit('land:wood:soft', { gain: 0.6 }); a.say(kind, 'grunt'); },
  poke: every(0.1, (a) => a.hit('dock', { gain: 1.4, bend: 5 })),
  toss: (a, e, kind) => { a.hit('throw', { gain: 0.5, bend: 4 }); a.say(kind, 'grunt', { gain: 0.7 }); },
  shrug: (a, e, kind) => { a.hit('dock', { gain: 1.5 }); a.say(kind, 'snicker'); },
  stun: (a, e, kind) => { a.hit('dizzy', { prio: 3 }); a.say(kind, 'stun', { delay: 0.1 }); },
  revive: (a, e, kind) => { a.hit('pop2'); a.say(kind, 'notice'); },
  crowd: every(0.7, (a, e, kind) => a.gang(kind === 'boo' ? 'boo' : kind === 'gasp' ? 'notice' : 'cheer', 4)),
};
