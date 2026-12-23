// Who is talking: one mouth, one line at a time, and no two bullies sound alike.
import { clampSym } from '../../core/math.js';
import { salt, semis } from './signal.js';
import { SPEAKERS } from './speakers.js';

// Fists and cranes have somebody inside.
const ALIAS = { fist: 'king', crane: 'bolt' };
// The Queen does not yelp.
const POLITE = {
  yelp: 'gasp', notice: 'gasp', laugh: 'giggle', snicker: 'giggle', belly: 'hoho', ko: 'shriek', fall: 'shriek', effort: 'huff', grunt: 'huff',
  strike: 'order', stun: 'huff', jeer: 'giggle', cheer: 'hoho',
};
const GANG = ['bonk', 'imp', 'timber', 'saw', 'boing', 'builder', 'thud', 'bomb'];
const REMEMBERED = 40;

export function makeSpeech(ctx, mixer, { roll, pitch }) {
  const talking = new Map();

  // A Hum sings his own note, or any note of the chord that nobody near is singing.
  function humRate(note, bend) {
    let rate = semis((note ?? pitch(Math.floor(roll() * 5), 69)) - 69 + bend);
    // Tiny throats stay tiny: only the pitch path moves, never too far.
    while (rate > 1.95) rate /= 2;
    while (rate < 0.8) rate *= 2;
    return rate * (1 + (roll() - 0.5) * 0.006);
  }

  // Two of a kind are brothers, not twins.
  function bullyRate(id, name, bend) {
    const brother = id === name ? 0 : (salt(String(id), 31, 9973, 3) % 7) / 3 - 1;
    return semis(bend + brother * 1.3 + (roll() - 0.5) * 0.8);
  }

  function speak(name, mood, { gain = 1, delay = 0, bend = 0, note, pan = 0, dist = 0, id = name, prio = 5, force = false, take, wet = 0.12 } = {}) {
    const who = SPEAKERS[name] ? name : ALIAS[name] ?? 'builder';
    const t = ctx.currentTime + delay;
    const said = talking.get(id);
    // Pain and fury may interrupt.
    if (said && said.until > t) {
      if (!force && said.prio >= prio) return;
      if (mixer.plays(said.voice)) mixer.drop(said.voice, 0.04);
    }
    const rate = who === 'hum' ? humRate(note, bend) : bullyRate(id, name, bend);
    const line = `voice:${who}:${who === 'queen' ? POLITE[mood] ?? mood : mood}`;
    const voice = mixer.sound(line, { gain, rate, delay, pan, dist, bus: 'voice', group: who === 'pip' ? 'fx' : 'voice', prio, take, send: wet });
    if (voice) talking.set(id, { who, voice, at: t, until: t + voice.time / rate, prio, pan, dist });
    if (talking.size > REMEMBERED) talking.delete(talking.keys().next().value);
  }

  return {
    speak,

    // Several at once, spread out from where it happened.
    gang(mood, count, pan, dist) {
      const from = Math.floor(roll() * GANG.length);
      for (let i = 0; i < count; i++) {
        speak(GANG[(from + i * 3) % GANG.length], i && mood === 'laugh' && roll() < 0.4 ? 'belly' : mood, {
          pan: clampSym(pan + (i / Math.max(1, count - 1) - 0.5) * 0.9, 1), dist: dist + i, delay: i * 0.13 + roll() * 0.12, gain: 0.85 / Math.sqrt(1 + i * 0.35), id: `gang${i}`,
        });
      }
    },

    // Whoever spoke last is still around.
    bystander(mood, delay) {
      let who, one;
      for (const [id, said] of talking) if (SPEAKERS[said.who].gait && ctx.currentTime - said.at < 12) { who = id; one = said; }
      if (one) speak(one.who, mood, { delay, pan: one.pan, dist: one.dist, id: who });
    },

    clear: () => talking.clear(),
  };
}
