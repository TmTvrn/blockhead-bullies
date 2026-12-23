// Practice. Pip's tune in short pants: marimba, hands and a lot of room, so that a thing
// tried forty times does not get on anybody's nerves. E dorian, never louder than you.
const HELD = { play: 'x---------------', still: true };
const HANDS = [{ inst: 'cajon', hits: 'x.....x...x..... | x..x......x.....' }, { inst: 'quinto', hits: '...x..x....x..x.', pan: -0.4 }, { inst: 'shaker', hits: 'xoxoxoxoxoxoxoxo', pan: 0.4, gain: 0.7 }, { inst: 'clap', hits: '....x.......x...', gain: 0.6 }];
const HOP = (roots) => roots.map(([a, b, c]) => `${a}:3 -:3 ${b}:2 ${c}:2 ${a}:4 -:2`).join(' | ');
const LINE = HOP([['e2', 'b1', 'd2'], ['a1', 'e2', 'g2'], ['c2', 'g2', 'b2'], ['b1', 'f#2', 'a2']]);
const SIDE = [['g1', 'd2', 'f#2'], ['f#1', 'c#2', 'e2'], ['e2', 'b1', 'd2'], ['c#2', 'g2', 'b2'], ['c2', 'g2', 'b2'], ['b1', 'f#2', 'a2']];
const A = { bars: 8, hands: HANDS, keys: { play: '......x-..x-....' }, pad: HELD };
const B = { bars: 8, hands: HANDS, keys: { play: 'x-------x-------' }, pad: HELD };
const VIBES = 'd5:4 b4:4 f#5:8 | e5:4 c#5:4 a4:8 | g4:4 b4:4 f#5:8 | e5:4 g5:4 b4:8 | d5:4 b4:4 g5:8 | f#5:4 d5:4 a4:8';

export const practice = {
  name: 'practice', bpm: 106, key: [4, 'dorian'], swing: 0.14, gain: 0.95,
  echo: { steps: 3, again: 0.4, wet: 0.45, top: 3000 },
  channels: {
    lead: { inst: 'marimba', gain: 0.63, pan: 0.05, echo: 0.35 },
    answer: { inst: 'flute', gain: 0.16, pan: -0.45, echo: 0.5 },
    vibes: { inst: 'vibes', gain: 0.22, pan: 0.45, echo: 0.4 },
    keys: { inst: 'fmkey', gain: 0.17, pan: -0.4, echo: 0.3, lo: 53, hi: 71, voices: 4 },
    pad: { inst: 'pad', gain: 0.11, pan: 0.2, echo: 0.3, lo: 50, hi: 68, voices: 4, cut: 200 },
    bass: { inst: 'ebass', gain: 0.29, pan: 0, top: 3000 },
    hands: { gain: 0.7, echo: 0.15 },
  },
  form: ['a', 'b', 'c', 'b2'],
  loop: 0,
  sections: {
    a: { ...A, chords: 'Em69 | A13 | Cmaj7#11 | Bm11 | Em69 | A13 | Cmaj7#11 | D69', bass: LINE, lead: `e4:3 f#4:3 c#4:6 -:4 | -:16 | e4:3 f#4:3 b4:6 -:4 | -:16 | e4:3 f#4:3 c#4:6 -:4 | -:8 g4:2 e4:2 c#4:4 | d4:3 e4:3 f#4:6 -:4 | -:14 b3:2` },
    b: { ...B, chords: 'Gmaj9 | F#m7 | Em9 | C#m7b5 | Cmaj9 | Bm7 | Am9 | B7#5', vibes: `${VIBES} | b4:4 c5:4 e5:8 | d#5:8 g4:8`, bass: HOP([...SIDE, ['a1', 'e2', 'g2'], ['b1', 'd#2', 'g2']]) },
    c: {
      ...A, chords: 'Em69 | A13 | Cmaj7#11 | Bm11 | Em69 | A13 | Fmaj7#11 | B7#9', bass: `${LINE} | ${HOP([['e2', 'b1', 'd2'], ['a1', 'e2', 'g2'], ['f1', 'c2', 'e2'], ['b1', 'f#2', 'a2']])}`,
      lead: `e4:3 f#4:3 c#4:6 -:4 | -:8 a4:2 g4:2 e4:4 | e4:3 f#4:3 b4:6 -:4 | -:8 a4:2 f#4:2 d4:4 | e4:3 f#4:3 c#5:6 -:4 | -:16 | c5:3 b4:3 e4:6 -:4 | -:14 b3:2`,
      answer: `-:16 | -:16 | -:16 | -:16 | -:16 | -:4 g5:3 a5:3 e5:6 | -:16 | -:4 a5:3 f#5:3 d5:6`,
    },
    b2: { ...B, chords: 'Gmaj9 | F#m7 | Em9 | C#m7b5 | Cmaj9 | Bm7 | Bbmaj7#11 | A9sus', vibes: `${VIBES} | a4:4 d5:4 e5:8 | d5:8 b4:8`, bass: HOP([...SIDE, ['bb1', 'f2', 'a2'], ['a1', 'e2', 'g2']]), answer: `-:16 | -:16 | b5:8 a5:4 g5:4 | -:16 | -:16 | -:16 | -:16 | -:16` },
  },
};
