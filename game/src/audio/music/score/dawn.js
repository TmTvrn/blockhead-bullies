// The end. The score never lets the Hums' tune touch its own home note. Here Oom breathes
// in, there is nothing at all, a crown lands on the wrong head, and the tune comes home:
// E, with the third turned major for the first time. Then it settles into the results.
import { octave } from './king.js';

const HELD = { play: 'x---------------', still: true };
const SONG = `b4:3 a#4:1 b4:4 f#5:8 | -:4 g#5:2 d#5:2 c#5:2 a#4:6 | c#5:3 b4:1 c#5:4 g#5:8 | -:4 a#5:2 g#5:2 f#5:2 d#5:6 | b5:3 a#5:1 b5:4 f#6:8 | -:4 g#6:2 f#6:2 d#6:2 b5:6 | c#6:4 b5:4 a5:4 f#5:4 | e5:14 -:2`;
const PIPS = `b4:2 e5:3 f#5:3 c#5:8 | -:16 | -:2 c#5:2 f#5:3 g#5:3 d#5:6 | -:16 | b4:2 e5:3 f#5:3 b5:8 | -:16 | -:16 | -:2 b4:2 e5:3 f#5:3 g#5:6`;
const CHORDS = 'Emaj9 | F#/E | C#m9 | G#m7 | Amaj9 | G#m7 C#m9@8 | F#m9 A6@8 | E69';
const GROOVE = [{ inst: 'kick', hits: 'X.....x...x..... | X..x......x..x..' }, { inst: 'snare', hits: '....X..o.o..X..o' }, { inst: 'hat', hits: 'x.oxx.oxx.oxx.o.', pan: 0.3 }, { inst: 'tamb', hits: '..x...x...x...x.', pan: -0.4 }, { inst: 'shaker', hits: 'xoXoxoXoxoXoxoXo', pan: 0.45 }];
const FLOOR = `e2:3> -:1 e2:1 -:1 b1:2 d#2:1 e2:2 -:1 g#2:2 b2:2 | e2:3> -:1 e2:1 -:1 f#2:2 a#2:1 c#3:2 -:1 f#2:2 e2:2 | c#2:3> -:1 c#2:1 -:1 g#2:2 b2:1 c#3:2 -:1 g#2:2 e2:2 | g#1:3> -:1 g#1:1 -:1 d#2:2 f#2:1 g#2:2 -:1 f#2:2 d#2:2 |
  a1:3> -:1 a1:1 -:1 e2:2 g#2:1 a2:2 -:1 e2:2 a1:2 | g#1:3> -:1 g#1:1 -:1 d#2:2 c#2:3> g#2:3 b2:2 | f#2:3> -:1 f#2:1 -:1 c#2:2 a2:3> e2:3 c#2:2 | e2:3> -:1 b1:1 -:1 g#1:2 e1:6 -:2`;
const LONG = 'e2:12 -:4 | e2:12 -:4 | c#2:12 -:4 | g#1:12 -:4 | a1:12 -:4 | g#1:8 c#2:8 | f#2:8 a1:8 | e2:12 -:4';
const SNORE = 'e2:14 -:2 | -:16 | -:16 | -:16 | a2:14 -:2 | -:16 | -:16 | e2:14 -:2';
const ALL = { bars: 8, chords: CHORDS, song: SONG, hum: HELD, choir: HELD, pad: HELD, bass: FLOOR, figure: { play: '0241.324130241.3 | 0241.32413.24130' }, drums: GROOVE, oom: SNORE };
const REST = { bars: 8, chords: CHORDS, hum: HELD, pad: HELD, bass: LONG, oom: SNORE, drums: [{ inst: 'cajon', hits: 'x.........x...o.' }, { inst: 'shaker', hits: 'x.oxx.oxx.oxx.ox', pan: 0.4, gain: 0.7 }] };

export const dawn = {
  name: 'dawn', bpm: 120, key: [4, 'lydian'], gain: 0.84, fixed: { flow: 1, danger: 0, round: 1 },
  echo: { steps: 3, again: 0.5, wet: 0.55, top: 3400 },
  levels: { quiet: 0.8, quiet2: 0.8 },
  channels: {
    fall: { inst: 'tuba', gain: 0.42, pan: 0.1, echo: 0.2 },
    breath: { inst: 'ooh', gain: 0.7, pan: 0, a: 0.9, r: 0.15 },
    rise: { inst: 'strings', gain: 0.43, pan: 0.2 },
    star: { inst: 'glock', gain: 2.1, pan: 0.4, echo: 0.6 },
    lead: { inst: 'mute', gain: 0.87, pan: 0.1, echo: 0.35 },
    song: { inst: 'flute', gain: 0.37, pan: -0.05, echo: 0.45 },
    song2: { inst: 'strings', gain: 0.47, pan: 0.2, echo: 0.35 },
    horn: { inst: 'horn', gain: 0.19, pan: -0.4, echo: 0.35 },
    hum: { inst: 'ooh', gain: 0.076, pan: -0.2, echo: 0.6, lo: 60, hi: 77, voices: 5 },
    choir: { inst: 'aah', gain: 0.098, pan: 0.2, echo: 0.5, lo: 55, hi: 74, voices: 4, cut: 200 },
    pad: { inst: 'pad', gain: 0.14, pan: 0.2, echo: 0.3, lo: 50, hi: 68, voices: 4, cut: 200 },
    figure: { inst: 'kalimba', gain: 0.4, pan: 0.6, echo: 0.35, lo: 59, hi: 78, voices: 4 },
    oom: { inst: 'ooh', gain: 0.73, pan: 0, a: 1, r: 1.6 },
    crew: { inst: 'bone', gain: 0.33, pan: 0.3, echo: 0.2 },
    bass: { inst: 'ebass', gain: 0.33, pan: 0, top: 4200 },
    drums: { gain: 0.48, echo: 0.05 },
  },
  form: ['still', 'home', 'home2', 'quiet', 'quiet2'],
  loop: 3,
  sections: {
    // Two seconds to the bar: the breath at 1.6, the sneeze at 3.0, the twinkle at 5.6, the crown at 8.7.
    still: {
      bars: 5, chords: 'D5 | B7#5 | B7#5 | B7#5 | B9sus',
      fall: `a2:2> f#2:2> eb2:2> d2:3>v -:7 | -:16 | -:16 | -:16 | -:16`, breath: `-:12.8 b2:3.2 | b2:8 -:8 | -:16 | -:16 | -:16`,
      rise: `-:12.8 d#4:1.6 f4:1.6 | g4:1.6 a4:1.6 b4:1.6 d#5:1.6 g5:1.6> -:8 | -:16 | -:16 | -:16`, star: `-:16 | -:16 | -:12.8 b6:3.2 | -:16 | -:16`,
      drums: [{ inst: 'crash', hits: '......x.........', bars: [4], pan: 0.3 }, { inst: 'snare', hits: '......oooxxxXXXX', bars: [4] }], horn: `-:16 | -:16 | -:16 | -:16 | -:6 f#4:4> b4:6>`,
    },
    home: { ...ALL, song2: SONG, horn: `g#4:16 | a#4:16 | e4:16 | f#4:16 | c#5:16 | b4:8 e4:8 | a4:8 c#5:8 | b4:16`, drums: [...GROOVE, { inst: 'crash', hits: 'x...............', bars: [0, 4], pan: -0.3 }], star: `-:8 b6:4 g#6:4 | -:16 | -:16 | -:16 | -:8 e6:4 b6:4 | -:16 | -:16 | -:16` },
    // Even the bullies hum along, and get the last note right.
    home2: { ...ALL, lead: PIPS, horn: octave(SONG, -1), crew: `e3:3> -:1 e3:3> -:1 g#3:3 b3:5 | -:16 | c#3:3> -:1 c#3:3> -:1 e3:3 g#3:5 | -:16 | a3:3> -:1 a3:3> -:1 c#4:3 e4:5 | -:16 | f#3:8 a3:8 | b3:14 -:2` },
    quiet: { ...REST, lead: PIPS, figure: { play: '0.2.4.1.3.2.4.1. | 0.2.4.1.3.5.4.2.' } },
    quiet2: { ...REST, song: SONG, figure: { play: '0..2..4...3..2.. | 0..2..4...5..4..' } },
  },
};
