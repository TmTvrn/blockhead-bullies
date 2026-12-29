// The band: who plays which layer of the tune, how loud each layer is in which part, and one sixteenth of all of them.
import { hz } from './desk.js';
import { S16, plan } from './tune.js';

export const LAYERS = ['bass', 'mallet', 'drums', 'air', 'pad', 'glass', 'dread', 'rush'];
export const MIX = {
  p1: [0.7, 0.7, 0, 0.6, 0.25, 0.4, 0, 0],
  p2: [0.75, 0.7, 0.25, 0.42, 0.2, 0.15, 0, 0],
  p3: [0.7, 0.55, 0.66, 0.8, 0, 0, 0, 0],
  p4: [0.7, 0.62, 0.6, 0.85, 0.25, 0, 0, 0],
  p5: [0.44, 0.34, 0.38, 0.5, 0.42, 0.32, 0, 0],
  p6: [0.7, 0.6, 0.72, 0.75, 0.4, 0.35, 0, 0.3],
  top: [0.3, 0.3, 0, 0.62, 0.6, 0.5, 0, 0],
  slide: [0.95, 0.9, 1, 1.1, 0.5, 0.75, 0, 1],
  home: [0.55, 0.3, 0.2, 0.8, 0.8, 0.5, 0, 0],
  secret: [0, 0.3, 0, 0, 0.75, 0.9, 0, 0],
  boss: [0.5, 0.3, 0.75, 0, 0.12, 0, 0.72, 0.5],
  quiet: [0, 0.16, 0, 0, 0.5, 0.5, 0, 0],
};
export const OPENS = new Set(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'slide', 'home']); // these are announced by a fill

// Whose voice sings the tune in which part: (desk, where to, time, note, seconds). All about equally loud.
const LEAD = {
  p1: (D, o, t, n, l) => {
    D.tone(o, t, hz(n) * 0.72, hz(n), l + 0.35, 0.17, { bend: 0.06, a: 0.003 });
    D.tone(o, t, hz(n) * 4, hz(n) * 4, 0.14, 0.035, { a: 0.002 });
    D.tone(o, t + 0.02, hz(n + 12), hz(n + 12), 0.22, 0.045);
  }, // drops on glass
  p2: (D, o, t, n, l) => {
    D.tone(o, t, hz(n), hz(n), l + 0.16, 0.17, { a: 0.018, hold: l * 0.8, wob: [0.007, 5.4, 6, 1] });
    D.tone(o, t, hz(n), hz(n), l + 0.1, 0.05, { type: 'triangle', a: 0.02 });
    D.puff(o, t, hz(n), hz(n), l + 0.05, 0.03, { q: 9 });
  }, // a whistle
  p3: (D, o, t, n, l) => {
    D.tone(o, t, hz(n) * 0.97, hz(n), l + 0.06, 0.105, {
      type: 'sawtooth',
      low: 1250,
      q: 3.5,
      a: 0.014,
      bend: 0.15,
      hold: l * 0.75,
    });
    D.tone(o, t, hz(n - 12), hz(n - 12), l + 0.05, 0.07, { type: 'square', low: 900, a: 0.012 });
  }, // a trumpet with a plug
  p4: (D, o, t, n, l) => {
    D.tone(o, t, hz(n), hz(n), l + 0.5, 0.14, { a: 0.002, wob: [0.004, 7, 7, 1] });
    D.tone(o, t, hz(n) * 3.98, hz(n) * 3.98, 0.2, 0.05, { a: 0.001 });
    D.tone(o, t, hz(n) * 9.2, hz(n) * 9.2, 0.04, 0.02, { a: 0.001 });
  }, // steel bars
  p5: (D, o, t, n, l) => {
    D.puff(o, t, hz(n), hz(n), l + 0.2, 0.15, { q: 14, a: 0.05 });
    D.tone(o, t, hz(n) * 0.985, hz(n), l + 0.3, 0.15, { a: 0.055, bend: 0.3, hold: l, wob: [0.01, 4.6, 5, 1] });
    D.tone(o, t + 0.03, hz(n - 12), hz(n - 12), l + 0.2, 0.04, { type: 'triangle', a: 0.08 });
  }, // breath over a bottle
  p6: (D, o, t, n, l) => {
    for (const [k, g, w] of [
      [0, 0.075, 'sawtooth'],
      [-12, 0.08, 'sawtooth'],
      [-5, 0.035, 'triangle'],
    ])
      D.tone(o, t, hz(n + k) * 0.985, hz(n + k), l + 0.12, g, {
        type: w,
        low: 1500,
        q: 1,
        a: 0.022,
        bend: 0.15,
        hold: l * 0.8,
      });
  }, // horns
  top: (D, o, t, n, l) => {
    D.tone(o, t, hz(n) * 0.98, hz(n), l + 0.35, 0.15, { a: 0.05, bend: 0.2, hold: l, wob: [0.011, 5, 5.6, 1] });
    D.tone(o, t, hz(n + 12), hz(n + 12), l + 0.3, 0.035, { a: 0.06 });
  }, // somebody whistles alone on a roof
  slide: (D, o, t, n, l) => {
    LEAD.p6(D, o, t, n, l);
    D.tone(o, t, hz(n + 12), hz(n + 12), 0.4, 0.07, { a: 0.002 });
    D.tone(o, t, hz(n + 24), hz(n + 24), 0.14, 0.03, { a: 0.002 });
  }, // everybody
  home: (D, o, t, n, l) => {
    for (const [k, d, g] of [
      [0, 1.004, 0.05],
      [0, 0.996, 0.05],
      [12, 1, 0.022],
      [-12, 1, 0.05],
    ])
      D.tone(o, t, hz(n + k) * d, hz(n + k) * d, l + 0.12, g, { type: 'square', low: 1900, a: 0.03, hold: l * 0.9 });
  }, // a squeeze box
  boss: (D, o, t, n, l) => {
    D.tone(o, t, hz(n - 24) * 0.94, hz(n - 24), l + 0.05, 0.42, {
      type: 'sawtooth',
      low: 760,
      q: 4,
      a: 0.012,
      bend: 0.2,
      hold: l * 0.7,
    });
    D.tone(o, t, hz(n - 12), hz(n - 12), l, 0.1, { type: 'square', low: 1300, a: 0.01 });
  }, // his tuba
};
LEAD.secret = LEAD.quiet = LEAD.p1;
// What beats time: the sound of 2 and 4, and what runs in between. null = nothing.
const KIT = {
  p3: {
    clap: (D, o, t) => {
      for (const f of [1046, 1660, 2480]) D.tone(o, t, f, f * 0.995, 0.11, 0.075, { a: 0.001 });
      D.puff(o, t, 1700, 900, 0.07, 0.2);
    },
  }, // hammer and anvil
  p4: {
    clap: (D, o, t) => {
      D.puff(o, t, 3400, 2100, 0.05, 0.26);
      D.tone(o, t, 1700, 1500, 0.05, 0.12, { type: 'square', low: 2600 });
    },
    hat: (D, o, t, i) => {
      D.tone(o, t, i % 4 ? 2093 : 1568, i % 4 ? 2093 : 1568, 0.03, 0.09, { type: 'square', low: 4000 });
    },
  }, // relays that click
  p5: { clap: null, kick: [0, 3, 8, 11], hat: null }, // a heart
  slide: {
    clap: (D, o, t) => {
      D.puff(o, t, 1700, 900, 0.1, 0.26, { q: 1 });
      D.puff(o, t + 0.014, 1300, 900, 0.09, 0.22, { q: 0.8 });
      D.tone(o, t, 420, 900, 0.05, 0.13);
    },
  },
};
const KICK = [0, 8];
const ALL = LAYERS.map(() => true);
const WET = new Set(['p1', 'p5', 'secret']); // here the mallet plays drops of water
const HOPS = [
  [0, 3, 4, 7, 10, 11, 14],
  [0, 2, 3, 6, 9, 10, 13],
  [0, 4, 6, 8, 12, 14],
  [0, 3, 6, 7, 10, 12, 14, 15],
];
// The layers. b = one sixteenth: { D, t: when, i: which of the 16, step, bar, round, bass, chord, mood, kit, ... } and `to`: the bus it goes to.
const note = (b, to, n, d, g, o) => b.D.tone(to, b.t, hz(n), hz(n), d, g, o);

function playBass(b, to) {
  const { D, t, i } = b;
  if (![0, 6, 8, 14].includes(i) && !(b.bar % 4 === 3 && i === 11)) return;
  const n = b.bass + (i === 6 ? 12 : i === 14 ? 7 : 0);
  D.tone(to, t, hz(n) * 1.5, hz(n), 0.26, 0.55, { type: 'triangle', bend: 0.12, low: 700 });
  D.tone(to, t, hz(n + 12) * 0.8, hz(n + 12) * 1.7, 0.06, 0.12);
}

function playMallet(b, to) {
  const { i, bar, round } = b;
  if (!HOPS[round].includes(i)) return;
  const n = b.chord[(i * 5 + bar + round) % 3] + ((i * 3 + bar + round) % 4 === 0 ? 12 : 0);
  if (WET.has(b.mood))
    return b.D.tone(to, b.t, hz(n) * 0.62, hz(n), 0.24, i === 0 ? 0.24 : 0.17, { a: 0.004, bend: 0.22 });
  note(b, to, n, 0.3, i === 0 ? 0.2 : 0.13, { a: 0.002 });
  note(b, to, n + 24, 0.05, 0.05, { a: 0.001 });
}

function playDrums(b, to) {
  const { D, t, i, kit } = b;
  if ((kit.kick ?? KICK).includes(i)) D.tone(to, t, 150, 48, 0.16, kit.kick && i % 8 ? 0.4 : 0.6);
  if (i % 8 === 4) {
    if (kit.clap) kit.clap(D, to, t);
    else if (kit.clap !== null) {
      D.puff(to, t, 1700, 900, 0.1, 0.26, { q: 1 });
      D.tone(to, t, 420, 900, 0.05, 0.13);
    }
  }
  if (i % 2 === 0) {
    if (kit.hat) kit.hat(D, to, t, i);
    else if (kit.hat !== null)
      D.puff(to, t, 6200, 5200, i % 4 === 2 ? 0.07 : 0.03, i % 4 === 2 ? 0.1 : 0.05, { type: 'highpass' });
  }
  if (kit.hat !== null && (i === 7 || i === 13)) D.tone(to, t, 780, 640, 0.045, 0.12);
  if (b.bar % 8 === 7 && i > 11) D.tone(to, t, 520 - 60 * (i - 12), 300, 0.09, 0.2);
}

// The highest note of the chord that lies well below the tune.
const below = (chord, n) => chord.reduce((a, c) => (c + 12 < n - 2 && c + 12 > a ? c + 12 : a), chord[0]);

// The second time round only the ends of the lines are sung; a second voice joins in the last time.
// The middle part is always the toy trumpet's, and with a boss the tune is always his.
function playTune(b, to) {
  for (const [s, l, n] of b.air) {
    if (s !== b.i) continue;
    const d = l * S16;
    if (b.mood === 'boss') LEAD.boss(b.D, to, b.t, n, d);
    else if (b.middle) {
      note(b, to, n, d + 0.14, 0.085, {
        type: 'square',
        low: 1700,
        q: 1,
        a: 0.02,
        hold: d * 0.85,
        wob: [0.008, 5.5, 6, 1],
      });
      note(b, to, n - 12, d + 0.1, 0.08, { type: 'triangle', a: 0.02, hold: d * 0.8 });
    } else if (b.round !== 1 || b.bar % 4 > 1) {
      if (b.round === 3) note(b, to, below(b.chord, n), d + 0.1, 0.07, { type: 'triangle', a: 0.02 });
      (LEAD[b.mood] ?? LEAD.p2)(b.D, to, b.t, n, d);
    }
  }
}

function playPad({ D, t, i, chord }, to) {
  if (i !== 0) return;
  const long = 16 * S16 + 0.7,
    hold = 12 * S16;
  for (const n of chord) {
    D.tone(to, t, hz(n) * 0.998, hz(n) * 0.998, long, 0.045, { type: 'sawtooth', low: 640, a: 0.35, hold });
    D.tone(to, t, hz(n) * 1.003, hz(n) * 1.003, long, 0.05, { type: 'triangle', a: 0.45, hold });
  }
}

function playGlass(b, to) {
  if ((b.step * 7) % 16 !== 5 && !(b.bar % 2 && b.i === 12)) return;
  const n = b.chord[(b.step >> 2) % 3] + 24;
  note(b, to, n, 1.3, 0.07);
  note(b, to, n + 19, 0.5, 0.018);
}

function playDread(b, to) {
  const { D, t, i, bar, bass } = b;
  if (!(i % 2)) {
    const n = bass + [0, 0, 12, 0, 1, 0, 12, 10][i >> 1];
    note(b, to, n, 0.13, 0.26, { type: 'sawtooth', low: 620 + 60 * (bar % 8), q: 3 });
    if (i % 4 === 2) note(b, to, n + 24, 0.11, 0.1, { type: 'square', low: 1300 });
  }
  if (i === 0 && bar % 4 === 0) {
    for (const n of [bass + 24, bass + 25, bass + 31])
      D.tone(to, t, hz(n), hz(n) * 0.97, 1.1, 0.08, { type: 'sawtooth', low: 1500, a: 0.05 });
    D.tone(to, t, 70, 36, 0.7, 0.5);
  }
}

function playRush(b, to) {
  const { i } = b;
  b.D.puff(to, b.t, 5200, 4300, 0.035, i % 4 === 0 ? 0.1 : 0.055, { type: 'highpass' });
  if (i % 4 === 2 || i % 8 === 5) note(b, to, b.chord[(i >> 1) % 3] + 12, 0.11, 0.09, { type: 'square', low: 1500 });
}

// One sixteenth of all layers. live[i] false: layer i is silent and is not even made. mood picks voice and kit.
export function playStep(D, bus, step, t, day, mood = 'p2', live = ALL) {
  const i = step % 16,
    p = plan(step, day),
    [bass, ...chord] = p.chord,
    b = { ...p, D, i, step, bass, chord, mood, kit: KIT[mood] ?? {}, t: i % 2 ? t + S16 * 0.17 : t }, // a little swing
    [lBass, lMallet, lDrums, lAir, lPad, lGlass, lDread, lRush] = live;
  if (lBass) playBass(b, bus.bass);
  if (lMallet) playMallet(b, bus.mallet);
  if (lDrums) playDrums(b, bus.drums);
  if (mood === 'boss' ? lDread : lAir) playTune(b, mood === 'boss' ? bus.dread : bus.air);
  if (lPad) playPad(b, bus.pad);
  if (lGlass) playGlass(b, bus.glass);
  if (lDread) playDread(b, bus.dread);
  if (lRush) playRush(b, bus.rush);
}

// The last quarter of a bar before something new: a roll that climbs, and a gulp of air.
export const fill = (D, o, t) => {
  for (let i = 0; i < 6; i++) {
    D.tone(o, t + i * S16 * 0.66, 300 + 70 * i, 170 + 40 * i, 0.09, 0.18 + 0.03 * i, { type: 'triangle' });
    D.puff(o, t + i * S16 * 0.66, 2400, 1500, 0.04, 0.1 + 0.02 * i);
  }
  D.puff(o, t, 700, 5200, S16 * 4, 0.11, { a: S16 * 3 });
};
export const makeBuses = (D, to = D.music) => Object.fromEntries(LAYERS.map((n) => [n, D.gain(0, to)]));
