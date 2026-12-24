// From a name to samples: 'slam', 'far:bird', 'voice:bonk:laugh'.
import { LOOPS, TAKES } from './book.js';
import { salt } from './signal.js';
import { moodsOf, SPEAKERS, utter } from './speakers.js';
import { LATER, Take } from './take.js';

const LINES = 3; // takes of every voice line

const isVoice = (name) => name.startsWith('voice:');

export const takesOf = (name) => (isVoice(name) ? LINES : LOOPS[name] ? 1 : TAKES[name]?.[2] ?? 0);
export const tunedTo = (name) => TAKES[name]?.[4];
export const names = () => [
  ...Object.keys(TAKES),
  ...Object.keys(SPEAKERS).flatMap((who) => moodsOf(who).map((mood) => `voice:${who}:${mood}`)),
];

// The same take, made a slice at a time: call what comes back with a deadline on
// performance.now()'s clock until it answers with something other than undefined.
export function making(name, v = 0) {
  if (isVoice(name)) {
    const [, who, mood] = name.split(':');
    const steps = utter(who, mood, v);
    return (until) => {
      if (!steps) return null;
      for (;;) {
        const s = steps.next();
        if (s.done) return s.value;
        if (performance.now() >= until) return undefined;
      }
    };
  }
  const seed = salt(name, 33, 1000003, 5);
  if (LOOPS[name]) {
    const [level, seconds, build] = LOOPS[name];
    return inSlices(new Take(seconds, seed), (k) => { build(k); return k.loop(level); });
  }
  if (!TAKES[name]) return () => null;
  const [level, seconds, , build] = TAKES[name];
  return inSlices(new Take(seconds, seed * 16 + v), (k) => { build(k, v); return k.done(level); });
}

function inSlices(k, recipe) {
  return (until) => {
    try {
      return recipe(k.again(until));
    } catch (stop) {
      if (stop !== LATER) throw stop;
      return undefined;
    }
  };
}

export const take = (name, v = 0) => making(name, v)(Infinity);
