// Every sound but the band. Follow one through: something happens, the booth
// finds its cue in the book, the bench hands out a take, the mixer places it.
import { makeBed } from './bed.js';
import { makeBench } from './bench.js';
import { LOOPS } from './book.js';
import { makeBooth } from './booth.js';
import { makeMixer } from './mixer.js';
import { seeded } from './signal.js';
import { makeSpeech } from './speech.js';
import { names } from './takes.js';
import { makeTuner } from './tuner.js';

const FIRST = [
  'whoosh', 'connect', 'pop', 'jump', 'land:land:soft', 'step:land', 'dock', 'note', 'clap', 'caught', 'shine', 'handup', 'hurt', 'grab', 'zip', 'bounce', 'heavy', 'bits', 'crate',
  'ui:move', 'ui:select', 'ui:back', 'ui:tick', 'ui:stamp', 'ui:slam', 'voice:pip:hah', 'voice:pip:hup', 'voice:pip:hurt', 'voice:hum:whimper', 'voice:hum:joy', 'voice:hum:squeak',
  // What the little tunes are played on: several at once, all of a sudden.
  'pit:bar', 'pit:horn', 'pit:drum',
  'voice:boing:notice', 'petal', 'voice:hum:ooh', 'blossom', 'voice:boing:yelp', 'voice:boing:ko', 'voice:bonk:notice', 'voice:bonk:laugh', 'voice:bonk:yelp', 'voice:bonk:ko', 'voice:queen:hoho',
];
// These take longest to make, so they are made while nobody is moving.
const LONG = ['raspberry', 'uproot', 'hatSlide', 'gale', 'rumble', 'loom', 'leak', 'feedback', 'massive', 'voice:oom:breath', 'voice:oom:yawn', 'voice:oom:sneeze', 'voice:oom:inhale', 'voice:oom:stir'];

// `key` tells what the band is playing, `onDuck` asks it to step back.
export function makeSounds(ctx, out, { key = () => null, onDuck = null, seed = 1 } = {}) {
  const roll = seeded(seed + 77);
  const pitch = makeTuner(key);
  const ear = { x: 0, y: 0, z: 0 };
  const bench = makeBench(ctx);
  const mixer = makeMixer(ctx, out, bench);
  const speech = makeSpeech(ctx, mixer, { roll, pitch });
  const booth = makeBooth(ctx, { mixer, speech, pitch, roll, ear, key, onDuck });
  const bed = makeBed(ctx, mixer, { roll, ear });

  const sounds = {
    // Ask for the recordings and put everything in line to be made, what is
    // needed first in front: the loops that start with the first step (the long
    // bed loops are the slow ones) and a take of each common sound.
    load() {
      const ready = bench.load();
      bench.warm(Object.keys(LOOPS), 1);
      bench.warm(FIRST, 1);
      bench.warm(LONG, 1);
      bench.warm(FIRST, 2);
      // Then one of everything, so little has to be built in the middle of a
      // fight, and more takes of what is heard most.
      bench.warm(names(), 1);
      bench.warm(FIRST);
      return ready;
    },
    // True while there is more to do. Give it a few hundred ms behind a curtain.
    work: (ms) => bench.work(ms),

    // { x, y, z } or { pan, dist }, then power, kind, skin, note, id. False if
    // nobody has a sound for it.
    play: (type, event = {}) => booth.play(type, event),

    // Once a frame: where the ear is and what goes on around it, see bed.js.
    live(now) {
      ear.x = now.x;
      ear.y = now.y ?? 0;
      ear.z = now.z;
      bench.work(2.5);
      bed.live(now);
    },

    stop() {
      mixer.stop();
      bed.stop();
      speech.clear();
      booth.rest();
    },
    dispose() {
      sounds.stop();
      bench.clear();
      mixer.dispose();
    },
    get active() { return mixer.active; },
  };
  return sounds;
}
