// The recordings, unpacked once, and which one suits a note.
import { BAND } from './band.js';
import { BYTES, ZONES } from './bank.js';
import { fromText, unpack } from './brr.js';

export function makeSamples(ctx) {
  const bytes = fromText(BYTES);
  const bank = new Map();
  for (const [name, at, count, rate, root, loop, length, tau, hold] of ZONES) {
    const buffer = ctx.createBuffer(1, count, rate);
    unpack(bytes, at, count, buffer.getChannelData(0));
    if (!bank.has(name)) bank.set(name, []);
    bank.get(name).push({ buffer, root, tau, hold, from: loop / rate, to: (loop + length) / rate, looped: length > 0 });
  }

  return {
    drum: (name) => bank.get(name)[0],
    // Samples stretch down better than up.
    zone(name, pitch) {
      let best = null, least = Infinity;
      for (const n of BAND[name].zones ?? [name]) for (const z of bank.get(n)) {
        const d = pitch > z.root ? (pitch - z.root) * 1.3 : z.root - pitch;
        if (d < least) { least = d; best = z; }
      }
      return best;
    },
  };
}
