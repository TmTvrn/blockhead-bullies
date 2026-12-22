// Valley effects. Pip is round and in tune: wood bars, claps, yarn and bells in C.
// Bullies are square and rude: blocks, honks, springs and thumps.
import { hz } from './sampler.js';
import { add, makeBuffer, noise, tone } from './valleyScore.js';

const RATE = 24000;

// Loudness is the strongest 50 ms (RMS), so a click and a bell of one family
// sit together. The peak cap leaves headroom for stacking.
export const VALLEY_LOUDNESS = { soft: 0.045, move: 0.1, hit: 0.17, tell: 0.12, jingle: 0.14 };
const PEAK = 0.72;

const WOOD = [[1, 1, 16], [3.93, 0.3, 45], [9.2, 0.07, 90]];
const BELL = [[1, 1, 4.5], [2.005, 0.34, 6], [3.01, 0.12, 9], [4.2, 0.06, 14]];
const BLOCK = [[1, 1, 42], [2.57, 0.55, 65], [4.1, 0.25, 90]];
const METAL = [[1, 1, 9], [1.47, 0.6, 12], [2.31, 0.4, 16], [3.77, 0.22, 24]];
const DUCK = [[1, 0.5, 2], [2, 0.75, 2], [3, 1, 2.5], [4, 0.45, 3], [5, 0.6, 3.5], [6, 0.2, 5], [7, 0.24, 6]];
const BOING = [[1, 1, 7], [2, 0.3, 11], [3, 0.1, 16]];
const SOFT = [[1, 1, 3]];

function studio() {
  const events = [];
  let length = 0;
  const push = (time, part, gain) => {
    const start = Math.round(time * RATE);
    events.push([part, start, gain]);
    length = Math.max(length, start + part.length);
  };
  const note = (t, f, dur, gain, partials = SOFT, more = {}) => push(t, tone(RATE, { f, dur, partials, ...more }), gain);
  const hiss = (t, f, dur, gain, more = {}) => push(t, noise(RATE, { f, dur, seed: 5 + events.length * 13, ...more }), gain);

  const kit = {
    note,
    hiss,
    wood: (t, midi, gain = 0.6, dur = 0.2) => note(t, hz(midi), dur, gain, WOOD, { attack: 0.0015 }),
    bell: (t, midi, gain = 0.4, dur = 0.6) => note(t, hz(midi), dur, gain, BELL, { attack: 0.002 }),
    block: (t, f, gain = 0.6) => {
      note(t, f, 0.085, gain, BLOCK, { attack: 0.001 });
      hiss(t, f * 3.1, 0.025, gain * 0.7, { q: 1.4, decay: 150 });
    },
    thump: (t, f, gain = 0.7, dur = 0.18) => {
      note(t, f * 2.4, dur, gain, [[1, 1, 19], [2, 0.2, 40]], { to: f * 0.8, glide: 0.05, attack: 0.001 });
      hiss(t, 420, 0.04, gain * 0.6, { type: 'low', decay: 80 });
    },
    // Two cupped palms: three quick slaps, then the hollow "pock" between them.
    clap: (t, gain = 1, pitch = 1) => {
      for (const [dt, g, decay] of [[0, 0.95, 300], [0.008, 0.7, 300], [0.017, 1, 42]]) {
        hiss(t + dt, 1350 * pitch, 0.13, gain * g * 1.5, { q: 1, decay, attack: 0.0003 });
      }
      hiss(t + 0.017, 2900 * pitch, 0.07, gain * 0.45, { q: 0.8, decay: 70 });
      note(t, 930 * pitch, 0.05, gain * 0.35, [[1, 1, 80]], { attack: 0.001 });
    },
    // The yarn: a soft tone that stretches and twangs back.
    yarn: (t, from, to, dur, gain = 0.45, vib = 0.035) => note(t, from, dur, gain, [[1, 1, 3.5], [2, 0.28, 6], [3, 0.08, 9]],
      { to, attack: 0.006, release: 0.04, vib, vibRate: 13 }),
    spring: (t, from, to, dur, gain = 0.55) => {
      note(t, from, dur, gain, BOING, { to, glide: dur * 0.45, attack: 0.002, vib: 0.11, vibRate: 17 });
    },
    honk: (t, from, to, dur, gain = 0.4, vib = 0.02) => note(t, from, dur, gain, DUCK,
      { to, attack: 0.012, release: 0.035, vib, vibRate: 24 }),
    whistle: (t, from, to, dur, gain = 0.35) => note(t, from, dur, gain, [[1, 1, 0.8], [2, 0.08, 2]],
      { to, attack: 0.015, release: 0.05, vib: 0.02, vibRate: 9 }),
    air: (t, from, to, dur, gain = 0.6, attack = dur * 0.4) => hiss(t, from, dur, gain, {
      to, q: 1.3, decay: 2, attack, release: dur * 0.3,
    }),
    clatter: (t, count, spread, gain, f = 620) => {
      for (let i = 0; i < count; i++) {
        const k = (i * 7 + 3) % count;
        kit.block(t + spread * (i / count) ** 1.35, f * (0.7 + 0.14 * (k % 6)), gain * (1 - 0.6 * i / count));
      }
    },
    finish: (ctx, loudness) => {
      const data = new Float32Array(length);
      for (const [part, start, gain] of events) add(data, part, start, gain);
      const keep = Math.exp(-2 * Math.PI * 45 / RATE);
      let x1 = 0, y1 = 0, top = 0;
      for (let i = 0; i < length; i++) {
        y1 = keep * (y1 + data[i] - x1);
        x1 = data[i];
        data[i] = y1;
        top = Math.max(top, Math.abs(y1));
      }
      const tail = Math.min(length, Math.round(RATE * 0.012));
      for (let i = 0; i < tail; i++) data[length - 1 - i] *= i / tail;
      // Soften lone spikes first, or they would set the level on their own.
      for (let i = 0; i < length; i++) data[i] = Math.tanh(1.8 * data[i] / top);
      const window = Math.min(length, RATE / 20);
      let sum = 0, loud = 0, peak = 0;
      for (let i = 0; i < length; i++) {
        sum += data[i] ** 2;
        if (i >= window) sum -= data[i - window] ** 2;
        loud = Math.max(loud, sum);
        peak = Math.max(peak, Math.abs(data[i]));
      }
      const scale = Math.min(VALLEY_LOUDNESS[loudness] / Math.sqrt(loud / window), PEAK / peak);
      const sound = makeBuffer(ctx, length, RATE);
      const out = sound.getChannelData(0);
      for (let i = 0; i < length; i++) out[i] = data[i] * scale;
      return { sound, duration: length / RATE };
    },
  };
  return kit;
}

// "ah": a reed shaped round two vowel formants, pitched higher each breath.
function inhale(k, step) {
  const f = [294, 370, 466][step];
  const dur = [0.26, 0.28, 0.46][step];
  const partials = [1, 2, 3, 4, 5, 6, 7].map((n) => {
    const at = f * n;
    return [n, Math.exp(-(((at - 850) / 320) ** 2)) + 0.6 * Math.exp(-(((at - 1250) / 300) ** 2)) + 0.12 / n, 1];
  });
  k.note(0, f * 0.86, dur, 0.5, partials, { to: f * 1.12, attack: 0.05, release: 0.05, vib: step === 2 ? 0.035 : 0.012, vibRate: 11 });
  k.air(0, 700, 2400, dur, 0.22 + step * 0.08, dur * 0.7);
}

function fanfare(k) {
  // The hook, then it finally climbs all the way home.
  const run = [[0, 67], [0.25, 72], [0.5, 76], [1, 79], [1.25, 76], [1.5, 79]];
  for (const [t, m] of run) {
    k.whistle(t, hz(m), hz(m), 0.26, 0.3);
    k.wood(t, m, 0.4);
  }
  for (const [t, chord, root] of [[0, [64, 67, 72], 48], [1, [65, 69, 72], 41], [1.5, [62, 67, 71], 43], [2, [64, 67, 72, 76], 36]]) {
    for (const m of chord) k.note(t, hz(m), t === 2 ? 1.7 : 0.4, 0.09, [[1, 1, 1.6], [2, 0.5, 2.4], [3, 0.3, 3], [4, 0.15, 4]], { attack: 0.018, release: 0.2 });
    k.note(t, hz(root), t === 2 ? 1.2 : 0.4, 0.22, [[1, 1, 2.5], [2, 0.4, 5]]);
    k.clap(t, t === 2 ? 0.6 : 0.28);
  }
  k.note(2, hz(84), 1.9, 0.34, [[1, 1, 0.9], [2, 0.08, 2]], { attack: 0.015, release: 0.35, vib: 0.011, vibRate: 5.5 });
  for (const [i, m] of [84, 88, 91, 96].entries()) k.bell(2.02 + i * 0.09, m, 0.16, 1.5);
  for (const t of [2.5, 2.75, 3]) k.clap(t, 0.25);
}

const tug = (k, level) => {
  const f = 150 * 2 ** (level * 0.42);
  k.yarn(0, f, f * 1.3, 0.16, 0.45, 0.02);
  for (let i = 0; i < 3 + level; i++) k.block(i * 0.13 / (3 + level), 520 + level * 170 + i * 45, 0.12 + level * 0.03);
};

// name -> [loudness family, builder(kit, variant)]
const EFFECTS = {
  // Pip
  jump: ['move', (k) => { k.wood(0, 67, 0.45); k.yarn(0, 330, 660, 0.17, 0.4); k.air(0, 900, 2600, 0.09, 0.18, 0.004); }],
  handup: ['move', (k) => { k.clap(0, 0.3, 1.25); k.wood(0.01, 76, 0.4); k.yarn(0.01, 440, 1047, 0.2, 0.4); }],
  land: ['move', (k, v) => {
    k.thump(0, v === 'hard' ? 72 : 105, v === 'hard' ? 0.8 : 0.45);
    k.wood(0, v === 'hard' ? 48 : 55, 0.5);
    k.hiss(0.008, 900, v === 'hard' ? 0.16 : 0.07, 0.3, { type: 'low', decay: 30 });
  }],
  skid: ['soft', (k) => { k.hiss(0, 2400, 0.17, 1, { to: 900, q: 0.8, decay: 12, attack: 0.004 }); k.thump(0.01, 130, 0.25, 0.06); }],
  step: ['soft', (k) => { k.wood(0, 55, 0.35, 0.06); k.hiss(0, 1500, 0.035, 0.35, { q: 0.7, decay: 110 }); }],
  ledge: ['move', (k) => { k.wood(0, 60, 0.5); k.wood(0.055, 67, 0.4); k.hiss(0, 1800, 0.05, 0.5, { decay: 90 }); }],
  hoist: ['move', (k) => { k.yarn(0, 262, 523, 0.22, 0.45, 0.015); k.wood(0.17, 72, 0.4); }],
  punch: ['move', (k) => { k.air(0, 700, 2800, 0.1, 0.5, 0.004); k.wood(0, 60, 0.45, 0.12); k.yarn(0.012, 520, 300, 0.13, 0.25); }],
  double: ['hit', (k) => {
    k.air(0, 600, 3200, 0.14, 0.5, 0.004);
    k.wood(0, 60, 0.45); k.wood(0.045, 67, 0.5); k.wood(0.09, 72, 0.55);
    k.thump(0.09, 110, 0.6);
  }],
  mittBack: ['soft', (k) => { k.wood(0, 72, 0.4, 0.09); k.hiss(0, 1100, 0.03, 0.4, { q: 0.7, decay: 140 }); }],
  hit: ['hit', (k) => {
    k.block(0, 540, 0.95); k.thump(0, 135, 0.55, 0.13); k.wood(0.004, 64, 0.35);
    k.hiss(0, 2200, 0.07, 0.6, { q: 0.6, decay: 60 });
  }],
  clink: ['move', (k) => { k.note(0, 1568, 0.2, 0.4, METAL, { attack: 0.001 }); k.block(0, 900, 0.3); }],
  clap: ['hit', (k) => k.clap(0, 1)],
  // The payoff: the clap, then a warm C chord with the 9th on top.
  catch: ['hit', (k) => {
    k.clap(0, 0.95);
    k.thump(0, 98, 0.45, 0.16);
    for (const [i, m] of [72, 76, 79, 84, 86].entries()) k.bell(0.028 + i * 0.022, m, 0.4 - i * 0.035, 1.05 - i * 0.05);
    k.note(0.025, hz(60), 0.7, 0.2, [[1, 1, 3.5], [2, 0.4, 6]], { attack: 0.012, release: 0.15 });
    k.bell(0.2, 96, 0.07, 0.5);
  }],
  bigmitts: ['jingle', (k) => {
    k.yarn(0, 196, 784, 0.36, 0.4, 0.05);
    for (const [i, m] of [60, 64, 67, 72, 76].entries()) k.wood(i * 0.06, m, 0.4);
    k.bell(0.32, 84, 0.3, 0.6); k.thump(0.32, 90, 0.45);
  }],
  zip: ['move', (k) => { k.wood(0, 72, 0.4); k.yarn(0, 330, 1320, 0.27, 0.4, 0.02); k.air(0, 800, 3600, 0.27, 0.35, 0.02); }],
  fling: ['move', (k) => { k.wood(0, 67, 0.4); k.yarn(0, 700, 260, 0.2, 0.35); k.air(0, 2600, 700, 0.22, 0.5, 0.008); }],
  tug: ['soft', (k) => tug(k, 0)],
  yank: ['move', (k) => { k.block(0, 420, 0.5); k.yarn(0, 250, 750, 0.15, 0.45); k.thump(0.1, 105, 0.5); }],
  slingPull: ['move', (k, v) => tug(k, Number(v ?? 1))],
  slingGo: ['hit', (k) => {
    k.thump(0, 85, 0.7, 0.2); k.spring(0, 180, 620, 0.42, 0.55); k.clap(0, 0.35, 0.8);
    k.air(0.02, 600, 4200, 0.55, 0.6, 0.1);
    for (const [i, m] of [72, 76, 79, 84].entries()) k.wood(0.03 + i * 0.045, m, 0.3);
    k.whistle(0.1, 523, 1568, 0.45, 0.2);
  }],
  throw: ['move', (k) => { k.air(0, 600, 2400, 0.2, 0.6, 0.01); k.wood(0, 64, 0.45); k.yarn(0.02, 300, 560, 0.18, 0.3); }],
  // Sympathetic, not punishing: a squeaked "oof" falling a minor third.
  hurt: ['hit', (k) => {
    k.thump(0, 115, 0.5, 0.13); k.block(0, 380, 0.3);
    k.honk(0.005, 659, 622, 0.11, 0.3); k.honk(0.12, 523, 440, 0.2, 0.3, 0.05);
  }],
  fall: ['tell', (k) => { k.wood(0, 76, 0.3); k.whistle(0, 1175, 294, 0.75, 0.4); }],
  respawn: ['move', (k) => { for (const [i, m] of [67, 72, 76, 79].entries()) k.bell(i * 0.065, m, 0.35, 0.4); }],
  dead: ['jingle', (k) => {
    for (const [t, m, d] of [[0, 67, 0.2], [0.22, 64, 0.2], [0.44, 63, 0.2], [0.66, 60, 0.6]]) {
      k.wood(t, m, 0.4); k.whistle(t, hz(m), hz(m) * (t > 0.6 ? 0.94 : 1), d, 0.35);
    }
  }],
  checkpoint: ['jingle', (k) => {
    for (const [t, m] of [[0, 67], [0.1, 72], [0.2, 76], [0.34, 79]]) { k.wood(t, m, 0.45, 0.3); k.bell(t, m + 12, 0.2, 0.7); }
    k.clap(0.34, 0.4);
  }],
  // One bright bar. The streak is played by speeding it up the scale.
  marble: ['move', (k) => { k.note(0, hz(79), 0.24, 0.5, [[1, 1, 14], [2, 0.2, 22], [3.93, 0.08, 50]], { attack: 0.002 }); }],
  bigMarble: ['jingle', (k) => { for (const [i, m] of [72, 76, 79, 84, 88].entries()) k.bell(i * 0.055, m, 0.35, 0.65); }],
  yarn: ['move', (k) => { k.yarn(0, 392, 587, 0.2, 0.45); k.bell(0.09, 76, 0.3, 0.45); k.bell(0.18, 84, 0.25, 0.45); }],
  bounce: ['move', (k, v) => {
    const size = Number(v ?? 1);
    const f = [196, 247, 294][size - 1];
    k.thump(0, 95, 0.4, 0.1); k.wood(0, 55 + size * 4, 0.35);
    k.spring(0, f * 0.7, f * (1.9 + size * 0.45), 0.24 + size * 0.11, 0.6);
    if (size === 3) { k.air(0.02, 800, 4000, 0.4, 0.35); k.bell(0.12, 84, 0.2, 0.5); k.bell(0.18, 91, 0.16, 0.45); }
  }],
  swap: ['move', (k) => { k.block(0, 660, 0.5); k.block(0.07, 990, 0.55); k.wood(0.07, 72, 0.3); }],
  crate: ['hit', (k) => { k.thump(0, 130, 0.5); k.clatter(0, 6, 0.24, 0.55, 520); k.hiss(0, 1600, 0.12, 0.5, { q: 0.5, decay: 34 }); }],
  crown: ['jingle', (k) => {
    for (const [i, m] of [72, 76, 79, 83, 86, 91, 96].entries()) k.bell(i * 0.1, m, 0.34 - i * 0.022, 1.2);
    for (const m of [60, 67, 76]) k.note(0.66, hz(m), 1.3, 0.11, [[1, 1, 1.8], [2, 0.3, 3]], { attack: 0.08, release: 0.4 });
    k.wood(0, 60, 0.35);
  }],
  win: ['jingle', fanfare],

  // Bullies
  notice: ['tell', (k) => { k.honk(0, 277, 294, 0.09, 0.4); k.honk(0.11, 370, 466, 0.18, 0.45); k.block(0, 500, 0.3); }],
  wind: ['tell', (k, kind) => {
    switch (kind) {
      case 'boing': k.spring(0, 320, 150, 0.4, 0.5); k.block(0, 440, 0.25); break;
      case 'bonk': for (const [i, f] of [330, 392, 466].entries()) k.block(i * 0.13, f, 0.4); k.honk(0, 160, 300, 0.45, 0.25); break;
      case 'timber': for (const [i, f] of [210, 190, 165].entries()) { k.honk(i * 0.3, f, f * 1.18, 0.22, 0.25, 0.09); k.block(i * 0.3, f * 1.7, 0.3); } break;
      case 'thud': for (let i = 0; i < 5; i++) k.block(i * 0.09, 240 + i * 18, 0.4); k.honk(0.1, 175, 156, 0.35, 0.25, 0.06); break;
      case 'blockade': k.honk(0, 147, 220, 0.6, 0.35, 0.03); k.block(0, 280, 0.35); k.block(0.45, 350, 0.35); break;
      case 'achoo': k.air(0, 400, 1800, 0.45, 0.6); k.honk(0, 196, 294, 0.45, 0.2, 0.04); break;
      case 'saw': k.honk(0, 110, 330, 0.55, 0.35, 0.1); k.air(0, 1200, 4200, 0.55, 0.3); break;
      case 'rotor': for (let i = 0; i < 6; i++) k.thump(i * (0.11 - i * 0.008), 150 + i * 22, 0.3, 0.06); break;
      case 'bomb': for (const t of [0, 0.18, 0.36]) k.block(t, 980, 0.35); k.air(0, 3000, 5000, 0.45, 0.25); break;
      case 'walker': for (const [i, t] of [0, 0.14, 0.28, 0.42].entries()) { k.thump(t, 98, 0.45); k.block(t, 300 + i * 60, 0.25); } break;
      case 'bruiser': k.honk(0, 98, 196, 0.6, 0.4, 0.035); k.thump(0, 70, 0.5); k.thump(0.3, 80, 0.5); break;
      default: k.honk(0, 196, 392, 0.32, 0.4); k.block(0, 420, 0.3);
    }
  }],
  lock: ['tell', (k) => { k.block(0, 780, 0.5); k.block(0.075, 1040, 0.6); }],
  strike: ['move', (k, kind) => {
    switch (kind) {
      case 'boing': k.spring(0, 180, 520, 0.28, 0.5); k.block(0, 360, 0.3); break;
      case 'bonk': k.air(0, 2000, 600, 0.16, 0.5, 0.004); k.block(0.04, 260, 0.6); k.thump(0.04, 90, 0.5); break;
      case 'timber': k.honk(0, 260, 130, 0.35, 0.3, 0.05); k.air(0, 1800, 500, 0.38, 0.5); k.block(0, 240, 0.3); break;
      case 'thud': k.whistle(0, 700, 240, 0.25, 0.3); k.block(0, 300, 0.4); break;
      case 'blockade': k.air(0, 500, 1800, 0.14, 0.6, 0.006); k.block(0, 220, 0.6); k.thump(0.08, 100, 0.55); break;
      case 'achoo': k.thump(0, 85, 0.6); k.air(0, 3200, 700, 0.2, 0.7, 0.004); break;
      case 'saw': k.honk(0, 390, 170, 0.32, 0.35, 0.12); k.air(0, 3800, 1600, 0.3, 0.35, 0.01); break;
      case 'rotor': k.air(0, 700, 2400, 0.26, 0.6, 0.03); k.honk(0, 330, 220, 0.22, 0.2); break;
      case 'bruiser': k.air(0, 700, 3000, 0.18, 0.6, 0.004); k.spring(0, 130, 300, 0.3, 0.45); k.block(0, 200, 0.4); break;
      default: k.air(0, 800, 2600, 0.14, 0.5, 0.004); k.honk(0, 330, 247, 0.14, 0.3); k.block(0, 400, 0.3);
    }
  }],
  slam: ['hit', (k) => { k.thump(0, 62, 0.9, 0.3); k.block(0, 190, 0.6); k.hiss(0, 700, 0.3, 0.6, { type: 'low', decay: 13 }); }],
  wave: ['move', (k) => { k.air(0, 300, 2200, 0.4, 0.8, 0.02); k.note(0, 110, 0.35, 0.3, [[1, 1, 7], [2, 0.4, 9]], { to: 65, attack: 0.006 }); }],
  timberFall: ['hit', (k) => {
    // Stick and slip, quicker as it goes over, then the whole stack lands.
    for (const [i, t] of [0, 0.11, 0.2, 0.27, 0.325, 0.37].entries()) k.honk(t, 120 + i * 17, 150 + i * 20, 0.05, 0.12 + i * 0.02, 0.15);
    k.thump(0.42, 58, 1, 0.32); k.clatter(0.42, 9, 0.4, 0.7, 430);
    k.hiss(0.42, 900, 0.35, 0.6, { type: 'low', decay: 11 });
  }],
  thudSlam: ['hit', (k) => {
    k.thump(0, 55, 1, 0.34); k.block(0, 150, 0.8); k.note(0.01, 196, 0.35, 0.2, METAL, { attack: 0.002 });
    k.hiss(0, 500, 0.25, 0.7, { type: 'low', decay: 15 });
  }],
  ah: ['tell', (k, v) => inhale(k, Number(v ?? 1) - 1)],
  achoo: ['hit', (k) => {
    k.air(0, 4200, 800, 0.34, 1.1, 0.003);
    k.honk(0, 740, 220, 0.24, 0.45, 0.06);
    k.thump(0.01, 80, 0.8, 0.22);
    k.whistle(0.14, 900, 380, 0.22, 0.14);
  }],
  cube: ['move', (k) => { k.block(0, 330, 0.7); k.thump(0, 140, 0.5, 0.11); k.block(0.09, 440, 0.3); }],
  sawRev: ['tell', (k) => { k.honk(0, 98, 294, 0.6, 0.35, 0.13); k.air(0, 900, 3800, 0.6, 0.35); }],
  sawGo: ['move', (k) => { k.block(0, 500, 0.4); k.honk(0, 311, 370, 0.42, 0.3, 0.1); k.air(0, 3600, 1800, 0.42, 0.4, 0.01); }],
  sawStop: ['move', (k) => { k.honk(0, 330, 98, 0.34, 0.35, 0.08); k.block(0.27, 280, 0.4); }],
  edge: ['tell', (k) => { k.whistle(0, 500, 1200, 0.3, 0.3); k.honk(0.32, 392, 330, 0.2, 0.3, 0.08); k.block(0, 600, 0.3); }],
  flap: ['soft', (k) => { k.hiss(0, 700, 0.09, 1, { to: 350, q: 0.9, decay: 24, attack: 0.008 }); k.thump(0, 120, 0.15, 0.05); }],
  fuse: ['tell', (k, v) => {
    const step = Number(v ?? 1);
    k.block(0, 660 * 2 ** ((step - 1) / 4), 0.6); k.honk(0, 392 * 2 ** ((step - 1) / 4), 415 * 2 ** ((step - 1) / 4), 0.12, 0.2);
    k.air(0, 3500, 5000, 0.2, 0.2, 0.01);
  }],
  boom: ['hit', (k) => {
    k.thump(0, 60, 1, 0.36); k.hiss(0, 2600, 0.6, 1, { to: 220, type: 'low', decay: 7 });
    k.clatter(0.08, 6, 0.3, 0.35, 700);
  }],
  doorBash: ['hit', (k) => { k.block(0, 180, 0.9); k.block(0.012, 268, 0.6); k.thump(0, 90, 0.7); k.note(0, 392, 0.2, 0.15, METAL, { attack: 0.001 }); }],
  doorOff: ['hit', (k) => {
    k.note(0, 320, 0.08, 0.8, [[1, 1, 25]], { to: 900, attack: 0.001 }); k.block(0, 420, 0.7);
    k.whistle(0.11, 660, 1568, 0.24, 0.4); k.whistle(0.35, 1568, 440, 0.36, 0.4);
  }],
  ko: ['hit', (k, kind) => {
    k.thump(0, 100, 0.7); k.block(0, 500, 0.6);
    if (kind === 'timber') { k.clatter(0.05, 12, 0.6, 0.55, 420); return; }
    if (kind === 'boing') k.spring(0.03, 520, 130, 0.45, 0.35);
    else k.honk(0.02, 494, 165, 0.24, 0.22, 0.09);
    k.clatter(0.09, 7, 0.45, 0.5);
    k.wood(0.6, 72, 0.25);
  }],
  bossKO: ['hit', (k) => {
    k.thump(0, 55, 1, 0.36); k.clatter(0.05, 16, 1.1, 0.7, 480);
    for (const [t, f] of [[0.1, 294], [0.34, 262], [0.58, 233]]) k.honk(t, f, f * 0.96, 0.2, 0.3, 0.04);
    k.honk(0.82, 196, 98, 0.5, 0.35, 0.09);
    k.thump(1.3, 65, 0.8, 0.3); k.block(1.3, 220, 0.6);
    for (const [i, m] of [72, 76, 79, 84].entries()) k.bell(1.5 + i * 0.06, m, 0.25, 0.8);
  }],
  roar: ['hit', (k) => {
    for (const d of [1, 1.04]) { k.honk(0, 87 * d, 165 * d, 0.25, 0.3, 0.06); k.honk(0.22, 165 * d, 73 * d, 0.6, 0.35, 0.08); }
    k.air(0.05, 1400, 400, 0.7, 0.4);
  }],
  bossPhase: ['jingle', (k, v) => {
    const up = v === '3' ? 2 : 0;
    for (const [i, t] of [0, 0.16, 0.32].entries()) {
      k.thump(t, 70, 0.6);
      for (const m of [48, 51, 55]) k.honk(t, hz(m + i + up), hz(m + i + up), i === 2 ? 0.55 : 0.12, 0.14, 0.02);
    }
  }],
  fistOff: ['hit', (k) => { k.block(0, 250, 0.7); k.spring(0.02, 500, 140, 0.45, 0.55); k.thump(0, 85, 0.6); }],
  fistOut: ['move', (k) => { k.block(0, 320, 0.4); k.air(0, 500, 2600, 0.36, 0.7, 0.03); k.honk(0, 147, 220, 0.3, 0.2); }],
  fistBack: ['move', (k) => { k.air(0, 2200, 700, 0.2, 0.4, 0.05); k.block(0.19, 280, 0.7); k.thump(0.19, 110, 0.4); }],
  shrug: ['tell', (k) => { k.honk(0, 98, 165, 0.26, 0.4, 0.05); k.thump(0.04, 82, 0.5); k.air(0.02, 500, 1500, 0.22, 0.4); k.block(0.24, 210, 0.4); }],
  spin: ['tell', (k) => {
    // One slow turn, then faster than you can count.
    for (const [i, t] of [0, 0.22, 0.38, 0.5, 0.59, 0.66, 0.72].entries()) { k.air(t, 400 + i * 90, 1500 + i * 260, 0.16, 0.45, 0.02); k.thump(t, 92 + i * 9, 0.35, 0.09); }
  }],
  topple: ['hit', (k) => {
    k.whistle(0, 880, 300, 0.42, 0.2); k.honk(0, 262, 104, 0.44, 0.3, 0.14);
    k.thump(0.44, 60, 0.9, 0.3); k.block(0.44, 190, 0.6); k.clatter(0.5, 4, 0.22, 0.3, 480);
  }],
  // Birds, but made of blocks.
  stun: ['move', (k) => { k.block(0, 300, 0.5); for (const [i, m] of [88, 84, 91, 86, 88].entries()) k.bell(0.05 + i * 0.09, m, 0.26 - i * 0.03, 0.4); }],
  buckle: ['hit', (k) => { k.block(0, 250, 0.7); k.honk(0.02, 247, 139, 0.28, 0.3, 0.08); k.thump(0.1, 78, 0.7); k.clatter(0.12, 3, 0.16, 0.3, 420); }],
  rocket: ['move', (k) => { k.thump(0, 118, 0.6); k.air(0, 700, 3400, 0.42, 0.8, 0.008); k.honk(0, 220, 494, 0.26, 0.2, 0.05); }],
  grab: ['move', (k) => { k.yarn(0, 330, 523, 0.13, 0.45); k.wood(0.03, 67, 0.4); k.clap(0.03, 0.18, 1.2); }],
  drawer: ['move', (k) => {
    k.block(0, 175, 0.5); k.air(0, 700, 380, 0.24, 0.5, 0.01); k.thump(0.22, 92, 0.7); k.block(0.22, 230, 0.5);
    k.wood(0.3, 67, 0.4); k.wood(0.38, 76, 0.45);
  }],
  wallBreak: ['hit', (k) => {
    k.thump(0, 62, 1, 0.34); k.clatter(0, 13, 0.62, 0.75, 440); k.hiss(0, 1400, 0.4, 0.8, { to: 300, type: 'low', decay: 9 });
    for (const [i, m] of [67, 72, 79].entries()) k.wood(0.42 + i * 0.08, m, 0.3);
  }],
  revive: ['soft', (k) => { k.spring(0, 190, 430, 0.22, 0.5); k.block(0, 520, 0.35); }],
  rope: ['hit', (k) => { k.thump(0, 72, 0.6); k.spring(0, 92, 170, 0.42, 0.6); k.yarn(0.02, 247, 185, 0.32, 0.3, 0.09); }],
  // The bench behind the ropes: thirty small square throats.
  crowd: ['soft', (k, kind) => {
    const up = kind !== 'ooh';
    for (let i = 0; i < 14; i++) {
      const f = [262, 294, 330, 392, 440, 523][(i * 5) % 6] * (1 + 0.03 * ((i * 7) % 5 - 2));
      const t = up ? ((i * 11) % 14) * 0.035 : ((i * 5) % 14) * 0.006;
      if (up) k.honk(t, f * 0.8, f * 1.3, 0.3 + 0.03 * (i % 4), 0.12, 0.03);
      else k.note(t, f * 1.05, 0.75, 0.12, [[1, 1, 1.6], [2, 0.5, 2], [3, 0.12, 3]], { to: f * 0.72, attack: 0.02, release: 0.2, vib: 0.02, vibRate: 7 });
    }
    if (up) for (let i = 0; i < 9; i++) k.clap(0.12 + i * 0.075 + 0.02 * (i % 3), 0.1, 0.9 + 0.05 * (i % 5));
  }],
  tugStart: ['tell', (k) => { k.block(0, 300, 0.5); k.yarn(0, 110, 262, 0.6, 0.45, 0.05); k.honk(0.1, 147, 175, 0.45, 0.2, 0.05); }],
  snap: ['hit', (k) => { k.hiss(0, 3200, 0.05, 1.2, { q: 0.6, decay: 80, attack: 0.0003 }); k.block(0, 720, 0.6); k.yarn(0.01, 700, 160, 0.3, 0.45, 0.1); }],
};

export const VALLEY_EFFECTS = Object.keys(EFFECTS);
export const WIND_KINDS = ['boing', 'bonk', 'timber', 'thud', 'blockade', 'achoo', 'saw', 'rotor', 'bomb', 'walker', 'bruiser'];
export const STRIKE_KINDS = ['boing', 'bonk', 'timber', 'thud', 'blockade', 'achoo', 'saw', 'rotor', 'bruiser'];
export const KO_KINDS = ['timber', 'boing'];
export const CROWD_KINDS = ['cheer', 'ooh'];
export const VALLEY_VARIANTS = {
  land: ['soft', 'hard'], bounce: ['1', '2', '3'], slingPull: ['0', '1', '2', '3'], ah: ['1', '2', '3'],
  fuse: ['1', '2', '3'], bossPhase: ['2', '3'], wind: WIND_KINDS, strike: STRIKE_KINDS, ko: KO_KINDS, crowd: CROWD_KINDS,
};

export const valleyFamily = (name) => EFFECTS[name.split(':')[0]]?.[0] ?? null;

// `name` is an event type, optionally "type:variant" (see VALLEY_VARIANTS).
export function valleyEffect(ctx, name) {
  const [type, variant] = String(name).split(':');
  if (!Object.hasOwn(EFFECTS, type)) return null;
  if (variant !== undefined && !VALLEY_VARIANTS[type]?.includes(variant)) return null;
  const [family, build] = EFFECTS[type];
  const kit = studio();
  build(kit, variant);
  return kit.finish(ctx, family);
}
