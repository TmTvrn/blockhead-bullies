// What each bully can do, with the original game's own timing. One clip = steps [phase, seconds, more state].
const all = (x) => ({
  ...x,
  Laugh: [['laugh', 1.7]],
  Gasp: [['gasp', 0.55]],
  Panic: [['panic', 1.15]],
  Fume: [['fume', 0.95]],
  Punched: [['ouch', 0.34, { hit: 1 }]],
  Dizzy: [['stun', 1.7, { hit: 1 }]],
});
const act = (what, time) => [
  ['act', time, { extra: { act: what } }],
  ['act', time, { extra: { act: what } }],
];
export const REEL = {
  saw: all({
    'Charge!': [
      ['notice', 0.42],
      ['wind', 0.92],
      ['strike', 0.77],
      ['wind', 0.7, { mode: 'back' }],
      ['strike', 0.77],
      ['recover', 1.5],
    ],
    'Over the edge': [
      ['strike', 0.4],
      ['edge', 0.85],
    ],
    Walk: [['idle', 2.4, { move: 1 }]],
    Fidget: [['idle', 7.6, { calm: true }]],
    March: act('march', 1),
    Shove: act('shove', 1.4),
    Poke: act('poke', 1),
    Held: [['held', 1.6]],
    Thrown: [['thrown', 0.8]],
    'Knocked out': [['die', 0.34]],
  }),
  bomb: all({
    'Short fuse!': [
      ['notice', 0.42],
      ['wind', 3, { fuse: [0, 1], move: 0.8, boom: true }],
    ],
    Leap: [
      ['wind', 2, { fuse: [0, 0.7], move: 0.8 }],
      ['strike', 0.85, { mode: 'leap', fuse: [0.72, 1], boom: true }],
    ],
    Walk: [['idle', 2.4, { move: 1 }]],
    Fidget: [['idle', 8, { calm: true }]],
    March: act('march', 1),
    Tease: act('tease', 2),
    Held: [['held', 2, { fuse: [0.2, 0.9] }]],
    Thrown: [['thrown', 0.8, { fuse: [0.8, 0.95] }]],
  }),
  walker: all({
    'Stomp and rockets!': [
      ['notice', 0.6],
      ['wind', 2.82],
      ['strike', 6.4 * 0.62, { to: 0.62 }],
      ['recover', 1.9],
    ],
    Buckle: [0, 1, 2, 3].map((leg) => ['buckle', 2.5, { extra: { leg }, hit: 1 }]),
    Walk: [['idle', 3, { move: 1 }]],
    Fidget: [['idle', 8.4, { calm: true }]],
    March: act('march', 1),
    Poke: act('poke', 1),
    Bounce: act('bounce', 1),
    'Knocked out': [['die', 1]],
  }),
};
// Plays clips on one state object, in place. `calm` clips start at the beginning of the bully's own clock.
// `reel`: his clips { name: steps }, or the name of one in REEL
export function player(reel, state) {
  const stepsOf = (name) => (typeof reel === 'string' ? REEL[reel] : reel)[name];
  let clip = null,
    i = 0,
    age = 0,
    rest = 0;
  const me = {
    get name() {
      return clip;
    },
    get step() {
      return clip ? stepsOf(clip)[i] : null;
    },
    play(name) {
      clip = name;
      i = 0;
      age = 0;
      enter();
    },
    stop() {
      clip = null;
      Object.assign(state, { phase: 'idle', p: 0, move: 0, mode: '', extra: { calm: true } });
    },
    // Returns 'boom' at the moment a bomb goes off, 'done' at the end of a clip.
    tick(dt) {
      if (!clip) return null;
      age += dt;
      if (rest > 0) {
        rest -= dt;
        if (rest > 0) return null;
        clip = null;
        me.stop();
        return 'back';
      }
      const s = stepsOf(clip)[i],
        [, time, o = {}] = s,
        u = Math.min(1, age / time);
      state.p = u * (o.to ?? 1);
      if (o.fuse) state.extra.fuse = o.fuse[0] + (o.fuse[1] - o.fuse[0]) * u;
      if (u < 1) return null;
      if (o.boom) {
        rest = 1.4;
        return 'boom';
      }
      if (++i < stepsOf(clip).length) {
        age = 0;
        enter();
        return null;
      }
      const last = s[0];
      if (last === 'die') {
        rest = 1.2;
        i--;
        return 'gone';
      }
      me.stop();
      return 'done';
    },
  };
  function enter() {
    const [phase, , o = {}] = stepsOf(clip)[i];
    Object.assign(state, {
      phase,
      p: 0,
      move: o.move ?? 0,
      mode: o.mode ?? '',
      flash: o.hit ?? 0,
      extra: { calm: !!o.calm, from: 0.6, ...o.extra },
    });
  }
  me.stop();
  return me;
}
