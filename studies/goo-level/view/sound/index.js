// Sound and music, every note made by code. Bouncy, wet, plasticky. Starts with the first press (wake), goes silent with toggle().
//   ctx.sound.play('boing', x, y, z, loudness = 1, pitch = 1)    names: voices.js. Events of the level call them by themselves (cues.js).
//   ctx.sound.mood('boss' | 'secret' | null)                     otherwise the mood comes from the part he is in; layers fade in from part to part
//   ctx.sound.now                                                the mood that plays
//   go.mods.sound.changes                                        the last changes of mood, [mood, second, sixteenth, bar]
//   await go.mods.sound.test()                                   plays everything into an OfflineAudioContext: { peak, bad, list }; levels() measures as the ear hears
// desk.js the instruments · voices.js every sound · cues.js, listen.js what calls them · tune.js the notes · band.js who plays them
// conductor.js which mood when · surroundings.js what goes on by itself · measure.js tests
// The little ones have nothing to do with the music: a knock on the glass or a squeak shows the way to a hidden one, a happy squeak when he is free.
import { makeDesk } from './desk.js';
import { VOICES } from './voices.js';
import { makeConductor } from './conductor.js';
import { makeSurroundings } from './surroundings.js';
import { listen } from './listen.js';
import { test, levels, record } from './measure.js';

const { min, max, hypot } = Math;

export default function (ctx) {
  const { L } = ctx,
    H = L.me,
    last = {}, // when each voice was heard
    conductor = makeConductor(L),
    surroundings = makeSurroundings(L, play);
  let D = null,
    on = true,
    ducked = 0, // how long the music still steps back, and how far
    low = 0.12,
    level = 1;

  function wake() {
    if (D) {
      if (D.ac.state === 'suspended' && on) D.ac.resume();
      return;
    }
    const Card = window.AudioContext || window.webkitAudioContext;
    if (!Card) return;
    try {
      const ac = new Card({ latencyHint: 'interactive' });
      D = makeDesk(ac, ac.destination);
      conductor.start(D);
      surroundings.start(D);
      conductor.startAt(ac.currentTime + 0.15);
    } catch {
      D = null;
    }
  }
  // Left -0.75 to right 0.75, as the camera sees it.
  const side = (dx, dy, dz) => {
    const e = ctx.camera.matrixWorld.elements;
    return max(-0.75, min(0.75, (dx * e[0] + dy * e[1] + dz * e[2]) / 14));
  };
  function play(name, x, y, z, g = 1, p = 1) {
    if (!D || !on || !VOICES[name]) return;
    const ac = D.ac,
      t = ac.currentTime;
    if (ac.state !== 'running' || t - (last[name] ?? -9) < 0.045) return;
    let far = 0,
      pan = 0;
    if (x !== undefined) {
      const dx = x - H.x,
        dy = (y ?? H.y) - H.y,
        dz = (z ?? H.z) - H.z;
      far = hypot(dx, dy * 1.3, dz);
      if (far > 46) return;
      pan = side(dx, dy, dz);
    }
    last[name] = t;
    const v = ac.createGain(),
      s = ac.createStereoPanner?.();
    v.gain.value = g / (1 + (far / 13) ** 2);
    if (s) {
      s.pan.value = pan;
      v.connect(s);
      s.connect(D.fx);
    } else v.connect(D.fx);
    VOICES[name](D, v, t + 0.003, p);
    const forget = () => {
      v.disconnect();
      s?.disconnect();
    };
    setTimeout(forget, name === 'drain' ? 9000 : 4500);
  }
  const duck = (time, to = 0.12) => {
    low = ducked > 0 ? min(low, to) : to;
    ducked = max(ducked, time);
  };
  listen(ctx, { play, duck, conductor });
  addEventListener('visibilitychange', () => {
    if (!D) return;
    if (document.hidden) D.ac.suspend();
    else if (on) D.ac.resume();
  });
  return {
    play,
    wake,
    test,
    levels,
    record,
    changes: conductor.changes,
    mood: conductor.force,
    get now() {
      return conductor.where();
    },
    toggle() {
      wake();
      on = !on;
      if (D) {
        D.master.gain.setTargetAtTime(on ? 0.95 : 0, D.ac.currentTime, 0.03);
        if (on) D.ac.resume();
      }
      return on;
    },
    tick(dt, t) {
      conductor.stand(dt);
      if (!D || !on || D.ac.state !== 'running') return;
      const now = D.ac.currentTime,
        menu = document.body.classList.contains('menu');
      ducked = max(0, ducked - dt);
      level += ((ducked > 0 ? low : menu ? 0.45 : 1) - level) * min(1, dt * 3);
      conductor.play(now);
      conductor.loudness(level, now);
      surroundings.tick(dt, t, now, menu);
    },
  };
}
