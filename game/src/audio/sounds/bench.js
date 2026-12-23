// The bench: makes takes a few milliseconds at a time, keeps the ones in use
// and never hands out the same one twice running.
import { loadRecordings } from './recordings.js';
import { Take } from './take.js';
import { take, takesOf } from './takes.js';

const ROOM = 12e6; // samples kept before the oldest go

export function makeBench(ctx) {
  const shelf = new Map();
  const last = new Map();
  const queue = [];
  let kept = 0;
  let loading = false;

  function build(key) {
    const [name, v] = key.split('#');
    const made = take(name, Number(v));
    if (!made) return shelf.set(key, null);
    const buffer = ctx.createBuffer(1, made.data.length, made.rate);
    buffer.getChannelData(0).set(made.data);
    shelf.set(key, buffer);
    kept += made.data.length;
    if (kept >= ROOM) tidy(key);
    return shelf;
  }

  function tidy(fresh) {
    for (const [old, b] of shelf) {
      if (kept < ROOM || old === fresh) return;
      if (b?.pinned) continue;
      shelf.delete(old);
      kept -= b?.length ?? 0;
    }
  }

  return {
    // Recordings arrive a moment later than everything else. What was built
    // before them is built again.
    async load() {
      if (loading || Take.clips || !ctx.decodeAudioData) return;
      loading = true;
      Take.clips = await loadRecordings(ctx);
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
      if (!queue.length) return false;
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
  };
}
