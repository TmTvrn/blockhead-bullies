// The foley bench: struck things, moving air, stretched things. Every take is
// built from a seed, so one recipe gives as many different takes as we ask for.
import { mix } from '../../core/math.js';
import { ear, Filter, finish, seeded, semis } from './signal.js';

const RATE = 32000;
const TAU = Math.PI * 2;
const EAR = ear(RATE);

// How things ring when they are struck: [ratio, gain, ring in seconds].
const MODES = {
  wood: [[1, 1, 0.055], [2.76, 0.42, 0.024], [5.4, 0.16, 0.011]],
  mallet: [[1, 1, 0.2], [3.93, 0.26, 0.05], [9.2, 0.07, 0.02]],
  crate: [[1, 1, 0.045], [1.58, 0.7, 0.034], [2.31, 0.5, 0.022], [3.4, 0.35, 0.013], [4.9, 0.2, 0.008]],
  hollow: [[1, 1, 0.08], [2.02, 0.3, 0.04], [3.3, 0.16, 0.02]],
  iron: [[1, 0.8, 0.3], [1.52, 0.6, 0.24], [2.67, 0.55, 0.16], [3.94, 0.35, 0.1], [5.43, 0.24, 0.07], [7.1, 0.12, 0.04]],
  girder: [[1, 1, 0.6], [2.76, 0.5, 0.36], [5.4, 0.32, 0.2], [8.93, 0.16, 0.09]],
  link: [[1, 0.7, 0.05], [1.37, 0.8, 0.045], [2.2, 0.5, 0.03], [3.1, 0.3, 0.02]],
  bell: [[1, 1, 0.42], [2.005, 0.36, 0.28], [3.01, 0.14, 0.14], [4.2, 0.07, 0.07]],
  stone: [[1, 1, 0.022], [1.72, 0.8, 0.016], [2.9, 0.5, 0.01], [4.4, 0.3, 0.007]],
};

// One turn of a sine, looked up. `x` counts turns.
const TURN = Float32Array.from({ length: 4097 }, (_, i) => Math.sin((TAU * i) / 4096));
function sine(x) {
  const at = (x - Math.floor(x)) * 4096, i = at | 0;
  return TURN[i] + (TURN[i + 1] - TURN[i]) * (at - i);
}

export class Take {
  // Decoded recordings, name -> { data, rate }. The bench works without them.
  static clips = null;

  constructor(seconds, seed = 1) {
    this.data = new Float32Array(Math.ceil(seconds * RATE));
    this.roll = seeded(seed);
  }

  rnd(a, b) {
    return mix(a, b, this.roll());
  }

  // A few percent either way: no two knocks land on the same spot.
  near(x, spread = 0.05) {
    return x * (1 + spread * (this.roll() * 2 - 1));
  }

  // A pitched sweep. `bend` is how fast it gets from `from` to `to`.
  tone(t, from, to, dur, gain, { attack = 0.002, decay = 3, bend = 0, vib = 0, vibRate = 7, partials = [1], fm = 0, ratio = 2 } = {}) {
    const start = Math.round(t * RATE);
    const n = Math.min(Math.round(dur * RATE), this.data.length - start);
    const rel = Math.min(n * 0.4, 0.03 * RATE);
    const norm = 1 / partials.reduce((a, b) => a + Math.abs(b), 0);
    let ph = this.roll() * 0.01, w = 0;
    const heard = partials.map((g, k) => [g * norm * gain, k + 1]).filter(([g]) => g);
    // What falls evenly is multiplied along. This runs millions of times.
    const glide = (to / from) ** (1 / (dur * RATE)), fade = Math.exp(-decay / (dur * RATE));
    let even = from, body = 1;
    for (let i = 0; i < n; i++) {
      const s = i / RATE;
      let f = bend ? from * (to / from) ** (1 - Math.exp(-s / bend)) : even;
      even *= glide;
      if (vib) f *= 1 + vib * sine((w += vibRate / RATE));
      ph += f / RATE;
      let v = 0;
      if (fm) v = norm * gain * Math.sin(TAU * ph + fm * Math.exp((-4 * s) / dur) * Math.sin(TAU * ph * ratio));
      else for (const [g, k] of heard) if (f * k < 14000) v += g * sine(ph * k);
      this.data[start + i] += v * body * Math.min(1, s / attack) * Math.min(1, (n - i) / rel);
      body *= fade;
    }
    return this;
  }

  // Something solid gets knocked. `hard` tips the balance to the upper modes.
  struck(t, f, kind, gain, { hard = 1, ring = 1, spread = 0.03 } = {}) {
    const start = Math.round(t * RATE);
    for (const [ratio, g, tail] of MODES[kind]) {
      const w = TAU * this.near(f * ratio, ratio === 1 ? 0 : spread) / RATE;
      if (w > 2.7) continue;
      const amp = gain * this.near(g, 0.25) * (ratio === 1 ? 1 : hard);
      const life = tail * ring * RATE;
      const n = Math.min(Math.round(life * 5), this.data.length - start);
      // A ringing filter is a sine that dies on its own, and costs a fifth.
      const a = Math.exp(-1 / life), b = 2 * a * Math.cos(w), c = -a * a;
      let y1 = a * Math.sin(w), y2 = 0;
      for (let i = 1; i < n; i++) {
        this.data[start + i] += amp * y1 * (i < 12 ? i / 12 : 1);
        const y = b * y1 + c * y2;
        y2 = y1;
        y1 = y;
      }
    }
    return this;
  }

  // Air, cloth, dust, sparks. `path` is the filter's journey in hertz.
  air(t, dur, gain, path, { q = 1, type = 'band', attack = 0.002, decay = 3, flutter = 0, rate = 20, rough = 0 } = {}) {
    const start = Math.round(t * RATE);
    const n = Math.min(Math.round(dur * RATE), this.data.length - start);
    const rel = Math.min(n * 0.4, 0.05 * RATE);
    const hops = path.length - 1;
    const filter = new Filter(), damp = 1 / q;
    let lump = 1, to = 1;
    for (let i = 0; i < n; i++) {
      const s = i / RATE;
      const x = i / n;
      if (i % 16 === 0) {
        const at = x * hops, j = Math.min(hops - 1, Math.floor(at));
        const f = hops ? path[j] * (path[j + 1] / path[j]) ** (at - j) : path[0];
        filter.tune(Math.min(f, 13500), RATE, damp);
        if (rough && this.roll() < 0.1) to = 1 - rough * this.roll();
        lump += 0.3 * (to - lump);
      }
      filter.run(this.roll() * 2 - 1);
      const v = type === 'band' ? filter.band * damp : filter[type];
      const beat = flutter ? 1 - flutter * (0.5 + 0.5 * Math.sin(TAU * rate * s)) : 1;
      this.data[start + i] += v * gain * lump * beat * Math.min(1, s / attack) * Math.exp(-decay * x) * Math.min(1, (n - i) / rel);
    }
    return this;
  }

  // A piece of a real recording, at any speed.
  clip(t, name, gain, speed = 1, { from = 0, dur = Infinity, tail = 0 } = {}) {
    const real = Take.clips?.[name];
    if (!real) return this;
    const start = Math.round(t * RATE), step = speed * real.rate / RATE;
    const n = Math.min(Math.round(dur * RATE), Math.floor((real.data.length - 2 - from * real.rate) / step), this.data.length - start);
    const rel = Math.min(n * 0.3, 0.02 * RATE);
    for (let i = 0, at = from * real.rate; i < n; i++, at += step) {
      const j = Math.floor(at), x = at - j;
      const v = real.data[j] + (real.data[j + 1] - real.data[j]) * x;
      this.data[start + i] += v * gain * (tail ? Math.exp(-i / (tail * RATE)) : 1) * Math.min(1, (n - i) / rel);
    }
    return this;
  }

  // The weight behind a knock: a drum skin that drops in pitch at once.
  thud(t, f, gain, dur = 0.16) {
    this.tone(t, f * 2.6, f, dur, gain, { attack: 0.001, decay: 4.5, bend: 0.014 });
    // A little second harmonic, or a phone would play nothing at all.
    return this.tone(t, f * 5, f * 2, dur * 0.7, gain * 0.32, { attack: 0.001, decay: 5, bend: 0.012 });
  }

  // The first two milliseconds: what the ear uses to place and date a hit.
  snap(t, gain, bright = 3200) {
    return this.air(t, 0.012, gain, [bright, bright * 0.6], { q: 0.7, attack: 0.0004, decay: 5 });
  }

  // Loose bits: they tumble, quicker and quieter.
  tumble(t, count, spread, f, kind, gain, { ring = 1, rise = 0 } = {}) {
    let at = t;
    for (let i = 0; i < count; i++) {
      const x = i / count;
      this.struck(at, this.near(f * semis(rise * x), 0.22), kind, gain * (1 - 0.7 * x) * this.rnd(0.6, 1), { ring });
      at += (spread / count) * this.rnd(0.5, 1.5) * (1.4 - 0.8 * x);
    }
    return this;
  }

  // Stick and slip. Slow slips are a creak, quick ones are a groan or a squeal.
  creak(t, dur, gain, slips, f, kind, { ring = 1, uneven = 0.25 } = {}) {
    let at = 0;
    while (at < dur) {
      const x = at / dur;
      const rate = slips[0] * (slips[1] / slips[0]) ** x;
      const swell = Math.sin(Math.PI * Math.min(1, x * 1.02)) ** 0.6;
      this.struck(t + at, this.near(f * (1 + 0.12 * x), 0.02), kind, gain * swell * this.rnd(0.4, 1), { ring, hard: 0.8 });
      at += this.near(1 / rate, uneven);
    }
    return this;
  }

  echo(delay, gain, dull = 0.4, times = 3) {
    const n = Math.round(delay * RATE);
    let low = 0;
    const d = this.data;
    const wet = new Float32Array(d.length);
    for (let i = n; i < d.length; i++) {
      low += dull * (d[i - n] + (times > 1 ? wet[i - n] : 0) - low);
      wet[i] = low * gain;
    }
    for (let i = 0; i < d.length; i++) d[i] += wet[i];
    return this;
  }

  done(level, { drive = 1.6, peak = 0.8, air = 1 } = {}) {
    return finish(this.data, RATE, level, drive, peak, air);
  }

  // A bed without a seam: the end melts into the beginning.
  loop(level, overlap = 0.5) {
    const n = Math.round(overlap * RATE);
    const len = this.data.length - n;
    const out = this.data.slice(0, len);
    for (let i = 0; i < n; i++) {
      const x = i / n;
      out[i] = out[i] * Math.sqrt(x) + this.data[len + i] * Math.sqrt(1 - x);
    }
    let sum = 0, low = 0;
    for (let i = 0; i < len; i++) {
      low += EAR * (out[i] - low);
      sum += (out[i] - low) ** 2;
    }
    const scale = level / Math.sqrt(sum / len + 1e-12);
    for (let i = 0; i < len; i++) out[i] = Math.tanh(out[i] * scale);
    return { data: out, rate: RATE, loop: true };
  }
}
