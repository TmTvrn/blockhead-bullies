// Sample voices at arcade-board rates. All times below are in seconds.
export const RATE = 24000;
const TAU = Math.PI * 2;

export const hz = (note) => 440 * 2 ** ((note - 69) / 12);
export const clampUnit = (x) => Math.min(1, Math.max(-1, x));

// One mono sample per cue. Wrap releases across the groove's loop boundary.
export function sampler(context, seconds, loop = false) {
  const length = Math.round(seconds * RATE);
  if (!context && typeof globalThis.AudioBuffer !== 'function') {
    throw new TypeError('AudioBuffer is unavailable');
  }
  const sound = context
    ? context.createBuffer(1, length, RATE)
    : new AudioBuffer({ numberOfChannels: 1, length, sampleRate: RATE });
  const data = sound.getChannelData(0);
  let seed = 317;
  let end = 0;

  function note(time, span, from, to, gain, voice = 'sine', decay = 3, attack = 0.002) {
    const start = Math.round(time * RATE);
    const count = Math.round(span * RATE);
    if (count <= 0 || from <= 0 || to <= 0) return;
    end = Math.max(end, loop ? start + count : Math.min(data.length, start + count));
    let phase = 0;
    let low = 0;
    let bass = 0;
    const ratio = (to / from) ** (1 / count);
    let freq = from;
    for (let i = 0; i < count; i++) {
      const index = loop ? (start + i) % data.length : start + i;
      if (index >= data.length) break;
      const x = i / count;
      const fadeIn = attack <= 0 ? 1 : i / (attack * RATE);
      const env = Math.min(1, fadeIn, (count - i) / Math.min(count * 0.3, 280));
      const amp = gain * env * Math.exp(-x * decay);
      const s = Math.sin(phase);
      let v = s;
      switch (voice) {
        case 'air':
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          low += Math.min(0.95, freq * 0.00021) * (seed / 2147483648 - 1 - low);
          bass += freq * 0.000065 * (low - bass);
          v = (low - bass) * Math.sqrt(15500 / freq);
          break;
        case 'pluck':
          v = Math.sin(phase + (1.8 * Math.exp(-7 * x) + 0.19) * Math.sin(phase * 2));
          break;
        case 'brass':
          v = 0.72 * s + 0.32 * Math.sin(phase * 2.008) + 0.16 * Math.sin(phase * 3);
          break;
        case 'motor':
          v = Math.sin(phase + 1.12 * Math.sin(phase * 3.01)) * (0.8 + 0.2 * Math.sin(i * 0.006));
          break;
        case 'bell':
          v = 0.76 * s + 0.23 * Math.sin(phase * 2.71) + 0.13 * Math.sin(phase * 4.13);
          break;
        case 'reed':
          v = 0.84 * s + 0.24 * Math.sin(phase * 3) + 0.1 * Math.sin(phase * 5);
          break;
      }
      data[index] += amp * v;
      phase += TAU * freq / RATE;
      freq *= ratio;
    }
  }

  function noise(t, d, f, g, a, k = 4, attack = 0.001) {
    note(t, d, f, g, a, 'air', k, attack);
  }

  function thump(t, f, gain, d = 0.14) {
    note(t, d, f * 2.32, f * 0.63, gain, 'sine', 4);
    note(t, 0.037, f * 5, f, gain * 0.47, 'pluck', 4, 0.0005);
    noise(t, 0.043, 4150, 1100, gain * 0.45);
  }

  return { sound, note, noise, thump, duration: () => end / RATE };
}
