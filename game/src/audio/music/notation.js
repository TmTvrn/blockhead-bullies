// Scores are written as text, a bar between strokes. This turns them into notes.
//
//   e5:3    a note and its length in steps (sixteenths)      -:4   rest
//   1 5 b7  a step of the chord that is sounding             n     a semitone under the next bass note
//   after the length:  > loud   , soft   ' short   ~ slide from the note before   ^ scoop up into it   v fall off   ! no vibrato
//   %       the bar before, again
const STEPS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const DEGREES = { 1: 0, b2: 1, 2: 2, 9: 14, b3: 3, 3: 4, 4: 5, '#4': 6, 5: 7, b6: 8, 6: 9, b7: 10, 7: 11, 8: 12, b9: 13, 10: 16, 12: 19 };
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

const split = (text) => text.split('|').map((bar) => bar.trim());

// Chords of a bar share it equally unless they say from which step on: "Em9 A13@12".
function chordsOf(text, steps, up) {
  let last = '';
  return split(text).map((bar) => {
    if (bar === '%') bar = last;
    last = bar;
    const names = bar.split(/\s+/);
    return names.map((name, i) => {
      const [chord, at] = name.split('@');
      return { at: at === undefined ? Math.round(i * steps / names.length) : Number(at), chord: parseChord(chord, up) };
    });
  });
}

const TOKEN = /^(-|n|[a-g][#b]?\d|[#b]?\d+)(?::([\d.]+))?([>,'~^v!]*)$/;

// Four or five voices near the last chord: the ear should follow lines, not jumps.
function voicings(chords, { lo = 53, hi = 71, voices = 4 }) {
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

const LOUD = { x: 0.78, X: 1, o: 0.45 };

// piece: { bpm, steps, swing, channels:{name:{inst,...}}, form:[names], sections:{name:{bars, key, chords, <channel>: text|object|array}} }
export function compile(piece) {
  if (piece.compiled) return piece.compiled;
  const steps = piece.steps ?? 16;
  const swing = piece.swing ?? 0;
  const out = { bars: [], sections: [], steps, seconds: 60 / piece.bpm / (piece.beat ?? 4) };
  let total = 0;
  for (const name of piece.form) {
    out.sections.push({ name, bar: total });
    total += piece.sections[name].bars;
  }
  for (const [index, name] of piece.form.entries()) {
    const s = piece.sections[name];
    // A section can be lifted whole: names on paper stay, everything sounds higher.
    const up = s.up ?? 0;
    const chords = chordsOf(s.chords, steps, up);
    if (chords.length !== s.bars) throw new Error(`${piece.name} ${name}: ${chords.length} chord bars, want ${s.bars}`);
    const after = piece.sections[piece.form[index + 1] ?? piece.form[piece.loop ?? 0]];
    const nextChord = chordsOf(after.chords, steps, after.up)[0][0].chord;
    const chordAt = (bar, step) => chords[bar].findLast((c) => c.at <= step + 0.01)?.chord ?? chords[bar][0].chord;
    const [root, mode] = s.key ?? piece.key;
    const seconds = 60 / (s.bpm ?? piece.bpm) / (piece.beat ?? 4);
    const bars = Array.from({ length: s.bars }, (_, i) => ({ section: name, key: [(root + up) % 12, mode], chords: chords[i], notes: [], step: seconds }));
    for (const [channel, setup] of Object.entries(piece.channels)) {
      let parts = s[channel];
      if (parts === undefined) continue;
      if (!Array.isArray(parts)) parts = [parts];
      for (const part of parts) {
        if (typeof part === 'string') line(bars, part, channel, setup, chordAt, nextChord, steps, up, `${piece.name} ${name} ${channel}`);
        else if (part.hits) hits(bars, part, channel, steps);
        else comp(bars, part, channel, setup, chordAt, chords, steps);
      }
    }
    for (const bar of bars) {
      if (swing) for (const n of bar.notes) {
        // Off-beats of the chosen size come late, the notes before them last longer.
        const unit = piece.swingUnit ?? 1;
        const k = n.at / unit;
        if (Math.abs(k - Math.round(k)) < 1e-6 && Math.round(k) % 2 === 1) n.at += swing * unit;
      }
      bar.notes.sort((a, b) => a.at - b.at);
    }
    out.bars.push(...bars);
  }
  // `loop: null` plays once.
  out.loopBar = piece.loop === null ? -1 : out.sections[piece.loop ?? 0].bar;
  let at = 0;
  for (const bar of out.bars) { bar.time = at; at += steps * bar.step; }
  out.length = at;
  piece.compiled = out;
  return out;
}

function line(bars, text, channel, setup, chordAt, nextChord, steps, up, where) {
  const written = split(text);
  if (bars.length % written.length) throw new Error(`${where}: ${written.length} bars do not fill ${bars.length}`);
  let last = '', from = null;
  const low = setup.low ?? 28;
  for (let b = 0; b < bars.length; b++) {
    let bar = written[b % written.length];
    if (bar === '%') bar = last;
    last = bar;
    if (!bar) continue;
    let at = 0, length = 4;
    for (const token of bar.split(/\s+/)) {
      const m = TOKEN.exec(token);
      if (!m) throw new Error(`${where} bar ${b + 1}: cannot read "${token}"`);
      if (m[2]) length = Number(m[2]);
      const [, name, , marks] = m;
      if (name !== '-') {
        const chord = chordAt(b, at);
        const root = low + ((chord.bass - low) % 12 + 12) % 12;
        let pitch;
        if (name === 'n') {
          const next = b + 1 < bars.length ? chordAt(b + 1, 0) : nextChord;
          pitch = low + ((next.bass - low) % 12 + 12) % 12 - 1;
        } else if (/^[a-g]/.test(name) && !(setup.degrees && name in DEGREES)) pitch = pitchClass(name) + 12 * (Number(name.at(-1)) + 1) + (name.startsWith('cb') ? -12 : 0) + up;
        else pitch = root + DEGREES[name];
        const loud = marks.includes('>') ? 1 : marks.includes(',') ? 0.5 : 0.78;
        bars[b].notes.push({
          channel, at, pitch, loud, steps: marks.includes("'") ? length * 0.45 : length,
          slide: marks.includes('~') ? from : marks.includes('^') ? pitch - 1.6 : null,
          fall: marks.includes('v'), still: marks.includes('!'),
        });
        from = pitch;
      }
      at += length;
    }
    if (Math.abs(at - steps) > 1e-6) throw new Error(`${where} bar ${b + 1}: ${at} steps, want ${steps}: ${bar}`);
  }
}

function hits(bars, part, channel, steps) {
  const only = part.bars;
  const written = split(part.hits);
  for (let b = 0; b < bars.length; b++) {
    if (only && !only.includes(b)) continue;
    if (part.not?.includes(b)) continue;
    const bar = written[(only ? only.indexOf(b) : b) % written.length].replace(/\s/g, '');
    if (bar.length !== steps) throw new Error(`${channel}: "${bar}" has ${bar.length} steps, want ${steps}`);
    for (let i = 0; i < steps; i++) {
      if (bar[i] === '.') continue;
      bars[b].notes.push({ channel, inst: part.inst, at: i, pitch: 60 + (part.tune ?? 0), loud: LOUD[bar[i]] * (part.gain ?? 1), steps: 1, still: true, slide: null, pan: part.pan });
    }
  }
}

function comp(bars, part, channel, setup, chordAt, chords, steps) {
  const voice = voicings(null, { lo: part.lo ?? setup.lo, hi: part.hi ?? setup.hi, voices: part.voices ?? setup.voices });
  const written = split(part.play);
  for (let b = 0; b < bars.length; b++) {
    if (part.bars && !part.bars.includes(b)) continue;
    const bar = written[b % written.length].replace(/\s/g, '');
    if (bar.length !== steps) throw new Error(`${channel}: "${bar}" has ${bar.length} steps, want ${steps}`);
    for (let i = 0; i < steps; i++) {
      const c = bar[i];
      if (c === '.' || c === '-') continue;
      let held = 1;
      while (i + held < steps && bar[i + held] === '-') held++;
      const notes = voice(chordAt(b, i));
      const length = part.long ?? held;
      if (/\d/.test(c)) {
        // Figures: 0 is the lowest voice, beyond the top it starts again an octave up.
        const n = Number(c);
        bars[b].notes.push({ channel, at: i, pitch: notes[n % notes.length] + 12 * Math.floor(n / notes.length) + (part.up ?? 0), loud: i % 4 ? 0.62 : 0.8, steps: length, slide: null, still: true });
      } else {
        // A chord held into the next one changes with it.
        const turns = part.long ? [] : chords[b].map((x) => x.at).filter((at) => at > i && at < i + held);
        for (const [j, from] of [i, ...turns].entries()) {
          const until = turns[j] ?? i + length;
          for (const [k, p] of (j ? voice(chordAt(b, from)) : notes).entries()) {
            bars[b].notes.push({ channel, at: from + k * (part.strum ?? 0), pitch: p + (part.up ?? 0), loud: LOUD[c], steps: until - from, slide: null, voice: k, still: part.still });
          }
        }
      }
    }
  }
}
