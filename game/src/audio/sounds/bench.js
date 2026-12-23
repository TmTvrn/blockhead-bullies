// Turns recipes into takes, keeps the ones in use, never hands out the same
// take twice running.
import { DESK, FAR, FOLEY, PLACE } from './foley.js';
import { moodsOf, SPEAKERS, utter } from './speakers.js';
import { CLIPS } from './clips.js';
import { Take } from './synth.js';

const BOOK = { ...FOLEY, ...FAR, ...DESK };
const LINES = 3; // takes of every voice line
const ROOM = 12e6; // samples kept before the oldest go

export const takesOf = (name) => (name.startsWith('voice:') ? LINES : BOOK[name]?.[2] ?? 0);
export const tunedTo = (name) => BOOK[name]?.[4];
export const names = () => [
  ...Object.keys(BOOK),
  ...Object.keys(SPEAKERS).flatMap((who) => moodsOf(who).map((mood) => `voice:${who}:${mood}`)),
];

const salt = (name) => [...name].reduce((n, c) => (n * 33 + c.charCodeAt(0)) % 1000003, 5);

export function take(name, v = 0) {
  if (name.startsWith('voice:')) {
    const [, who, mood] = name.split(':');
    return utter(who, mood, v);
  }
  const loop = PLACE[name];
  if (loop) {
    const k = new Take(loop[1], salt(name));
    loop[2](k);
    return k.loop(loop[0]);
  }
  const r = BOOK[name];
  if (!r) return null;
  const k = new Take(r[1], salt(name) * 16 + v);
  r[3](k, v);
  return k.done(r[0]);
}

export function makeBench(ctx) {
  const shelf = new Map();
  const last = new Map();
  const queue = [];
  let kept = 0;
  let loading = false;

  function build(key) {
    const [name, v] = key.split('#');
    const made = take(name, Number(v));
    if (!made) { shelf.set(key, null); return null; }
    const buffer = ctx.createBuffer(1, made.data.length, made.rate);
    buffer.getChannelData(0).set(made.data);
    shelf.set(key, buffer);
    kept += made.data.length;
    for (const [old, b] of shelf) {
      if (kept < ROOM || old === key) break;
      if (b?.pinned) continue;
      shelf.delete(old);
      kept -= b?.length ?? 0;
    }
    return buffer;
  }

  const bench = {
    // Recordings arrive a moment later than everything else. What was built
    // before them is built again.
    async load() {
      if (loading || Take.clips || !ctx.decodeAudioData) return;
      loading = true;
      const clips = {};
      await Promise.all(Object.entries(CLIPS).map(async ([name, text]) => {
        try {
          const raw = atob(text);
          const bytes = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
          const buffer = await ctx.decodeAudioData(bytes.buffer);
          const all = buffer.getChannelData(0);
          let at = 0;
          while (at < all.length && Math.abs(all[at]) < 0.03) at++;
          // A copy: the encoder's silence in front would make every hit late.
          clips[name] = { data: all.slice(Math.max(0, at - 24)), rate: buffer.sampleRate };
        } catch {
          // Without this one the synthetic layers stand alone.
        }
      }));
      Take.clips = clips;
      shelf.clear();
      kept = 0;
    },

    // Any take but the last one. If the fresh one is not ready, an older one
    // plays now and the fresh one is made between frames.
    get(name, want) {
      const count = takesOf(name);
      const before = last.get(name) ?? -1;
      let v = want ?? 0;
      if (want === undefined && count > 1) {
        v = Math.floor(Math.random() * (count - 1));
        if (v >= before && before >= 0) v++;
      }
      v %= Math.max(1, count);
      let key = `${name}#${v}`;
      if (!shelf.has(key)) {
        let spare = -1;
        for (let i = 0; i < count; i++) if (i !== before && shelf.has(`${name}#${i}`)) spare = i;
        if (spare >= 0 && want === undefined) {
          if (!queue.includes(key)) queue.push(key);
          v = spare;
          key = `${name}#${v}`;
        } else build(key);
      }
      last.set(name, v);
      const buffer = shelf.get(key);
      // Used again: move it to the young end.
      shelf.delete(key);
      shelf.set(key, buffer);
      return buffer;
    },

    warm(list, takes = 4) {
      for (const name of list) for (let v = 0; v < Math.max(1, Math.min(takes, takesOf(name))); v++) queue.push(`${name}#${v}`);
    },

    // A few milliseconds between frames. True while there is more to do.
    work(budget = 3) {
      if (loading && !Take.clips) return true;
      const stop = performance.now() + budget;
      while (queue.length && performance.now() < stop) {
        const key = queue.shift();
        if (!shelf.has(key)) build(key);
      }
      return queue.length > 0;
    },

    clear() {
      shelf.clear();
      queue.length = 0;
      kept = 0;
    },
    get size() { return kept; },
  };
  return bench;
}
