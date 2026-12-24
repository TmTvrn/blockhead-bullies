// The foley bench: struck things, moving air, stretched things. Every take is
// built from a seed, so one recipe gives as many different takes as we ask for.
import { mix } from '../../core/math.js';
import { chunks, drain, ear, Filter, finish, seeded, semis } from './signal.js';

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

// Thrown to leave a recipe when the slice is used up.
export const LATER = Symbol('later');

// A recipe may be made in slices. It is then run again from the top for every
// slice: the steps it has already taken are passed over, with the dice set back
// to where they left them, and the one half done carries on.
export class Take {
  // Decoded recordings, name -> { data, rate }. The bench works without them.
  static clips = null;

  // When this slice is up, on performance.now()'s clock.
  until = Infinity;
  #marks = []; // the dice after each step taken
  #next = 0;
  #half = null;

  constructor(seconds, seed = 1) {
    this.data = new Float32Array(Math.ceil(seconds * RATE));
    this.roll = seeded(seed);
    this.seed = this.roll.mark();
  }

  // From the top of the recipe again.
  again(until) {
    this.until = until;
    this.#next = 0;
    this.roll.back(this.seed);
    return this;
  }

  // One step of a recipe: everything that touches the samples goes through here.
  step(begin) {
    if (this.until === Infinity) return drain(begin()) ?? this;
    const at = this.#next++;
    if (at < this.#marks.length) {
      this.roll.back(this.#marks[at]);
      return this;
    }
    if (this.#half) this.roll.back(this.#half.mark);
    else this.#half = { steps: begin() };
    const { steps } = this.#half;
    for (;;) {
      const s = steps.next();
      if (s.done) {
        this.#half = null;
        this.#marks.push(this.roll.mark());
        return s.value ?? this;
      }
      if (performance.now() >= this.until) {
        this.#half.mark = this.roll.mark();
        throw LATER;
      }
    }
  }

  rnd(a, b) {
    return mix(a, b, this.roll());
  }

  // A few percent either way: no two knocks land on the same spot.
  near(x, spread = 0.05) {
    return x * (1 + spread * (this.roll() * 2 - 1));
  }

  // A pitched sweep. `bend` is how fast it gets from `from` to `to`.
  tone(...a) {
    return this.step(() => this.toneSteps(...a));
  }

  *toneSteps(t, from, to, dur, gain, { attack = 0.002, decay = 3, bend = 0, vib = 0, vibRate = 7, partials = [1], fm = 0, ratio = 2 } = {}) {
    const start = Math.round(t * RATE);
    const n = Math.min(Math.round(dur * RATE), this.data.length - start);
    const rel = Math.min(n * 0.4, 0.03 * RATE);
    const norm = 1 / partials.reduce((a, b) => a + Math.abs(b), 0);
    let ph = this.roll() * 0.01, w = 0;
    const heard = partials.map((g, k) => [g * norm * gain, k + 1]).filter(([g]) => g);
    // What falls evenly is multiplied along. This runs millions of times.
    const glide = (to / from) ** (1 / (dur * RATE)), fade = Math.exp(-decay / (dur * RATE));
    let even = from, body = 1;
    const data = this.data;
    yield* chunks(0, n, (i, stop) => {
      let e = even, b = body, p = ph, q = w;
      for (; i < stop; i++) {
        const s = i / RATE;
        let f = bend ? from * (to / from) ** (1 - Math.exp(-s / bend)) : e;
        e *= glide;
        if (vib) f *= 1 + vib * sine((q += vibRate / RATE));
        p += f / RATE;
        let v = 0;
        if (fm) v = norm * gain * Math.sin(TAU * p + fm * Math.exp((-4 * s) / dur) * Math.sin(TAU * p * ratio));
        else for (const [g, k] of heard) if (f * k < 14000) v += g * sine(p * k);
        data[start + i] += v * b * Math.min(1, s / attack) * Math.min(1, (n - i) / rel);
        b *= fade;
      }
      even = e; body = b; ph = p; w = q;
    });
  }

  // Something solid gets knocked. `hard` tips the balance to the upper modes.
  struck(...a) {
    return this.step(() => this.struckSteps(...a));
  }

  *struckSteps(t, f, kind, gain, { hard = 1, ring = 1, spread = 0.03 } = {}) {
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
      const data = this.data;
      yield* chunks(1, n, (i, stop) => {
        let p = y1, q = y2;
        for (; i < stop; i++) {
          data[start + i] += amp * p * (i < 12 ? i / 12 : 1);
          const y = b * p + c * q;
          q = p;
          p = y;
        }
        y1 = p; y2 = q;
      });
    }
  }

  // Air, cloth, dust, sparks. `path` is the filter's journey in hertz.
  air(...a) {
    return this.step(() => this.airSteps(...a));
  }

  *airSteps(t, dur, gain, path, { q = 1, type = 'band', attack = 0.002, decay = 3, flutter = 0, rate = 20, rough = 0 } = {}) {
    const start = Math.round(t * RATE);
    const n = Math.min(Math.round(dur * RATE), this.data.length - start);
    const rel = Math.min(n * 0.4, 0.05 * RATE);
    const hops = path.length - 1;
    const filter = new Filter(), damp = 1 / q;
    let lump = 1, to = 1;
    const data = this.data, roll = this.roll;
    yield* chunks(0, n, (i, stop) => {
      let l = lump, g = to;
      for (; i < stop; i++) {
        const s = i / RATE;
        const x = i / n;
        if (i % 16 === 0) {
          const at = x * hops, j = Math.min(hops - 1, Math.floor(at));
          const f = hops ? path[j] * (path[j + 1] / path[j]) ** (at - j) : path[0];
          filter.tune(Math.min(f, 13500), RATE, damp);
          if (rough && roll() < 0.1) g = 1 - rough * roll();
          l += 0.3 * (g - l);
        }
        filter.run(roll() * 2 - 1);
        const v = type === 'band' ? filter.band * damp : filter[type];
        const beat = flutter ? 1 - flutter * (0.5 + 0.5 * Math.sin(TAU * rate * s)) : 1;
        data[start + i] += v * gain * l * beat * Math.min(1, s / attack) * Math.exp(-decay * x) * Math.min(1, (n - i) / rel);
      }
      lump = l; to = g;
    });
  }

  // A piece of a real recording, at any speed.
  clip(...a) {
    return this.step(() => this.clipSteps(...a));
  }

  *clipSteps(t, name, gain, speed = 1, { from = 0, dur = Infinity, tail = 0 } = {}) {
    const real = Take.clips?.[name];
    if (!real) return;
    const start = Math.round(t * RATE), step = speed * real.rate / RATE;
    const n = Math.min(Math.round(dur * RATE), Math.floor((real.data.length - 2 - from * real.rate) / step), this.data.length - start);
    const rel = Math.min(n * 0.3, 0.02 * RATE);
    const data = this.data, first = from * real.rate;
    let at = first;
    yield* chunks(0, n, (i, stop) => {
      let p = at;
      for (; i < stop; i++, p += step) {
        const j = Math.floor(p), x = p - j;
        const v = real.data[j] + (real.data[j + 1] - real.data[j]) * x;
        data[start + i] += v * gain * (tail ? Math.exp(-i / (tail * RATE)) : 1) * Math.min(1, (n - i) / rel);
      }
      at = p;
    });
  }

  // Dies away from the start, `samples` to fall to about a third.
  die(samples) {
    return this.step(() => this.dieSteps(samples));
  }

  *dieSteps(samples) {
    const d = this.data;
    yield* chunks(0, d.length, (i, stop) => {
      for (; i < stop; i++) d[i] *= Math.exp(-i / samples);
    });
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

  echo(...a) {
    return this.step(() => this.echoSteps(...a));
  }

  *echoSteps(delay, gain, dull = 0.4, times = 3) {
    const n = Math.round(delay * RATE);
    let low = 0;
    const d = this.data;
    const wet = new Float32Array(d.length);
    yield* chunks(n, d.length, (i, stop) => {
      let l = low;
      for (; i < stop; i++) {
        l += dull * (d[i - n] + (times > 1 ? wet[i - n] : 0) - l);
        wet[i] = l * gain;
      }
      low = l;
    });
    for (let i = 0; i < d.length; i++) d[i] += wet[i];
  }

  done(level, { drive = 1.6, peak = 0.8, air = 1 } = {}) {
    return this.step(() => finish(this.data, RATE, level, drive, peak, air));
  }

  // A bed without a seam: the end melts into the beginning.
  loop(level, overlap = 0.5) {
    return this.step(() => this.loopSteps(level, overlap));
  }

  *loopSteps(level, overlap) {
    const n = Math.round(overlap * RATE);
    const len = this.data.length - n;
    const out = this.data.slice(0, len);
    for (let i = 0; i < n; i++) {
      const x = i / n;
      out[i] = out[i] * Math.sqrt(x) + this.data[len + i] * Math.sqrt(1 - x);
    }
    let sum = 0, low = 0;
    yield* chunks(0, len, (i, stop) => {
      let l = low, s = sum;
      for (; i < stop; i++) {
        l += EAR * (out[i] - l);
        s += (out[i] - l) ** 2;
      }
      low = l; sum = s;
    });
    const scale = level / Math.sqrt(sum / len + 1e-12);
    yield* chunks(0, len, (i, stop) => {
      for (; i < stop; i++) out[i] = Math.tanh(out[i] * scale);
    });
    return { data: out, rate: RATE, loop: true };
  }
}
