// The booth. A cue from the book says what it wants to hear, the booth knows
// where it happened, how much else is going on and what note comes next.
import { clampSym } from '../../core/math.js';
import { CUES, STINGERS } from './book.js';
import { makeDuck } from './duck.js';
import { semis } from './signal.js';
import { tunedTo } from './takes.js';
import { E_DORIAN } from './tuner.js';

const GAP = 0.045; // seconds before the same thing may be heard again

export function makeBooth(ctx, { mixer, speech, pitch, roll, ear, key, onDuck }) {
  const last = new Map();
  let streak = 0, streakAt = -9, recent = 0, recentAt = 0;
  // The event being played, and where it is from here.
  let event = null, pan = 0, dist = 0;

  const duck = makeDuck(ctx, (depth, hold) => {
    mixer.lower(depth, hold);
    onDuck?.(depth, hold);
  });

  // An event is somewhere in the world, or says itself how it lies: { pan, dist }.
  function place(e) {
    if (Number.isFinite(e.x) && !Number.isFinite(e.pan)) {
      const dx = e.x - ear.x, dy = (e.y ?? ear.y) - ear.y, dz = (e.z ?? ear.z) - ear.z;
      dist = e.dist ?? Math.hypot(dx, dy, dz);
      pan = clampSym(dx / 13, 1);
    } else {
      pan = e.pan ?? 0;
      dist = e.dist ?? 0;
    }
  }

  // What a cue is handed as `a`. It is always the same one, so nothing may keep it.
  const booth = {
    // How many blows in a row, 1 for the first.
    get combo() { return Math.max(1, streak); },
    // Tests have to be sure.
    chance: (p) => (event.sure ? true : roll() < p),

    streak(on) {
      if (!on) { streak = 0; return; }
      const t = ctx.currentTime;
      if (t - streakAt < 0.05) return;
      // It climbs to the top of the ladder, then plays about on the last rungs.
      streak = t - streakAt < 1.5 ? (streak < 8 ? streak + 1 : 6) : 1;
      streakAt = t;
    },

    // `tune` is [step, base note, scale], see tuner.js. `side` and `carry` move it from where it happened.
    hit(name, { gain = 1, bend = 0, tune, delay = 0, prio = 3, group = 'fx', take, wet = 0.1, choke, side = 0, carry = 1 } = {}) {
      const rate = semis(tune ? pitch(tune[0], tune[1], tune[2]) - tunedTo(name) : bend + (roll() - 0.5) * 0.9);
      // A crowd of quiet things must not add up to one loud thing.
      const thin = prio >= 7 ? 1 : 1 / Math.sqrt(1 + Math.max(0, recent - 2) * 0.35);
      mixer.sound(name, { gain: gain * thin * (event.gain ?? 1) * (0.94 + 0.12 * roll()), rate, delay, pan: clampSym(pan + side, 1), dist: dist * carry, prio, group, take, send: wet, choke });
    },

    say(who, mood, opts = {}) {
      speech.speak(who, mood, { id: event.id, ...opts, pan: clampSym(pan + (opts.side ?? 0), 1), dist: dist * (opts.carry ?? 1) });
    },
    gang: (mood, count = 3) => speech.gang(mood, count, pan, dist),
    crowdNear: speech.bystander,

    // A short tune out of the book, in the band's key and near its pace.
    stinger(name, delay = 0) {
      const beat = Math.min(0.62, Math.max(0.32, (key() ?? E_DORIAN).beat ?? 0.5));
      for (const [at, step, base, who, gain] of STINGERS[name]) {
        const own = tunedTo(`pit:${who}`);
        mixer.sound(`pit:${who}`, { gain, delay: delay + at * beat, rate: own ? semis(pitch(step, base) - own) : 1, prio: 9, send: 0.25 });
      }
    },

    duck: (depth, hold) => duck(depth, hold, event.type, dist),
    hush: mixer.hush,

    // A Hum is free and the ground answers: flowers open in a ring that runs
    // outward, each one a note up the chord, while his friends hold it for him.
    // The more are free, the longer the run and the fuller the choir.
    bloom(freed = 1) {
      const petals = 9 + Math.min(5, freed);
      let at = 0.16;
      for (let i = 0; i < petals; i++) {
        const x = i / (petals - 1);
        const wing = i % 2 ? 1 : -1;
        booth.hit('petal', { tune: [i < 11 ? i : 20 - i, 65, true], delay: at, gain: 0.95 - 0.5 * x, side: wing * (0.1 + 0.8 * x), wet: 0.25 + 0.45 * x, prio: 7, group: 'bloom' });
        at += 0.062 + 0.075 * x * x;
      }
      for (let i = 0; i < Math.min(4, 2 + Math.floor(freed / 3)); i++) {
        speech.speak('hum', 'ooh', { note: pitch(i, 64), delay: 0.22 + i * 0.09, gain: 0.8, pan: clampSym(pan + [-0.35, 0.35, -0.7, 0.7][i], 1), dist: dist * 0.6, id: `choir${i}`, prio: 6, wet: 0.6 });
      }
      booth.hit('blossom', { tune: [0, 53], delay: 0.1, prio: 6, wet: 0.4 });
      booth.hit('shine', { tune: [petals % 5, 88], delay: at + 0.05, gain: 0.4, prio: 6, wet: 0.7 });
    },
  };

  return {
    // False if nobody has a sound for it.
    play(type, e) {
      const cue = CUES[type];
      if (!cue) return false;
      const t = ctx.currentTime;
      const tag = e.kind ? `${type} ${e.kind}` : type;
      if (t - (last.get(tag) ?? -9) < (cue.gap ?? GAP)) return true;
      last.set(tag, t);
      if (t - recentAt > 0.06) recent = 0;
      recentAt = t;
      recent++;
      event = e;
      place(e);
      cue(booth, e, e.kind, Number.isFinite(e.power) ? e.power : 1);
      return true;
    },
    rest: () => booth.streak(false),
  };
}
