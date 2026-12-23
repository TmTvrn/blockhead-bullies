// Finds the note: whatever rings in here rings in the band's key.
export const E_DORIAN = { root: 4, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.5 };

const tone = (note) => ((note % 12) + 12) % 12;

// Five notes that cannot clash: the scale without its two sharpest corners.
function pentatonic(scale) {
  const wanted = [scale[0], scale[1], scale[2], scale[4], scale[5]];
  if (scale[1] - scale[0] === 1) wanted[1] = scale[3];
  if (scale[5] - scale[4] === 1) wanted[4] = scale[6];
  return wanted;
}

// `key` tells what the band is playing. The tuner gives the note `step` places
// up the chord (or the scale) from `base`.
export const makeTuner = (key) => (step, base, scale = false) => {
  const k = key() ?? E_DORIAN;
  const set = scale ? pentatonic(k.scale) : k.chord?.length > 2 ? k.chord : [k.scale[0], k.scale[2], k.scale[4]];
  const tones = [...new Set(set.map((s) => tone(k.root + s)))].sort((a, b) => a - b);
  let start = 0, best = 99;
  // The first step is the chord tone nearest to where the sound likes to sit.
  for (let m = base - 6; m <= base + 6; m++) {
    if (tones.includes(tone(m)) && Math.abs(m - base) < best) { best = Math.abs(m - base); start = m; }
  }
  const first = tones.indexOf(tone(start));
  const at = first + step;
  return start - tones[first] + Math.floor(at / tones.length) * 12 + tones[((at % tones.length) + tones.length) % tones.length];
};
