// The desk behind the browser's rules: silent until the first press, asleep
// while nobody is looking. Whatever was asked for before that is remembered.
import { makeDesk } from './desk.js';

export function makeAudio(options) {
  let ctx = null;
  let desk = null;
  let on = true;
  let scene = null;

  function start() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    if (!ctx) {
      try {
        ctx = new Context();
        desk = makeDesk(ctx, ctx.destination, options);
        desk.loud(on);
        desk.scene(scene);
      } catch {
        // No sound card, or no permission. The game is just as playable.
        ctx = desk = null;
        return;
      }
    }
    if (ctx.state !== 'running') ctx.resume?.()?.catch?.(() => {});
  }

  return {
    start,
    get on() { return on; },
    // The recordings are there. Without a sound card there is nothing to wait for.
    get ready() { return desk?.ready ?? Promise.resolve(); },
    // Where the band is, in seconds, or null while it is not playing.
    get clock() { return ctx?.state === 'running' ? desk.clock() : null; },
    enable(value) {
      on = !!value;
      desk?.loud(on);
    },
    scene(name) {
      scene = name;
      desk?.scene(name);
    },
    wake() {
      if (ctx) start();
    },
    suspend() {
      ctx?.suspend?.()?.catch?.(() => {});
    },
    prepare: (ms) => desk?.prepare(ms),
    play: (name, more) => desk?.play(name, more),
    cue: (e) => desk?.cue(e),
    live: (now) => desk?.live(now),
    pause: (value) => desk?.pause(value),
  };
}
