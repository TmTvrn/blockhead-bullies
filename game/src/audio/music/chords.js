// What the band knows about harmony: scales, chords and how to spread one over
// a few voices.
const STEPS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const QUALITY = {
  '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], dim: [0, 3, 6], aug: [0, 4, 8], sus: [0, 5, 7], sus2: [0, 2, 7],
  6: [0, 4, 7, 9], m6: [0, 3, 7, 9], m69: [0, 3, 7, 9, 14], 69: [0, 4, 7, 9, 14], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10],
  add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], mM7: [0, 3, 7, 11], o7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10],
  9: [0, 4, 7, 10, 14], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 'maj7#11': [0, 4, 11, 14, 18], 13: [0, 4, 10, 14, 21],
  m11: [0, 3, 10, 14, 17], '9sus': [0, 5, 7, 10, 14], '7sus': [0, 5, 7, 10], '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 10, 15], '7#5': [0, 4, 8, 10],
  '7b5': [0, 4, 6, 10], '9#11': [0, 4, 10, 14, 18], m13: [0, 3, 10, 14, 21], 'mM9': [0, 3, 7, 11, 14],
};
export const MODES = {
  dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10], spanish: [0, 1, 4, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], lydianb7: [0, 2, 4, 6, 7, 9, 10],
  melodic: [0, 2, 3, 5, 7, 9, 11],
};

export function pitchClass(text) {
  let pc = STEPS[text[0].toLowerCase()];
  if (text[1] === '#') pc++;
  if (text[1] === 'b') pc--;
  return (pc + 12) % 12;
}

export function parseChord(text, up = 0) {
  const [, root, quality, bass] = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(text) ?? [];
  const tones = QUALITY[quality];
  if (!tones) throw new Error(`Unknown chord ${text}`);
  const pc = (pitchClass(root) + up) % 12;
  return { name: up ? `${text}+${up}` : text, root: pc, tones, bass: bass ? (pitchClass(bass) + up) % 12 : pc, set: tones.map((x) => x % 12) };
}

// Four or five voices near the last chord: the ear should follow lines, not jumps.
export function voicings({ lo = 53, hi = 71, voices = 4 }) {
  const cache = new Map();
  let before = null;
  return (chord) => {
    const key = chord.name;
    if (cache.has(key) && before === key) return cache.get(key);
    // The bass carries the root; the fifth is the next to go.
    let set = [...new Set(chord.set)];
    if (set.length > voices) set = set.filter((x) => x !== 0);
    if (set.length > voices) set = set.filter((x) => x !== 7);
    set = set.slice(0, voices).map((x) => (x + chord.root) % 12);
    const from = cache.get(before);
    const middle = from ? from.reduce((a, b) => a + b, 0) / from.length : (lo + hi) / 2;
    let best = null, least = Infinity;
    for (let base = lo; base < lo + 12; base++) {
      if (!set.includes(base % 12)) continue;
      const pitches = set.map((pc) => base + ((pc - base) % 12 + 12) % 12).sort((a, b) => a - b);
      for (const drop of [0, 1]) {
        const v = drop && pitches.length > 3 ? [...pitches.slice(0, -2), pitches.at(-1), pitches.at(-2) - 12] : pitches.slice();
        v.sort((a, b) => a - b);
        const center = v.reduce((a, b) => a + b, 0) / v.length;
        let cost = Math.abs(center - middle) + Math.max(0, v.at(-1) - hi) * 3 + Math.max(0, lo - v[0]) * 3;
        if (from) for (const p of v) cost += 0.35 * Math.min(...from.map((q) => Math.abs(p - q)));
        if (v.length > 1 && v.at(-1) - v.at(-2) === 1) cost += 3;
        if (v.length > 1 && v[1] - v[0] < 3 && v[0] < 55) cost += 3;
        if (cost < least) { least = cost; best = v; }
      }
    }
    cache.set(key, best);
    before = key;
    return best;
  };
}
