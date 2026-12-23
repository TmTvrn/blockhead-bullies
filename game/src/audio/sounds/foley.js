// Everything that is struck, stretched, thrown or dropped.
// name: [level, seconds, takes, build(bench, take number), the note it is tuned to]
import { hz, semis } from './synth.js';

const rubber = [1, 0.34, 0.14, 0.05];
const spring = (k, t, from, to, dur, g) => k.tone(t, from, to, dur, g, { partials: [1, 0.3, 0.5, 0.12, 0.2], vib: 0.16, vibRate: 17, decay: 3.2, attack: 0.002, bend: dur * 0.3 });
// Sproi-oi-oing: the wobble quickens as it dies.
const sproing = (k, t, f, dur, g) => {
  let at = t;
  for (let i = 0, gap = 0.07; at < t + dur; i++, at += gap, gap *= 0.86) {
    k.tone(at, f * (i % 2 ? 1.32 : 0.92), f * (i % 2 ? 0.95 : 1.28), gap * 1.7, g * 0.82 ** i, { partials: [1, 0.2, 0.45, 0.1], attack: 0.004, decay: 1.4 });
    if (gap < 0.012) break;
  }
};
const swish = (k, t, dur, g, low, high, back = low * 1.3) => k.air(t, dur, g, [low, high, back], { q: 1.5, attack: dur * 0.45, decay: 1.5 });
const kick = (k, t, g, rate = 1) => k.clip(t, 'bdrum', g, rate, { dur: 0.34, tail: 0.12 });

// What he stands on, as a foot hears it. w is the weight, 0 light to 1 heavy.
const GROUND = {
  land(k, w) { k.thud(0, 92 - 22 * w, 0.5 + 0.4 * w, 0.1 + 0.07 * w); k.air(0, 0.05 + 0.09 * w, 0.5, [1500, 500], { q: 0.6, decay: 4, rough: 0.7 }); k.air(0.012, 0.05 + 0.1 * w, 0.22, [5200, 3800], { q: 0.9, attack: 0.01, decay: 3, rough: 0.9 }); },
  stone(k, w) { k.struck(0, k.near(760 - 220 * w, 0.13), 'stone', 0.7); k.thud(0, 120 - 35 * w, 0.4 + 0.4 * w, 0.09); k.snap(0, 0.35, 3600); if (w > 0.6) k.tumble(0.05, 5, 0.22, 1300, 'stone', 0.25); },
  wood(k, w) { k.struck(0, k.near(300 - 90 * w, 0.13), 'crate', 0.9, { ring: 1.3 }); k.struck(0.004, k.near(180 - 40 * w, 0.13), 'hollow', 0.5); k.thud(0, 105 - 25 * w, 0.35 + 0.4 * w, 0.1); if (w > 0.6) k.creak(0.06, 0.16, 0.1, [90, 40], 620, 'wood'); },
  iron(k, w) { k.struck(0, k.near(410 - 130 * w, 0.13), 'iron', 0.32 + 0.12 * w, { ring: 0.32 + 0.25 * w }); k.struck(0, k.near(190 - 30 * w, 0.13), 'hollow', 0.6); k.thud(0, 100 - 25 * w, 0.4 + 0.4 * w, 0.1); if (w > 0.6) k.clip(0, 'drumB', 0.16, 0.62, { tail: 0.12 }); },
  grate(k, w) { for (let i = 0; i < 3 + 3 * w; i++) k.struck(i * k.rnd(0.007, 0.02), k.near(1050 + 330 * (i % 3), 0.08), 'link', 0.4 - 0.05 * i, { ring: 1.2 }); k.struck(0, k.near(260, 0.13), 'iron', 0.22, { ring: 0.4 }); k.thud(0, k.near(110 - 20 * w, 0.1), 0.3 + 0.35 * w, 0.08); },
  chain(k, w) { k.tumble(0, 5 + 5 * w, 0.14 + 0.16 * w, 1500, 'link', 0.5, { ring: 1.1 }); k.thud(0, 120, 0.2 + 0.3 * w, 0.08); },
};
const grounds = {};
for (const [name, build] of Object.entries(GROUND)) {
  grounds[`step:${name}`] = [0.028, 0.16, 6, (k) => { build(k, 0); k.data.forEach((v, i, d) => { d[i] = v * Math.exp(-i / 1500); }); }];
  grounds[`land:${name}:soft`] = [0.075, 0.4, 4, (k) => build(k, 0.35)];
  grounds[`land:${name}:hard`] = [0.14, 0.7, 3, (k) => { build(k, 1); kick(k, 0, 0.5, 1.1); }];
}

export const FOLEY = {
  ...grounds,

  // --- Pip's hands. A glove the size of a bucket, thrown on a string of yarn.
  whoosh: [0.062, 0.24, 6, (k) => { const f = k.rnd(0.86, 1.16); swish(k, 0, k.rnd(0.12, 0.16), 1, 420 * f, 2300 * f, 700); k.tone(0, 210 * f, 420 * f, 0.09, 0.22, { partials: rubber, decay: 2 }); k.snap(0, 0.12, 2500); }],
  whooshBig: [0.12, 0.5, 3, (k) => { swish(k, 0, 0.34, 1, 180, 1500, 260); swish(k, 0.05, 0.28, 0.35, 900, 4200, 1300); k.tone(0, 95, 210, 0.3, 0.5, { partials: rubber, attack: 0.05, decay: 1 }); }],
  // Leather on a crate: slap, knock, and the crate gives a little.
  connect: [0.17, 0.4, 7, (k, v) => {
    const f = k.rnd(0.9, 1.12);
    k.clip(0, v % 2 ? 'slapA' : 'slapB', 0.42, 0.78 * f, { tail: 0.05 });
    k.snap(0, 0.4, 3000 * f); k.thud(0, 84 * f, 1, 0.15);
    k.struck(0.002, 330 * f, 'crate', 0.6); k.struck(0.004, 165 * f, 'hollow', 0.4);
    k.air(0.006, 0.12, 0.4, [900, 260], { q: 0.6, decay: 3 });
  }],
  heavy: [0.21, 0.75, 4, (k) => {
    const f = k.rnd(0.92, 1.08);
    k.clip(0, 'slapA', 0.55, 0.62 * f); k.snap(0, 0.5, 3400); kick(k, 0, 1, 1.15 * f); k.thud(0, 62 * f, 1, 0.26);
    k.struck(0.003, 236 * f, 'crate', 0.9, { ring: 1.5 }); k.clip(0.004, 'drumB', 0.2, 0.55 * f, { tail: 0.12 });
    k.air(0.01, 0.3, 0.5, [1600, 180], { q: 0.6, decay: 3 }); k.tumble(0.09, 5, 0.3, 520, 'crate', 0.22);
  }],
  // The one they will talk about. Everything in the drawer, then the pieces come down.
  massive: [0.25, 1.7, 2, (k) => {
    k.clip(0, 'slapA', 0.7, 0.5); k.snap(0, 0.6, 3800); kick(k, 0, 1.1, 0.85); k.thud(0, 46, 1.1, 0.5); k.thud(0.045, 60, 0.7, 0.3);
    k.clip(0, 'gong', 0.34, 1.3, { from: 0.25, dur: 1.5, tail: 0.5 }); k.clip(0.002, 'anvil', 0.16, 0.7, { tail: 0.2 });
    k.struck(0.004, 170, 'crate', 1, { ring: 2 }); k.air(0.01, 0.8, 0.7, [2600, 700, 120], { q: 0.6, decay: 3.4 });
    k.tumble(0.18, 11, 0.95, 480, 'crate', 0.34); k.tumble(0.3, 6, 0.9, 900, 'iron', 0.1, { ring: 0.4 });
  }],
  // One coconut note on top. It climbs with the streak and is the reason to swing again.
  pop: [0.085, 0.3, 3, (k) => { const f = hz(72); k.tone(0, f * 0.82, f, 0.18, 0.9, { bend: 0.009, attack: 0.001, decay: 5.5, partials: [1, 0.12, 0.2] }); k.struck(0, f, 'mallet', 0.5, { ring: 0.6 }); k.snap(0, 0.12, 4200); }, 72],
  counter: [0.16, 0.6, 2, (k) => { k.clip(0, 'clapB', 0.5, 0.8); k.struck(0, hz(79), 'bell', 0.5); k.struck(0.03, hz(86), 'bell', 0.35); k.thud(0, 90, 0.7, 0.14); }, 79],
  double: [0.13, 0.5, 3, (k) => { swish(k, 0, 0.2, 0.8, 380, 2600); for (let i = 0; i < 3; i++) k.struck(i * 0.038, 250 * semis(i * 4), 'hollow', 0.5 + i * 0.15); k.thud(0.076, 90, 0.7, 0.14); }],
  // Fist on wall: ting, and then the glove shakes the sting out.
  clink: [0.1, 0.62, 4, (k) => { const f = k.rnd(0.9, 1.15); k.clip(0, 'tink', 0.35, 0.8 * f); k.struck(0, 700 * f, 'iron', 0.2, { ring: 0.6 }); k.thud(0, 140, 0.3, 0.06); sproing(k, 0.05, 300 * f, 0.4, 0.16); }],
  clank: [0.11, 0.5, 4, (k) => { const f = k.rnd(0.85, 1.15); k.struck(0, 420 * f, 'stone', 0.9); k.thud(0, 130, 0.4, 0.08); k.tumble(0.04, 4, 0.18, 1500, 'stone', 0.25); }],
  dock: [0.035, 0.12, 5, (k) => { k.air(0, 0.05, 0.8, [1400, 700], { q: 0.7, attack: 0.001, decay: 5 }); k.struck(0.002, k.near(270, 0.1), 'hollow', 0.4); }],
  grab: [0.09, 0.3, 4, (k) => { k.clip(0, 'slapB', 0.35, 1.2); k.air(0, 0.07, 0.6, [1000, 420], { q: 0.7, decay: 4 }); k.tone(0.01, 240, 330, 0.16, 0.35, { partials: rubber, vib: 0.05, vibRate: 24 }); k.thud(0, 150, 0.35, 0.07); }],
  zip: [0.09, 0.42, 4, (k) => { const f = k.rnd(0.94, 1.08); k.tone(0, 190 * f, 980 * f, 0.3, 0.5, { partials: rubber, decay: 1.6, vib: 0.02, vibRate: 30 }); for (let i = 0; i < 16; i++) k.struck(0.27 * (i / 16) ** 0.75, 1100 * semis(i * 0.9), 'link', 0.09, { ring: 0.4 }); swish(k, 0, 0.32, 0.45, 600, 3800, 1800); }],
  cable: [0.1, 0.9, 3, (k) => { for (let i = 0; i < 30; i++) k.struck(0.8 * (i / 30) ** 0.8, k.near(1250, 0.08), 'link', 0.3 * (1 - i / 40), { ring: 0.8 }); k.air(0, 0.8, 0.8, [900, 2800, 2200], { q: 2, attack: 0.06, decay: 1 }); k.tone(0, 300, 640, 0.75, 0.16, { partials: rubber, attack: 0.08, decay: 1 }); }],
  fling: [0.095, 0.45, 3, (k) => { k.tone(0, 820, 230, 0.2, 0.4, { partials: rubber, decay: 2 }); swish(k, 0, 0.34, 1, 700, 3000, 420); k.struck(0, 340, 'hollow', 0.4); }],
  throw: [0.1, 0.45, 3, (k) => { swish(k, 0, 0.3, 1, 300, 1900, 420); k.thud(0, 130, 0.35, 0.1); k.tone(0, 160, 330, 0.18, 0.35, { partials: rubber }); }],
  // Four stages of a rope that is not sure about this.
  slingPull: [0.075, 0.34, 4, (k, v) => { k.creak(0, 0.24, 0.8, [34 + v * 12, 70 + v * 26], 300 * semis(v * 3.5), 'wood', { ring: 1.4 }); k.tone(0, 130 * semis(v * 3.5), 150 * semis(v * 3.5 + 2), 0.28, 0.35, { partials: rubber, attack: 0.05, vib: 0.03 + v * 0.012, vibRate: 16 + v * 4, decay: 1 }); }],
  slingGo: [0.2, 1.1, 2, (k) => { k.clip(0, 'slapA', 0.45, 0.7); kick(k, 0, 0.8, 1.2); k.thud(0, 70, 0.8, 0.2); sproing(k, 0, 175, 0.6, 0.62); swish(k, 0, 0.8, 0.9, 260, 3600, 500); k.tone(0.02, 260, 1250, 0.5, 0.2, { decay: 2 }); }],
  tug: [0.06, 0.3, 4, (k) => { k.creak(0, 0.2, 0.7, [40, 75], k.rnd(320, 420), 'wood'); k.tone(0, 150, 190, 0.22, 0.4, { partials: rubber, attack: 0.03, vib: 0.05, vibRate: 22 }); }],
  yank: [0.13, 0.45, 3, (k) => { k.tone(0, 200, 760, 0.16, 0.6, { partials: rubber, decay: 1.5 }); k.struck(0.1, 280, 'crate', 0.8); k.thud(0.1, 88, 0.8, 0.16); k.clip(0.1, 'slapB', 0.3, 0.8); }],
  // Real hands, made bigger.
  clap: [0.17, 0.4, 5, (k, v) => { k.clip(0, v % 2 ? 'clapA' : 'clapB', 0.9, k.rnd(0.72, 0.84)); k.struck(0.002, k.near(520), 'hollow', 0.35); k.air(0, 0.09, 0.4, [1500, 700], { q: 0.8, decay: 4 }); k.thud(0, 150, 0.35, 0.07); }],
  // Caught. The blow goes in, nothing comes out, and then it rings.
  caught: [0.21, 1, 2, (k) => { k.clip(0, 'clapB', 1, 0.62); kick(k, 0, 0.8, 1); k.thud(0, 74, 0.9, 0.2); k.air(0, 0.16, 0.5, [2400, 300], { q: 0.6, decay: 3 }); k.clip(0.05, 'cowbell', 0.08, 1.7); }],
  shine: [0.09, 1, 2, (k) => { k.struck(0, hz(84), 'bell', 0.5, { ring: 1.3 }); k.struck(0.03, hz(91), 'bell', 0.32); k.struck(0.055, hz(96), 'bell', 0.2); }, 84],
  power: [0.13, 0.9, 1, (k) => { k.tone(0, 110, 440, 0.5, 0.6, { partials: [1, 0.5, 0.35, 0.2, 0.1], attack: 0.08, decay: 0.6, vib: 0.05, vibRate: 14 }); swish(k, 0, 0.5, 0.5, 300, 3000, 2600); k.thud(0.46, 70, 1, 0.22); k.struck(0.46, 220, 'crate', 0.6); sproing(k, 0.48, 240, 0.35, 0.3); }],

  // --- His feet and body.
  jump: [0.065, 0.3, 5, (k) => { const f = hz(64); k.tone(0, f, f * 2, 0.17, 0.6, { bend: 0.06, partials: [1, 0.15, 0.08], decay: 3.4, attack: 0.004 }); k.air(0, 0.1, 0.4, [700, 2400], { q: 0.9, decay: 3 }); k.thud(0, 160, 0.25, 0.05); }, 64],
  handup: [0.09, 0.4, 4, (k) => { const f = hz(71); k.clip(0, 'slapB', 0.35, 1.05); k.thud(0, 150, 0.4, 0.07); k.tone(0.008, f, f * 2, 0.2, 0.55, { bend: 0.05, partials: [1, 0.2, 0.1], decay: 3 }); swish(k, 0, 0.18, 0.4, 600, 3000); }, 71],
  ledge: [0.075, 0.3, 4, (k) => { k.clip(0, 'slapB', 0.3, 0.95); k.clip(0.05, 'slapB', 0.24, 1.15); k.struck(0, k.near(300), 'hollow', 0.4); k.air(0, 0.08, 0.3, [2600, 1200], { rough: 0.8 }); }],
  hoist: [0.065, 0.35, 3, (k) => { k.air(0, 0.18, 0.7, [500, 1600, 800], { q: 0.8, attack: 0.04, rough: 0.5 }); k.tone(0, 170, 300, 0.18, 0.3, { partials: rubber, attack: 0.02 }); k.thud(0.17, 130, 0.5, 0.08); }],
  skid: [0.06, 0.34, 4, (k) => { k.air(0, 0.24, 1, [2800, 1300], { q: 0.9, rough: 0.8, decay: 2.5, attack: 0.008 }); k.tone(0, k.near(920), 640, 0.12, 0.13, { partials: [1, 0.4, 0.3], vib: 0.02, vibRate: 40 }); }],
  bounce: [0.12, 0.6, 4, (k) => { k.thud(0, 110, 0.7, 0.1); k.struck(0, 260, 'hollow', 0.4); const f = hz(60); k.tone(0.01, f * 0.7, f * 2, 0.36, 0.7, { bend: 0.13, vib: 0.07, vibRate: 14, partials: [1, 0.25, 0.35, 0.08], decay: 2.6 }); }, 60],
  launch: [0.18, 0.9, 2, (k) => { k.thud(0, 80, 0.9, 0.18); kick(k, 0, 0.6, 1.3); sproing(k, 0, 230, 0.6, 0.6); swish(k, 0.02, 0.6, 0.6, 300, 3400, 700); }],
  roll: [0.05, 0.35, 3, (k) => { swish(k, 0, 0.26, 1, 350, 1600); k.thud(0.05, 150, 0.4, 0.08); }],
  hurt: [0.17, 0.5, 4, (k) => { const f = k.rnd(0.92, 1.1); k.clip(0, 'slapA', 0.5, 0.85 * f); k.thud(0, 88 * f, 1, 0.16); k.struck(0, 210 * f, 'hollow', 0.6); k.tone(0.02, 480 * f, 190 * f, 0.22, 0.3, { partials: rubber, vib: 0.09, vibRate: 19 }); }],
  fallAir: [0.075, 1.3, 2, (k) => { k.clip(0, 'siren', 0.3, 0.8, { from: 0.28, dur: 1.2 }); k.tone(0, 880, 210, 1.1, 0.5, { decay: 1.4, attack: 0.03, vib: 0.02 }); swish(k, 0, 1.1, 0.35, 500, 1300, 260); }],
  flop: [0.12, 0.7, 2, (k) => { k.thud(0, 78, 0.9, 0.2); k.air(0, 0.3, 0.5, [900, 220], { q: 0.6, rough: 0.6 }); k.clip(0.16, 'blatLow', 0.16, 1.1); }],
  pop2: [0.09, 0.4, 3, (k) => { k.tone(0, 260, 1100, 0.07, 0.8, { attack: 0.002, decay: 1 }); k.struck(0.055, 900, 'hollow', 0.5); swish(k, 0.02, 0.25, 0.4, 900, 4000, 2000); }],

  // --- Things you collect, crack open or stamp on.
  note: [0.06, 0.7, 2, (k) => { k.struck(0, hz(72), 'mallet', 0.9); k.struck(0, hz(84), 'bell', 0.16); k.snap(0, 0.06, 5000); }, 72],
  gem: [0.11, 1.4, 1, (k) => { for (const [i, m] of [72, 79, 84, 91].entries()) k.struck(i * 0.05, hz(m), 'bell', 0.5 - i * 0.07, { ring: 1.6 }); k.clip(0.12, 'twinkle', 0.1, 0.8); }, 72],
  yarn: [0.07, 0.45, 3, (k) => { const f = hz(76); k.tone(0, f / 2, f, 0.3, 0.6, { partials: rubber, bend: 0.05, vib: 0.03, vibRate: 12 }); k.air(0, 0.14, 0.3, [2200, 4200], { q: 0.8, attack: 0.03 }); }, 76],
  crate: [0.17, 0.9, 4, (k) => { const f = k.rnd(0.88, 1.12); k.snap(0, 0.5, 2600); k.struck(0, 300 * f, 'crate', 1, { ring: 1.4 }); k.thud(0, 96 * f, 0.7, 0.13); k.air(0.004, 0.16, 0.4, [2600, 800], { q: 0.7, rough: 0.8 }); k.tumble(0.05, 9, 0.5, 640 * f, 'crate', 0.4); }],
  wall: [0.21, 1.3, 1, (k) => { k.clip(0, 'slapA', 0.5, 0.55); kick(k, 0, 0.9, 0.95); k.struck(0, 190, 'crate', 1, { ring: 2 }); k.tumble(0.04, 14, 0.85, 460, 'crate', 0.5); k.tumble(0.1, 8, 0.8, 900, 'stone', 0.3); k.air(0.02, 0.7, 0.4, [1800, 250], { q: 0.6, rough: 0.6 }); }],
  drawer: [0.13, 0.55, 3, (k) => { k.creak(0, 0.13, 0.35, [120, 60], 420, 'wood'); k.struck(0.13, 240, 'crate', 0.9, { ring: 1.3 }); k.thud(0.13, 100, 0.7, 0.12); }],
  swap: [0.12, 0.4, 3, (k) => { k.struck(0, 380, 'crate', 0.7); k.struck(0.075, 520, 'crate', 0.9); k.clip(0.075, 'cowbell', 0.12, 0.7); k.thud(0.075, 110, 0.5, 0.1); }],
  // Locks and jars. Ends in a little ring, because somebody is free.
  cage: [0.19, 1.1, 3, (k) => { k.clip(0, 'drumA', 0.3, 0.9); k.snap(0, 0.4); k.struck(0, 300, 'crate', 0.8); k.thud(0, 90, 0.8, 0.14); k.tumble(0.03, 10, 0.55, 1400, 'link', 0.4); k.tumble(0.06, 5, 0.6, 520, 'crate', 0.3); }],
  jar: [0.15, 1, 3, (k) => { k.snap(0, 0.5, 6000); k.struck(0, 1300, 'hollow', 0.5); k.tumble(0.004, 14, 0.5, 2700, 'bell', 0.2, { ring: 0.14 }); k.air(0, 0.1, 0.4, [7000, 4000], { q: 0.8 }); k.tone(0, 260, 620, 0.09, 0.5); }],
  gate: [0.17, 1.6, 1, (k) => { k.clip(0, 'ratchet', 0.4, 0.75); k.creak(0.05, 0.7, 0.3, [28, 60], 210, 'girder', { ring: 0.2 }); k.struck(1, 130, 'girder', 0.7, { ring: 0.6 }); kick(k, 1, 0.9, 1); k.clip(1, 'drumA', 0.25, 0.5); }],

  // --- The crew at work. Square, heavy, proud of it.
  slam: [0.21, 0.9, 4, (k) => { const f = k.rnd(0.9, 1.08); k.snap(0, 0.4, 2400); kick(k, 0, 1, f); k.thud(0, 58 * f, 1, 0.24); k.struck(0, 210 * f, 'stone', 0.8, { ring: 1.8 }); k.air(0.005, 0.4, 0.6, [1300, 190], { q: 0.6, decay: 3, rough: 0.4 }); k.tumble(0.07, 7, 0.4, 900, 'stone', 0.28); }],
  slamHuge: [0.24, 1.6, 2, (k) => { k.snap(0, 0.5, 2200); kick(k, 0, 1.2, 0.72); k.thud(0, 40, 1.2, 0.55); k.thud(0.03, 72, 0.6, 0.25); k.struck(0, 130, 'girder', 0.4, { ring: 0.5 }); k.clip(0, 'drumA', 0.2, 0.42, { tail: 0.25 }); k.air(0.005, 0.9, 0.8, [1500, 130], { q: 0.6, decay: 3.4, rough: 0.4 }); k.tumble(0.12, 12, 0.85, 780, 'stone', 0.3); }],
  hammer: [0.18, 0.75, 4, (k) => { const f = k.rnd(0.9, 1.1); k.clip(0, 'drumA', 0.4, 0.62 * f); k.clip(0, 'anvil', 0.12, 0.6 * f, { tail: 0.15 }); k.thud(0, 74, 1, 0.2); k.struck(0, 230 * f, 'crate', 0.6); }],
  windup: [0.07, 0.6, 4, (k) => { k.creak(0, 0.4, 0.5, [26, 80], k.near(280, 0.1), 'wood'); swish(k, 0.05, 0.45, 0.5, 220, 900, 1100); }],
  lash: [0.12, 0.45, 4, (k) => { swish(k, 0, 0.3, 1, 240 * k.rnd(0.9, 1.1), 1700, 380); k.thud(0, 120, 0.3, 0.08); }],
  coil: [0.085, 0.6, 3, (k) => { for (let i = 0; i < 9; i++) k.struck(0.36 * (i / 9) ** 0.8, 560 * semis(-i * 1.1), 'iron', 0.13, { ring: 0.2 }); k.tone(0, 340, 150, 0.4, 0.4, { partials: [1, 0.3, 0.4], vib: 0.05, vibRate: 26, attack: 0.04, decay: 0.8 }); }],
  boing: [0.12, 0.7, 4, (k) => { spring(k, 0, 150 * k.rnd(0.92, 1.1), 430, 0.5, 0.7); k.thud(0, 110, 0.5, 0.08); k.clip(0, 'flexa', 0.12, 0.8, { from: 0.5, dur: 0.4 }); }],
  timber: [0.12, 0.8, 3, (k) => { k.creak(0, 0.6, 0.9, [12, 46], 210, 'crate', { ring: 1.8 }); k.creak(0.1, 0.5, 0.3, [20, 60], 520, 'wood'); }],
  timberFall: [0.235, 1.5, 2, (k) => { for (let i = 0; i < 4; i++) { const t = i * 0.052; k.struck(t, 210 - i * 22, 'crate', 0.8, { ring: 1.8 }); k.thud(t, 82 - i * 9, 0.8, 0.22); } kick(k, 0.15, 1.1, 0.85); k.air(0.15, 0.7, 0.6, [1200, 160], { q: 0.6, rough: 0.5 }); k.tumble(0.25, 8, 0.7, 420, 'crate', 0.3); }],
  sawRev: [0.1, 0.9, 2, (k) => { for (const r of [1, 1.013]) k.tone(0, 62 * r, 212 * r, 0.8, 0.4, { partials: [1, 0.7, 0.55, 0.42, 0.33, 0.25, 0.2, 0.14], attack: 0.05, decay: 0.3, vib: 0.05, vibRate: 13 }); k.air(0, 0.8, 0.35, [900, 3600], { q: 1.6, attack: 0.2, decay: 0.4, flutter: 0.6, rate: 31 }); }],
  sawGo: [0.14, 0.9, 2, (k) => { for (const r of [1, 1.017]) k.tone(0, 224 * r, 150 * r, 0.8, 0.4, { partials: [1, 0.6, 0.55, 0.4, 0.33, 0.25, 0.2], attack: 0.01, decay: 1.6 }); k.struck(0, 1100, 'iron', 0.2, { ring: 0.7 }); k.air(0, 0.8, 0.5, [3400, 1500], { q: 1.4, flutter: 0.6, rate: 36, decay: 1.8 }); }],
  sawStop: [0.12, 1, 2, (k) => { k.tone(0, 180, 40, 0.7, 0.5, { partials: [1, 0.6, 0.5, 0.35, 0.25], decay: 1.4 }); for (let i = 0; i < 9; i++) k.struck(0.08 * i * (1 + i * 0.06), 900, 'link', 0.3 - i * 0.025); k.clip(0.62, 'drumB', 0.2, 0.7); }],
  scrabble: [0.09, 0.8, 2, (k) => { for (let i = 0; i < 12; i++) k.struck(i * 0.055, k.near(480 + 160 * (i % 2), 0.05), 'wood', 0.6); k.tone(0.55, 700, 520, 0.12, 0.2); }],
  flap: [0.06, 0.2, 5, (k) => { k.air(0, 0.11, 1, [320, 780, 260], { q: 0.9, attack: 0.03, decay: 2 }); k.thud(0.02, 90, 0.4, 0.07); k.struck(0, 520, 'link', 0.1); }],
  fuse: [0.075, 0.8, 3, (k, v) => { k.air(0, 0.7, 1, [4600, 6000], { q: 0.9, rough: 0.9, decay: 0.7 }); for (let i = 0; i < 14; i++) k.snap(k.rnd(0, 0.6), 0.5, 5000); k.struck(0, 620 * semis(v * 5), 'hollow', 0.8); }],
  boom: [0.24, 1.7, 3, (k) => { const f = k.rnd(0.9, 1.1); k.snap(0, 0.6, 2800); kick(k, 0, 1.2, 0.8 * f); k.thud(0, 44 * f, 1.2, 0.5); k.air(0, 1.2, 1, [2400, 420, 110], { q: 0.55, type: 'low', decay: 4, rough: 0.5 }); k.tumble(0.2, 9, 0.9, 700, 'crate', 0.25); k.clip(0.02, 'blatLow', 0.12, 0.8); }],
  achoo: [0.22, 0.9, 2, (k) => { k.air(0, 0.32, 0.9, [5000, 1400], { q: 0.7, decay: 3 }); k.clip(0, 'bark', 0.5, 1.1); kick(k, 0.01, 0.9, 1.2); k.thud(0.01, 70, 0.9, 0.22); k.clip(0.03, 'blat', 0.22, 0.75); }],
  sniff: [0.05, 0.5, 2, (k) => { k.air(0, 0.18, 1, [1200, 2600], { q: 2.4, attack: 0.08, decay: 0.5, flutter: 0.4, rate: 28 }); k.air(0.24, 0.14, 0.7, [1500, 2900], { q: 2.4, attack: 0.05, decay: 0.5 }); }],
  door: [0.2, 0.8, 3, (k) => { k.clip(0, 'drumA', 0.35, 0.48); k.struck(0, 150, 'crate', 1, { ring: 2 }); kick(k, 0, 0.8, 1); k.thud(0, 74, 0.8, 0.2); }],
  doorOff: [0.15, 1, 2, (k) => { k.tone(0, 160, 700, 0.12, 0.5, { partials: rubber }); k.struck(0.1, 180, 'crate', 1, { ring: 1.8 }); swish(k, 0.1, 0.6, 0.8, 300, 1700, 500); for (let i = 0; i < 5; i++) k.struck(0.16 + i * 0.09, 900 + 90 * (i % 2), 'link', 0.22); }],
  coilDrop: [0.12, 0.6, 2, (k) => { swish(k, 0, 0.4, 0.9, 1800, 700, 260); k.tone(0, 520, 130, 0.4, 0.5, { partials: [1, 0.3, 0.4], vib: 0.08, vibRate: 24 }); }],
  sweep: [0.13, 0.6, 3, (k) => { swish(k, 0, 0.42, 1, 180, 1300, 260); swish(k, 0.03, 0.34, 0.3, 1200, 4600, 1500); k.tone(0, 85, 150, 0.36, 0.4, { partials: rubber, attack: 0.08 }); }],
  hop: [0.06, 0.3, 4, (k) => { spring(k, 0, 200 * k.rnd(0.9, 1.15), 420, 0.22, 0.6); k.thud(0, 130, 0.4, 0.06); }],
  kick: [0.15, 0.5, 3, (k) => { k.struck(0, 250, 'crate', 1, { ring: 1.3 }); k.thud(0, 96, 0.8, 0.13); k.clip(0, 'slapB', 0.4, 0.8); swish(k, 0.02, 0.3, 0.4, 400, 2000); }],
  // Sent flying. A cartoon owes you the whistle.
  fly: [0.085, 0.9, 4, (k) => { const f = k.rnd(0.85, 1.2); swish(k, 0, 0.6, 0.8, 500 * f, 2400, 700); k.tone(0.02, 420 * f, 1350 * f, 0.6, 0.35, { decay: 2.2, bend: 0.25, vib: 0.05, vibRate: 11 }); }],
  // Bullies make fine skittles.
  bowl: [0.2, 1.1, 3, (k) => { k.thud(0, 88, 0.9, 0.16); k.clip(0, 'slapA', 0.35, 0.8); for (const [i, f] of [820, 1010, 700, 930, 1180, 760, 880].entries()) k.struck(i * 0.022 + k.rnd(0, 0.015), f, 'wood', 0.75 - i * 0.05, { ring: 1.7 }); k.tumble(0.17, 8, 0.6, 850, 'wood', 0.5, { ring: 1.6 }); }],
  // Blocks again: he was only ever blocks.
  bits: [0.17, 1, 5, (k) => { const f = k.rnd(0.85, 1.2); k.tone(0, 190 * f, 60, 0.12, 0.5, { decay: 2 }); k.struck(0, 260 * f, 'crate', 0.9, { ring: 1.3 }); k.air(0, 0.12, 0.4, [2000, 600], { q: 0.7 }); k.tumble(0.03, 10, 0.62, 560 * f, 'crate', 0.55); k.tumble(0.1, 4, 0.5, 950, 'hollow', 0.25); }],
  dizzy: [0.055, 1.1, 2, (k) => { const f = k.rnd(1100, 1400), hop = k.rnd(0.14, 0.18); for (let i = 0; i < 6; i++) k.tone(i * hop, f + 260 * ((i * (f > 1250 ? 2 : 1)) % 3), f * 1.2 + 260 * (i % 3), 0.13, 0.5, { partials: [1, 0.1], attack: 0.01 }); k.clip(0, 'flexa', 0.12, 0.6, { from: 0.4, dur: 0.9 }); }],
  rattle: [0.1, 1.3, 2, (k) => { k.clip(0, 'vibra', 0.7, 0.8, { tail: 0.4 }); k.struck(0, 300, 'crate', 0.4); }],
  steam: [0.08, 0.9, 2, (k) => { k.air(0, 0.7, 1, [3800, 2600], { q: 0.7, attack: 0.03, decay: 2.5 }); k.tone(0, 1150, 1500, 0.3, 0.2, { attack: 0.05 }); }],
  fan: [0.1, 0.4, 3, (k) => { for (let i = 0; i < 7; i++) k.struck(i * 0.009, 1150 * semis(i * 0.8), 'wood', 0.45, { ring: 0.6 }); k.clip(0.064, 'slapB', 0.5, 1.45); k.air(0.05, 0.1, 0.4, [3600, 1500], { q: 0.8 }); }],
  // Up, up, and that is them gone for today.
  star: [0.1, 1.9, 1, (k) => { k.struck(0, hz(96), 'bell', 0.6, { ring: 1.4 }); k.clip(0.02, 'twinkle', 0.5, 1); }, 96],
  blast: [0.15, 1.8, 2, (k) => { swish(k, 0, 1.4, 0.8, 300, 3200, 1400); k.clip(0, 'siren', 0.5, 0.9, { from: 0.1, dur: 1.6 }); }],

  // --- The reward. A bud, a pop too soft to be one, and a note that opens.
  petal: [0.07, 1.5, 3, (k) => { const f = hz(72); k.tone(0, f * 0.94, f, 1.3, 0.8, { bend: 0.02, attack: 0.006, decay: 5.5, partials: [1, 0.2, 0.06] }); k.struck(0.004, f, 'mallet', 0.5, { ring: 1.2 }); k.struck(0.012, f * 2, 'bell', 0.13, { ring: 1.3, spread: 0.002 }); k.air(0, 0.16, 0.12, [1400, 4200], { q: 0.8, attack: 0.03 }); }, 72],
  blossom: [0.06, 2.4, 1, (k) => { const f = hz(53); for (const [d, g] of [[1, 1], [1.004, 0.8], [2.003, 0.4], [0.5, 0.5]]) k.tone(0, f * d, f * d, 2.3, g * 0.4, { attack: 0.45, decay: 2.4, partials: [1, 0.3, 0.1] }); k.air(0.05, 1.6, 0.12, [500, 2600, 5200], { q: 0.7, attack: 0.5, decay: 2 }); }, 53],

  // --- Going faster: the scarf cracks, then the air catches.
  crack: [0.09, 0.35, 4, (k) => { k.clip(0.05, 'slapB', 0.35, 1.5); swish(k, 0, 0.24, 0.7, 500, 3600, 1500); k.snap(0.05, 0.25, 5000); }],
  ignite: [0.16, 1.2, 1, (k) => { k.thud(0, 66, 0.9, 0.24); k.air(0, 1, 0.9, [280, 2400, 900], { q: 0.7, attack: 0.03, decay: 2.4 }); k.tone(0, 98, 392, 0.4, 0.4, { partials: [1, 0.6, 0.4, 0.25, 0.15], decay: 1.2, attack: 0.02 }); k.clip(0.02, 'slapA', 0.3, 0.9); }],
  fizzle: [0.045, 0.6, 2, (k) => { k.tone(0, 420, 150, 0.35, 0.6, { partials: rubber, vib: 0.05, vibRate: 15, decay: 1.4 }); k.air(0, 0.3, 0.4, [1800, 500], { q: 0.8 }); }],

  // --- Nut and Bolt build machines. They run on noise.
  cough: [0.14, 1.5, 3, (k) => { let t = 0; for (let i = 0; i < 9; i++) { k.thud(t, 78 + i * 3, 0.8, 0.09); k.air(t, 0.07, 0.6, [900, 300], { q: 0.7 }); k.struck(t, k.near(310, 0.1), 'iron', 0.12, { ring: 0.2 }); t += i < 3 ? k.rnd(0.18, 0.3) : 0.2 - i * 0.012; } k.clip(0.5, 'blatLow', 0.12, 1.3); }],
  dying: [0.14, 1.9, 1, (k) => { let t = 0; for (let i = 0; i < 9; i++) { k.thud(t, 86 - i * 5, 0.8 - i * 0.05, 0.1); k.air(t, 0.08, 0.5, [800 - i * 50, 260], { q: 0.7 }); t += 0.07 + i * 0.026; } k.struck(1.5, 260, 'iron', 0.4); k.clip(1.52, 'cowbell', 0.12, 0.6); }],
  honk: [0.13, 0.7, 3, (k) => { const f = k.rnd(0.9, 1.1); for (const [t, m, d] of [[0, 330, 0.13], [0.17, 262, 0.36]]) k.tone(t, m * f, m * f * 0.97, d, 0.35, { partials: [0.6, 1, 0.9, 0.7, 0.5, 0.3], attack: 0.012, decay: 0.8 }); k.clip(0, 'blat', 0.5, 1.5 * f, { dur: 0.2 }); k.clip(0.17, 'blat', 0.6, 1.2 * f, { dur: 0.4 }); }],
  claw: [0.22, 1.2, 2, (k) => { k.clip(0, 'drumA', 0.45, 0.42); k.clip(0, 'anvil', 0.12, 0.5, { tail: 0.2 }); kick(k, 0, 1, 0.9); k.thud(0, 56, 1, 0.3); k.struck(0.004, 150, 'girder', 0.45, { ring: 0.5 }); k.tumble(0.05, 8, 0.45, 1150, 'link', 0.3); k.creak(0.25, 0.6, 0.35, [44, 22], 230, 'girder', { ring: 0.12 }); }],
  loom: [0.07, 2.4, 1, (k) => { k.creak(0, 2, 0.6, [10, 17], 520, 'link', { ring: 1.6 }); k.tone(0, 62, 88, 2.1, 0.7, { partials: [1, 0.6, 0.7, 0.35, 0.3, 0.1], attack: 0.7, decay: 0.3, vib: 0.02, vibRate: 5 }); }],
  // Roots go first, one by one, and then the whole hill lets go.
  uproot: [0.23, 3.6, 1, (k) => { k.air(0, 3.3, 0.9, [120, 260, 150], { q: 0.7, attack: 0.5, decay: 1, rough: 0.7 }); k.creak(0, 1.5, 0.8, [7, 30], 230, 'crate', { ring: 2 }); for (let i = 0; i < 9; i++) { const t = 0.3 + 1.25 * (i / 9) ** 0.7; k.snap(t, 0.7, 2200); k.struck(t, k.near(240 + i * 20, 0.2), 'wood', 0.8, { ring: 1.4 }); k.tone(t, 260, 520, 0.09, 0.3, { partials: rubber }); } kick(k, 1.62, 1.2, 0.7); k.thud(1.62, 42, 1.2, 0.6); k.air(1.62, 1.6, 0.9, [1500, 200], { q: 0.6, rough: 0.8, decay: 3 }); k.tumble(1.75, 14, 1.4, 640, 'stone', 0.4); }],
  liftGo: [0.17, 1.5, 2, (k) => { k.struck(0, 200, 'crate', 0.8); k.clip(0, 'drumB', 0.3, 0.6); k.thud(0, 74, 0.8, 0.18); k.clip(0.15, 'ratchet', 0.35, 0.8); k.tone(0.1, 54, 108, 1.2, 0.5, { partials: [1, 0.7, 0.6, 0.35, 0.25], attack: 0.2, decay: 0.8 }); }],
  liftStop: [0.18, 0.9, 2, (k) => { k.tone(0, 104, 52, 0.4, 0.5, { partials: [1, 0.7, 0.5, 0.3], decay: 0.8 }); kick(k, 0.36, 0.9, 1); k.clip(0.36, 'drumA', 0.3, 0.5); k.struck(0.36, 170, 'girder', 0.4, { ring: 0.3 }); k.tumble(0.4, 5, 0.3, 1200, 'link', 0.2); }],
  rumble: [0.16, 4, 1, (k) => { k.air(0, 3.8, 1, [90, 190, 110], { q: 0.8, attack: 1, decay: 0.8, rough: 0.6 }); k.air(0, 3.8, 0.4, [380, 520, 300], { q: 0.8, attack: 1.2, decay: 1, rough: 0.9 }); k.tumble(0.8, 16, 2.6, 560, 'stone', 0.25); }],

  // --- A megaphone, a net and a ball on a chain.
  megaphone: [0.14, 0.75, 2, (k) => { k.thud(0, 120, 0.7, 0.1); k.clip(0, 'blat', 0.35, 1.05, { dur: 0.5 }); k.struck(0, 540, 'hollow', 0.5, { ring: 1.2 }); k.air(0, 0.6, 0.5, [900, 1700, 700], { q: 1, attack: 0.005, rough: 0.6, decay: 2 }); }],
  // His own voice comes home. Low enough to be funny and not a dentist's drill.
  feedback: [0.1, 1.15, 2, (k) => { k.tone(0, 420, 1180, 1, 0.8, { bend: 0.16, attack: 0.03, decay: 0.7, partials: [1, 0.25, 0.1], vib: 0.02, vibRate: 13 }); k.tone(0.04, 432, 1205, 0.96, 0.6, { bend: 0.16, attack: 0.05, decay: 0.7, partials: [1, 0.2] }); k.tone(0.95, 900, 180, 0.17, 0.5, { partials: rubber }); k.struck(0, 540, 'hollow', 0.3); }],
  ladder: [0.13, 1, 2, (k) => { k.creak(0, 0.24, 0.6, [40, 90], 520, 'link', { ring: 0.4 }); for (const t of [0.26, 0.31]) { k.struck(t, k.near(410, 0.1), 'iron', 0.7, { ring: 0.6 }); k.clip(t, 'anvil', 0.1, 0.8, { tail: 0.15 }); } k.thud(0.27, 95, 0.8, 0.14); k.tumble(0.36, 6, 0.4, 900, 'link', 0.3); }],
  net: [0.13, 0.55, 3, (k) => { k.clip(0, 'slapB', 0.4, 0.7); k.thud(0, 115, 0.6, 0.1); k.air(0, 0.2, 0.9, [3200, 900], { q: 0.6, rough: 0.9, decay: 3 }); k.struck(0, 420, 'wood', 0.4); k.tumble(0.04, 5, 0.2, 1100, 'crate', 0.15); }],
  hooded: [0.11, 0.6, 2, (k) => { swish(k, 0, 0.16, 0.7, 600, 2600, 900); k.air(0.13, 0.2, 0.8, [1900, 500], { q: 0.7, rough: 0.8, decay: 3 }); k.tone(0.14, 640, 150, 0.22, 0.5, { partials: rubber }); k.struck(0.14, 240, 'hollow', 0.5); }],
  // Fist against iron: it rings, it goes, it arrives.
  ballPunch: [0.24, 1.7, 2, (k) => { const f = hz(60); k.clip(0, 'slapA', 0.4, 0.8); kick(k, 0, 1, 1); k.thud(0, 72, 1, 0.2); k.struck(0.002, f, 'bell', 0.75, { ring: 1.3, spread: 0.01 }); k.struck(0.002, f / 2, 'girder', 0.4, { ring: 0.8 }); swish(k, 0.03, 0.27, 0.6, 500, 3200, 1800); k.tumble(0.03, 7, 0.24, 1300, 'link', 0.18); }, 60],
  helmet: [0.22, 1.4, 2, (k) => { const f = hz(67); k.thud(0, 84, 1, 0.16); k.clip(0, 'cowbell', 0.35, 0.7); k.struck(0, f, 'bell', 0.8, { ring: 1.1, spread: 0.01 }); k.tone(0.02, f, f, 0.9, 0.3, { vib: 0.03, vibRate: 11, decay: 3, partials: [1, 0.3] }); k.struck(0, 260, 'hollow', 0.5); }, 67],
  chainOut: [0.1, 0.6, 3, (k) => { swish(k, 0, 0.45, 0.8, 260, 1500, 600); k.tumble(0, 12, 0.45, 1250, 'link', 0.4); }],

  // --- A tin pig full of hot air, and a road roller with teeth.
  leak: [0.09, 2.2, 3, (k) => { k.clip(0, 'tink', 0.25, 1.1); k.snap(0, 0.5, 3000); const f = k.rnd(1500, 1900); k.air(0, 2, 0.7, [f * 1.3, f, f * 0.7], { q: 5, attack: 0.02, decay: 1.4 }); k.air(0, 2, 0.35, [3200, 2000], { q: 0.7, attack: 0.02, decay: 1.8 }); k.tone(0.02, f * 0.62, f * 0.4, 1.8, 0.22, { vib: 0.05, vibRate: 9, attack: 0.05, decay: 1.4 }); }],
  // A balloon, let go of. It gets faster and higher and ruder.
  raspberry: [0.15, 2.95, 2, (k) => {
    let t = 0;
    while (t < 2.75) { const x = t / 2.75, g = 0.75 + 0.25 * Math.sin(t * 9); k.struck(t, k.near(260 + 420 * x, 0.05), 'hollow', 0.5 * g, { ring: 0.35 }); k.thud(t, 120 + 120 * x, 0.55 * g, 0.022); t += 1 / ((24 + 40 * x) * (1 + 0.22 * Math.sin(t * 7.3))); }
    k.tone(0, 105, 390, 2.75, 0.5, { partials: [1, 0.8, 0.7, 0.5, 0.4, 0.3, 0.2], vib: 0.12, vibRate: 1.9, attack: 0.05, decay: 0.2 });
    k.air(0, 2.8, 0.4, [900, 1700, 3000], { q: 0.8, attack: 0.05, decay: 0.1, flutter: 0.8, rate: 30 });
  }],
  // Road, by the mouthful. Heard five times a second, so it is only a biscuit.
  munch: [0.075, 0.24, 6, (k) => { const f = k.rnd(0.85, 1.15); k.thud(0, 100 * f, 0.7, 0.07); k.struck(0, 330 * f, 'stone', 0.9); k.air(0, 0.09, 0.7, [1500 * f, 600], { q: 0.7, rough: 0.9, decay: 3 }); for (let i = 0; i < 4; i++) k.struck(0.02 + 0.1 * k.rnd(0, 1), k.near(700 * f, 0.3), 'stone', 0.4); }],

  // --- Three storeys of hair.
  gust: [0.15, 1.1, 3, (k) => { k.clip(0, 'slapB', 0.35, 1); swish(k, 0, 1, 1, 260, 2100, 500); k.air(0, 0.9, 0.35, [1500, 4200, 1800], { q: 1.6, attack: 0.08, flutter: 0.4, rate: 11 }); }],
  hairOff: [0.21, 1.3, 2, (k) => { k.tone(0, 300, 1500, 0.09, 0.7, { attack: 0.002, decay: 1 }); k.struck(0.08, 520, 'hollow', 0.9); k.clip(0.08, 'slapA', 0.35, 1.2); k.thud(0.08, 100, 0.8, 0.12); k.air(0.09, 0.45, 0.4, [3400, 1100], { q: 0.7, decay: 2 }); for (let i = 0; i < 7; i++) k.struck(0.3 + i * 0.09 * (1 - i * 0.05), k.near(2300, 0.2), 'bell', 0.16, { ring: 0.12 }); k.tone(0.3, 760, 300, 0.5, 0.25, { partials: rubber, vib: 0.06, vibRate: 8 }); }],
  shoe: [0.13, 1, 1, (k) => { for (const [t, f, g] of [[0, 900, 1], [0.2, 760, 0.7], [0.34, 840, 0.45]]) { k.struck(t, f, 'wood', g, { ring: 1.4 }); k.thud(t, 170, 0.4 * g, 0.05); } }],

  // --- The hat comes off a hill.
  gale: [0.24, 2.6, 1, (k) => { k.air(0, 0.5, 1.1, [5200, 1500], { q: 0.6, attack: 0.004, decay: 3 }); kick(k, 0.01, 1.2, 0.7); k.thud(0.01, 46, 1.2, 0.6); k.clip(0.01, 'bark', 0.4, 0.55); k.clip(0.06, 'blatLow', 0.35, 0.7); k.air(0.1, 2.4, 0.8, [2400, 900, 300], { q: 0.6, attack: 0.05, decay: 2.4, rough: 0.5 }); }],
  hatSlide: [0.15, 3.6, 1, (k) => { k.creak(0, 2.7, 0.9, [9, 46], 170, 'girder', { ring: 0.5 }); k.air(0, 3.2, 0.6, [200, 520, 160], { q: 0.7, attack: 0.3, decay: 1, rough: 0.8 }); k.tumble(0.3, 12, 2.4, 420, 'girder', 0.3); k.tumble(0.6, 16, 2.4, 1300, 'link', 0.2); k.tone(2.4, 520, 130, 1.1, 0.35, { partials: rubber, attack: 0.1, decay: 1 }); }],
  toy: [0.085, 0.45, 4, (k) => { const f = k.rnd(0.94, 1.08); k.tone(0, 720 * f, 1240 * f, 0.1, 0.8, { attack: 0.006, partials: [1, 0.5, 0.45, 0.2], decay: 0.6 }); k.tone(0.12, 1080 * f, 620 * f, 0.17, 0.6, { attack: 0.012, partials: [1, 0.5, 0.4, 0.2], decay: 1.3 }); k.air(0, 0.25, 0.16, [2600, 1500], { q: 1.4 }); }],

  // --- The King's own drawer.
  fistOff: [0.17, 0.7, 2, (k) => { k.tone(0, 420, 130, 0.12, 0.6); k.struck(0.03, 300, 'hollow', 1); k.clip(0.03, 'slapA', 0.35, 0.7); sproing(k, 0.05, 190, 0.45, 0.5); }],
  fistOut: [0.18, 0.7, 2, (k) => { sproing(k, 0, 130, 0.4, 0.6); swish(k, 0, 0.45, 1, 200, 1800, 400); k.thud(0, 70, 0.8, 0.16); }],
  chainSnap: [0.2, 1.1, 1, (k) => { k.clip(0, 'anvil', 0.4, 0.8, { tail: 0.2 }); k.snap(0, 0.6, 4000); k.thud(0, 80, 0.8, 0.14); k.tumble(0.02, 12, 0.8, 1200, 'link', 0.45); }],
  shock: [0.13, 0.9, 3, (k) => { k.air(0, 0.7, 1, [260, 800, 200], { q: 0.7, attack: 0.12, decay: 2, rough: 0.4 }); k.thud(0, 52, 0.8, 0.35); }],
  crown: [0.1, 1.3, 1, (k) => { for (let i = 0; i < 6; i++) k.struck(0.13 * i * (1 - i * 0.06), hz(79) * (i % 2 ? 1.03 : 0.98), 'bell', 0.6 - i * 0.08, { ring: 0.7 }); }, 79],
};

// Loops and faraway things.
export const PLACE = {
  wind: [0.026, 6.5, (k) => { k.air(0, 6.5, 1, [420, 700, 380, 820, 500, 420], { q: 0.8, attack: 0.001, decay: 0, rough: 0 }); k.air(0, 6.5, 0.35, [1500, 2300, 1300, 2600, 1500], { q: 2, attack: 0.001, decay: 0, flutter: 0.5, rate: 0.31 }); }],
  rush: [0.04, 3.5, (k) => { k.air(0, 3.5, 1, [900, 1300, 900], { q: 0.6, attack: 0.001, decay: 0 }); k.air(0, 3.5, 0.6, [2600, 2600], { q: 0.8, attack: 0.001, decay: 0, flutter: 0.7, rate: 11 }); }],
  meadow: [0.013, 7.5, (k) => { for (let i = 0; i < 9; i++) { const f = 2600 + 330 * (i % 4); for (let j = 0; j < 7; j++) k.tone(0.3 + i * 0.72 + j * 0.055, f, f * 1.04, 0.035, 0.3, { attack: 0.008, decay: 1 }); } k.air(0, 7.5, 0.1, [2400, 3100, 2200, 2400], { q: 0.7, attack: 0.001, decay: 0, rough: 0.7 }); }],
  works: [0.022, 6.5, (k) => { for (let i = 0; i < 12; i++) { const t = 0.02 + i * 0.5; k.thud(t, 58, 0.8, 0.12); k.struck(t + 0.25, 260 + 40 * (i % 3), 'iron', 0.14, { ring: 0.3 }); k.air(t + 0.25, 0.16, 0.3, [1300, 500], { q: 0.7 }); } k.air(0, 6.5, 0.3, [170, 210, 170], { q: 2.5, attack: 0.001, decay: 0 }); k.air(0, 6.5, 0.1, [420, 420], { q: 1, attack: 0.001, decay: 0 }); }],
  prop: [0.035, 2.5, (k) => { k.air(0, 2.5, 1, [480, 480], { q: 0.8, attack: 0.001, decay: 0, flutter: 0.85, rate: 14 }); k.tone(0, 56, 56, 2.5, 0.5, { partials: [1, 0.7, 0.4, 0.3, 0.1], decay: 0, attack: 0.001 }); }],
  // Two strokes and a hiccup.
  engine: [0.045, 2.5, (k) => { for (let i = 0; i < 18; i++) { const t = 0.01 + i * 0.111, g = i % 9 === 7 ? 0.25 : 1; k.thud(t, i % 9 === 8 ? 104 : 82, 0.8 * g, 0.08); k.air(t, 0.05, 0.5 * g, [1000, 400], { q: 0.7 }); k.struck(t + 0.05, 620, 'link', 0.12); } }],
  furnace: [0.04, 5.5, (k) => { k.air(0, 5.5, 1, [150, 210, 130, 190, 150], { q: 0.7, attack: 0.001, decay: 0 }); k.air(0, 5.5, 0.3, [620, 820, 560, 620], { q: 0.8, attack: 0.001, decay: 0, rough: 0.7 }); }],
  saw: [0.032, 2.5, (k) => { for (const f of [196, 198.4]) k.tone(0, f, f, 2.5, 0.4, { partials: [1, 0.5, 0.5, 0.3, 0.25, 0.2], decay: 0, attack: 0.001 }); k.air(0, 2.5, 0.35, [2300, 2300], { q: 1.6, attack: 0.001, decay: 0, flutter: 0.6, rate: 32 }); }],
  winch: [0.03, 2.5, (k) => { for (let i = 0; i < 20; i++) k.struck(0.01 + i * 0.122, 700 + 60 * (i % 2), 'link', 0.6); k.tone(0, 92, 92, 2.5, 0.5, { partials: [1, 0.5, 0.6, 0.3, 0.3], decay: 0, attack: 0.001, vib: 0.02, vibRate: 8 }); }],
};

// Heard once in a while, from somewhere over there.
export const FAR = {
  'far:hammer': [0.05, 1.6, 4, (k) => { const f = k.rnd(0.5, 0.75), n = 2 + Math.floor(k.rnd(0, 3)); for (let i = 0; i < n; i++) { const t = 0.02 + i * 0.34; k.clip(t, 'drumA', 0.8, f, { tail: 0.16 }); k.struck(t, 900 * f, 'iron', 0.12, { ring: 0.4 }); k.thud(t, 85, 0.1, 0.1); } k.echo(0.19, 0.4, 0.3); }],
  'far:anvil': [0.035, 1.5, 3, (k) => { for (let i = 0; i < 3; i++) { const t = i === 2 ? 0.52 : i * 0.17; k.clip(t, 'anvil', i ? 0.6 : 0.9, k.rnd(0.6, 0.64), { tail: 0.18 }); k.struck(t, 1900, 'iron', 0.1, { ring: 0.5 }); } k.echo(0.23, 0.35, 0.3); }],
  'far:chain': [0.045, 1.6, 4, (k) => { k.creak(0, 1.1, 0.6, [9, 22], 640, 'link', { ring: 2 }); k.creak(0.1, 1, 0.5, [30, 48], 190, 'girder', { ring: 0.15 }); }],
  // Tons of iron thinking about it.
  'far:groan': [0.05, 2.6, 4, (k) => { const f = k.rnd(70, 105); k.tone(0, f, f * 1.35, 2, 0.4, { partials: [0.5, 1, 0.8, 0.9, 0.4, 0.5, 0.2], attack: 0.5, decay: 0.8, vib: 0.03, vibRate: 3.1 }); k.creak(0.1, 1.8, 0.5, [36, 62], f * 3, 'girder', { ring: 0.12, uneven: 0.1 }); k.echo(0.31, 0.35, 0.25); }],
  'far:crane': [0.05, 2.2, 3, (k) => { const f = k.rnd(62, 84); k.tone(0, f, f * k.rnd(1.5, 1.9), 1.7, 0.6, { partials: [1, 0.4, 0.6, 0.3, 0.3, 0.1], attack: 0.3, decay: 0.4, vib: 0.015, vibRate: 9 }); k.clip(0.1, 'ratchet', 0.25, 0.7); k.struck(1.7, 170, 'girder', 0.6, { ring: 0.5 }); k.echo(0.27, 0.3, 0.3); }],
  'far:steam': [0.03, 1.2, 2, (k) => { k.air(0, 0.9, 1, [2600, 1500], { q: 0.7, attack: 0.05, decay: 2 }); k.echo(0.2, 0.3, 0.3); }],
  'far:whistle': [0.03, 1.2, 1, (k) => { k.clip(0, 'whistle', 0.7, 0.8); k.tone(0, 2050, 2100, 0.4, 0.12, { vib: 0.04, vibRate: 34, attack: 0.02 }); k.echo(0.22, 0.4, 0.3); }],
  'far:horn': [0.045, 1.9, 2, (k) => { const f = k.rnd(0.54, 0.68); k.clip(0.02, 'blatLow', 0.7, f); k.clip(k.rnd(0.5, 0.75), 'blatLow', 0.7, f * k.rnd(0.78, 0.86)); k.tone(0, 110 * f, 104 * f, 0.5, 0.3, { partials: [1, 0.8, 0.6, 0.4, 0.3], attack: 0.03 }); k.echo(0.3, 0.45, 0.2); }],
  // Small lives.
  'far:bird': [0.03, 1.2, 6, (k) => { const f = k.rnd(1500, 2300), n = 2 + Math.floor(k.rnd(0, 4)); for (let i = 0; i < n; i++) k.tone(i * k.rnd(0.1, 0.17), f * k.rnd(0.9, 1.2), f * k.rnd(1, 1.6), k.rnd(0.05, 0.12), 0.7, { attack: 0.012, vib: 0.05, vibRate: 34, decay: 1.4 }); k.echo(0.17, 0.25, 0.3); }],
  'far:bloop': [0.035, 0.7, 5, (k) => { const n = 1 + Math.floor(k.rnd(0, 3)); for (let i = 0; i < n; i++) { const f = 300 * k.rnd(0.9, 1.4); k.tone(i * 0.16, f, f * 2.1, 0.11, 0.8, { attack: 0.006, bend: 0.04, partials: [1, 0.1] }); } }],
  'far:trill': [0.028, 1, 4, (k) => { const f = k.rnd(900, 1300); k.tone(0, f, f * 1.2, 0.6, 0.7, { vib: 0.12, vibRate: 22, attack: 0.08, partials: [1, 0.2], decay: 1.2 }); }],
  'far:rustle': [0.03, 0.8, 4, (k) => k.air(0, 0.6, 1, [2600, 3800, 2200], { q: 0.7, attack: 0.15, rough: 0.9, decay: 1.5 })],
};

// The front of house: card, ink, punch and bolts.
export const DESK = {
  'ui:move': [0.05, 0.12, 4, (k) => { k.struck(0, k.near(900, 0.03), 'stone', 0.8); k.struck(0.001, 340, 'crate', 0.4); k.snap(0, 0.25, 4200); }],
  'ui:select': [0.13, 0.5, 3, (k) => { k.snap(0, 0.4, 3600); k.struck(0, 260, 'crate', 0.9); k.thud(0, 98, 0.7, 0.1); k.clip(0.058, 'slapB', 0.35, 1.3); k.clip(0.058, 'tink', 0.13, 1.3, { tail: 0.06 }); }],
  'ui:back': [0.08, 0.35, 3, (k) => { k.air(0, 0.13, 0.8, [3000, 1100], { q: 0.9, rough: 0.5 }); k.struck(0.1, 230, 'crate', 0.7); k.thud(0.1, 120, 0.4, 0.07); }],
  'ui:slide': [0.07, 0.5, 4, (k) => { k.air(0, 0.26, 1, [900, 3400, 1500], { q: 0.8, attack: 0.05, decay: 1.5, rough: 0.35 }); for (let i = 0; i < 6; i++) k.struck(0.05 + i * 0.03, 1250, 'link', 0.12, { ring: 0.4 }); k.struck(0.26, 300, 'crate', 0.6); k.thud(0.26, 110, 0.4, 0.07); }],
  'ui:slam': [0.2, 0.8, 3, (k) => { k.snap(0, 0.5, 3000); kick(k, 0, 0.9, 1.1); k.struck(0, 200, 'crate', 1, { ring: 1.6 }); k.clip(0, 'drumA', 0.22, 0.6, { tail: 0.12 }); k.thud(0, 72, 0.9, 0.2); k.tumble(0.06, 4, 0.2, 1200, 'link', 0.18); }],
  // Ka-chunk.
  'ui:stamp': [0.16, 0.5, 4, (k) => { k.struck(0, 620, 'link', 0.35); k.snap(0.055, 0.5, 2600); k.thud(0.055, 84, 1, 0.13); k.struck(0.055, 240, 'crate', 0.8); k.air(0.06, 0.07, 0.3, [1500, 600], { rough: 0.5 }); k.struck(0.2, 760, 'link', 0.14); }],
  'ui:tick': [0.042, 0.08, 5, (k) => { k.struck(0, k.near(1500, 0.03), 'link', 0.7, { ring: 0.5 }); k.snap(0, 0.3, 5000); }],
  // The bullies' posters: slapped up wet, and they do not come off politely.
  'ui:paste': [0.17, 0.6, 4, (k) => { k.clip(0, 'slapA', 0.45, 0.75); k.thud(0, 90, 0.8, 0.12); k.air(0, 0.1, 0.8, [2400, 900], { q: 0.7, decay: 4 }); k.air(0.1, 0.3, 0.2, [1300, 2600], { q: 1.4, attack: 0.05, rough: 0.6 }); k.struck(0, 220, 'crate', 0.4); }],
  'ui:tear': [0.13, 0.75, 4, (k) => { const d = k.rnd(0.36, 0.5); k.air(0, d, 0.9, [1500, 4600, 6200], { q: 0.8, attack: 0.02, rough: 0.95, decay: 0.8 }); for (let t = 0; t < d; t += k.rnd(0.003, 0.013)) k.air(t, 0.006, k.rnd(0.3, 1.2), [k.rnd(1800, 5500), 1500], { q: 0.8, attack: 0.0004, decay: 5 }); k.snap(d, 0.8, 4000); k.air(d, 0.16, 0.25, [900, 300], { q: 0.7, flutter: 0.8, rate: 24 }); }],
  'ui:peel': [0.075, 0.95, 3, (k) => { let t = 0; while (t < 0.75) { k.air(t, 0.012, k.rnd(0.4, 1), [1700 + 2600 * t, 1300], { q: 1.6, attack: 0.0006, decay: 4 }); t += (0.034 - 0.032 * t) * k.rnd(0.6, 1.3); } k.air(0, 0.8, 0.2, [1000, 3600], { q: 1.4, attack: 0.2, decay: 0.3, rough: 0.8 }); k.snap(0.78, 0.7, 3200); }],
  // Knuckles first, then the paper finds out.
  'ui:through': [0.23, 1, 3, (k) => { k.clip(0, 'slapA', 0.5, 0.75); kick(k, 0, 0.9, 1.2); k.thud(0, 80, 1, 0.16); k.snap(0, 0.6, 3400); k.air(0.005, 0.34, 0.9, [2600, 5600, 3200], { q: 0.7, rough: 0.95, decay: 2.2 }); for (let i = 0; i < 26; i++) k.air(0.01 + 0.4 * (i / 26) ** 1.5, 0.007, k.rnd(0.4, 1), [k.rnd(1800, 5000), 1500], { q: 0.8, attack: 0.0005, decay: 5 }); for (let i = 0; i < 4; i++) k.air(0.36 + i * 0.1, 0.09, 0.3 - i * 0.05, [900, 380], { q: 0.8, attack: 0.03 }); }],
  'ui:pause': [0.12, 0.7, 2, (k) => { k.clip(0, 'ratchet', 0.25, 1, { dur: 0.22 }); k.struck(0.2, 210, 'crate', 0.9); k.thud(0.2, 80, 0.8, 0.16); k.tone(0.02, 300, 90, 0.2, 0.3, { partials: rubber }); }],
  'ui:resume': [0.11, 0.5, 2, (k) => { k.tone(0, 90, 330, 0.16, 0.4, { partials: rubber }); k.clip(0, 'ratchet', 0.18, 1.3, { dur: 0.14 }); k.struck(0.15, 340, 'crate', 0.8); k.thud(0.15, 110, 0.6, 0.1); }],

  // Three players for the short tunes. Rough, in tune, out of a tool shed.
  'pit:horn': [0.12, 0.7, 2, (k) => { const f = hz(60); for (const r of [1, 1.006]) k.tone(0, f * 0.96 * r, f * r, 0.55, 0.5, { bend: 0.02, attack: 0.018, decay: 1.3, partials: [1, 0.85, 0.7, 0.5, 0.38, 0.25, 0.16, 0.1], vib: 0.006, vibRate: 5.5 }); k.air(0, 0.06, 0.15, [1500, 800], {}); }, 60],
  'pit:long': [0.12, 2, 1, (k) => { const f = hz(60); for (const r of [1, 1.005, 0.996]) k.tone(0, f * 0.97 * r, f * r, 1.9, 0.4, { bend: 0.03, attack: 0.025, decay: 1.6, partials: [1, 0.85, 0.65, 0.5, 0.35, 0.22, 0.14], vib: 0.008, vibRate: 5.6 }); }, 60],
  'pit:bar': [0.1, 0.9, 2, (k) => { k.struck(0, hz(72), 'mallet', 1, { ring: 1.3 }); k.struck(0, hz(72), 'bell', 0.25, { ring: 0.6 }); k.struck(0, hz(48), 'hollow', 0.2); }, 72],
  'pit:drum': [0.15, 0.5, 2, (k) => { kick(k, 0, 0.9, 1.25); k.struck(0, 230, 'crate', 0.7); k.thud(0, 74, 0.8, 0.16); k.clip(0, 'drumB', 0.14, 0.7, { tail: 0.08 }); }],
};
