// Who sounds like what, and what they have to say about it. No words.
import { mix } from '../../core/math.js';
import { salt, seeded } from './signal.js';
import { singing } from './throat.js';

// f0 is where a voice sits, size how small the head is, tilt how bright. The
// chance in a line comes from the speaker's name, or from `seed`.
export const SPEAKERS = {
  // The crew. Big ones go "hur hur", small ones "hee hee".
  bonk: { f0: 128, size: 0.94, tilt: 2300, breath: 0.07, grit: 0.12, laugh: 'a', gait: 4.6 },
  boing: { f0: 245, size: 1.24, tilt: 2700, breath: 0.08, grit: 0, vib: 0.5, vibRate: 11, laugh: 'i', gait: 6.4 },
  timber: { f0: 98, size: 0.84, tilt: 1900, breath: 0.08, grit: 0.15, laugh: 'o', gait: 3.9 },
  thud: { f0: 80, size: 0.76, tilt: 1600, breath: 0.1, grit: 0.3, laugh: '@', gait: 3.3 },
  saw: { f0: 158, size: 1.02, tilt: 3200, breath: 0.16, grit: 0.5, laugh: 'e', gait: 5.6 },
  blockade: { f0: 104, size: 0.86, tilt: 1800, breath: 0.06, grit: 0.1, laugh: 'o', gait: 4 },
  achoo: { f0: 172, size: 1.04, tilt: 2400, breath: 0.1, grit: 0.1, nasal: 0.85, laugh: '@', gait: 4.8 },
  imp: { seed: 35102, f0: 285, size: 1.32, tilt: 3000, breath: 0.1, grit: 0, laugh: 'i', gait: 7 },
  bomb: { f0: 222, size: 1.16, tilt: 2900, breath: 0.09, grit: 0.2, laugh: 'A', gait: 6.6 },
  walker: { f0: 118, size: 0.9, tilt: 2100, breath: 0.08, grit: 0.2, laugh: 'u', gait: 4.2 },
  builder: { f0: 142, size: 0.98, tilt: 2300, breath: 0.08, grit: 0.08, laugh: 'a', gait: 5 },
  oi: { f0: 188, size: 0.96, tilt: 3400, breath: 0.07, grit: 0.35, nasal: 0.55, laugh: 'e', gait: 5.2, drive: 1.6 },
  yoink: { f0: 262, size: 1.12, tilt: 2300, breath: 0.12, grit: 0.05, nasal: 0.4, laugh: 'i', gait: 7.2 },
  conk: { f0: 88, size: 0.8, tilt: 1700, breath: 0.08, grit: 0.2, laugh: 'u', gait: 3.5 },
  // Above them all.
  king: { f0: 122, size: 0.78, tilt: 2300, breath: 0.09, grit: 0.38, laugh: 'a', gait: 3.6, drive: 1.9 },
  queen: { f0: 415, size: 1.15, tilt: 2500, breath: 0.07, grit: 0, vib: 0.3, vibRate: 6.2, laugh: 'o', gait: 4.7 },
  nut: { f0: 92, size: 0.8, tilt: 1700, breath: 0.09, grit: 0.12, nasal: 0.35, laugh: '@', gait: 3.6 },
  bolt: { f0: 268, size: 1.1, tilt: 3300, breath: 0.12, grit: 0.28, nasal: 0.6, laugh: 'e', gait: 6.8 },
  // From here.
  hum: { f0: 440, size: 1.5, tilt: 1100, breath: 0.035, grit: 0, vib: 0.16, vibRate: 5.4, drive: 0.8, oq: 0.75 },
  oom: { f0: 58, size: 0.62, tilt: 900, breath: 0.12, grit: 0, vib: 0.25, vibRate: 3.2, oq: 0.7 },
  pip: { f0: 205, size: 1.2, tilt: 2000, breath: 0.28, grit: 0.06 },
};
const CREW = new Set(['bonk', 'boing', 'timber', 'thud', 'saw', 'blockade', 'achoo', 'imp', 'bomb', 'walker', 'builder', 'oi', 'yoink', 'conk']);
// These go down with a crash.
export const BIG = new Set(['timber', 'thud', 'walker', 'blockade', 'king', 'conk']);

const pick = (r, list) => list[Math.floor(r() * list.length)];
const some = (r, a, b) => mix(a, b, r());

// A real laugh: short calls about five a second, each with a puff of air in
// front, jumping up at the start, sinking and slowing as the breath runs out.
function ha(r, { n, gait, v, up = 5, fall = 9, g = 1, breathy = 0.5, k, swell = 0.25, curl = 2.5, gasp = false, short = 0.55, hd = 0.05 }) {
  const line = [];
  for (let i = 0; i < n; i++) {
    const x = n > 1 ? i / (n - 1) : 0;
    const span = (1 / gait) * (1 + 0.35 * x * x) * some(r, 0.92, 1.08);
    const p = up * Math.sin(Math.PI * Math.min(1, 0.35 + x * 0.6)) - fall * x * x + some(r, -0.8, 0.8);
    const loud = g * Math.min(1, 0.55 + (x / Math.max(0.05, swell)) * 0.45) * (1 - 0.55 * Math.max(0, x - 0.45) / 0.55);
    line.push({ d: span * short, gap: span * (1 - short), v, p: [p - 0.5, p + curl, p - 1.5], g: loud, h: breathy, hd, a: 0.02, r: 0.045, k, leak: 0.16 * breathy });
  }
  if (gasp) line.push({ d: 0.34, v: 'i@', quiet: true, b: 0.34, g: 0.7, a: 0.1, r: 0.12, h: 0 });
  return line;
}

const crew = {
  // Out of breath with effort: "hngh", "hup", "rrah".
  grunt: (r) => pick(r, [
    [{ d: 0.2, v: 'u@', p: [-2, 3, -3], h: 0.3, k: 0.4 }],
    [{ d: 0.16, v: '@', p: [1, -4], h: 0.4, k: 0.3 }, { d: 0.05, v: 'm', p: -5, g: 0.4 }],
    [{ d: 0.24, v: 'ma', p: [-4, 2, -1], nz: 0.4, k: 0.35 }],
  ]),
  effort: (r) => [{ d: 0.42, v: pick(r, ['um@', 'me', 'u@a']), p: [-4, 0, 3, 7], g: 0.8, a: 0.09, r: 0.05, k: 0.35, vib: 0.5 }],
  strike: (r) => [{ d: 0.26, v: pick(r, ['a', 'Aa', 'ea']), p: [5, 7, 0], h: 0.45, k: 0.4 }],
  // "Huh?" then "oi!"
  notice: (r) => pick(r, [
    [{ d: 0.17, v: '@', p: [-2, 6], h: 0.5, r: 0.04 }],
    [{ d: 0.13, v: 'o', p: [0, 3], h: 0.1, gap: 0.01 }, { d: 0.15, v: 'i', p: [6, 1] }],
    [{ d: 0.12, v: 'e', p: [2, 5], gap: 0.06, h: 0.3 }, { d: 0.2, v: 'ei', p: [7, 2], h: 0.3 }],
  ]),
  laugh: (r, w) => ha(r, { n: 5 + Math.floor(r() * 4), gait: w.gait, v: w.laugh, gasp: r() < 0.45, breathy: 0.5 }),
  belly: (r, w) => ha(r, { n: 7 + Math.floor(r() * 3), gait: w.gait * 0.86, v: w.laugh, up: 7, fall: 11, breathy: 0.65, gasp: true, swell: 0.4, curl: 3.5 }),
  // Through the teeth, behind a hand.
  snicker: (r, w) => ha(r, { n: 4 + Math.floor(r() * 3), gait: w.gait * 1.35, v: pick(r, ['n', 'i', 'm']), up: 3, fall: 3, g: 0.7, breathy: 0.5, hd: 0.025, short: 0.5, curl: 1 }),
  snort: (r) => [{ d: 0.16, v: '@', p: [-3, -6], k: 0.95, nz: 1, h: 0.6, b: 0.3, gap: 0.04 }, ...ha(r, { n: 3, gait: 6, v: '@', up: 2, fall: 4, g: 0.7 })],
  // The oldest tune in the playground: sol sol mi la sol mi.
  jeer: (r) => {
    const sung = r() < 0.6;
    const tune = sung ? [7, 7, 4, 9, 7, 4] : [6, 3, 6, 2];
    return tune.slice(0, sung ? pick(r, [4, 6, 6]) : 4).map((p, i) => ({
      d: i % 3 === 2 ? 0.25 : 0.15, gap: 0.02, v: i % 2 ? 'iAa' : 'niA', p: [p - 1, p, p - 0.6], nz: 0.55, g: 0.9, a: 0.012, r: 0.03,
    }));
  },
  boo: () => [{ d: 0.62, v: 'mu', p: [2, 0, -3], g: 0.9, a: 0.05, r: 0.2 }],
  cheer: (r) => [{ d: 0.5, v: pick(r, ['eA', 'oa', 'ue']), p: [1, 8, 6], h: 0.4, a: 0.05, r: 0.16, k: 0.2 }],
  // Surprise first, dignity second.
  yelp: (r) => pick(r, [
    [{ d: 0.2, v: 'aA', p: [7, 15, 4], h: 0.35, a: 0.008 }],
    [{ d: 0.1, v: 'a', p: [6, 12], a: 0.006, gap: 0.015 }, { d: 0.17, v: 'u', p: [11, 2], g: 0.8 }],
    [{ d: 0.26, v: 'ou', p: [9, 13, 2, 0], a: 0.008, h: 0.2 }],
  ]),
  stun: (r) => [0, 1, 2].map((i) => ({ d: 0.22, gap: 0.03, v: 'uo', p: [2 - i, 4 - i, 1 - i], g: 0.6, nz: 0.4, vib: 1.1 + r() * 0.4 })),
  // Off he goes, over the edge of the picture.
  ko: (r) => pick(r, [
    [{ d: 0.72, v: 'aAa', p: [9, 15, 9, 2], h: 0.2, a: 0.012, r: 0.35, vib: 0.7 }],
    [{ d: 0.12, v: 'o', p: [8, 11], gap: 0.03 }, { d: 0.6, v: 'oua', p: [14, 12, 3], r: 0.32, vib: 0.8 }],
    [{ d: 0.55, v: 'iea', p: [12, 17, 5], a: 0.01, r: 0.3, vib: 0.9 }],
  ]),
  fall: () => [{ d: 1.15, v: 'aAau', p: [12, 15, 7, -4], a: 0.015, r: 0.55, vib: 0.6, h: 0.2 }],
};

const own = {
  king: {
    // A toddler the size of a house.
    roar: (r) => [
      { d: 0.22, v: 'u@', p: [-5, 0], k: 0.6, g: 0.65, a: 0.07, r: 0.01 },
      { d: 0.85 + r() * 0.2, v: 'oaA@', p: [3, 10, 8, -4], k: 0.72, h: 0.2, a: 0.05, r: 0.32, b: 0.2, vib: 0.7 },
    ],
    sulk: () => [
      { d: 0.14, v: 'm', p: [3, 5, 2], nz: 1, g: 0.7, gap: 0.05, k: 0.1 },
      { d: 0.42, v: 'mu', p: [7, 4, -1], nz: 0.7, r: 0.14, vib: 0.5, k: 0.15 },
      { d: 0.2, v: '@', p: [-4, -8], h: 0.8, b: 0.3, g: 0.6, r: 0.12, k: 0.3 },
    ],
    // "Nah! Nah nah NAH!" with both feet.
    tantrum: (r) => [0, 1, 2, 3, 4].map((i) => ({
      d: i === 4 ? 0.62 : 0.14, gap: 0.045, v: i === 4 ? 'eAa' : 'nA', p: i === 4 ? [10, 16, 7] : [6 + i * 1.5, 9 + i * 1.6 + r(), 5 + i],
      k: i === 4 ? 0.6 : 0.3, nz: i === 4 ? 0 : 0.4, a: 0.012, r: i === 4 ? 0.2 : 0.03, vib: i === 4 ? 1 : 0, g: 0.8 + i * 0.05,
    })),
    laugh: (r, w) => ha(r, { n: 6, gait: w.gait, v: 'a', up: 6, fall: 7, breathy: 0.5, k: 0.4, curl: 3.5, gasp: true }),
    hurt: (r) => pick(r, [
      [{ d: 0.34, v: 'aou', p: [8, 15, 3], k: 0.35, a: 0.01, r: 0.1 }],
      [{ d: 0.12, v: 'a', p: [10, 13], gap: 0.02, k: 0.2 }, { d: 0.3, v: 'aua', p: [15, 9, 3], k: 0.3 }],
    ]),
    // The lip goes first.
    cry: () => [
      { d: 0.1, v: 'm', p: [8, 7], nz: 1, g: 0.35, gap: 0.05, k: 0 }, { d: 0.12, v: 'm', p: [10, 8], nz: 1, g: 0.45, gap: 0.05, k: 0 },
      { d: 1.15, v: '@AaA', p: [9, 17, 15, 8], k: 0.25, vib: 1.4, a: 0.08, r: 0.4 },
    ],
  },
  queen: {
    // Head back. One long note on the way up, then down the stairs.
    hoho: (r) => {
      const steps = pick(r, [[0, 7, 9, 7, 4, 2, 0], [0, 5, 9, 9, 7, 4, 2], [2, 7, 12, 9, 7, 4]]);
      return steps.map((p, i) => ({
        d: i === 0 ? 0.36 : i === steps.length - 1 ? 0.42 : 0.115 + 0.012 * i, gap: i === 0 ? 0.05 : 0.062 + 0.007 * i, v: i === 0 ? 'o' : 'uo',
        p: i === 0 ? [p - 3, p + 4, p + 6] : [p + 2.5, p + 4, p + 2], g: i === 0 ? 0.8 : 1 - 0.045 * i, h: 0.42, hd: 0.04, a: 0.024, r: i === steps.length - 1 ? 0.22 : 0.04,
        vib: i === 0 || i === steps.length - 1 ? 0.55 : 0.1,
      }));
    },
    // The same laugh in three separate pieces, for when the picture times it.
    ho1: () => [{ d: 0.26, v: 'uo', p: [0, 5, 3], h: 0.45, a: 0.025, r: 0.08, vib: 0.2 }],
    ho2: () => [{ d: 0.31, v: 'uo', p: [3, 8, 6], h: 0.5, a: 0.025, r: 0.09, vib: 0.3 }],
    ho3: () => [{ d: 0.82, v: 'uoao', p: [6, 12, 12, 10], h: 0.6, a: 0.03, r: 0.3, vib: 0.7, g: 1.1 }],
    giggle: (r) => ha(r, { n: 5, gait: 7, v: 'u', up: 4, fall: 5, g: 0.7, breathy: 0.5, curl: 1.5 }),
    gasp: () => [{ d: 0.3, v: '@a', quiet: true, b: 0.75, h: 0, a: 0.03, r: 0.05, gap: 0.03 }, { d: 0.13, v: 'o', p: [5, 9], g: 0.55, h: 0.2 }],
    // Furious, still a lady: it climbs, it wobbles, it never screeches.
    shriek: () => [{ d: 0.12, v: 'o', p: [0, 5], gap: 0.02 }, { d: 0.78, v: 'uieA', p: [5, 11, 10, 6], vib: 1.1, k: 0.18, a: 0.03, r: 0.24, b: 0.12 }],
    huff: () => [{ d: 0.2, v: 'm', p: [2, 5, -1], nz: 1, g: 0.9, h: 0.1 }, { d: 0.16, v: '@', quiet: true, b: 0.6, r: 0.1 }],
    order: (r) => [0, 1, 2].map((i) => ({ d: i === 2 ? 0.3 : 0.12, gap: 0.03, on: i ? 't' : undefined, v: pick(r, ['ei', 'aA', 'oa', 'ia']), p: [4 - i, 6 - i * 3, 1 - i * 2], a: 0.012 })),
  },
  nut: {
    laugh: (r) => ha(r, { n: 5, gait: 3.5, v: '@', up: 2, fall: 3, breathy: 0.7, curl: 1.5, g: 0.9 }),
    // Slow, low, sure of himself, wrong.
    bicker: (r) => [
      { d: 0.24, v: 'mo', p: [0, 2], nz: 0.7, gap: 0.03 }, { d: 0.2, v: pick(r, ['o@', 'u@']), p: [2, 0], gap: 0.03, on: 'p' }, { d: 0.34, v: 'oa', p: [1, 4, -4] },
    ],
    huh: () => [{ d: 0.34, v: '@', p: [-3, -2, 5], h: 0.5, nz: 0.4 }],
  },
  bolt: {
    laugh: (r) => ha(r, { n: 7, gait: 7.6, v: 'e', up: 4, fall: 6, breathy: 0.7, short: 0.46, curl: 1.5 }),
    // Six syllables where one would do.
    bicker: (r) => Array.from({ length: 6 }, (_, i) => ({
      d: i === 5 ? 0.2 : some(r, 0.055, 0.09), gap: 0.018, on: pick(r, ['t', 'k', 'p', undefined]), v: pick(r, ['ia', 'e', 'A', 'ei', 'i']), p: [some(r, 0, 5), some(r, 1, 8)], a: 0.01, r: 0.025,
    })),
    huh: () => [{ d: 0.1, v: 'e', p: [4, 9], h: 0.3, gap: 0.03 }, { d: 0.12, v: 'e', p: [7, 12], h: 0.3 }],
  },
  // Hums sing one note, their own: p 0 is that note, so they stay in tune.
  hum: {
    hum: (r) => [{ d: some(r, 0.9, 1.4), v: pick(r, ['m', 'mum']), p: [-0.6, 0, 0, 0, -0.2], nz: 1, g: 0.8, a: 0.14, r: 0.4 }],
    curious: () => [{ d: 0.13, v: 'm', p: [0, 0], nz: 1, gap: 0.05, a: 0.03 }, { d: 0.26, v: 'mu', p: [0, 2, 7], nz: 0.6, a: 0.03, r: 0.08 }],
    startle: () => [{ d: 0.09, v: 'u', p: [5, 12], nz: 0.2, h: 0.35, a: 0.006, r: 0.03, gap: 0.05 }, { d: 0.1, v: 'm', p: [8, 7], nz: 1, g: 0.4, vib: 0.7 }],
    // Three small breaths that sink, each trying not to be the last.
    whimper: (r) => {
      const n = pick(r, [2, 3, 3]);
      return Array.from({ length: n }, (_, i) => ({
        d: i === n - 1 ? 0.42 : some(r, 0.17, 0.23), gap: some(r, 0.06, 0.11), v: i === n - 1 ? 'umu' : 'mu', p: [5 - i, 7 - i * 1.5, 4 - i * 2, 1.5 - i * 2], nz: 0.6,
        g: 0.9 - i * 0.16, h: 0.18, b: 0.09, a: 0.045, r: 0.1, vib: 0.65,
      }));
    },
    sob: () => [0, 1, 2].map((i) => ({ d: 0.07, gap: 0.05, v: '@', quiet: true, b: 0.3 + i * 0.08, r: 0.02 })).concat({ d: 0.36, v: 'um', p: [6, 5, 0], nz: 0.7, g: 0.8, h: 0.2, r: 0.14, vib: 0.7 }),
    // Held for somebody else.
    ooh: (r) => [{ d: some(r, 1.7, 2.1), v: 'uou', p: [-0.4, 0, 0, 0, -0.1], nz: 0.25, g: 0.9, a: 0.3, r: 1, b: 0.06, vib: 0.2 }],
    squeak: (r) => [{ d: some(r, 0.12, 0.19), v: 'ui', p: [2, 13, 9], nz: 0.1, a: 0.008, r: 0.05 }],
    whee: () => [{ d: 0.6, v: 'uiu', p: [0, 12, 12, 5], nz: 0.1, a: 0.03, r: 0.2, vib: 0.3 }],
    joy: () => [{ d: 0.1, v: 'u', p: [0, 0], gap: 0.02, a: 0.012 }, { d: 0.1, v: 'i', p: [4, 4], gap: 0.02, a: 0.012 }, { d: 0.42, v: 'iai', p: [7, 12, 12], nz: 0.1, a: 0.015, r: 0.2, vib: 0.4 }],
    giggle: (r) => Array.from({ length: 5 }, (_, i) => ({ d: 0.065, gap: 0.045, v: 'i', p: [7 - i + some(r, 0, 1), 10 - i], nz: 0.2, g: 0.8, h: 0.25, hd: 0.025, a: 0.008, r: 0.025 })),
    sleep: () => [{ d: 0.8, v: 'm', p: [-5, -5], nz: 1, g: 0.5, b: 0.12, a: 0.3, r: 0.4, gap: 0.2 }],
  },
  oi: {
    // "OI!", and all of the valley is meant.
    shout: () => [{ d: 0.62, v: 'oai', p: [6, 13, 12, 7], h: 0.15, hd: 0.01, g: 1.2, k: 0.5, a: 0.006, r: 0.09, vib: 0.25 }],
    breathe: () => [{ d: 0.85, v: '@a', quiet: true, b: 0.5, a: 0.3, r: 0.03 }],
  },
  yoink: {
    // Under a net, in the dark, and cross about it.
    muffled: (r) => Array.from({ length: 9 }, (_, i) => ({ d: some(r, 0.12, 0.24), gap: some(r, 0.03, 0.14), v: pick(r, ['m', 'mu', 'um', 'mo']), p: [some(r, 0, 8), some(r, 0, 9)], nz: 0.8, g: i % 3 ? 0.7 : 1, k: 0.2, a: 0.02, r: 0.03 })),
  },
  oom: {
    breath: () => [{ d: 1.9, v: 'uo', quiet: true, b: 0.3, a: 0.9, r: 0.8, gap: 0.35 }, { d: 2.3, v: 'mu', p: [2, 3, 0, -2], nz: 0.8, g: 0.9, a: 0.6, r: 1.3, b: 0.18 }],
    stir: () => [{ d: 1.1, v: 'mum', p: [3, 7, 4, 0], nz: 0.9, a: 0.25, r: 0.5, gap: 0.1 }, { d: 0.9, v: 'u', quiet: true, b: 0.35, a: 0.05, r: 0.7 }],
    // "Mm-hmmm."
    content: () => [{ d: 0.4, v: 'm', p: [4, 7], nz: 1, a: 0.12, r: 0.1, gap: 0.08 }, { d: 1.3, v: 'mu', p: [9, 12, 7], nz: 0.8, a: 0.12, r: 0.7, vib: 0.4 }],
    // Ah... aah... and then the whole hill goes.
    inhale: () => [{ d: 0.5, v: '@a', p: [2, 5], b: 0.35, g: 0.6, a: 0.1, r: 0.05, gap: 0.12 }, { d: 0.72, v: 'aA', p: [5, 13], b: 0.45, g: 0.9, a: 0.1, r: 0.04 }],
    sneeze: () => [{ d: 0.16, v: 'aA', p: [16, 10], h: 0.9, hd: 0.02, g: 1.1, a: 0.008, r: 0.03, gap: 0.01 }, { d: 0.95, v: 'uo', p: [12, 2, -4], h: 1, hd: 0.05, b: 0.4, g: 1, a: 0.01, r: 0.6 }],
    yawn: () => [{ d: 0.9, v: 'ua', quiet: true, b: 0.4, a: 0.5, r: 0.1 }, { d: 2.2, v: 'uoaaom', p: [5, 14, 12, 3, -1], a: 0.2, r: 0.8, vib: 0.5, b: 0.15 }],
  },
  // Pip has no voice, only breath with a chest behind it.
  pip: {
    hup: (r) => [{ d: some(r, 0.07, 0.1), v: pick(r, ['@', 'u']), p: [2, 5], h: 0.5, g: 0.6, a: 0.01, r: 0.03 }],
    hah: (r) => [{ d: some(r, 0.09, 0.12), v: pick(r, ['a', '@', 'A']), p: [5, 1], h: 0.9, hd: 0.025, b: 0.3, g: 0.8, a: 0.008, r: 0.035 }],
    haa: () => [{ d: 0.07, v: 'm', p: -2, nz: 1, g: 0.4, k: 0.2, gap: 0.01 }, { d: 0.3, v: 'aA', p: [3, 8, 1], h: 0.7, k: 0.25, b: 0.25, a: 0.012, r: 0.1 }],
    strain: () => [{ d: 0.5, v: 'n', p: [-3, 0, 4], nz: 1, g: 0.6, k: 0.3, a: 0.12, r: 0.06, b: 0.2 }],
    hurt: (r) => [{ d: some(r, 0.14, 0.2), v: '@', p: [6, -2], h: 0.6, g: 0.9, k: 0.2, a: 0.006, r: 0.06 }],
    puff: () => [{ d: 0.16, v: 'u', quiet: true, b: 0.6, a: 0.02, r: 0.1 }],
    pant: () => [{ d: 0.2, v: '@', quiet: true, b: 0.4, a: 0.06, r: 0.09, gap: 0.08 }, { d: 0.24, v: 'a', quiet: true, b: 0.55, a: 0.05, r: 0.12 }],
  },
};

// How close to the ear each mood sits.
const LEVEL = {
  snicker: 0.085, grunt: 0.1, sulk: 0.11, hum: 0.05, sleep: 0.03, whimper: 0.11, sob: 0.1, curious: 0.075, startle: 0.09, giggle: 0.08,
  ooh: 0.045, content: 0.05, shout: 0.2, breathe: 0.06, muffled: 0.09, inhale: 0.12, sneeze: 0.2, breath: 0.05, stir: 0.08, yawn: 0.16, hup: 0.05, hah: 0.07, puff: 0.04, pant: 0.05, strain: 0.07, haa: 0.12, roar: 0.17, tantrum: 0.16, cry: 0.15, ko: 0.13, hoho: 0.15, ho1: 0.13, ho2: 0.14, ho3: 0.16, shriek: 0.13,
};

export function moodsOf(who) {
  const mortal = CREW.has(who) || who === 'nut' || who === 'bolt' || who === 'king';
  return [...new Set([...Object.keys(own[who] ?? {}), ...(mortal ? Object.keys(crew) : [])])];
}

const write = (who, mood) => own[who]?.[mood] ?? (moodsOf(who).includes(mood) ? crew[mood] : null);

// The steps of one voice line (see signal.js), or null if nobody says that.
export function utter(who, mood, variant = 0) {
  const w = SPEAKERS[who];
  const line = w && write(who, mood);
  if (!line) return null;
  const seed = salt(mood, 31, 99991, w.seed ?? salt(who, 31, 99991, 7)) * 8 + variant;
  return singing(w, line(seeded(seed), w), seed, LEVEL[mood] ?? 0.12);
}
