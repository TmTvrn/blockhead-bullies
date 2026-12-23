// The bullies on their own ground, for the machine fights and the Arcade: their two thuds,
// the step up and the wrong note, at a hundred and fifty. E phrygian. They only know the
// one idea, so everything round it has to run.
import { octave } from './king.js';

const GANG = `
  e4:2> -:2 e4:2> -:2 g4:3> bb4:5>v | -:4 a4:2' g4:2' f4:2' g4:2' e4:4 | e4:2> -:2 e4:2> -:2 g4:3> b4:5>v | -:4 bb4:2' a4:2' g4:2' f4:2' d4:4 |
  e4:2> -:2 e4:2> -:2 g4:3> bb4:5>v | -:2 bb4:2' a4:2' g4:2' bb4:4> d5:4> | c5:3> b4:3> g4:4 f4:6 | b4:4> d#5:4> f5:8>v`;
const RIFF = `e2:2> e2:1' e2:1' g2:2 e2:1' e2:1' bb2:2> a2:2 g2:2 f2:2 | e2:2> e2:1' e2:1' f2:2 e2:1' e2:1' a2:2> g2:2 f2:2 d2:2 | e2:2> e2:1' e2:1' g2:2 e2:1' e2:1' b2:2> a2:2 g2:2 f2:2 | d2:2> d2:1' d2:1' f2:2 d2:1' d2:1' a2:2> f2:2 d2:2 f2:2 |
  e2:2> e2:1' e2:1' g2:2 e2:1' e2:1' bb2:2> a2:2 g2:2 f2:2 | g2:2> g2:1' g2:1' bb2:2 g2:1' g2:1' d3:2> bb2:2 g2:2 e2:2 | f2:2> f2:1' f2:1' c3:2 f2:1' f2:1' b2:2> a2:2 f2:2 e2:2 | b1:2> b1:1' b1:1' f2:2 b1:1' b1:1' d#2:2> f2:2 a2:2 b2:2`;
const CHUG = `e2:2> e2:1 e2:1 -:2 e2:1 e2:1 g2:4> f2:4 | e2:2> e2:1 e2:1 -:2 e2:1 e2:1 f2:4> d2:4 | e2:2> e2:1 e2:1 -:2 e2:1 e2:1 g2:4> f2:4 | d2:2> d2:1 d2:1 -:2 d2:1 d2:1 f2:4> d2:4 |
  e2:2> e2:1 e2:1 -:2 e2:1 e2:1 g2:4> f2:4 | g2:2> g2:1 g2:1 -:2 g2:1 g2:1 bb2:4> g2:4 | f2:2> f2:1 f2:1 -:2 f2:1 f2:1 c3:4> f2:4 | b2:4> f2:4> b2:2> b2:2> f2:4>`;
const HAT = { inst: 'hat', hits: 'x.x.x.x.x.x.x.x.', pan: 0.3 };
const STOMP = [
  { inst: 'kick', hits: 'X...x.x.X.x.x... | X...x.x.X...x.xx', not: [7] }, { inst: 'snare', hits: '....X..o....X..o | ....X..o.o..X.xx', not: [7] }, HAT,
  { inst: 'kick', hits: 'X...X...X.X.X...', bars: [7] }, { inst: 'snare', hits: 'x...x...xxxxXXXX', bars: [7] },
];
const CRASH = { inst: 'crash', hits: 'x...............', bars: [0, 4], pan: -0.3 };
const YARD = [{ inst: 'brake', hits: '..x...x....x..x.', pan: 0.5 }, { inst: 'anvil', hits: '................ | ............x...', pan: -0.5 }, { inst: 'clap', hits: '....x.......x...', pan: -0.2 }];
const FAST = { play: '0123432101234321' };
const MARCH = {
  bars: 8, chords: 'E5 | F/E | E5 | Dm/E | E5 | Gm6 | Fmaj7#11 | B7b5', crewLow: octave(GANG, -1), tuba: octave(GANG, -2), bass: RIFF, chug: CHUG, chug2: CHUG,
  clav: { play: '..x...x...x.x...', long: 1 }, drums: [...STOMP, CRASH], yard: YARD,
};
const DODGE = `e5:3 f#5:3 c#5:6 -:2 b4:2 | d5:3 e5:3 g5:4 f#5:2 e5:2 c#5:2 | b4:3 d5:3 f#5:6 -:2 a5:2 | g#5:3 e5:3 c#5:6 -:2 e5:2 | g5:3 f#5:3 b5:6 -:2 a5:2 | f#5:3 d5:3 a5:4 b5:2 d6:4 | e6:3> d6:3 b5:4 g5:6 | f#5:4> a5:4> d#5:8`;
const BIG = 'e2:4> -:4 e2:4> -:4 | g2:4> -:4 g2:4> -:4 | a2:4> -:4 a2:4> -:4 | c2:4> -:4 c2:4> -:4 | e2:4> -:4 e2:4> -:4 | g2:4> -:4 g2:4> -:4 | f2:4> -:4 f2:4> -:4 | b2:4> b2:4> b2:8>';

export const boots = {
  name: 'boots', bpm: 150, key: [4, 'phrygian'], gain: 0.83, swing: 0.05,
  echo: { steps: 3, again: 0.36, wet: 0.36, top: 2800 },
  levels: { dodge: 0.97 },
  channels: {
    crew: { inst: 'trumpet', gain: 0.56, pan: 0.15, echo: 0.25 },
    crewLow: { inst: 'bone', gain: 0.58, pan: -0.2, echo: 0.2 },
    pip: { inst: 'mute', gain: 0.75, pan: 0.05, echo: 0.35 },
    axe: { inst: 'lead', gain: 0.31, pan: -0.1, echo: 0.3, flow: [0.5, 0.8] },
    clav: { inst: 'clav', gain: 0.23, pan: 0.5, echo: 0.2, lo: 52, hi: 69, voices: 4 },
    runs: { inst: 'spic', gain: 0.33, pan: -0.5, echo: 0.2, lo: 60, hi: 77, voices: 4, flow: [0.3, 0.6] },
    strings: { inst: 'strings', gain: 0.42, pan: 0.35, echo: 0.3 },
    tuba: { inst: 'tuba', gain: 0.41, pan: 0 },
    bass: { inst: 'growl', gain: 0.3, pan: 0, top: 3800 },
    chug: { inst: 'chug', gain: 0.36, pan: -0.55 },
    chug2: { inst: 'chug', gain: 0.36, pan: 0.55, tune: 9 },
    drums: { gain: 0.24, echo: 0.04 },
    yard: { gain: 2, echo: 0.15 },
  },
  form: ['bell', 'gang', 'gang2', 'dodge', 'yard', 'chase', 'dodge2', 'gang3'],
  loop: 1,
  sections: {
    bell: { bars: 2, chords: 'E5 | B7b5', crewLow: `e3:2> -:2 e3:2> -:2 g3:3> bb3:5>v | -:16`, tuba: `e2:2> -:2 e2:2> -:2 g2:3> bb2:5> | -:16`, drums: [{ inst: 'boom', hits: 'X...X...........', bars: [0] }, { inst: 'snare', hits: 'x...x...xxxxXXXX', bars: [1] }] },
    gang: MARCH,
    gang2: { ...MARCH, crew: GANG, runs: FAST },
    // Pip between their legs.
    dodge: {
      bars: 8, key: [4, 'dorian'], chords: 'Em9 | A13/E | Gmaj9 | F#m7 | Cmaj7#11 | D6 | Em9 | B7#9', pip: DODGE, axe: octave(DODGE, -1),
      strings: `g4:16 | c#5:16 | b4:8 d5:8 | c#5:8 a4:8 | e5:16 | f#5:8 d5:8 | g5:16 | d#5:8 d5:8`, clav: { play: 'x..x..x...x..x..', long: 1 }, runs: FAST,
      bass: `e2:2> e2:1' e2:1' b2:2 e2:2 d3:2 b2:2 g2:2 e2:2 | e2:2> e2:1' e2:1' c#3:2 e2:2 g2:2 a2:2 b2:2 a2:2 | g2:2> g2:1' g2:1' d3:2 g2:2 f#2:2 d2:2 b1:2 d2:2 | f#2:2> f#2:1' f#2:1' c#3:2 f#2:2 e3:2 c#3:2 a2:2 f#2:2 | c2:2> c2:1' c2:1' g2:2 c2:2 b2:2 g2:2 e2:2 c2:2 | d2:2> d2:1' d2:1' a2:2 d2:2 b2:2 a2:2 f#2:2 d2:2 | e2:2> e2:1' e2:1' b2:2 e2:2 d3:2 b2:2 g2:2 e2:2 | b1:4> d#2:4> f#2:4> a2:4>`,
      drums: [...STOMP, { inst: 'tamb', hits: 'o.x.o.x.o.x.o.x.', pan: 0.45 }],
    },
    yard: {
      bars: 8, chords: 'E5 | E5 | G5 | F5 | E5 | E5 | Bb5 | B7b5',
      crewLow: `e3:2> -:2 e3:2> -:10 | g3:3> bb3:5>v -:8 | -:16 | f3:2> f3:2> a3:3> c4:5>v -:4 | e3:2> -:2 e3:2> -:10 | g3:3> bb3:5>v -:8 | bb3:4> f3:4> bb3:3> d4:5> | f3:4> a3:4> d#4:8>v`, tuba: `e2:2> -:2 e2:2> -:10 | g2:3> bb2:5> -:8 | -:16 | f2:2> f2:2> a2:3> c3:5> -:4 | e2:2> -:2 e2:2> -:10 | g2:3> bb2:5> -:8 | bb1:4> f2:4> bb1:3> d2:5> | b1:4> f2:4> b1:8>`,
      pip: `-:16 | -:16 | b5:1' b5:1' g5:1' b5:1' c6:3 b5:3 g5:2 f5:4 | -:16 | -:16 | -:8 e5:1 g5:1 a5:1 bb5:1 b5:4 | -:16 | -:16`, bass: `e2:2> -:14 | -:16 | g2:2> g2:1' g2:1' d3:2 g2:2 f2:2 d2:2 b1:2 d2:2 | f2:2> -:14 | e2:2> -:14 | -:8 e2:2 g2:2 a2:2 bb2:2 | bb1:2> bb1:1' bb1:1' f2:2 bb1:2 d2:2 f2:2 bb2:2 d3:2 | b1:4> f2:4> b1:4> a1:4>`,
      drums: [{ inst: 'kick', hits: 'X...X........... | X..X............ | X...x.x.X.x.x... | X.X.X..X........' }, { inst: 'boom', hits: 'X...............' }, { inst: 'hat', hits: '....x...x...x...', pan: 0.3 }, { inst: 'snare', hits: 'xxxxxxxxXXXXXXXX', bars: [7] }], yard: { inst: 'clap', hits: '........x...x...', pan: -0.2 }, clav: { play: '................ | ........x..x..x.', long: 1 },
    },
    chase: {
      bars: 8, chords: 'Em7 | Gm7 | Am7 | Cm6 | Em7 | Gm7 | Fmaj7#11 | B7#5', runs: { play: '0123432101234321 | 2345432123454321' }, chug: BIG, chug2: BIG,
      crew: `-:8 e4:2> e4:2> g4:4> | bb4:8> -:8 | -:8 a4:2> a4:2> c5:4> | eb5:8> -:8 | -:8 e4:2> e4:2> g4:4> | bb4:8>~ d5:8> | c5:4> e5:4> b4:8> | d#5:4> g5:4> a5:8>v`,
      strings: `b5:12 a5:4 | bb5:8 g5:8 | c6:12 b5:4 | c6:8 a5:8 | b5:12 d6:4 | d6:8 bb5:8 | b5:8 a5:8 | a5:8 g5:8`,
      bass: `e2:2> e2:2' e2:2' e3:2' e2:2' e2:2' d3:2' b2:2' | g2:2> g2:2' g2:2' g3:2' g2:2' g2:2' f3:2' d3:2' | a2:2> a2:2' a2:2' a3:2' a2:2' a2:2' g3:2' e3:2' | c2:2> c2:2' c2:2' c3:2' c2:2' c2:2' eb3:2' c3:2' | e2:2> e2:2' e2:2' e3:2' e2:2' e2:2' d3:2' b2:2' | g2:2> g2:2' g2:2' g3:2' g2:2' g2:2' f3:2' d3:2' | f2:2> f2:2' f2:2' f3:2' f2:2' f2:2' e3:2' c3:2' | b1:2> b1:2' b1:2' b2:2' d#2:2> g2:2> a2:2> b2:2>`,
      drums: [{ inst: 'kick', hits: 'X.x.X.x.X.x.X.x.' }, { inst: 'snare', hits: '..X...X...X...X.', gain: 0.8, not: [7] }, { inst: 'snare', hits: 'x.x.x.x.xxxxXXXX', bars: [7] }, HAT], yard: YARD[0],
    },
    dodge2: {
      bars: 8, key: [4, 'dorian'], up: 1, chords: 'Em9 | A13/E | Gmaj9 | F#m7 | Cmaj7#11 | D6 | Em9 | B7#9', pip: DODGE, axe: octave(DODGE, -1), crew: `-:16 | -:8 e4:4> g4:4> | -:16 | -:8 c#5:4> a4:4> | -:16 | -:8 d5:4> f#5:4> | b4:8> d5:8> | d#5:8> a5:8>v`,
      strings: `b5:16 | c#6:16 | b5:8 d6:8 | c#6:8 a5:8 | b5:16 | a5:8 d6:8 | b5:16 | a5:8 d#5:8`, clav: { play: 'x..x..x...x..x..', long: 1 }, runs: FAST, chug: BIG.replace('a2:4> -:4 a2:4> -:4 | c2:4> -:4 c2:4> -:4', 'g2:4> -:4 g2:4> -:4 | f#2:4> -:4 f#2:4> -:4').replace('| g2:4> -:4 g2:4> -:4 |', '| e2:4> -:4 e2:4> -:4 |').replace('e2:4> -:4 e2:4> -:4 | g2:4> -:4 g2:4> -:4 | f2:4> -:4 f2:4> -:4', 'c2:4> -:4 c2:4> -:4 | d2:4> -:4 d2:4> -:4 | e2:4> -:4 e2:4> -:4'),
      bass: `e2:2> e2:1' e2:1' b2:2 e2:2 d3:2 b2:2 g2:2 e2:2 | e2:2> e2:1' e2:1' c#3:2 e2:2 g2:2 a2:2 b2:2 a2:2 | g2:2> g2:1' g2:1' d3:2 g2:2 f#2:2 d2:2 b1:2 d2:2 | f#2:2> f#2:1' f#2:1' c#3:2 f#2:2 e3:2 c#3:2 a2:2 f#2:2 | c2:2> c2:1' c2:1' g2:2 c2:2 b2:2 g2:2 e2:2 c2:2 | d2:2> d2:1' d2:1' a2:2 d2:2 b2:2 a2:2 f#2:2 d2:2 | e2:2> e2:1' e2:1' b2:2 e2:2 d3:2 b2:2 g2:2 e2:2 | b1:4> d#2:4> f#2:4> a2:4>`,
      drums: [...STOMP, CRASH, { inst: 'tamb', hits: 'o.x.o.x.o.x.o.x.', pan: 0.45 }], yard: YARD[2],
    },
    gang3: { ...MARCH, crew: GANG, runs: FAST, strings: `g4:16 | c5:16 | e5:16 | d5:8 f5:8 | g5:16 | bb5:8 g5:8 | a5:8 b5:8 | a5:8 d#5:8` },
  },
};
