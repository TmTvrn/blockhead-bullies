// Small sums every sound needs: pitch, chance, loudness, and the last touch
// before something goes on the shelf.
import { dice } from '../../core/math.js';

const TAU = Math.PI * 2;

export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
export const semis = (n) => 2 ** (n / 12);

// The same seed always gives the same take.
export const seeded = (seed) => dice(seed * 2654435761 + 1013904223);

// A number from a name. Every use has its own multiplier, ring and start.
export function salt(text, times, ring, start) {
  let n = start;
  for (const c of text) n = (n * times + c.charCodeAt(0)) % ring;
  return n;
}

// A filter that may be swept while it runs. After `run`, all three are there to read.
export class Filter {
  low = 0;
  band = 0;
  high = 0;
  #a = 0;
  #b = 0;
  #g = 0;
  #k = 0;
  #h = 0;

  // `damp` is 1 / Q: the smaller, the more it rings.
  tune(f, rate, damp) {
    const g = this.#g = Math.tan(Math.PI * f / rate);
    this.#k = g + damp;
    this.#h = 1 / (1 + g * this.#k);
  }

  run(x) {
    const g = this.#g;
    const high = this.high = (x - this.#k * this.#a - this.#b) * this.#h;
    const band = this.band = g * high + this.#a;
    this.#a = band + g * high;
    const low = this.low = g * band + this.#b;
    this.#b = low + g * band;
  }
}

// Heard level: the strongest 50 ms after the bass a small speaker cannot play
// is taken away. A thud and a tick of one family then sit side by side.
export const ear = (rate) => 1 - Math.exp(-TAU * 260 / rate);
export function loudness(data, rate) {
  const k = ear(rate);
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

// Trim, round off lone spikes, set the level.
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
