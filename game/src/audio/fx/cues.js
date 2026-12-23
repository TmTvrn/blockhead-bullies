// What the game says -> what we hear. Every line is (a, e, kind, power), where
// `a` is the booth in index.js: hit, say, gang, tuned, tune, duck.
const SKINS = {
  lawn: 'land', clay: 'land', root: 'land', stone: 'stone', plank: 'wood', scaffold: 'wood', crate: 'wood',
  red: 'iron', blue: 'iron', gold: 'iron', lift: 'iron', swapRed: 'iron', swapBlue: 'iron', girder: 'iron', prop: 'iron', fortress: 'iron',
  grate: 'grate', chain: 'chain',
};
const ground = (e) => SKINS[e.skin] ?? 'land';
const BIG = new Set(['timber', 'thud', 'walker', 'blockade', 'king', 'bruiser', 'conk']);
// Whoever sits in one of these speaks for himself, see `blastOff`.
const MACHINES = new Set(['crane', 'airship', 'muncher']);
const isKing = (kind) => kind === 'king' || kind === 'bruiser';

// Wind-ups have to be told apart with eyes shut.
const WIND = {
  queen: ['fan'], boing: ['coil'], bonk: ['windup'], timber: ['timber'], saw: ['sawRev'], bomb: ['fuse'], rotor: ['flap'],
  achoo: ['sniff'], blockade: ['windup'], thud: ['coil'], walker: ['far:crane', 1.6], crane: ['far:crane', 1.6], bruiser: ['windup', 1.3], king: ['windup', 1.3],
};
const STRIKE = {
  boing: ['boing'], bonk: ['lash'], timber: ['lash'], saw: ['sawGo'], rotor: ['lash'], thud: ['coilDrop'], blockade: ['lash'],
  queen: ['sweep'], conk: ['chainOut'], yoink: ['throw'], bruiser: ['fistOut'], king: ['fistOut'], fist: ['lash'], bomb: ['hop'], crane: ['sweep'],
};

const GAG = {
  toss: ['throw', 0.6, 4], catch: ['dock', 1.7], squeak: ['toy', 0.8], tap: ['dock', 1.3, 6], pop: ['pop2', 0.8], slam: ['land:wood:hard', 1], thump: ['land:land:hard', 0.8],
  whoosh: ['whooshBig', 0.9], clink: ['clink', 0.8], yank: ['yank', 0.8], boing: ['bounce', 0.7], inhale: ['sniff', 1, -4], knock: ['land:wood:soft', 1.2],
  hop: ['hop', 0.8], snatch: ['whoosh', 1, 3], ah: ['sniff', 0.8, 2], achoo: ['achoo', 0.9],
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
  // Pip
  jump: (a, e, kind) => {
    if (kind) { a.hit('launch', { gain: 0.7 }); a.say(kind, 'effort'); return; }
    a.hit('jump', { tune: [0, 64] });
    if (a.chance(0.3)) a.say('pip', 'hup');
  },
  handup: (a) => { a.hit('handup', { tune: [2, 71] }); if (a.chance(0.5)) a.say('pip', 'hup', { bend: 3 }); },
  step: (a, e) => a.hit(`step:${ground(e)}`, { group: 'foot', prio: 1 }),
  land: (a, e, kind, p) => {
    const hard = p >= 9;
    a.hit(`land:${ground(e)}:${hard ? 'hard' : 'soft'}`, { gain: hard ? 1 : Math.min(1, 0.45 + p / 14), group: 'foot', prio: hard ? 4 : 2 });
    if (!kind && hard) a.say('pip', 'puff');
  },
  skid: (a) => a.hit('skid', { group: 'foot', prio: 1 }),
  ledge: (a) => { a.hit('ledge'); a.say('pip', 'puff', { gain: 0.8 }); },
  hoist: (a) => { a.hit('hoist'); if (a.chance(0.5)) a.say('pip', 'hup'); },
  roll: (a) => a.hit('roll'),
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
  hit: (a, e, kind, p) => {
    a.streak(1);
    const heavy = p > 1 || e.charged;
    a.hit(heavy ? 'heavy' : 'connect', { prio: 8, wet: heavy ? 0.5 : 0.2 });
    a.hit('pop', { tune: [a.combo - 1, 69, true], gain: heavy ? 1 : 0.85, prio: 7 });
    if (heavy) a.duck(0.5, 0.14);
    if (kind && a.chance(0.55)) a.say(kind, 'yelp', { delay: 0.05, gain: 0.75 });
  },
  counter: (a, e, kind, p) => { a.hit('counter', { tune: [4, 79], prio: 8 }); a.hit('heavy', { prio: 8, gain: p > 1 ? 1 : 0.8, wet: 0.5 }); a.duck(0.4, 0.2); },
  ouch: (a, e, kind) => a.say(kind, 'yelp', { force: true }),
  knock: (a, e, kind, p) => a.hit('fly', { gain: Math.min(1, 0.5 + p / 20), prio: 4 }),
  bowl: (a, e, kind) => { a.hit('bowl', { prio: 8, wet: 0.4 }); a.streak(1); a.hit('pop', { tune: [a.combo + 1, 69, true], prio: 6 }); a.say(kind, 'yelp', { delay: 0.04 }); },
  ko: (a, e, kind) => {
    a.streak(1);
    a.hit(BIG.has(kind) ? 'massive' : 'heavy', { prio: 9, wet: 0.5, gain: BIG.has(kind) ? 0.85 : 0.9 });
    a.hit('bits', { delay: 0.06, prio: 6 });
    a.hit('pop', { tune: [a.combo + 1, 69, true], prio: 7 });
    a.say(kind, 'ko', { delay: 0.05, force: true });
    a.duck(0.45, 0.2);
  },
  bossKO: (a, e, kind) => {
    a.hit('massive', { prio: 10, wet: 0.8 });
    if (!MACHINES.has(kind)) a.say(isKing(kind) || !kind ? 'king' : kind, 'fall', { delay: 0.12, prio: 9, force: true });
    a.hit('bits', { delay: 0.5 }); a.hit('bits', { delay: 0.8, bend: -5 });
    a.duck(0.2, 0.9);
  },
  clink: (a, e, kind) => a.hit(kind === 'stone' ? 'clank' : 'clink', { prio: 5 }),
  clap: (a) => a.hit('clap', { prio: 7, wet: 0.35 }),
  catch: (a, e, kind, p) => {
    a.hit('caught', { prio: 10, wet: 0.5 });
    a.hit('shine', { tune: [Math.min(6, Math.max(0, p - 1) * 2), 81], prio: 9, delay: 0.03 });
    a.duck(0.3, 0.28);
  },
  bigmitts: (a) => { a.hit('power', { prio: 7 }); a.say('pip', 'strain', { delay: 0.05 }); },
  grab: (a) => a.hit('grab', { prio: 5 }),
  zip: (a) => { a.hit('grab', { gain: 0.6 }); a.hit('zip', { prio: 4 }); },
  fling: (a, e, kind) => { a.hit('fling', { prio: 4, bend: kind === 'cable' ? 3 : 0 }); if (kind === 'hook' || kind === 'cable') a.hit('step:chain', { gain: 2, bend: 3 }); a.hit('crack', { delay: 0.06, gain: 0.7 }); a.say('pip', 'hah'); },
  throw: (a) => { a.hit('throw', { prio: 5 }); a.say('pip', 'hah'); },
  tug: (a) => { a.hit('tug'); if (a.chance(0.3)) a.say('pip', 'strain'); },
  tugStart: (a) => { a.hit('grab'); a.say('king', 'notice'); },
  rope: (a, e, kind, p) => a.hit('slingPull', { take: Math.min(3, Math.max(0, Math.round((p - 6) / 1.5))), choke: 'pull' }),
  yank: (a) => { a.hit('yank', { prio: 6 }); a.say('pip', 'hah'); },
  slingPull: (a, e, kind, p) => a.hit('slingPull', { take: Math.min(3, Math.round(p * 3)), choke: 'pull', prio: 4 }),
  slingGo: (a) => { a.hush('pull'); a.hit('slingGo', { prio: 8, wet: 0.4 }); a.say('pip', 'haa', { delay: 0.04 }); a.duck(0.5, 0.2); },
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
  bounce: (a, e, kind, p) => {
    a.hit('bounce', { tune: [[0, 2, 4][Math.min(3, Math.max(1, Math.round(p))) - 1], 60], prio: 5 });
    if (p >= 3) a.hit('launch', { prio: 5 });
  },

  hook: (a) => { a.hit('step:chain', { gain: 2.6, prio: 4 }); a.hit('grab', { gain: 0.7, prio: 4 }); },
  cable: (a) => { a.hit('grab', { gain: 0.6 }); a.hit('cable', { prio: 5 }); },
  // Straight after him through the air, boots first.
  follow: (a) => { a.hit('whooshBig', { prio: 7 }); a.hit('kick', { prio: 7 }); a.say('pip', 'haa', { force: true }); },
  haul: (a, e, kind) => { a.hit('grab', { prio: 5 }); a.hit('hoist', { delay: 0.04 }); a.say('pip', 'strain'); a.say(kind, 'notice', { bend: 5, delay: 0.08, force: true }); },
  cageGrab: (a) => { a.hit('grab', { prio: 5 }); a.hit('far:chain', { gain: 1.2, prio: 4 }); a.say('pip', 'strain'); },
  cageRip: (a) => { a.hit('yank', { prio: 6 }); a.hit('cage', { prio: 7, wet: 0.3 }); a.say('pip', 'hah'); },

  // Finding things
  // Two octaves up, then round and round in the upper one.
  marble: (a, e, kind, p) => a.hit('note', { tune: [p <= 10 ? p - 1 : 5 + ((p - 11) % 5), 71, true], prio: 3, gain: 0.95 }),
  bigMarble: (a) => { a.hit('gem', { tune: [0, 72], prio: 7, wet: 0.5 }); a.duck(0.5, 0.5); },
  yarn: (a) => a.hit('yarn', { tune: [2, 76], prio: 4 }),
  checkpoint: (a) => { a.stinger('checkpoint'); a.duck(0.4, 0.8); },
  crate: (a, e, kind) => { a.hit(kind === 'cube' ? 'clank' : 'crate', { prio: 6 }); a.hit('pop', { tune: [a.combo, 64, true], gain: 0.4 }); },
  wallBreak: (a) => { a.hit('wall', { prio: 8, wet: 0.5 }); a.duck(0.45, 0.4); },
  drawer: (a) => a.hit('drawer', { prio: 5 }),
  swap: (a) => a.hit('swap', { prio: 5 }),
  gateOpen: (a) => { a.hit('gate', { prio: 7, wet: 0.5 }); a.stinger('open', 1.05); },
  cageHit: (a, e) => { a.hit('clank', { prio: 5 }); a.say('hum', 'startle', { delay: 0.06, note: e.note }); },
  cageBreak: (a, e, kind) => a.hit(kind === 'jar' ? 'jar' : 'cage', { prio: 8, wet: 0.3 }),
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

  // The biggest Hum of all, asleep under the fortress.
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

  // Hums. e.note is the MIDI note of this one, if it has its own.
  hum: (a, e) => a.say('hum', 'hum', { note: e.note }),
  humCurious: (a, e) => a.say('hum', 'curious', { note: e.note }),
  humHit: (a, e) => a.say('hum', 'squeak', { note: e.note, force: true }),
  humToss: (a, e) => a.say('hum', a.chance(0.4) ? 'whee' : 'squeak', { note: e.note }),
  humStartle: (a, e) => a.say('hum', 'startle', { note: e.note }),
  whimper: (a, e) => a.say('hum', a.chance(0.75) ? 'whimper' : 'sob', { note: e.note }),
  humFree: (a, e, kind, p) => { a.say('hum', 'joy', { note: e.note, prio: 9, force: true, delay: 0.1, wet: 0.3 }); a.bloom(p); a.duck(0.45, 1.5); },
  bloom: (a, e, kind, p) => a.bloom(p),
  humCheer: (a, e) => a.say('hum', a.chance(0.5) ? 'joy' : 'giggle', { note: e.note }),
  humSleep: (a, e) => a.say('hum', 'sleep', { note: e.note }),

  // The crew
  notice: (a, e, kind) => a.say(kind, 'notice', { force: true }),
  laugh: (a, e, kind, p) => {
    a.say(kind, p >= 2 ? 'belly' : 'laugh');
    // He always laughs himself into a sneeze.
    if (kind === 'achoo') a.hit('achoo', { delay: 1.35, gain: 0.45, bend: 5 });
  },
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
  poke: (a) => a.hit('dock', { gain: 1.4, bend: 5 }),
  toss: (a, e, kind) => { a.hit('throw', { gain: 0.5, bend: 4 }); a.say(kind, 'grunt', { gain: 0.7 }); },
  wind: (a, e, kind) => { const [name, gain = 1] = WIND[kind] ?? ['windup']; a.hit(name, { gain, prio: 5 }); if (BIG.has(kind) || a.chance(0.5)) a.say(kind, 'effort', { gain: 0.8 }); },
  lock: (a) => a.hit('ui:tick', { bend: -7, gain: 1.5, prio: 7 }),
  strike: (a, e, kind) => { const [name] = STRIKE[kind] ?? ['lash']; a.hit(name, { prio: 6 }); if (kind !== 'fist' && a.chance(0.6)) a.say(kind, 'strike', { gain: 0.8 }); },
  slam: (a, e, kind, p) => {
    if (kind === 'bonk') a.hit('hammer', { prio: 7, wet: 0.3 });
    else a.hit(p >= 2.5 ? 'slamHuge' : 'slam', { prio: 7, wet: 0.4, gain: kind === 'boing' || kind === 'rotor' ? 0.75 : 1 });
    if (p >= 2.5) a.duck(0.5, 0.2);
  },
  sweep: (a, e, kind) => { a.hit('sweep', { prio: 6 }); a.say(kind, 'strike'); },
  hop: (a, e, kind) => a.hit('hop', { gain: BIG.has(kind) ? 1.2 : 0.9 }),
  foeDrop: (a) => a.hit('coilDrop', { gain: 0.9 }),
  kick: (a, e, kind) => { a.hit('kick', { prio: 6 }); a.say(kind, 'grunt'); },
  wave: (a) => a.hit('shock', { gain: 0.8, prio: 4 }),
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
  flap: (a) => a.hit('flap', { group: 'foot', prio: 1 }),
  fuse: (a, e, kind, p) => { a.hit('fuse', { take: Math.max(0, Math.min(2, Math.round(p) - 1)), prio: 7 }); if (p >= 3) a.say('bomb', 'yelp'); },
  boom: (a) => { a.hit('boom', { prio: 9, wet: 0.6 }); a.duck(0.35, 0.35); },
  rocket: (a) => a.hit('fly', { gain: 1.3, bend: -4 }),
  buckle: (a) => { a.hit('far:groan', { gain: 2.4, prio: 7 }); a.hit('coilDrop'); a.say('walker', 'yelp'); },
  doorBash: (a) => a.hit('door', { prio: 7 }),
  doorOff: (a) => { a.hit('doorOff', { prio: 7 }); a.say('blockade', 'yelp', { delay: 0.2 }); },
  stun: (a, e, kind) => { a.hit('dizzy', { prio: 3 }); a.say(kind, 'stun', { delay: 0.1 }); },
  revive: (a, e, kind) => { a.hit('pop2'); a.say(kind, 'notice'); },
  drop: (a, e, kind) => { a.hit('far:crane', { gain: 1.6, prio: 4 }); a.say(kind, 'grunt', { delay: 0.5 }); },
  crowd: (a, e, kind) => a.gang(kind === 'boo' ? 'boo' : kind === 'gasp' ? 'notice' : 'cheer', 4),
  shrug: (a, e, kind) => { a.hit('dock', { gain: 1.5 }); a.say(kind, 'snicker'); },

  // The King, the Queen and their two geniuses
  roar: (a, e, kind) => {
    a.say(isKing(kind) || !kind ? 'king' : kind, isKing(kind) || !kind ? 'roar' : 'cheer', { prio: 9, force: true, wet: 0.5 });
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
  gust: (a) => { a.hit('gust', { prio: 8, wet: 0.3 }); a.say('queen', 'huff', { gain: 0.8 }); a.duck(0.6, 0.3); },
  hairOff: (a, e, kind, p) => { a.hit('hairOff', { bend: p * 2 - 3, prio: 9, wet: 0.3 }); a.say('queen', 'shriek', { delay: 0.25, prio: 9, force: true }); a.duck(0.4, 0.8); },
  // Everything has gone quiet. Then the shoe.
  shoeOff: (a) => a.hit('fly', { gain: 0.4, bend: 7, carry: 0.2 }),
  queenDown: (a) => a.hit('shoe', { prio: 8, wet: 0.4, carry: 0.3 }),
  fan: (a, e, kind, p) => a.hit('fan', { prio: 6, gain: p > 1 ? 1.35 : 1 }),
  order: (a) => { a.hit('fan', { prio: 5 }); a.say('queen', 'order', { delay: 0.12 }); },
  bicker: (a) => {
    a.say('nut', 'bicker'); a.say('bolt', 'bicker', { delay: 0.62 }); a.say('nut', 'huh', { delay: 1.3 }); a.say('bolt', 'bicker', { delay: 1.62, bend: 3 });
    a.hit('dock', { delay: 2.2, gain: 2.4 }); a.say('nut', 'yelp', { delay: 2.24 });
  },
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
  entrance: (a, e) => {
    const who = e.who ?? e.kind;
    a.hit('ui:slam', { prio: 8, wet: 0.4 });
    // The Queen laughs on her own beat, see `ho`.
    if (who === 'queen') { a.duck(0.35, 0.8); return; }
    if (isKing(who)) a.say('king', 'roar', { delay: 0.3, prio: 9, force: true, wet: 0.5 });
    else if (who === 'nut' || who === 'bolt') { a.say('nut', 'laugh', { delay: 0.3, prio: 8 }); a.say('bolt', 'laugh', { delay: 0.55, prio: 8 }); } else a.say(who, 'belly', { delay: 0.3, prio: 8 });
    a.duck(0.35, 1.8);
  },
  twinkle: (a) => a.hit('star', { tune: [4, 96], prio: 9, wet: 0.7, carry: 0.1 }),
  squeak: (a) => a.hit('toy', { prio: 9, wet: 0.7, carry: 0.1 }),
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
  trialWon: (a) => { a.stinger('newBest'); a.duck(0.4, 1.2); },
  secret: (a) => { a.hit('gem', { tune: [1, 72], prio: 7, wet: 0.7 }); a.duck(0.5, 0.8); },

  // The crane: Nut pulls the levers, Bolt has opinions.
  stuck: (a) => { a.hit('far:groan', { gain: 2, prio: 6 }); a.hit('coilDrop', { bend: -6 }); a.say('nut', 'huh', { delay: 0.25, force: true }); a.say('bolt', 'bicker', { delay: 0.75, force: true }); },
  unstuck: (a) => { a.hit('yank', { prio: 6 }); a.hit('far:chain', { gain: 1.6, prio: 4 }); a.say('bolt', 'laugh', { delay: 0.2 }); },
  leak: (a, e, kind, p) => { a.hit('leak', { bend: p * 2 - 2, prio: 7, wet: 0.2 }); a.say(p % 2 ? 'nut' : 'bolt', p > 1 ? 'yelp' : 'huh', { delay: 0.35 }); },
  // One bite of road.
  munch: (a) => a.hit('munch', { prio: 4, group: 'foot' }),
  muncherDown: (a) => a.hit('fallAir', { delay: 0.4, bend: -4, prio: 7, wet: 0.5 }),
  airshipDown: (a) => a.hit('fizzle', { prio: 4 }),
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
  boomDown: (a) => { a.hit('timberFall', { prio: 8, bend: -3, wet: 0.6 }); a.hit('chainSnap', { delay: 0.1, gain: 0.7, prio: 6 }); },
  crown: (a) => { a.hit('crown', { tune: [0, 79], prio: 9, wet: 0.5 }); a.duck(0.4, 1); },
  win: (a) => { a.stinger('win'); a.say('pip', 'haa', { delay: 0.2 }); a.duck(0.15, 3); },
  round: (a) => { a.stinger('round'); a.duck(0.45, 0.8); },
  roundClear: (a, e, kind) => { a.stinger(kind === 'clean' ? 'newBest' : 'open'); a.duck(0.4, 1); },
  act: (a) => a.hit('ui:slam', { gain: 0.6, wet: 0.5 }),

  // Machines close by, one shot each
  chainLoad: (a) => a.hit('far:chain', { gain: 1.6 }),
  chainSnap: (a) => { a.hit('chainSnap', { prio: 7, wet: 0.5 }); },
  craneGo: (a) => a.hit('far:crane', { gain: 1.7 }),
  groan: (a) => a.hit('far:groan', { gain: 1.8 }),
  steam: (a) => a.hit('steam'),
  whistle: (a) => a.hit('far:whistle', { gain: 1.6 }),

  // The front of house
  start: (a) => { a.hit('ui:slam', { prio: 9 }); a.stinger('round', 0.12); },
  select: (a) => a.hit('ui:select', { prio: 9 }),
  move: (a) => a.hit('ui:move', { prio: 8 }),
  back: (a) => a.hit('ui:back', { prio: 9 }),
  slide: (a) => a.hit('ui:slide', { prio: 7 }),
  uiSlam: (a) => a.hit('ui:slam', { prio: 8 }),
  paste: (a) => a.hit('ui:paste', { prio: 8 }),
  tear: (a) => a.hit('ui:tear', { prio: 8 }),
  peel: (a) => a.hit('ui:peel', { prio: 7 }),
  through: (a) => { a.hit('ui:through', { prio: 9, wet: 0.2 }); a.say('pip', 'hah'); },
  stamp: (a) => a.hit('ui:stamp', { prio: 8 }),
  tick: (a) => a.hit('ui:tick', { prio: 6 }),
  pause: (a) => a.hit('ui:pause', { prio: 9 }),
  resume: (a) => a.hit('ui:resume', { prio: 9 }),
  newBest: (a) => { a.hit('ui:stamp', { prio: 9 }); a.stinger('newBest', 0.12); a.duck(0.4, 1.4); },
};
// Seconds before the same thing may be heard again.
export const GAPS = {
  step: 0.07, munch: 0.12, land: 0.06, skid: 0.14, tug: 0.16, slingPull: 0.1, rope: 0.12, flap: 0.1, marble: 0.035, wave: 0.1, hit: 0.035, ko: 0.06,
  laugh: 0.12, whimper: 0.35, crowd: 0.7, tick: 0.03, move: 0.03, lock: 0.06, clink: 0.06, poke: 0.1,
};

// [time in beats, chord step, base note, player, gain]. Steps count up the
// chord that is sounding, so the tune fits whatever the band is doing.
export const STINGERS = {
  checkpoint: [[0, 0, 64, 'bar', 1], [0.33, 1, 64, 'bar', 1], [0.67, 2, 64, 'bar', 1], [1, 3, 64, 'bar', 1.1], [1, 0, 52, 'horn', 0.8], [1, 2, 52, 'horn', 0.6], [0, 0, 0, 'drum', 0.5], [1, 0, 0, 'drum', 0.8]],
  open: [[0, 0, 60, 'bar', 0.9], [0.25, 2, 60, 'bar', 0.9], [0.5, 4, 60, 'bar', 1]],
  round: [[0, 0, 0, 'drum', 1], [0.5, 0, 0, 'drum', 0.9], [0.5, 0, 52, 'horn', 1], [1, 2, 52, 'horn', 1], [1, 0, 0, 'drum', 1.1]],
  // It tries to go up. It does not go up.
  dead: [[0, 2, 57, 'horn', 0.9], [0.5, 1, 57, 'horn', 0.9], [1, 0, 57, 'horn', 0.9], [1.75, -1, 52, 'long', 0.9]],
  newBest: [[0, 0, 64, 'bar', 0.8], [0.25, 1, 64, 'bar', 0.8], [0.5, 2, 64, 'bar', 0.9], [0.75, 3, 64, 'horn', 0.9], [1, 4, 64, 'long', 0.9], [0.75, 0, 0, 'drum', 0.6], [1, 0, 0, 'drum', 1]],
  win: [[0, 0, 60, 'horn', 1], [0.5, 0, 60, 'horn', 0.7], [0.75, 1, 60, 'horn', 0.8], [1, 2, 60, 'horn', 1], [1.5, 1, 60, 'horn', 0.8], [2, 3, 60, 'long', 1.1], [2, 1, 60, 'long', 0.7], [2, 0, 48, 'long', 0.9],
    [2, 3, 72, 'bar', 0.8], [2.25, 4, 72, 'bar', 0.7], [2.5, 5, 72, 'bar', 0.7], [2.75, 6, 72, 'bar', 0.7], [0, 0, 0, 'drum', 1], [1, 0, 0, 'drum', 0.9], [1.75, 0, 0, 'drum', 0.7], [2, 0, 0, 'drum', 1.2], [3, 0, 0, 'drum', 0.7], [3.5, 0, 0, 'drum', 1]],
};
