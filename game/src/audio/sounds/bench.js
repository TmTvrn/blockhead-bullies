// The bench: makes takes a few milliseconds at a time, keeps the ones in use
// and never hands out the same one twice running.
import { loadRecordings } from './recordings.js';
import { Take } from './take.js';
import { making, takesOf } from './takes.js';

const ROOM = 12e6; // samples kept before the oldest go

export function makeBench(ctx) {
  const shelf = new Map();
  const last = new Map();
  const queue = []; // everything, in the order it matters
  const soon = []; // what a sound just played will want next
  let kept = 0;
  let loading = false;
  let half = null; // { key, make }: the take left half made by the last slice
  let turn = false;

  // The line and what was just asked about take turns.
  function next() {
    turn = !turn;
    return (turn ? queue.shift() : soon.shift()) ?? queue.shift() ?? soon.shift();
  }

  // Makes a take, or goes on with it, until the deadline.
  function build(key, until = Infinity) {
    let make = half?.key === key ? half.make : null;
    if (!make) {
      const [name, v] = key.split('#');
      make = making(name, Number(v));
    }
    const made = make(until);
    if (made === undefined) {
      half = { key, make };
      return;
    }
    if (half?.key === key) half = null;
    if (!made) return shelf.set(key, null);
    const buffer = ctx.createBuffer(1, made.data.length, made.rate);
    buffer.getChannelData(0).set(made.data);
    // The loops come back again and again, and are slow to make.
    if (made.loop) buffer.pinned = true;
    shelf.set(key, buffer);
    kept += made.data.length;
    if (kept >= ROOM) tidy(key);
  }

  function tidy(fresh) {
    for (const [old, b] of shelf) {
      if (kept < ROOM || old === fresh) return;
      if (b?.pinned) continue;
      shelf.delete(old);
      kept -= b?.length ?? 0;
    }
  }

  const want = (key) => { if (!soon.includes(key)) soon.push(key); };

  // Another take than `v`, if there is none yet.
  function ahead(name, v, count) {
    const others = Array.from({ length: count }, (_, i) => `${name}#${i}`).filter((_, i) => i !== v);
    if (!others.some((key) => shelf.has(key))) want(others[0]);
  }

  return {
    // Recordings arrive a moment later than everything else. What was built
    // before them is built again.
    async load() {
      if (loading || Take.clips || !ctx.decodeAudioData) return;
      loading = true;
      Take.clips = await loadRecordings(ctx);
      half = null;
      shelf.clear();
      kept = 0;
    },

    // Any take but the last one. If the fresh one is not ready, an older one
    // plays now and the fresh one is made between frames.
    get(name, take) {
      const count = takesOf(name);
      const before = last.get(name) ?? -1;
      let v = take ?? 0;
      if (take === undefined && count > 1) {
        v = Math.floor(Math.random() * (count - 1));
        if (v >= before && before >= 0) v++;
      }
      v %= Math.max(1, count);
      let key = `${name}#${v}`;
      if (!shelf.has(key)) {
        let spare = -1;
        for (let i = 0; i < count; i++) if (i !== before && shelf.has(`${name}#${i}`)) spare = i;
        if (spare >= 0 && take === undefined) {
          want(key);
          v = spare;
          key = `${name}#${v}`;
        } else build(key);
      }
      last.set(name, v);
      // It will not be the same take next time, so another has to be on its
      // way, or it would be made while somebody waits.
      if (count > 1 && take === undefined) ahead(name, v, count);
      const buffer = shelf.get(key);
      // Used again: move it to the young end.
      shelf.delete(key);
      shelf.set(key, buffer);
      return buffer;
    },

    warm(list, takes = 4) {
      for (const name of list) for (let v = 0; v < Math.max(1, Math.min(takes, takesOf(name))); v++) queue.push(`${name}#${v}`);
    },

    // A few milliseconds between frames. True while there is more to do. A long
    // take is made over several calls, so none of them runs much over its time.
    work(budget = 3) {
      if (loading && !Take.clips) return true;
      const stop = performance.now() + budget;
      while (performance.now() < stop) {
        // What is in line never pushes out what was made before it: that was
        // ahead of it because it matters more. Only a sound asked for does.
        if (kept >= ROOM) queue.length = 0;
        const key = half?.key ?? next();
        if (key === undefined) break;
        if (!shelf.has(key)) build(key, stop);
      }
      return !!half || soon.length > 0 || queue.length > 0;
    },

    clear() {
      shelf.clear();
      queue.length = 0;
      soon.length = 0;
      half = null;
      kept = 0;
    },
  };
}
