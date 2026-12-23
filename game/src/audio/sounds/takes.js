// From a name to samples: 'slam', 'far:bird', 'voice:bonk:laugh'.
import { LOOPS, TAKES } from './book.js';
import { salt } from './signal.js';
import { moodsOf, SPEAKERS, utter } from './speakers.js';
import { Take } from './take.js';

const LINES = 3; // takes of every voice line

const isVoice = (name) => name.startsWith('voice:');

export const takesOf = (name) => (isVoice(name) ? LINES : LOOPS[name] ? 1 : TAKES[name]?.[2] ?? 0);
export const tunedTo = (name) => TAKES[name]?.[4];
export const names = () => [
  ...Object.keys(TAKES),
  ...Object.keys(SPEAKERS).flatMap((who) => moodsOf(who).map((mood) => `voice:${who}:${mood}`)),
];

export function take(name, v = 0) {
  if (isVoice(name)) {
    const [, who, mood] = name.split(':');
    return utter(who, mood, v);
  }
  const seed = salt(name, 33, 1000003, 5);
  if (LOOPS[name]) {
    const [level, seconds, build] = LOOPS[name];
    const k = new Take(seconds, seed);
    build(k);
    return k.loop(level);
  }
  if (!TAKES[name]) return null;
  const [level, seconds, , build] = TAKES[name];
  const k = new Take(seconds, seed * 16 + v);
  build(k, v);
  return k.done(level);
}
