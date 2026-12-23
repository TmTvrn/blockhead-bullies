// The few real recordings, unpacked by the browser: name -> { data, rate }.
import { CLIPS } from './clips.js';

const QUIET = 0.03;

async function decode(ctx, text) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const buffer = await ctx.decodeAudioData(bytes.buffer);
  const all = buffer.getChannelData(0);
  let at = 0;
  while (at < all.length && Math.abs(all[at]) < QUIET) at++;
  // A copy: the encoder's silence in front would make every hit late.
  return { data: all.slice(Math.max(0, at - 24)), rate: buffer.sampleRate };
}

export async function loadRecordings(ctx) {
  const clips = {};
  await Promise.all(Object.entries(CLIPS).map(async ([name, text]) => {
    try {
      clips[name] = await decode(ctx, text);
    } catch {
      // Without this one the synthetic layers stand alone.
    }
  }));
  return clips;
}
