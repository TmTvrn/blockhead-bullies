// The title: early, nobody up yet but him. Pip's tune at half pace over the chord the
// Hums hold, with every colour the chord can carry. The boots are still far away.
const HELD = { play: 'x---------------', still: true };
const DROPS = '0.2.3.1.4.3.2.1. | 0.2.4.1.3.5.4.2.';
const LEAD = `e5:3 f#5:3 c#5:8 b4:2 | d5:3 e5:3 b4:10 | -:2 a4:2 b4:2 d5:2 f#5:5 e5:1 d5:2 | e5:5 c5:3 b4:4 -:2 b4:2 | e5:3 f#5:3 b5:8 a5:2 | g5:3 e5:3 b4:8 -:2 | b4:2 d5:2 f#5:2 e5:6 d5:2 f#5:2 |`;
const BASS = `e2:6 b2:2 d3:4 b2:4 | e2:6 c#3:2 b2:4 g2:4 | g2:6 d3:2 f#3:4 d3:4 | f#2:6 c3:2 b2:4 a2:4 | e2:6 b2:2 d3:4 b2:4 | c#2:6 g2:2 b2:4 g2:4 | c2:6 g2:2 b2:4 f#2:4 |`;
const SAND = { inst: 'shaker', hits: 'x.oxx.oxx.oxx.ox', gain: 0.6, pan: 0.4 };

export const title = {
  name: 'title', bpm: 84, key: [4, 'dorian'], swing: 0.14, gain: 0.84, oom: true,
  echo: { steps: 3, again: 0.56, wet: 0.65, top: 3000 },
  levels: { far: 0.94 },
  channels: {
    lead: { inst: 'mute', gain: 0.77, pan: 0.05, echo: 0.5 },
    answer: { inst: 'flute', gain: 0.15, pan: -0.45, echo: 0.6 },
    song: { inst: 'ocarina', gain: 0.45, pan: -0.1, echo: 0.6 },
    drops: { inst: 'kalimba', gain: 0.4, pan: 0.5, echo: 0.5, lo: 59, hi: 78, voices: 4 },
    keys: { inst: 'fmkey', gain: 0.21, pan: -0.45, echo: 0.35, lo: 53, hi: 71, voices: 4 },
    hum: { inst: 'ooh', gain: 0.072, pan: 0.1, echo: 0.6, lo: 57, hi: 74, voices: 4 },
    strings: { inst: 'strings', gain: 0.36, pan: 0.35, echo: 0.4 },
    far: { inst: 'tuba', gain: 0.4, pan: 0.5, echo: 0.6 },
    bass: { inst: 'upright', gain: 0.83, pan: 0 },
    drums: { gain: 1.7, echo: 0.15 },
  },
  form: ['dawn', 'pip', 'hums', 'pip2', 'far'],
  loop: 1,
  sections: {
    dawn: { bars: 2, chords: 'Em9 | A13/E', drops: { play: DROPS }, hum: HELD, lead: '-:16 | -:14 b4:2' },
    pip: {
      bars: 8, chords: 'Em9 | A9sus/E | Gmaj9 | F#m7b5 B7#5@8 | Em9 | C#m7b5 | Cmaj7#11 | Bm11', lead: `${LEAD} e5:3 a4:3 b4:10`,
      drops: { play: DROPS }, hum: HELD, keys: { play: 'x-----x---------' }, bass: `${BASS} b1:6 f#2:2 a2:4 b2:4`,
      drums: [{ inst: 'cajon', hits: 'x.........x.....' }, { inst: 'snare', hits: '....o..o....o...', gain: 0.7 }, SAND],
    },
    hums: {
      bars: 8, key: [8, 'lydian'], chords: 'Abmaj9 | Bb/Ab | Gm7 | Cm9 | Fm9 | Dbmaj7#11 | Am7 | B7#5',
      song: `eb5:3 d5:1 eb5:4 bb5:8 | -:4 c6:2 g5:2 f5:2 d5:6 | f5:3 eb5:1 f5:4 c6:8 | -:4 bb5:2 c6:2 g5:2 d5:6 | eb5:3 d5:1 eb5:4 c6:4 g5:4 | f5:4 g5:4 c5:8 | e5:3 d5:1 e5:4 b5:8 | a5:4 g5:4 d#5:8`,
      strings: `c5:8 eb5:8 | d5:8 f4:8 | bb4:8 d5:8 | eb5:12 d5:4 | c5:8 ab4:8 | g4:8 f4:8 | g4:8 c5:8 | b4:16`,
      drops: { play: '0..2..4...3..2.. | 0..2..4...5..4..' }, hum: HELD, keys: { play: 'x---------------' },
      bass: `ab1:10 eb2:6 | ab1:10 f2:6 | g1:10 d2:6 | c2:10 g2:6 | f2:10 c2:6 | db2:10 ab2:6 | a1:10 e2:6 | b1:8 f#2:4 d#2:4`, drums: { inst: 'triangle', hits: 'x...............', bars: [0, 4], pan: 0.5 },
      lead: '-:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:14 b4:2',
    },
    pip2: {
      bars: 8, chords: 'Em9 | A9sus/E | Gmaj9 | F#m7b5 B7#5@8 | Em9 | C#m7b5 | Cmaj7#11 | D69/F#', lead: `${LEAD} f#5:3 a4:3 b4:10`,
      answer: `-:16 | -:8 g5:2 b5:2 c#6:4 | -:16 | -:16 | -:16 | -:8 e5:2 g5:2 b5:4 | -:16 | -:8 a5:2 b5:2 d6:4`,
      strings: `b4:16 | c#5:16 | d5:8 b4:8 | c5:8 d#5:8 | g5:16 | g5:8 e5:8 | e5:8 f#5:8 | f#5:8 e5:8`,
      drops: { play: DROPS }, hum: HELD, keys: { play: 'x-----x---------' }, bass: `${BASS} f#2:6 a2:2 d3:4 a2:4`,
      drums: [{ inst: 'cajon', hits: 'x.........x...o.' }, { inst: 'snare', hits: '....x..o....x..o', gain: 0.7 }, SAND],
    },
    far: {
      bars: 4, chords: 'Em7 | Em7 | Am9 | Bm11', far: `e2:3> -:1 e2:3> -:1 g2:3 bb2:5> | -:16 | e2:3> -:1 e2:3> -:1 g2:2 bb2:2 a2:4> | -:16`,
      drops: { play: DROPS }, hum: HELD, drums: { inst: 'boom', hits: 'x...x........... | ................', gain: 0.3 }, lead: `-:16 | -:4 e5:2' e5:2' g5:2 b5:6 | -:16 | -:14 b4:2`, bass: `-:16 | -:16 | a2:16 | b1:16`,
    },
  },
};
