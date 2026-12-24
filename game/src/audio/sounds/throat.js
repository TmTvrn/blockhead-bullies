// A small throat: a glottal pulse and breath, sent through a mouth that moves.
// Nobody says a word here. A line is a list of syllables:
//   d seconds, gap after it, p pitch path in semitones from the speaker's own,
//   v vowel path ('ia'), g loudness, a / r attack and release, h breathy onset,
//   b breath all along, k grit, nz through the nose, quiet = breath only,
//   on = a consonant: p t k s
import { ease, mix } from '../../core/math.js';
import { drain, Filter, finish, seeded, semis } from './signal.js';

const RATE = 24000;
const TAU = Math.PI * 2;
const STEP = 24; // one millisecond

// First three formants of a grown man. Everyone else is scaled from him.
const MOUTH = {
  i: [280, 2250, 2950], e: [480, 1850, 2550], A: [680, 1700, 2450], a: [760, 1200, 2500],
  o: [520, 880, 2400], u: [320, 800, 2250], '@': [520, 1450, 2450], m: [260, 1050, 2200], n: [270, 1500, 2450],
};
const POP = { p: [900, 0.9, 0.012], t: [4200, 1, 0.02], k: [2100, 1.6, 0.022], s: [6200, 1.4, 0.09] };

const along = (path, x) => {
  if (!Array.isArray(path)) return path;
  const at = x * (path.length - 1), i = Math.min(path.length - 2, Math.floor(at)), k = at - i;
  return path.length < 2 ? path[0] : mix(path[i], path[i + 1], ease(k));
};

export const sing = (who, line, seed, level) => drain(singing(who, line, seed, level));

// The same, stopping for breath now and then, see signal.js.
export function* singing(who, line, seed = 1, level = 0.12) {
  const roll = seeded(seed);
  const plan = rehearse(who, line);
  yield;
  const out = yield* voice(who, plan, roll);
  let top = 1e-6;
  for (let i = 0; i < out.length; i++) top = Math.max(top, Math.abs(out[i]));
  for (const p of plan.pops) pop(out, p, who.size ?? 1, top, roll);
  return yield* finish(out, RATE, level, who.drive ?? 1.3, 0.78, 0.35);
}

// The whole line on paper: where pitch, mouth and breath are at every millisecond.
function rehearse({ breath = 0.06, grit = 0, vib = 0, nasal = 0 }, line) {
  let total = 0.03;
  for (const s of line) total += s.d + (s.gap ?? 0);
  const ms = Math.ceil(total * 1000) + 40;
  const pitch = new Float32Array(ms), voiced = new Float32Array(ms), breathy = new Float32Array(ms);
  const rough = new Float32Array(ms), nose = new Float32Array(ms), wave = new Float32Array(ms);
  const F = [new Float32Array(ms), new Float32Array(ms), new Float32Array(ms)];
  const pops = [];

  let t = 5, last = null;
  for (const s of line) {
    const n = Math.max(2, Math.round(s.d * 1000));
    const a = (s.a ?? 0.018) * 1000, r = (s.r ?? 0.06) * 1000;
    const onset = s.h ? (s.hd ?? 0.045) * 1000 : 0;
    const mouth = [...(s.v ?? '@')].map((c) => MOUTH[c]);
    const lips = [0, 1, 2].map((i) => mouth.map((m) => m[i]));
    const g = s.g ?? 1;
    const end = Math.min(ms, t + n + Math.round((s.gap ?? 0) * 1000));
    if (s.on) pops.push([t, ...POP[s.on], g]);
    for (let i = t; i < end; i++) {
      const j = i - t, x = Math.min(1, j / n);
      pitch[i] = along(s.p ?? 0, x);
      for (let q = 0; q < 3; q++) F[q][i] = along(lips[q], x);
      rough[i] = s.k ?? grit;
      nose[i] = s.nz ?? nasal;
      wave[i] = s.vib ?? vib;
      // Between two calls of a laugh the air keeps leaking out.
      if (j >= n) { if (s.leak) breathy[i] = g * s.leak; continue; }
      const shape = Math.min(1, Math.max(0, j - onset * 0.6) / a) * Math.min(1, (n - j) / r);
      voiced[i] = s.quiet ? 0 : g * ease(shape);
      const air = Math.min(1, j / 12) * Math.min(1, (n - j) / r);
      breathy[i] = g * air * ((s.b ?? breath) + (s.h ?? 0) * Math.max(0, 1 - j / (onset * 1.8 + 1)));
    }
    // The mouth is already on its way in the gap before the first sound.
    if (last === null) for (let i = 0; i < t; i++) { pitch[i] = pitch[t]; for (let q = 0; q < 3; q++) F[q][i] = F[q][t]; }
    last = s;
    t = end;
  }
  for (let i = t; i < ms; i++) {
    pitch[i] = pitch[t - 1];
    for (let q = 0; q < 3; q++) F[q][i] = F[q][t - 1];
  }
  return { ms, pitch, voiced, breathy, rough, nose, wave, F, pops };
}

// The voice itself. This runs for every sample, twice over for the pulse.
function* voice({ f0, size = 1, tilt = 2600, vibRate = 6, oq = 0.62 }, plan, roll) {
  const { ms, pitch, F } = plan;
  const five = () => [0, 0, 0, 0, 0];
  const throat = {
    ...plan, f0, size, vibRate, oq, roll,
    roof: 1 - Math.exp(-TAU * tilt / (RATE * 2)),
    out: new Float32Array(ms * STEP),
    now: [F[0][0], F[1][0], F[2][0]],
    B: five(), C: five(), A: five(), y1: five(), y2: five(),
    // What carries over: p, ph, beat, soft, wob, drift, purr, odd, av, ah, nzl, pre, spin.
    kept: new Float64Array([pitch[0], 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, roll() * TAU]),
  };
  // Thirty-two milliseconds of voice at a time.
  for (let m = 0; m < ms; m += 32) {
    stretch(throat, m, Math.min(ms, m + 32));
    yield;
  }
  return throat.out;
}

function stretch({ f0, size, vibRate, oq, roll, roof, out, now, B, C, A, y1, y2, kept, pitch, voiced, breathy, rough, nose, wave, F }, from, to) {
  let p = kept[0], ph = kept[1], beat = kept[2], soft = kept[3], wob = kept[4], drift = kept[5], purr = kept[6];
  let odd = kept[7], av = kept[8], ah = kept[9], nzl = kept[10], pre = kept[11], spin = kept[12];
  for (let m = from; m < to; m++) {
    p += 0.12 * (pitch[m] - p);
    drift += 0.06 * ((roll() * 2 - 1) - drift);
    spin += TAU * vibRate / 1000;
    const f = f0 * semis(p + drift * 0.55 + wave[m] * Math.sin(spin));
    for (let q = 0; q < 3; q++) now[q] += 0.075 * (F[q][m] * size - now[q]);
    nzl += 0.08 * (nose[m] - nzl);
    // Like any singer: the jaw opens rather than let the note climb past it.
    const first = Math.max(now[0], f * 1.08);
    const freqs = [first, Math.max(now[1], first * 1.25), Math.max(now[2], first * 1.7), 3500 * size, 4600 * size];
    const wide = [70 + 90 * nzl + first * 0.05, 95 + 60 * nzl, 140, 230, 320];
    for (let q = 0; q < 5; q++) {
      const fr = Math.min(freqs[q], 10800), rr = Math.exp(-Math.PI * wide[q] / RATE);
      C[q] = -rr * rr;
      B[q] = 2 * rr * Math.cos(TAU * fr / RATE);
      A[q] = 1 - B[q] - C[q];
    }
    const k = rough[m];
    if (m % 7 === 0) purr = roll();
    for (let i = 0; i < STEP; i++) {
      av += 0.01 * (voiced[m] - av);
      ah += 0.01 * (breathy[m] - ah);
      let pulse = 0, open = 0;
      for (let o = 0; o < 2; o++) {
        ph += f / (RATE * 2);
        if (ph >= 1) {
          ph -= 1;
          beat++;
          // Every other pulse limps: a growl one octave down.
          odd = 1 - k * (beat % 2 ? 0.62 : 0) - k * 0.35 * roll() - 0.03 * roll();
        }
        const x = ph / oq;
        const raw = x < 1 ? x * (2 - 3 * x) : 0;
        open += x < 1 ? 0.5 : 0;
        soft += roof * (raw * odd - soft);
        pulse += soft * 0.5;
      }
      wob += 0.02 * (purr - wob);
      const hiss = (roll() * 2 - 1) * ah * (av > 0.02 ? 0.35 + 0.65 * open : 1) * 0.55;
      let v = pulse * av * (1 - k * 0.5 * wob) + hiss * 0.35 + (roll() * 2 - 1) * k * av * open * 0.05;
      for (let q = 0; q < 5; q++) {
        const y = A[q] * v + B[q] * y1[q] + C[q] * y2[q];
        y2[q] = y1[q];
        y1[q] = v = y;
      }
      // Lips lift the top end. The nose hollows out the middle.
      const bright = v - 0.86 * pre;
      pre = v;
      out[m * STEP + i] = bright * (1 - 0.3 * nzl) + v * 0.22 * nzl;
    }
  }
  kept[0] = p; kept[1] = ph; kept[2] = beat; kept[3] = soft; kept[4] = wob; kept[5] = drift; kept[6] = purr;
  kept[7] = odd; kept[8] = av; kept[9] = ah; kept[10] = nzl; kept[11] = pre; kept[12] = spin;
}

// A consonant: a puff of noise where the lips or the tongue let go.
function pop(out, [at, f, gain, len, g], size, top, roll) {
  const lips = new Filter();
  lips.tune(Math.min(9000, f * size), RATE, 0.8);
  const n = Math.round(len * RATE);
  for (let i = 0; i < n * 3 && at * STEP + i < out.length; i++) {
    lips.run(roll() * 2 - 1);
    out[at * STEP + i] += lips.band * 0.8 * gain * g * top * 0.8 * Math.min(1, i / 20) * Math.exp(-i / n);
  }
}
