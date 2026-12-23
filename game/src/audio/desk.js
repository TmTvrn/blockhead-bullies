// The mixing desk: the band, the sounds, and the few levels that have to be
// right between them. A desk works on any context, so a film can be mixed
// offline with the very same one the game plays through.
import { makeSounds } from './sounds/sounds.js';

const LOUD = 0.72;
// How loud the band is against the sounds. In a film it leads.
const BAND = { play: 0.5, film: 0.9 };
// What the band plays on top when something happens.
const STINGS = { checkpoint: 'checkpoint', humFree: 'free', secret: 'secret', bossKO: 'ko', act: 'act', entrance: 'entrance' };

export function makeDesk(ctx, out = ctx.destination, { makeMusic = null } = {}) {
  const master = ctx.createGain();
  const limit = ctx.createDynamicsCompressor();
  for (const [k, v] of Object.entries({ threshold: -9, knee: 6, ratio: 14, attack: 0.002, release: 0.1 })) limit[k].value = v;
  master.gain.value = LOUD;
  master.connect(limit).connect(out);
  // While the game is paused the band plays on next door.
  const wall = ctx.createBiquadFilter();
  wall.type = 'lowpass';
  wall.frequency.value = 20000;
  const band = ctx.createGain();
  let level = BAND.play;
  band.gain.value = level;
  band.connect(wall).connect(master);

  const music = makeMusic?.(ctx, band) ?? null;
  const sounds = makeSounds(ctx, master, { key: () => music?.key() ?? null, onDuck: (depth, hold) => music?.duck(1 - depth, hold) });
  const ready = sounds.load();
  let scene = null;
  let paused = false;

  return {
    ready,
    prepare: (ms) => sounds.work(ms),
    play: (name, more) => sounds.play(name, more),
    cue(e) {
      sounds.play(e.type, e);
      if (STINGS[e.type]) music?.sting(STINGS[e.type], { who: e.who || e.kind, n: e.power });
    },
    // Once a frame, with everything either of them wants to know.
    live(now) {
      sounds.live(now);
      music?.live(now);
    },
    scene(name) {
      if (name === scene) return;
      scene = name;
      level = name === 'trailer' ? BAND.film : BAND.play;
      band.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
      if (name) music?.play(name);
      else music?.stop(0.6);
    },
    clock: () => music?.time() ?? null,
    pause(on) {
      if (on === paused) return;
      paused = on;
      const t = ctx.currentTime;
      wall.frequency.setTargetAtTime(on ? 480 : 20000, t, 0.05);
      band.gain.setTargetAtTime(on ? level / 2 : level, t, 0.05);
      if (on) sounds.stop();
    },
    loud(on) {
      master.gain.setTargetAtTime(on ? LOUD : 0, ctx.currentTime, 0.01);
    },
    dispose() {
      music?.stop(0);
      sounds.dispose();
      for (const n of [master, limit, wall, band]) n.disconnect();
    },
  };
}
