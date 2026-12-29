// The conductor: which mood plays now, and when the next one comes in.
// The mood changes on a bar line, after a small fill: layers that come in start exactly there, those that go fade over it.
// A boss comes in on the next beat, faster, the tune down in his tuba.
import { LAYERS, MIX, OPENS, fill, makeBuses, playStep } from './band.js';
import { FORM, S16, S16_BOSS } from './tune.js';

const { floor, hypot, abs } = Math;

export function makeConductor(L) {
  const H = L.me,
    changes = [], // the last changes of mood: [mood, second, sixteenth, bar]
    opened = new Set(['p1']), // the parts that had their tune from its first bar
    until = LAYERS.map(() => 0), // a layer that goes still plays until then
    live = LAYERS.map(() => false);
  let D = null,
    out = null, // the loudness of all music
    bus = null,
    step = 0,
    first = 0,
    next = 0,
    part = 'p1',
    mood = 'p1',
    mixed = null, // the mood the layers are set to
    forced = null,
    stood = 0,
    restart = false;

  const boss = () =>
    L.foes.some(
      (f) =>
        f.big && f.awake && !f.dead && !f.beaten && !f.over && hypot(f.x - H.x, f.z - H.z) < 26 && abs(f.y - H.y) < 14,
    );
  const where = () => {
    if (forced) return forced;
    if (L.won) return 'home';
    if (boss()) return 'boss';
    const f = L.s.hero.floor?.partId;
    if (f && f !== part) {
      part = f;
      stood = 0;
    }
    if (L.flags.drained) {
      if (L.s.hero.floor?.skin === 'chute') return 'slide';
      return MIX[part] && part !== 'p6' ? 'home' : 'top';
    }
    if (part === 'p6' && H.y > 85) return 'top';
    if (!MIX[part]) return 'secret';
    return stood > 20 ? 'quiet' : part;
  };
  // A new mix, from the time of this very note on. Layers that come in have their first note here, so they may open at once.
  function blend(t) {
    changes.push([mood, +(t - first).toFixed(3), step % 16, floor(step / 16)]);
    if (changes.length > 30) changes.shift();
    const slow = mood === 'quiet' || mixed === 'quiet' ? 0.8 : mood === 'boss' ? 0.05 : 0;
    mixed = mood;
    MIX[mood].forEach((g, k) => {
      bus[LAYERS[k]].gain.setTargetAtTime(g, t, slow || (live[k] ? 0.12 : 0.004));
      if (live[k] && !g) until[k] = t + 1.2;
      live[k] = g > 0;
    });
  }
  // One sixteenth of everything.
  function beat(t) {
    const day = !!L.flags.chute,
      i = step % 16,
      to = where();
    if (restart && i % 4 === 0) {
      restart = false;
      step = 0;
    }
    if (to !== mood) {
      if (step % 16 === 0 || (to === 'boss' && i % 4 === 0)) {
        mood = to;
        if (to === 'boss' || (OPENS.has(to) && !opened.has(to))) step = 0;
        opened.add(to);
      } else if (i === 12 && OPENS.has(to) && OPENS.has(mood)) fill(D, out, t);
    }
    if (mixed !== mood) blend(t);
    const heard = live.map((on, k) => on || t < until[k]);
    playStep(D, bus, step, t, day, mood, heard);
    step = (step + 1) % FORM;
  }
  return {
    changes,
    where,
    get part() {
      return part;
    },
    force(m) {
      forced = m;
    },
    // Down the chute the tune starts anew, by day.
    begin() {
      restart = true;
    },
    stand(dt) {
      stood = H.speed > 0.6 || L.s.hero.state !== 'ground' ? 0 : stood + dt;
    },
    start(desk) {
      D = desk;
      out = D.gain(1, D.music);
      bus = makeBuses(D, out);
      mixed = null;
    },
    startAt(t) {
      next = first = t;
    },
    // Writes everything down that sounds within the next moment.
    play(now) {
      if (next < now - 0.3) next = now + 0.05;
      while (next < now + 0.22) {
        beat(next);
        next += mood === 'boss' ? S16_BOSS : S16;
      }
    },
    loudness(level, now) {
      out.gain.setTargetAtTime(level, now, 0.04);
    },
  };
}
