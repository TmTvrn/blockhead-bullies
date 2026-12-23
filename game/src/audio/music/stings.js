// A few notes over whatever is playing, when something happens. A note is
//   [step, instrument, pitch, length in steps, loud]
// where pitch is half steps above the key's root, 's4' a step of the scale, 'c1' a step of the
// chord that sounds, or null for a drum.

// Everybody's four notes, in half steps above the root of the key.
const NAMES = {
  king: [['bone', 7, 4], ['bone', 4, 4], ['bone', 8, 6], ['bone', 7, 4]],
  queen: [['violin', 15, 5], ['violin', 14, 2], ['violin', 11, 4], ['violin', 7, 5]],
  crew: [['tuba', -12, 3], ['tuba', -12, 3], ['tuba', -9, 3], ['tuba', -6, 5]],
};
function called(who) {
  let at = 0;
  const notes = [];
  for (const [inst, tone, steps] of NAMES[who] ?? NAMES.crew) {
    notes.push([at, inst, tone, steps, 1], [at, 'timp', tone > 6 ? tone - 24 : tone - 12, 3, 0.6]);
    at += steps;
  }
  return notes;
}

export const STINGS = {
  // Pip's four notes in passing, on the vibraphone.
  checkpoint: () => [['s4', 0], ['s7', 1], ['s8', 2], ['s12', 3]].flatMap(([tone, at]) => [[at, 'vibes', tone, 6, 0.8], [at, 'harp', tone, 6, 0.6]]),
  // The Hums' tune, tiny.
  secret: () => [['s4', 0], ['s3', 2], ['s4', 3], ['s8', 5]].map(([tone, at]) => [at, 'glock', tone, 8, 0.9]),
  // Only a voice joining in: the reward itself is the sounds' business.
  free: () => [[0, 'ooh', 'c1', 24, 0.7], [0, 'ooh', 'c2', 24, 0.6]],
  // Every blow of a chain climbs the chord.
  ko: ({ n = 1 }) => [[0, 'trumpet', `c${Math.min(5, 1 + (n | 0))}`, 1.5, 0.9], [0, 'bone', `c${Math.min(4, n | 0)}`, 1.5, 0.9], [0, 'tom', null, 1, 0.8]],
  act: () => [[0, 'crash', null, 1, 0.8], [0, 'horn', 's0', 4, 0.9], [0, 'horn', 's4', 4, 0.9], [4, 'horn', 's7', 4, 1], [8, 'horn', 's8', 12, 1], [8, 'timp', -12, 4, 1]],
  entrance: ({ who }) => called(who),
};
