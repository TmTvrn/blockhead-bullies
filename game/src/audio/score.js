import { BEAT } from '../core/math.js';
import { hz, sampler } from './sampler.js';

export const STEP_SEC = BEAT / 4;
export const SWING = 0.114;

const BAR_SEQUENCE = [0, 1, 0, 1, 0, 1, 2, 3];
const GROOVE_CHORDS = [
  [38, [53, 60, 64, 69]],
  [43, [53, 59, 64, 69]],
  [34, [53, 57, 60, 62]],
  [33, [52, 55, 61, 65]],
];
const ISLAND_CHORDS = [
  [62, 65, 69, 72],
  [59, 64, 67, 69],
  [57, 60, 62, 65],
  [61, 64, 67, 69],
];
const RIFFS = [
  [[2, 69], [5, 72], [7, 74], [10, 77], [11, 76], [14, 72]],
  [[0, 69], [3, 67], [6, 64]],
  [],
  [[10, 62], [12, 65], [15, 67]],
  [[2, 69], [5, 72], [7, 74], [10, 77], [11, 76], [14, 81]],
  [[0, 79], [3, 76], [6, 72]],
  [],
  [[8, 69], [10, 67], [11, 65], [14, 61]],
];
const CHOIR_TUNE = [74, 77, 81, 79, 76, 72, 65, 69, 72, 76, 72, 67, 74, 81, 77, 79, 76, 72, 70, 74, 77, 76, 73, 69];
const CHOIR_SLOTS = [1, 6, 12];

export const chords = {
  sequence: BAR_SEQUENCE,
  groove: GROOVE_CHORDS,
  island: ISLAND_CHORDS,
};

const stepTime = (bar, i) => (16 * bar + i + (i % 2) * SWING) * STEP_SEC;

// Eight bars of swung sixteenths. D minor, G13, a turnaround on A7.
export function* groove(ctx) {
  const { sound, note, noise, thump } = sampler(ctx, STEP_SEC * 128, true);
  const lead = sampler(ctx, STEP_SEC * 256, true);
  const boss = sampler(ctx, STEP_SEC * 128, true);

  for (let bar = 0; bar < 8; bar++) {
    const [root, chord] = GROOVE_CHORDS[BAR_SEQUENCE[bar]];
    const at = (i) => stepTime(bar, i);

    for (const i of (bar % 2 ? [0, 3, 7, 10] : [0, 6, 8, 11])) {
      thump(at(i), 67, 0.45, 0.217);
      note(at(i), 0.169, 77, 47, 0.34);
      yield;
    }
    for (const i of [4, 12]) {
      note(at(i), 0.121, 218, 153, 0.255, 'sine', 4);
      noise(at(i), 0.149, 4670, 1950, 0.268);
      noise(at(i) + 0.014, 0.145, 3540, 1300, 0.136);
      yield;
    }
    for (let i = 0; i < 16; i++) {
      if (i % 2 && i !== 3 && i !== 15) continue;
      noise(at(i), i === 14 ? 0.174 : 0.063, 7500, 5400, i % 4 === 2 ? 0.108 : 0.064);
    }
    yield;

    const line = bar % 2
      ? [[0, 0], [3, 12], [6, 7], [7, 10], [10, 0], [14, 7], [15, 8]]
      : [[0, 0], [3, 12], [5, 10], [6, 7], [8, 0], [11, 12], [14, 3]];
    for (const [i, offset] of line) {
      const f = hz(root + offset);
      const d = STEP_SEC * (i % 4 === 0 ? 2.55 : 1.05);
      note(at(i), d, f * 1.012, f, 0.347, 'pluck', 1.83);
      note(at(i), d, f * 2, f * 2, 0.124, 'brass');
      yield;
    }
    for (const i of (bar % 2 ? [2, 9, 11, 14] : [2, 7, 10])) {
      for (const m of chord) {
        note(at(i), i === 9 ? 0.26 : 0.117, hz(m), hz(m), 0.069, 'pluck', 2);
      }
      yield;
    }
    // Trade the high riff for short chord answers on alternate passes.
    for (const [i, m] of RIFFS[bar]) {
      lead.note(at(i), 0.208, hz(m - 0.5), hz(m), 0.128, 'reed', 2, 0.008);
      lead.note(at(i + 3), 0.212, hz(m), hz(m), 0.031, 'reed');
      yield;
    }
    for (const i of (bar % 2 ? [5, 8] : [11])) {
      for (const m of chord.slice(1)) {
        lead.note(at(i + 128), 0.311, hz(m), hz(m), 0.071, 'bell', 3);
        yield;
      }
    }
    // Muted octave stabs and a tom fill replace the lead at boss intensity.
    for (const i of (bar % 2 ? [0, 3, 7] : [0, 6, 9, 11])) {
      for (const m of [root + 12, root + 19]) {
        boss.note(at(i), 0.21, hz(m + 0.23), hz(m), 0.151, 'brass', 2);
      }
      yield;
    }
    if (bar % 2) {
      for (const i of [11, 14, 15]) {
        const f = hz(root + 28 - (i - 11) * 2);
        boss.note(at(i), 0.155, f, f * 0.59, 0.281, 'pluck', 3);
      }
      yield;
    }
  }
  return [sound, lead.sound, boss.sound];
}

// Three notes per bar. Each rescued bell gets one permanent place in the
// refrain. Rebuild only the single mono countermelody on a change of roster.
export function choir(ctx, count) {
  const part = sampler(ctx, STEP_SEC * 128, true);
  const limit = Math.min(count, CHOIR_TUNE.length);
  for (let i = 0; i < limit; i++) {
    const start = (Math.floor(i / 3) * 16 + CHOIR_SLOTS[i % 3]) * STEP_SEC;
    const f = hz(CHOIR_TUNE[i]);
    part.note(start, STEP_SEC * 5, f * 0.98, f, 0.128, 'bell', 2.6, 0.014);
    part.note(start, STEP_SEC * 4, f * 0.497, f * 0.5, 0.07, 'reed', 1.9, 0.056);
  }
  return part.sound;
}

// Each island answers in the gaps of the existing lead. Play all three
// stems on the same downbeat, so any rescue order is a valid arrangement.
export function* islandPart(ctx, singer) {
  const part = sampler(ctx, STEP_SEC * 128, true);
  for (let bar = 0; bar < 8; bar++) {
    const chord = ISLAND_CHORDS[BAR_SEQUENCE[bar]];
    const play = (i, n, offset, beats, amp, voice, attack) => {
      const t = stepTime(bar, i);
      const f = hz(chord[n] + offset);
      part.note(t, beats * STEP_SEC, voice === 'reed' ? f * 0.976 : f, f, amp, voice, 2, attack);
    };
    if (singer === 0) {
      // Kit taps a syncopated reply on the offbeats.
      play(1, 0, 0, 1.9, 0.159, 'pluck', 0.004);
      play(9, 2, 0, 2.1, 0.142, 'pluck', 0.004);
      if (bar % 2) play(12, 1, 0, 2.8, 0.168, 'pluck', 0.005);
    } else if (singer === 1) {
      // Otto's glass chimes alternate open fifths and a high answer.
      play(6, bar % 2 ? 0 : 2, 12, 3, 0.106, 'bell', 0.012);
      play(13, bar % 2 ? 2 : 1, 12, 2.7, 0.09, 'bell', 0.01);
    } else {
      // Nell sustains a warm lower harmony through the short staccato riff.
      play(3, 1, -12, 5, 0.176, 'reed', 0.041);
      play(10, bar % 2 ? 3 : 2, -12, 5.5, 0.161, 'reed', 0.032);
    }
    yield;
  }
  return part.sound;
}
