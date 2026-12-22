// "Spring Valley": 32 bars at 120 BPM in C, form A A' B A, built from stems that
// share one length so they can start together and stay in step forever.
import { hz } from './sampler.js';

export const VALLEY_BEAT = 0.5;
export const VALLEY_BARS = 32;
export const VALLEY_SECONDS = VALLEY_BARS * 4 * VALLEY_BEAT;
// The high stems have nothing to lose at the lower rate and it keeps memory near 19 MB.
export const VALLEY_RATES = { lawn: 22050, works: 16000, sky: 16000, boss: 22050 };
// Peaks chosen so that any mix the game can ask for stays under full scale.
export const VALLEY_PEAKS = { lawn: 0.48, works: 0.27, sky: 0.21, boss: 0.52 };

// ---------------------------------------------------------------- synth

const TAU = Math.PI * 2;
const SIZE = 4096;
const SINE = Float32Array.from({ length: SIZE + 1 }, (_, i) => Math.sin(TAU * i / SIZE));

export function makeBuffer(ctx, length, rate) {
  if (ctx) return ctx.createBuffer(1, length, rate);
  if (typeof globalThis.AudioBuffer !== 'function') throw new TypeError('AudioBuffer is unavailable');
  return new AudioBuffer({ numberOfChannels: 1, length, sampleRate: rate });
}

// Additive voice. Each partial is [ratio, amplitude, decay per second].
export function tone(rate, {
  f, to = f, dur, glide = dur, partials = [[1, 1, 3]], attack = 0.004, release = 0.012, vib = 0, vibRate = 5.5,
}) {
  const n = Math.max(1, Math.round(dur * rate));
  const out = new Float32Array(n);
  const slide = Math.max(1, Math.min(n, Math.round(glide * rate)));
  const bend = (to / f) ** (1 / slide);
  const rise = Math.max(1, attack * rate);
  const fall = Math.max(1, Math.min(n, release * rate));
  for (const [ratio, amp, decay] of partials) {
    if (Math.max(f, to) * ratio > rate * 0.45) continue;
    const fade = Math.exp(-decay / rate);
    let inc = f * ratio / rate * SIZE;
    let phase = 0;
    let env = amp;
    for (let i = 0; i < n; i++) {
      const at = phase | 0;
      const s = SINE[at] + (SINE[at + 1] - SINE[at]) * (phase - at);
      out[i] += s * env * (i < rise ? i / rise : 1) * (n - i < fall ? (n - i) / fall : 1);
      env *= fade;
      // Vibrato blooms after the note has spoken, like a whistled long note.
      const wobble = vib ? 1 + vib * Math.min(1, i / (rate * 0.22)) * SINE[((i * vibRate / rate) % 1 * SIZE) | 0] : 1;
      phase += inc * wobble;
      if (phase >= SIZE) phase -= SIZE;
      if (i < slide) inc *= bend;
    }
  }
  return out;
}

// Filtered noise: a biquad (band, high or low pass) with an optional sweep.
export function noise(rate, {
  dur, f, to = f, q = 1, type = 'band', decay = 20, attack = 0.001, release = 0.008, seed = 7,
}) {
  const n = Math.max(1, Math.round(dur * rate));
  const out = new Float32Array(n);
  const rise = Math.max(1, attack * rate);
  const fall = Math.max(1, Math.min(n, release * rate));
  const fade = Math.exp(-decay / rate);
  let state = seed * 2654435761 >>> 0 || 1;
  let env = 1;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  for (let i = 0; i < n; i++) {
    if (i % 64 === 0) {
      const w = TAU * Math.min(rate * 0.45, f * (to / f) ** (i / n)) / rate;
      const alpha = Math.sin(w) / (2 * q);
      const c = Math.cos(w);
      const a0 = 1 + alpha;
      if (type === 'band') { b0 = alpha / a0; b1 = 0; b2 = -alpha / a0; }
      else if (type === 'high') { b0 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; b2 = b0; }
      else { b0 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; b2 = b0; }
      a1 = -2 * c / a0;
      a2 = (1 - alpha) / a0;
    }
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    const x = state / 2147483648 - 1;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] = y * env * (i < rise ? i / rise : 1) * (n - i < fall ? (n - i) / fall : 1);
    env *= fade;
  }
  return out;
}

export function add(data, part, start, gain, wrap = false) {
  const length = data.length;
  let at = wrap ? ((start % length) + length) % length : start;
  for (let i = 0; i < part.length; i++) {
    if (at >= length) {
      if (!wrap) return;
      at = 0;
    }
    data[at++] += part[i] * gain;
  }
}

// ---------------------------------------------------------------- the tune

// One string per bar, "NOTE:beats", "-" is a rest.
const HOOK = 'G4:.5 C5:.5 E5:1 G5:.5 E5:1 -:.5';
const HOOK_UP = 'A4:.5 C#5:.5 E5:1 G5:.5 E5:1 -:.5';
const QUESTION = 'F5:1 F5:.5 E5:.5 D5:.5 F5:.5 A5:1';
const HANG = 'G5:1.5 F5:.5 D5:1 -:1';
const LIFT = 'A4:.5 C5:.5 F5:1 A5:.5 F#5:1 -:.5';
const TUMBLE = 'G5:.5 E5:.5 C5:1 A4:.5 C#5:.5 E5:1';
const HALF = 'F#5:1 E5:.5 F#5:.5 G5:1.5 -:.5';
const HOME_RUN = 'G5:.5 E5:.5 G5:.5 A5:.5 G5:.5 F5:.5 D5:.5 B4:.5';

export const VALLEY_MELODY = [
  // A
  HOOK, HOOK_UP, QUESTION, HANG, HOOK, LIFT, TUMBLE, HALF,
  // A'
  HOOK, HOOK_UP, QUESTION, HANG, HOOK, LIFT, HOME_RUN, 'C5:1.5 -:.5 G4:.5 Bb4:.5 C5:.5 -:.5',
  // B
  'A5:1.5 G5:.5 F5:1 C5:1', 'Ab5:1.5 G5:.5 F5:1 C5:1', 'G5:1.5 F5:.5 E5:1 B4:1', 'C#5:.5 E5:.5 G5:.5 A5:.5 G5:1 E5:1',
  'F5:1.5 E5:.5 D5:1 A4:1', 'G#4:.5 B4:.5 D5:.5 E5:.5 G#5:1 E5:1', 'A5:1 E5:1 F#5:1 A5:1', 'G5:1 -:1 D5:.5 B4:.5 G4:.5 -:.5',
  // A
  HOOK, HOOK_UP, QUESTION, HANG, HOOK, LIFT, HOME_RUN, 'C5:1 E5:.5 G5:.5 C6:1 -:1',
];

// Two names in a bar split it in half.
export const VALLEY_CHORDS = [
  'C', 'A7', 'Dm', 'G7', 'C/E', 'F F#o', 'C/G A7', 'D7 G7',
  'C', 'A7', 'Dm', 'G7', 'C/E', 'F F#o', 'C/G G7', 'C C7',
  'F', 'Fm', 'Em', 'A7', 'Dm', 'E7', 'Am D7', 'G7',
  'C', 'A7', 'Dm', 'G7', 'C/E', 'F F#o', 'C/G G7', 'C',
];

// The same tune with the lights off.
export const BOSS_CHORDS = [
  'Cm', 'Ab', 'Fm', 'G7', 'Cm/Eb', 'Db', 'Cm/G Ab', 'D7 G7',
  'Cm', 'Ab', 'Fm', 'G7', 'Cm/Eb', 'Db', 'Cm/G G7', 'Cm C7',
  'Fm', 'Db', 'Eb', 'Ab', 'Ddim', 'G7', 'Cm Ab', 'G7',
  'Cm', 'Ab', 'Fm', 'G7', 'Cm/Eb', 'Db', 'Cm/G G7', 'Cm',
];

// [bass note, upper pitch classes]. Sevenths drop the root: the bass has it.
const CHORDS = {
  C: [36, [4, 7, 0]], 'C/E': [40, [4, 7, 0]], 'C/G': [43, [4, 7, 0]], C7: [36, [4, 10, 7]],
  A7: [45, [1, 7, 4]], Am: [45, [0, 4, 9]], Dm: [38, [5, 9, 2]], D7: [38, [6, 0, 9]],
  G7: [43, [11, 5, 2]], F: [41, [9, 0, 5]], 'F#o': [42, [9, 0, 3]], Fm: [41, [8, 0, 5]],
  Em: [40, [7, 11, 2]], E7: [40, [8, 2, 11]],
  Cm: [36, [3, 7, 0]], 'Cm/Eb': [39, [3, 7, 0]], 'Cm/G': [43, [3, 7, 0]], Ab: [44, [0, 3, 8]],
  Db: [37, [5, 8, 1]], Eb: [39, [7, 10, 3]], Ddim: [38, [5, 8, 0]],
};

const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTALS = { '#': 1, b: -1 };
export const midiOf = (name) => STEPS[name[0]] + (ACCIDENTALS[name[1]] ?? 0) + 12 * (Number(name.at(-1)) + 1);

export function parseBar(text) {
  let beat = 0;
  return text.split(' ').map((token) => {
    const [name, beats] = token.split(':');
    const note = { beat, beats: Number(beats), midi: name === '-' ? null : midiOf(name) };
    beat += note.beats;
    return note;
  });
}

// E, A and B go flat for the boss, except over G7 where B is the leading tone.
export function minorize(midi, chord) {
  const pc = midi % 12;
  if (pc === 1) return midi - 1;
  if (pc === 8) return midi - 1;
  if (pc === 4 || pc === 9 || (pc === 11 && chord !== 'G7')) return midi - 1;
  return midi;
}

// Closest position inside one octave window, so inner voices barely move.
export const voicing = (chord, low) => CHORDS[chord][1].map((pc) => low + ((pc - low % 12 + 12) % 12));
export const bassOf = (chord) => CHORDS[chord][0];

const chordAt = (bar, beat) => {
  const names = bar.split(' ');
  return names[names.length > 1 && beat >= 2 ? 1 : 0];
};

// ---------------------------------------------------------------- instruments

const INSTRUMENTS = {
  whistle: (rate, m, dur) => {
    const f = hz(m);
    const out = tone(rate, {
      f: f * 0.965, to: f, glide: 0.035, dur, attack: 0.016, release: 0.05, vib: 0.009,
      partials: [[1, 1, 0.7], [2, 0.09, 2], [3, 0.03, 4]],
    });
    add(out, noise(rate, { dur: Math.min(dur, 0.09), f: f * 2, q: 3, decay: 34 }), 0, 0.5);
    return out;
  },
  // The second partial of a tuned bar sits near four times the fundamental.
  marimba: (rate, m) => tone(rate, {
    f: hz(m), dur: 0.34, attack: 0.002, partials: [[1, 1, 11], [3.93, 0.32, 34], [9.2, 0.08, 70]],
  }),
  glock: (rate, m) => tone(rate, {
    f: hz(m), dur: 0.55, attack: 0.002, partials: [[1, 1, 7], [2.76, 0.22, 18], [5.4, 0.07, 36]],
  }),
  pluck: (rate, m) => tone(rate, {
    f: hz(m), dur: 0.2, attack: 0.003, partials: [[1, 1, 17], [2, 0.34, 25], [3, 0.2, 34], [4, 0.09, 50]],
  }),
  // A little upward spring at the front of every note.
  bass: (rate, m, dur) => tone(rate, {
    f: hz(m) * 0.93, to: hz(m), glide: 0.05, dur, attack: 0.005, release: 0.03,
    partials: [[1, 1, 3.6], [2, 0.34, 8], [3, 0.11, 14]],
  }),
  brass: (rate, m, dur) => tone(rate, {
    f: hz(m) * 0.985, to: hz(m), glide: 0.04, dur, attack: 0.022, release: 0.045, vib: 0.004,
    partials: [[1, 1, 1.2], [2, 0.6, 1.8], [3, 0.4, 2.6], [4, 0.24, 3.4], [5, 0.14, 4.2], [6, 0.08, 5]],
  }),
  pipe: (rate, m) => tone(rate, {
    f: hz(m), dur: 0.13, attack: 0.004, partials: [[1, 1, 12], [3, 0.3, 18], [5, 0.12, 26]],
  }),
  kick: (rate) => tone(rate, {
    f: 138, to: 50, glide: 0.07, dur: 0.22, attack: 0.001, partials: [[1, 1, 16], [2, 0.12, 40]],
  }),
  tom: (rate, m) => {
    const out = tone(rate, {
      f: hz(m) * 1.4, to: hz(m), glide: 0.06, dur: 0.26, attack: 0.001, partials: [[1, 1, 13], [1.6, 0.25, 26]],
    });
    add(out, noise(rate, { dur: 0.04, f: 900, q: 0.8, decay: 90 }), 0, 0.5);
    return out;
  },
  clap: (rate) => {
    const out = new Float32Array(Math.round(rate * 0.16));
    for (const [t, g, decay] of [[0, 0.8, 260], [0.009, 0.65, 260], [0.019, 1, 38]]) {
      add(out, noise(rate, { dur: 0.14, f: 1450, q: 1.1, decay, attack: 0.0004, seed: 11 + Math.round(t * 1000) }),
        Math.round(t * rate), g);
    }
    return out;
  },
  snare: (rate) => {
    const out = noise(rate, { dur: 0.19, f: 2300, q: 0.6, decay: 24, seed: 23 });
    add(out, tone(rate, { f: 240, to: 176, dur: 0.12, partials: [[1, 0.6, 30]], attack: 0.001 }), 0, 1);
    return out;
  },
  shaker: (rate) => noise(rate, { dur: 0.07, f: 6200, type: 'high', decay: 55, attack: 0.008, seed: 31 }),
  openHat: (rate) => noise(rate, { dur: 0.2, f: 5600, type: 'high', decay: 17, attack: 0.002, seed: 37 }),
  wood: (rate, m) => tone(rate, {
    f: hz(m), dur: 0.08, attack: 0.001, partials: [[1, 1, 60], [2.6, 0.4, 110]],
  }),
  hammer: (rate) => {
    const out = tone(rate, {
      f: hz(67), dur: 0.3, attack: 0.001,
      partials: [[1, 0.8, 16], [2.32, 0.5, 22], [3.85, 0.3, 34], [6.1, 0.14, 50]],
    });
    add(out, noise(rate, { dur: 0.03, f: 2600, q: 0.8, decay: 120, seed: 41 }), 0, 1.2);
    add(out, tone(rate, { f: 170, to: 88, dur: 0.09, partials: [[1, 0.9, 30]], attack: 0.001 }), 0, 1);
    return out;
  },
  ratchet: (rate) => noise(rate, { dur: 0.028, f: 3100, q: 2.4, decay: 130, attack: 0.0005, seed: 43 }),
};

// Identical notes are synthesised once and stamped down wherever they recur.
function band(rate, data) {
  const cache = new Map();
  return (name, beat, midi, gain, beats = 0) => {
    const dur = Math.round(beats * VALLEY_BEAT * 1000) / 1000;
    const key = `${name} ${midi} ${dur}`;
    let part = cache.get(key);
    if (!part) cache.set(key, part = INSTRUMENTS[name](rate, midi, dur));
    add(data, part, Math.round(beat * VALLEY_BEAT * rate), gain, true);
  };
}

// ---------------------------------------------------------------- arrangement

// A states, A' brightens, B sits back, the last A is the biggest.
const SECTION_LEVEL = [0.84, 0.94, 0.62, 1.08];
const shaped = (play, bar) => (name, beat, midi, gain, beats) => play(name, beat, midi, gain * SECTION_LEVEL[bar >> 3], beats);

function* lawnBar(voice, bar) {
  const play = shaped(voice, bar);
  const at = bar * 4;
  const section = bar >> 3;
  const bridge = section === 2;
  const chords = VALLEY_CHORDS[bar];
  const next = VALLEY_CHORDS[(bar + 1) % VALLEY_BARS].split(' ')[0];

  // Springy bass: root on the beat, octave kicking up off it, a step into the next bar.
  const split = chords.includes(' ');
  const [a, b] = [chordAt(chords, 0), chordAt(chords, 2)];
  play('bass', at, bassOf(a), 0.36, 0.9);
  play('bass', at + 1.5, bassOf(a) + 12, 0.2, 0.45);
  play('bass', at + 2, split ? bassOf(b) : bassOf(a) > 41 ? bassOf(a) - 5 : bassOf(a) + 7, 0.32, 0.9);
  play('bass', at + 3.5, bar % 2 ? bassOf(next) - 1 : bassOf(b) + 12, 0.19, 0.45);
  yield;

  // Off-beat plucks, the cheeky "chk".
  for (const beat of bridge ? [1.5, 3.5] : [0.5, 1.5, 2.5, 3.5]) {
    for (const [i, m] of voicing(chordAt(chords, beat), 64).entries()) {
      play('pluck', at + beat + i * 0.012, m, bridge ? 0.05 : 0.042);
    }
  }
  if (bridge) {
    for (const [i, m] of voicing(a, 67).entries()) {
      play('marimba', at + i * 0.5, m, 0.07);
      play('marimba', at + 2 + i * 0.5, voicing(b, 67)[i], 0.055);
    }
  }
  yield;

  play('kick', at, 0, 0.42);
  play('kick', at + 2, 0, bridge ? 0.24 : 0.36);
  if (section === 1 || section === 3) play('kick', at + 2.5, 0, 0.16);
  play('clap', at + 1, 0, bridge ? 0.34 : 0.55);
  play('clap', at + 3, 0, bridge ? 0.34 : 0.55);
  // The hero's own "clap clap" answers the hanging phrase.
  if (bar % 8 === 3) {
    play('clap', at + 3.5, 0, 0.4);
    play('clap', at + 3.75, 0, 0.3);
  }
  for (let i = 0; i < 8; i++) {
    if (bridge && i % 2 === 0) continue;
    play('shaker', at + i / 2, 0, i % 2 ? 0.16 : 0.08);
  }
  if (bar === 23) for (const [i, m] of [50, 47, 43].entries()) play('tom', at + 2 + i * 0.5, m, 0.24);
  yield;

  for (const note of parseBar(VALLEY_MELODY[bar])) {
    if (note.midi === null) continue;
    const beat = at + note.beat;
    const short = note.beats <= 0.5;
    play('whistle', beat, note.midi, bridge ? 0.19 : 0.215, note.beats * (short ? 0.85 : 0.94));
    if (!bridge) play('marimba', beat, note.midi, 0.12);
    if (section === 1 && note.beat % 2 === 0) play('glock', beat, note.midi + 12, 0.04);
    if (section === 3) play('glock', beat, note.midi + 12, note.beat % 1 ? 0.022 : 0.045);
  }
  yield;
}

function* worksBar(play, bar) {
  const at = bar * 4;
  const chords = VALLEY_CHORDS[bar];
  play('hammer', at, 0, 0.42);
  play('hammer', at + 2.5, 0, 0.22);
  for (let i = 0; i < 8; i++) play('wood', at + i / 2, i % 2 ? 84 : 91, i % 4 === 3 ? 0.17 : 0.09);
  if (bar % 2) for (let i = 0; i < 6; i++) play('ratchet', at + 3.25 + i / 8, 0, 0.2 + i * 0.035);
  yield;
  // Counter-riff, tucked into the back half where the tune breathes.
  for (const [beat, i] of [[0.75, 0], [2.5, 1], [2.75, 1], [3.25, 2], [3.75, bar % 2 ? 0 : 1]]) {
    play('pipe', at + beat, voicing(chordAt(chords, beat), 67)[i], 0.15);
  }
  yield;
}

function* skyBar(play, bar) {
  const at = bar * 4;
  const chords = VALLEY_CHORDS[bar];
  for (let i = 0; i < 16; i++) {
    const notes = voicing(chordAt(chords, i / 4), 79);
    const climb = [...notes].sort((x, y) => x - y);
    climb.push(climb[0] + 12, climb[1] + 12);
    const m = climb[[0, 1, 2, 3, 4, 3, 2, 1][i % 8]];
    play('glock', at + i / 4, m, i % 4 ? 0.055 : 0.09);
  }
  yield;
  for (const beat of [0.5, 1.5, 2.5, 3.5]) play('openHat', at + beat, 0, 0.11);
  for (let i = 1; i < 16; i += 2) play('shaker', at + i / 4, 0, 0.08);
  for (const [i, m] of voicing(chordAt(chords, 0), 72).entries()) play('whistle', at, m, 0.035 - i * 0.004, 3.8);
  if (bar % 8 === 7) for (let i = 0; i < 4; i++) play('tom', at + 3 + i / 4, 55 + i * 3, 0.14 + i * 0.03);
  yield;
}

function* bossBar(voice, bar) {
  const play = shaped(voice, bar);
  const at = bar * 4;
  const chords = BOSS_CHORDS[bar];
  const [a, b] = [chordAt(chords, 0), chordAt(chords, 2)];

  for (let i = 0; i < 8; i++) {
    const root = bassOf(i < 4 ? a : b);
    play('bass', at + i / 2, root + (i % 4 === 3 ? 12 : 0), i % 4 === 0 ? 0.3 : 0.2, 0.45);
  }
  yield;
  for (let beat = 0; beat < 4; beat++) play('kick', at + beat, 0, 0.5);
  play('snare', at + 1, 0, 0.42);
  play('snare', at + 3, 0, 0.42);
  play('clap', at + 3, 0, 0.2);
  for (let i = 1; i < 8; i += 2) play('openHat', at + i / 2, 0, 0.07);
  if (bar % 4 === 3) for (let i = 0; i < 4; i++) play('tom', at + 2 + i / 2, 50 - i * 3, 0.3);
  yield;
  for (const beat of bar % 2 ? [0, 1.5, 2.5] : [0, 1.5]) {
    for (const m of voicing(chordAt(chords, beat), 60)) play('brass', at + beat, m, 0.06, 0.4);
  }
  yield;
  for (const note of parseBar(VALLEY_MELODY[bar])) {
    if (note.midi === null) continue;
    const m = minorize(note.midi, chordAt(chords, note.beat));
    play('brass', at + note.beat, m, 0.15, note.beats * 0.9);
    play('marimba', at + note.beat, m, 0.1);
  }
  yield;
}

const ARRANGEMENT = { lawn: lawnBar, works: worksBar, sky: skyBar, boss: bossBar };

// Take out DC and rumble, round off the drum peaks and set the level. The filter
// runs over the loop's tail first so both sides of the seam agree.
function* master(data, rate, peak) {
  const keep = Math.exp(-TAU * 38 / rate);
  let x1 = 0, y1 = 0, top = 0;
  for (let i = -Math.round(rate / 4), n = 0; i < data.length; i++) {
    const x = data[i < 0 ? data.length + i : i];
    y1 = keep * (y1 + x - x1);
    x1 = x;
    if (i >= 0) {
      data[i] = y1;
      top = Math.max(top, Math.abs(y1));
    }
    if (++n % 120000 === 0) yield;
  }
  const scale = peak / Math.tanh(1.5);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.tanh(1.5 * data[i] / top) * scale;
    if (i % 90000 === 89999) yield;
  }
}

// Yields many times per bar so a caller can spread the work over idle slices.
// Returns { lawn, works, sky, boss } as equally long loops.
export function* valleyScore(ctx) {
  const tracks = {};
  for (const [name, arrange] of Object.entries(ARRANGEMENT)) {
    const rate = VALLEY_RATES[name];
    const buffer = makeBuffer(ctx, VALLEY_SECONDS * rate, rate);
    const data = buffer.getChannelData(0);
    const play = band(rate, data);
    for (let bar = 0; bar < VALLEY_BARS; bar++) yield* arrange(play, bar);
    yield* master(data, rate, VALLEY_PEAKS[name]);
    tracks[name] = buffer;
  }
  return tracks;
}
