// What the air is full of: wind, works and machines that run on and on, and now
// and then something from over there.
import { clamp01, clampSym } from '../../core/math.js';
import { LOOPS } from './book.js';
import { semis } from './signal.js';

// Act by act: loops, how much of a hall it is, then [sound, every so many seconds].
const PLACES = [
  { wind: 0.5, meadow: 1, works: 0, wet: 0.1, far: [['far:bird', 5], ['far:bloop', 6], ['far:trill', 13], ['far:rustle', 9]] },
  { wind: 0.6, meadow: 0.8, works: 0.1, wet: 0.12, far: [['far:bird', 7], ['far:bloop', 9], ['far:rustle', 10], ['far:hammer', 14], ['far:chain', 17]] },
  { wind: 0.8, meadow: 0.25, works: 0.35, wet: 0.2, far: [['far:crane', 11], ['far:chain', 9], ['far:hammer', 9], ['far:bird', 16], ['far:whistle', 31]] },
  { wind: 0.4, meadow: 0, works: 1, wet: 0.32, far: [['far:hammer', 6], ['far:anvil', 8], ['far:groan', 13], ['far:steam', 9], ['far:whistle', 26], ['far:crane', 15]] },
  { wind: 1.4, meadow: 0, works: 0.3, wet: 0.1, far: [['far:groan', 11], ['far:chain', 8], ['far:horn', 24], ['far:trill', 21]] },
  { wind: 0.9, meadow: 0, works: 0.8, wet: 0.4, far: [['far:groan', 8], ['far:hammer', 8], ['far:anvil', 11], ['far:horn', 21], ['far:steam', 12]] },
];
const REACH = 26; // metres at which a machine is first heard
// A rolling saw is danger and not scenery: heard only close by, so that it says so.
const REACHES = { roller: 15 };
// Seconds a level takes to follow. What moves fast cannot wait half a second.
const QUICK = { rush: 0.12, roller: 0.08 };
const IDLE = 4; // seconds a silent loop is kept, in case it comes back

// Leads a dial to wherever it is told, every frame, and lets go of it once it is there.
function follow(dial, time) {
  let goal = NaN, since = 0;
  return (to, t) => {
    if (to !== goal) { goal = to; since = t; }
    else if (t - since > time * 10) return;
    dial.setTargetAtTime(to, t, time);
  };
}

export function makeBed(ctx, mixer, { roll, ear }) {
  const loops = new Map();
  // The nearest machine of each kind, so never more than one voice for each. The
  // records stay, only what is in them changes.
  const nearest = new Map(['prop', 'saw', 'roller', 'winch', 'engine', 'furnace'].map((kind) => [kind, { one: null, reach: REACH }]));
  const due = [];
  const hall = follow(mixer.hall, 0.6);
  let where = null;

  function arrive(place, t) {
    where = place;
    where.far.forEach(([, every], i) => { due[i] = t + every * (0.25 + 0.75 * roll()); });
  }

  function loop(name, level, rate = 1, side = 0) {
    const t = ctx.currentTime;
    let l = loops.get(name);
    if (!l) {
      if (level < 0.02) return;
      const on = mixer.loop(name, roll() * LOOPS[name][1] * 0.8);
      l = { on, level: 0, idle: 0, pan: follow(on.pan, 0.1), rate: follow(on.rate, 0.2) };
      loops.set(name, l);
    }
    if (Math.abs(level - l.level) > 0.01 || (level === 0 && l.level)) {
      l.level = level;
      l.on.gain.setTargetAtTime(level, t, QUICK[name] ?? 0.5);
    }
    l.pan(clampSym(side, 1) * 0.8, t);
    l.rate(rate, t);
    if (level > 0) l.idle = t;
    else if (t - l.idle > IDLE) end(name, l);
  }

  function end(name, l) {
    const t = ctx.currentTime;
    loops.delete(name);
    l.on.gain.setTargetAtTime(0, t, 0.04);
    l.on.stop(t + 0.25);
  }

  function machines(list) {
    for (const [kind, near] of nearest) { near.one = null; near.reach = REACHES[kind] ?? REACH; }
    if (list) for (const m of list) {
      const near = nearest.get(m.kind);
      if (!near) continue;
      const d = Math.hypot(m.x - ear.x, (m.y ?? ear.y) - ear.y, m.z - ear.z);
      if (d < near.reach) { near.reach = d; near.one = m; }
    }
    for (const [kind, { one, reach }] of nearest) {
      if (one) loop(kind, (1 - reach / (REACHES[kind] ?? REACH)) ** 1.5, 1 + 0.25 * ((one.load ?? 0.5) - 0.5), (one.x - ear.x) / 13);
      else loop(kind, 0);
    }
  }

  function farAway(t, quiet) {
    for (let i = 0; i < where.far.length; i++) {
      if (t < due[i]) continue;
      const [name, every] = where.far[i];
      due[i] = t + every * (0.5 + roll());
      if (quiet) continue;
      mixer.sound(name, { gain: 0.65 + 0.35 * roll(), rate: semis((roll() - 0.5) * 4), pan: roll() * 2 - 1, dist: 12 + 14 * roll(), bus: 'bed', group: 'far', prio: 0, send: 0.35 });
    }
  }

  return {
    // Every frame. Everything is optional: act 0..5, height in metres,
    // works 0..1, speed 0..1, freed 0..1, flow 0..1,
    // machines [{ kind, x, y, z, load }].
    live(now) {
      const t = ctx.currentTime;
      const place = PLACES[Math.min(PLACES.length - 1, Math.max(0, Math.round(now.act ?? 0)))];
      if (place !== where) arrive(place, t);
      hall(where.wet, t);
      const high = clamp01((now.height ?? 0) / 40);
      loop('wind', where.wind * (0.6 + 0.8 * high), 0.9 + 0.25 * high);
      loop('meadow', where.meadow * (0.4 + 0.6 * (now.freed ?? 1)));
      loop('works', where.works * (now.works ?? 1) * 0.8);
      // The scarf and the air past his ears.
      const speed = clamp01(now.speed ?? 0), flow = clamp01(now.flow ?? 0);
      loop('rush', speed ** 2 * (0.9 + 0.7 * flow), 0.8 + 0.4 * speed + 0.15 * flow);
      machines(now.machines);
      farAway(t, now.quiet);
    },
    stop() {
      for (const [name, l] of loops) end(name, l);
      where = null;
    },
  };
}
