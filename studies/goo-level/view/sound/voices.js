// Every single sound: a small melody of tones and puffs, by name.
import { hz } from './desk.js';

const { random } = Math;

// (desk, where to, start time, pitch) Loudness about equal; the mix is in cues.js.
export const VOICES = {
  step: (D, o, t, p) => {
    D.tone(o, t, 210 * p, 120 * p, 0.05, 0.14, { type: 'triangle' });
    D.puff(o, t, 1900 * p, 900, 0.035, 0.1);
  },
  wetstep: (D, o, t, p) => {
    D.puff(o, t, 500 * p, 1500 * p, 0.09, 0.2, { q: 3 });
    D.tone(o, t + 0.02, 260 * p, 520 * p, 0.07, 0.12);
  },
  jump: (D, o, t, p) => {
    D.tone(o, t, 210 * p, 560 * p, 0.17, 0.26, { type: 'triangle', bend: 0.8 });
    D.puff(o, t, 700, 2200, 0.08, 0.07);
  },
  handup: (D, o, t, p) => {
    D.tone(o, t, 392 * p, 1100 * p, 0.2, 0.2, { type: 'triangle' });
    D.tone(o, t + 0.05, 588 * p, 1570 * p, 0.2, 0.12);
    D.puff(o, t, 900, 4200, 0.16, 0.1);
  },
  land: (D, o, t, p) => {
    D.tone(o, t, 170 * p, 66, 0.11, 0.34);
    D.puff(o, t, 1200, 320, 0.07, 0.15);
  },
  boing: (D, o, t, p) => {
    D.tone(o, t, 128 * p, 300 * p, 0.62, 0.42, { type: 'triangle', bend: 0.35, wob: [0.42, 19, 9, 0.03], a: 0.006 });
    D.tone(o, t, 256 * p, 600 * p, 0.35, 0.1, { bend: 0.4, wob: [0.3, 19, 10] });
    D.puff(o, t, 380, 900, 0.09, 0.18, { q: 2 });
  },
  squish: (D, o, t, p) => {
    D.puff(o, t, 1400 * p, 260 * p, 0.2, 0.34, { q: 3.2, a: 0.012 });
    D.tone(o, t + 0.03, 330 * p, 130 * p, 0.14, 0.16, { wob: [0.2, 31] });
    D.tone(o, t + 0.14, 240 * p, 560 * p, 0.08, 0.12);
  },
  squirt: (D, o, t, p) => {
    D.puff(o, t, 900 * p, 3400 * p, 0.36, 0.3, { q: 1.6, a: 0.02 });
    D.puff(o, t, 420, 700, 0.3, 0.2, { q: 5 });
    for (let i = 0; i < 4; i++) D.tone(o, t + 0.12 + i * 0.07, (420 + 160 * i) * p, (800 + 210 * i) * p, 0.06, 0.09);
  },
  soaked: (D, o, t, p) => {
    for (let i = 0; i < 5; i++) D.tone(o, t + i * 0.075, (240 + 34 * i) * p, (420 + 70 * i) * p, 0.09, 0.16);
    D.puff(o, t, 420, 260, 0.36, 0.12, { q: 2 });
  },
  plop: (D, o, t, p) => {
    D.tone(o, t, 190 * p, 760 * p, 0.12, 0.42, { a: 0.008 });
    D.puff(o, t, 600, 1700, 0.08, 0.12);
    D.tone(o, t + 0.13, 420 * p, 980 * p, 0.07, 0.1);
  },
  bubble: (D, o, t, p) => D.tone(o, t, 330 * p, 900 * p, 0.075, 0.16, { a: 0.006 }),
  splash: (D, o, t, p) => {
    D.puff(o, t, 700, 2600, 0.5, 0.36, { q: 0.8, a: 0.01 });
    D.tone(o, t, 150, 520 * p, 0.22, 0.4);
    for (let i = 0; i < 5; i++) D.tone(o, t + 0.16 + i * 0.075, 300 + 280 * random(), 700 + 500 * random(), 0.08, 0.1);
  },
  bead: (D, o, t, p) => {
    D.tone(o, t, 1175 * p, 1175 * p, 0.34, 0.15, { a: 0.002 });
    D.tone(o, t, 3525 * p, 3525 * p, 0.1, 0.05);
    D.tone(o, t + 0.045, 1760 * p, 1760 * p, 0.26, 0.08);
  },
  heal: (D, o, t) =>
    [74, 78, 81, 86].forEach((n, i) => {
      D.tone(o, t + i * 0.07, hz(n), hz(n), 0.4, 0.15, { type: 'triangle' });
      D.tone(o, t + i * 0.07, hz(n + 12), hz(n + 12), 0.2, 0.05);
    }),
  hurt: (D, o, t) => {
    D.tone(o, t, 430, 130, 0.24, 0.3, { type: 'square', low: 1100, wob: [0.1, 24] });
    D.puff(o, t, 1500, 300, 0.12, 0.26);
  },
  ko: (D, o, t) => {
    D.puff(o, t, 1300, 130, 0.5, 0.5, { q: 0.6 });
    D.tone(o, t, 170, 42, 0.42, 0.5);
    for (let i = 0; i < 6; i++)
      D.tone(o, t + 0.1 + i * 0.05, 900 + 700 * random(), 700, 0.07, 0.07, { type: 'square', low: 2600 });
  },
  hit: (D, o, t, p) => {
    D.tone(o, t, 260 * p, 78, 0.12, 0.46, { type: 'triangle' });
    D.puff(o, t, 2100, 420, 0.07, 0.36);
    D.tone(o, t + 0.01, 520 * p, 410 * p, 0.09, 0.1, { type: 'square', low: 1800 });
  },
  punch: (D, o, t, p) => D.puff(o, t, 420 * p, 1500 * p, 0.13, 0.42, { q: 1.1, a: 0.02 }),
  clink: (D, o, t, p) => {
    for (const [f, g] of [
      [2093, 0.15],
      [3322, 0.1],
      [4974, 0.06],
    ])
      D.tone(o, t, f * p, f * p, 0.32, g);
    D.puff(o, t, 4200, 2600, 0.04, 0.14);
  },
  tink: (D, o, t, p) => {
    D.tone(o, t, 2637 * p, 2610 * p, 0.14, 0.12);
    D.tone(o, t, 4699 * p, 4699 * p, 0.07, 0.05);
  },
  jar: (D, o, t) => {
    D.puff(o, t, 5200, 2600, 0.22, 0.34, { q: 0.8 });
    for (let i = 0; i < 9; i++) {
      const f = 1900 + 3600 * random();
      D.tone(o, t + 0.02 + random() * 0.28, f, f, 0.12 + 0.12 * random(), 0.07);
    }
    D.tone(o, t, 340, 900, 0.08, 0.22);
  },
  // A little one laughs: five short vowels that tumble upwards.
  giggle: (D, o, t, p) => {
    let u = t;
    for (let i = 0; i < 6; i++) {
      const f = (620 + 70 * (i % 3) + 34 * i) * p;
      D.tone(o, u, f * 1.2, f * 0.9, 0.085, 0.17, { type: 'triangle', a: 0.012, wob: [0.05, 40] });
      D.tone(o, u, f * 2.4, f * 1.9, 0.07, 0.05, { a: 0.012 });
      u += 0.095 - i * 0.004;
    }
  },
  friend: (D, o, t) => {
    VOICES.peep(D, o, t, 1);
    VOICES.peep(D, o, t + 0.15, 1.3);
    VOICES.giggle(D, o, t + 0.34, 1.15);
    VOICES.boing(D, o, t + 0.05, 1.3);
  },
  // A hidden one: knuckles on glass, and a small rubber duck that is pressed and let go.
  knock: (D, o, t, p) => {
    for (const [u, g] of [
      [0, 1],
      [0.16, 0.8],
      [0.42, 1.1],
    ]) {
      D.tone(o, t + u, 1480 * p, 1400 * p, 0.09, 0.22 * g, { a: 0.001 });
      D.tone(o, t + u, 3300 * p, 3250 * p, 0.05, 0.09 * g, { a: 0.001 });
      D.puff(o, t + u, 2600, 1700, 0.02, 0.22 * g);
    }
  },
  peep: (D, o, t, p) => {
    D.tone(o, t, 700 * p, 1250 * p, 0.09, 0.2, { type: 'triangle', a: 0.01 });
    D.tone(o, t, 1400 * p, 2500 * p, 0.08, 0.06, { a: 0.01 });
    D.tone(o, t + 0.09, 1200 * p, 760 * p, 0.1, 0.12, { type: 'triangle', a: 0.012 });
  },
  check: (D, o, t) => {
    D.tone(o, t, 180, 520, 0.18, 0.3, { wob: [0.25, 22] });
    [69, 74, 78, 81].forEach((n, i) => {
      D.tone(o, t + 0.14 + i * 0.09, hz(n), hz(n), 0.7, 0.15, { type: 'triangle' });
      D.tone(o, t + 0.14 + i * 0.09, hz(n + 12) * 1.003, hz(n + 12), 0.5, 0.06);
    });
  },
  fall: (D, o, t) => {
    D.tone(o, t, 900, 170, 0.5, 0.18, { type: 'triangle', wob: [0.03, 9] });
    VOICES.splash(D, o, t + 0.34, 0.8);
  },
  clap: (D, o, t) => {
    D.puff(o, t, 1500, 700, 0.12, 0.5, { q: 0.7 });
    D.tone(o, t, 210, 95, 0.16, 0.4);
    D.puff(o, t + 0.05, 900, 300, 0.25, 0.14);
  },
  groan: (D, o, t, p) => {
    D.tone(o, t, 74 * p, 118 * p, 1.1, 0.3, { type: 'sawtooth', low: 520, q: 4, a: 0.12, wob: [0.1, 6, 13, 0.6] });
    D.tone(o, t + 0.2, 640 * p, 880 * p, 0.7, 0.045, { type: 'sawtooth', low: 1900, q: 6, a: 0.2, wob: [0.05, 21] });
    D.puff(o, t + 0.9, 2600, 900, 0.5, 0.16, { a: 0.05 });
  },
  creak: (D, o, t, p) =>
    D.tone(o, t, 310 * p, 420 * p, 0.42, 0.13, {
      type: 'sawtooth',
      low: 1500,
      q: 7,
      a: 0.05,
      wob: [0.13, 17, 31, 0.8],
    }),
  // The slime breathes in: a warning that can be heard behind one's back, on a telephone too.
  breath: (D, o, t, p) => {
    D.puff(o, t, 520 * p, 1700 * p, 1.7, 0.42, { q: 1.4, a: 0.7 });
    D.tone(o, t, 175 * p, 330 * p, 1.7, 0.3, { type: 'triangle', a: 0.6, wob: [0.05, 5] });
    D.tone(o, t, 352 * p, 655 * p, 1.6, 0.1, { type: 'triangle', a: 0.8, wob: [0.04, 6] });
    for (let i = 0; i < 8; i++) D.tone(o, t + 0.4 + i * 0.15, (260 + 45 * i) * p, (560 + 95 * i) * p, 0.1, 0.2);
  },
  sigh: (D, o, t) => {
    D.puff(o, t, 1300, 420, 1.9, 0.26, { q: 1.6, a: 0.25 });
    D.tone(o, t, 310, 150, 1.7, 0.22, { type: 'triangle', a: 0.3, wob: [0.03, 4] });
    for (let i = 0; i < 4; i++) D.tone(o, t + 0.5 + i * 0.27, 620 - 80 * i, 380 - 50 * i, 0.12, 0.09);
  },
  sling: (D, o, t) => {
    D.tone(o, t, 140, 460, 0.16, 0.34, { type: 'triangle', wob: [0.3, 27] });
    D.puff(o, t + 0.05, 500, 1900, 0.35, 0.16, { a: 0.08 });
  },
  drain: (D, o, t) => {
    D.tone(o, t, 96, 27, 5.5, 0.55, { a: 0.2, wob: [0.1, 4, 1.5, 0.8] });
    D.puff(o, t, 160, 900, 6.5, 0.55, { q: 0.5, a: 1.2 });
    for (let i = 0; i < 26; i++) D.tone(o, t + 0.6 + i * 0.21, 110 + 160 * random(), 260 + 300 * random(), 0.16, 0.13);
    VOICES.groan(D, o, t, 0.6);
    D.puff(o, t, 420, 1100, 6, 0.3, { q: 1.1, a: 0.8 });
    D.tone(o, t + 0.2, 720, 230, 4.6, 0.13, { type: 'triangle', a: 0.5, wob: [0.16, 3, 7, 1] });
    for (let i = 0; i < 9; i++) D.tone(o, t + 4.2 + i * 0.13 * (1 + i * 0.12), 520 - 22 * i, 300 - 14 * i, 0.11, 0.2);
  },
  door: (D, o, t) => {
    D.tone(o, t, 88, 60, 0.5, 0.4, { type: 'triangle' });
    D.puff(o, t, 340, 210, 0.6, 0.26, { q: 2, a: 0.1 });
    D.tone(o, t + 0.5, 150, 66, 0.2, 0.4);
  },
  stamp: (D, o, t, p) => {
    D.tone(o, t, 120 * p, 36, 0.36, 0.6);
    D.tone(o, t, 560 * p, 170 * p, 0.16, 0.3, { type: 'triangle' });
    D.puff(o, t, 1500, 420, 0.12, 0.26);
    D.puff(o, t, 800, 160, 0.2, 0.4);
    D.puff(o, t + 0.1, 3600, 1500, 0.4, 0.09, { a: 0.05 });
  },
  hiss: (D, o, t, p) => D.puff(o, t, 3800 * p, 1900, 0.5, 0.2, { q: 0.8, a: 0.03 }),
  gulp: (D, o, t, p) => {
    for (let i = 0; i < 3; i++) D.tone(o, t + i * 0.17, 210 * p, 88 * p, 0.13, 0.36, { a: 0.012 });
  },
  burp: (D, o, t, p) => {
    D.tone(o, t, 96 * p, 58 * p, 0.62, 0.42, { type: 'sawtooth', low: 460, q: 5, a: 0.03, wob: [0.34, 26, 17, 0.7] });
    D.puff(o, t, 300, 170, 0.5, 0.14, { q: 3 });
  },
  snore: (D, o, t) => {
    D.tone(o, t, 66, 84, 0.9, 0.24, { type: 'sawtooth', low: 330, q: 3, a: 0.35, wob: [0.2, 22] });
    D.tone(o, t + 1.05, 880, 560, 0.6, 0.05, { a: 0.1 });
  },
  // ---- what a bully says and does before he strikes, and after
  ratchet: (D, o, t, p) => {
    for (let i = 0; i < 9; i++) {
      const u = t + 0.05 * i + 0.012 * i * (9 - i) * 0.3,
        f = (380 + 85 * i) * p;
      D.tone(o, u, f * 1.5, f, 0.035, 0.2 + 0.012 * i, { type: 'square', low: 2600 });
    }
    D.tone(o, t, 210 * p, 520 * p, 0.52, 0.13, { type: 'sawtooth', low: 1500, q: 4, a: 0.1, wob: [0.05, 26] });
  },
  hm: (D, o, t, p) => {
    D.tone(o, t, 205 * p, 190 * p, 0.17, 0.26, { type: 'sawtooth', low: 900, q: 4, a: 0.03 });
    D.tone(o, t + 0.21, 235 * p, 390 * p, 0.26, 0.28, { type: 'sawtooth', low: 1200, q: 4, a: 0.03, bend: 0.8 });
  },
  dizzy: (D, o, t, p) => {
    for (let i = 0; i < 9; i++) {
      const f = [1319, 1568, 1976, 1568][i % 4] * p;
      D.tone(o, t + i * 0.13, f, f, 0.24, 0.11);
      D.tone(o, t + i * 0.13, f * 2.76, f * 2.76, 0.07, 0.035);
    }
    D.tone(o, t, 520 * p, 330 * p, 1.1, 0.07, { type: 'triangle', wob: [0.18, 5, 4, 1], a: 0.05 });
  },
  ow: (D, o, t, p) => {
    D.tone(o, t, 330 * p, 470 * p, 0.1, 0.24, { type: 'sawtooth', low: 1500, q: 3, a: 0.012 });
    D.tone(o, t + 0.1, 460 * p, 210 * p, 0.24, 0.26, { type: 'sawtooth', low: 1100, q: 3, wob: [0.05, 14] });
  },
  tada: (D, o, t) =>
    [
      [0, 62, 66, 69],
      [0.13, 62, 66, 69],
      [0.26, 66, 69, 74, 78],
    ].forEach(([u, ...ns], k) =>
      ns.forEach((n) => {
        D.tone(o, t + 0.3 + u, hz(n), hz(n), k < 2 ? 0.14 : 0.8, 0.1, { type: 'sawtooth', low: 2200, a: 0.012 });
        D.tone(o, t + 0.3 + u, hz(n + 12), hz(n + 12), k < 2 ? 0.1 : 0.5, 0.05, { type: 'triangle' });
      }),
    ),
  grand: (D, o, t) => {
    [
      [0, 38, 50, 57, 62, 66],
      [0.3, 43, 55, 59, 62, 67],
      [0.6, 45, 57, 61, 64, 69],
      [1.0, 38, 50, 62, 66, 69, 74, 78],
    ].forEach(([u, ...ns], k) =>
      ns.forEach((n) =>
        D.tone(o, t + 0.4 + u, hz(n), hz(n), k < 3 ? 0.3 : 1.8, n < 52 ? 0.17 : 0.085, {
          type: 'sawtooth',
          low: n < 52 ? 700 : 2000,
          a: 0.02,
        }),
      ),
    );
    VOICES.secret(D, o, t + 1.5);
  },
  stab: (D, o, t) => {
    for (const n of [38, 50, 57, 62, 63, 69])
      D.tone(o, t, hz(n) * 1.02, hz(n), 0.9, 0.12, { type: 'sawtooth', low: 1900, a: 0.006, bend: 0.1 });
    D.tone(o, t, 180, 45, 0.5, 0.5);
    D.puff(o, t, 5200, 2600, 0.5, 0.14, { type: 'highpass' });
  },
  squeak: (D, o, t, p) => {
    D.tone(o, t, 700 * p, 1500 * p, 0.1, 0.22, { type: 'triangle', a: 0.008, wob: [0.06, 38] });
    D.tone(o, t + 0.1, 1500 * p, 880 * p, 0.17, 0.2, { type: 'triangle', wob: [0.05, 30] });
    D.puff(o, t, 2200, 3400, 0.2, 0.06);
  },
  clack: (D, o, t, p) => {
    D.tone(o, t, 420 * p, 240 * p, 0.1, 0.4, { type: 'triangle' });
    D.tone(o, t, 1260 * p, 1180 * p, 0.12, 0.12);
    D.puff(o, t, 2600, 700, 0.06, 0.34);
    D.tone(o, t, 105, 60, 0.12, 0.3);
  },
  gong: (D, o, t, p) => {
    for (const [m, g, d] of [
      [1, 0.26, 2.2],
      [1.48, 0.13, 1.8],
      [2.02, 0.12, 1.5],
      [2.74, 0.09, 1.1],
      [3.9, 0.06, 0.7],
    ])
      D.tone(o, t, 196 * m * p, 194 * m * p, d, g, { wob: [0.006, 5, 5, 1], a: 0.006 });
    D.puff(o, t, 1800, 600, 0.12, 0.22);
  },
  gold: (D, o, t) => {
    D.tone(o, t, 1500, 240, 0.42, 0.16, { type: 'triangle', bend: 1 });
    VOICES.boing(D, o, t + 0.42, 1.2);
    VOICES.boing(D, o, t + 0.92, 1.6);
    VOICES.peep(D, o, t + 1.2, 0.9);
    VOICES.peep(D, o, t + 1.36, 1.2);
    VOICES.giggle(D, o, t + 1.55, 0.95);
  },
  // Guzzler pulls: down in the throat, with a rattle, and a slurp at the end. Not the clean breath of a lung.
  pull: (D, o, t, p) => {
    D.tone(o, t, 62 * p, 128 * p, 1.4, 0.34, { type: 'sawtooth', low: 420, q: 5, a: 0.25, wob: [0.22, 15, 27, 0.8] });
    D.puff(o, t, 240 * p, 900 * p, 1.4, 0.3, { q: 2.6, a: 0.5 });
    for (let i = 0; i < 7; i++) D.puff(o, t + 0.3 + i * 0.15, 700 + 90 * i, 1300 + 90 * i, 0.06, 0.16, { q: 3 });
    D.tone(o, t + 1.35, 380 * p, 900 * p, 0.13, 0.18);
  },
  gift: (D, o, t) =>
    [
      [0, 62, 69, 74],
      [0.2, 66, 74, 78],
    ].forEach(([u, ...ns]) =>
      ns.forEach((n, i) => {
        D.tone(o, t + u, hz(n), hz(n), 0.55, i ? 0.08 : 0.13, { type: 'triangle', a: 0.02 });
        D.tone(o, t + u, hz(n + 12), hz(n + 12), 0.25, 0.03);
      }),
    ),
  // One tooth of a ratchet, while something carries him.
  tooth: (D, o, t, p) => {
    D.tone(o, t, 523 * p, 494 * p, 0.09, 0.2, { type: 'triangle', a: 0.002 });
    D.tone(o, t, 1568 * p, 1480 * p, 0.03, 0.1, { type: 'square', low: 3000 });
    D.puff(o, t, 2600, 1500, 0.02, 0.12);
  },
  clamp: (D, o, t, p) => {
    D.tone(o, t, 260 * p, 95, 0.14, 0.42, { type: 'triangle' });
    D.puff(o, t, 1100, 380, 0.13, 0.32);
    D.puff(o, t + 0.09, 3600, 1700, 0.5, 0.13, { a: 0.05 });
  },
  burst: (D, o, t, p) => {
    D.tone(o, t, 520 * p, 150, 0.1, 0.4, { type: 'square', low: 1700 });
    D.puff(o, t, 3200, 900, 0.7, 0.32, { q: 0.7 });
    for (let i = 0; i < 4; i++) D.tone(o, t + 0.05 + i * 0.05, 1700 - 200 * i, 1500 - 200 * i, 0.09, 0.07);
  },
  // Air under a dress: a card turns, a door of paper.
  sweep: (D, o, t, p) => D.puff(o, t, 380 * p, 2600 * p, 0.42, 0.26, { q: 0.9, a: 0.16 }),
  pop: (D, o, t, p) => {
    D.tone(o, t, 320 * p, 1300 * p, 0.06, 0.36);
    D.puff(o, t, 2100, 900, 0.05, 0.2);
  },
  chime: (D, o, t, p) => {
    D.tone(o, t, 587 * p, 587 * p, 1.1, 0.16);
    D.tone(o, t, 587 * 2.76 * p, 587 * 2.76 * p, 0.6, 0.06);
    D.tone(o, t, 587 * 5.4 * p, 587 * 5.4 * p, 0.25, 0.03);
  },
  rattle: (D, o, t) => {
    for (let i = 0; i < 8; i++) VOICES.tink(D, o, t + i * 0.035 + random() * 0.02, 0.6 + 0.5 * random());
  },
  whirr: (D, o, t, p) => {
    D.tone(o, t, 170 * p, 90 * p, 0.8, 0.14, { type: 'triangle', wob: [0.4, 26, 8] });
    D.puff(o, t, 900, 380, 0.7, 0.1, { a: 0.05 });
  },
  click: (D, o, t, p) => {
    D.tone(o, t, 900 * p, 500 * p, 0.03, 0.2, { type: 'square', low: 2400 });
    D.puff(o, t, 3000, 1500, 0.02, 0.18);
  },
  whee: (D, o, t, p) => D.tone(o, t, 520 * p, 1180 * p, 0.62, 0.15, { type: 'triangle', a: 0.05, wob: [0.06, 13] }),
  sorry: (D, o, t) =>
    [64, 62, 57].forEach((n, i) =>
      D.tone(o, t + i * 0.2, hz(n) * 1.02, hz(n) * 0.97, 0.26, 0.2, { type: 'triangle', wob: [0.03, 7], a: 0.02 }),
    ),
  secret: (D, o, t) =>
    [81, 86, 85, 90, 93].forEach((n, i) => {
      D.tone(o, t + i * 0.11, hz(n), hz(n), 0.9, 0.1);
      D.tone(o, t + i * 0.11, hz(n + 19), hz(n + 19), 0.3, 0.03);
    }),
  fanfare: (D, o, t) => {
    const b = 0.145;
    for (const [s, l, ...ns] of [
      [0, 1, 62, 66, 69],
      [1.5, 0.5, 62, 66, 69],
      [2, 1, 64, 67, 71],
      [3, 1.5, 66, 69, 74],
      [5, 0.5, 67, 71, 76],
      [5.5, 0.5, 69, 73, 78],
      [6, 5, 69, 74, 78, 81],
    ])
      for (const n of ns) {
        D.tone(o, t + s * b * 2, hz(n), hz(n), l * b * 2 + 0.25, 0.1, {
          type: 'sawtooth',
          low: 2100,
          a: 0.015,
          hold: l * b * 1.6,
        });
        D.tone(o, t + s * b * 2, hz(n - 12), hz(n - 12), l * b * 2 + 0.2, 0.07, { type: 'triangle' });
      }
    for (let i = 0; i < 12; i++)
      D.tone(
        o,
        t + 1.75 + i * 0.06,
        hz(74 + [0, 4, 7, 12][i % 4] + 12 * ((i / 4) | 0)),
        hz(74 + [0, 4, 7, 12][i % 4] + 12 * ((i / 4) | 0)),
        0.35,
        0.06,
      );
  },
};
