// The foley bench: struck things, moving air, stretched things. Every take is
// built from a seed, so one recipe gives as many different takes as we ask for.
export const RATE = 32000;
const TAU = Math.PI * 2;

export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const semis = (n) => 2 ** (n / 12);

export function dice(seed) {
  let a = (seed * 2654435761 + 1013904223) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// [ratio, gain, ring in seconds]
export const MODES = {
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

// Heard level: the strongest 50 ms after the bass a small speaker cannot play
// is taken away. A thud and a tick of one family then sit side by side.
const EAR = 1 - Math.exp(-TAU * 260 / RATE);
export function loudness(data, rate = RATE) {
  const k = rate === RATE ? EAR : 1 - Math.exp(-TAU * 260 / rate);
  const window = Math.min(data.length, Math.round(rate / 20));
  const past = new Float32Array(window);
  let low = 0, sum = 0, top = 0;
  for (let i = 0; i < data.length; i++) {
    low += k * (data[i] - low);
    const e = (data[i] - low) ** 2;
    sum += e - past[i % window];
    past[i % window] = e;
    if (sum > top) top = sum;
  }
  return Math.sqrt(top / window);
}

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
    this.roll = dice(seed);
  }

  rnd(a, b) {
    return a + (b - a) * this.roll();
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
    let a = 0, b = 0, g = 0, k = 1 / q, h = 0, lump = 1, to = 1;
    for (let i = 0; i < n; i++) {
      const s = i / RATE;
      const x = i / n;
      if (i % 16 === 0) {
        const at = x * hops, j = Math.min(hops - 1, Math.floor(at));
        const f = hops ? path[j] * (path[j + 1] / path[j]) ** (at - j) : path[0];
        g = Math.tan(Math.PI * Math.min(f, 13500) / RATE);
        k = 1 / q;
        h = 1 / (1 + g * (g + k));
        if (rough && this.roll() < 0.1) to = 1 - rough * this.roll();
        lump += 0.3 * (to - lump);
      }
      const input = this.roll() * 2 - 1;
      const hp = (input - (g + k) * a - b) * h;
      const bp = g * hp + a;
      a = bp + g * hp;
      const lp = g * bp + b;
      b = lp + g * bp;
      const v = type === 'band' ? bp * k : type === 'low' ? lp : hp;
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

  // Trim, round off lone spikes, set the level.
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

export function finish(data, rate, level, drive = 1.6, ceiling = 0.8, air = 0) {
  const keep = Math.exp(-TAU * 38 / rate);
  let x1 = 0, y1 = 0, top = 1e-9;
  for (let i = 0; i < data.length; i++) {
    y1 = keep * (y1 + data[i] - x1);
    x1 = data[i];
    data[i] = y1;
    top = Math.max(top, Math.abs(y1));
  }
  // Small speakers and soft round tones: the top needs a lift to be heard.
  if (air) {
    const k = 1 - Math.exp(-TAU * 2600 / rate);
    let low = 0;
    top = 1e-9;
    for (let i = 0; i < data.length; i++) {
      low += k * (data[i] - low);
      data[i] += air * (data[i] - low);
      top = Math.max(top, Math.abs(data[i]));
    }
  }
  if (drive) for (let i = 0; i < data.length; i++) data[i] = Math.tanh(drive * data[i] / top);
  let end = data.length;
  while (end > 1 && Math.abs(data[end - 1]) < 0.0012) end--;
  const out = data.subarray(0, end);
  const fade = Math.min(end, Math.round(rate * 0.008));
  let peak = 1e-9;
  for (let i = 0; i < end; i++) {
    if (i >= end - fade) out[i] *= (end - i) / fade;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const scale = Math.min(level / (loudness(out, rate) + 1e-9), ceiling / peak);
  for (let i = 0; i < end; i++) out[i] *= scale;
  return { data: out.slice(), rate };
}
