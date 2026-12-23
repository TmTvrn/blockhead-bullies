// The booth. Takes what happened, finds the sound, places it in the picture
// and keeps a big fight readable.
import { CUES, GAPS, STINGERS } from './cues.js';
import { makeBench, names, tunedTo } from './bench.js';
import { SPEAKERS } from './cast.js';
import { PLACE } from './foley.js';
import { dice, semis } from './synth.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const E_DORIAN = { root: 4, scale: [0, 2, 3, 5, 7, 9, 10], beat: 0.5 };
const VOICES = 26; // sounds at once, all told
const GROUPS = { voice: 6, foot: 3, far: 3, gag: 4, bloom: 14 };
const ALIAS = { bruiser: 'king', fist: 'king', crane: 'bolt' };
const FIRST = [
  'whoosh', 'connect', 'pop', 'jump', 'land:land:soft', 'step:land', 'dock', 'note', 'clap', 'caught', 'shine', 'handup', 'hurt', 'grab', 'zip', 'bounce', 'heavy', 'bits', 'crate',
  'ui:move', 'ui:select', 'ui:back', 'ui:tick', 'ui:stamp', 'ui:slam', 'voice:pip:hah', 'voice:pip:hup', 'voice:pip:hurt', 'voice:hum:whimper', 'voice:hum:joy', 'voice:hum:squeak',
  'voice:boing:notice', 'petal', 'voice:hum:ooh', 'blossom', 'voice:boing:yelp', 'voice:boing:ko', 'voice:bonk:notice', 'voice:bonk:laugh', 'voice:bonk:yelp', 'voice:bonk:ko', 'voice:queen:hoho',
];

// These take longest to make, so they are made while nobody is moving.
const LONG = ['raspberry', 'uproot', 'hatSlide', 'gale', 'rumble', 'loom', 'leak', 'feedback', 'massive', 'voice:oom:breath', 'voice:oom:yawn', 'voice:oom:sneeze', 'voice:oom:inhale', 'voice:oom:stir'];

// What the air is full of, act by act: loops, then [sound, every so many seconds].
const PLACES = [
  { wind: 0.5, meadow: 1, works: 0, wet: 0.1, far: [['far:bird', 5], ['far:bloop', 6], ['far:trill', 13], ['far:rustle', 9]] },
  { wind: 0.6, meadow: 0.8, works: 0.1, wet: 0.12, far: [['far:bird', 7], ['far:bloop', 9], ['far:rustle', 10], ['far:hammer', 14], ['far:chain', 17]] },
  { wind: 0.8, meadow: 0.25, works: 0.35, wet: 0.2, far: [['far:crane', 11], ['far:chain', 9], ['far:hammer', 9], ['far:bird', 16], ['far:whistle', 31]] },
  { wind: 0.4, meadow: 0, works: 1, wet: 0.32, far: [['far:hammer', 6], ['far:anvil', 8], ['far:groan', 13], ['far:steam', 9], ['far:whistle', 26], ['far:crane', 15]] },
  { wind: 1.4, meadow: 0, works: 0.3, wet: 0.1, far: [['far:groan', 11], ['far:chain', 8], ['far:horn', 24], ['far:trill', 21]] },
  { wind: 0.9, meadow: 0, works: 0.8, wet: 0.4, far: [['far:groan', 8], ['far:hammer', 8], ['far:anvil', 11], ['far:horn', 21], ['far:steam', 12]] },
];
const MACHINES = new Set(['prop', 'saw', 'winch', 'engine', 'furnace']);

export function makeSounds(ctx, out, { key = () => E_DORIAN, onDuck = null, seed = 1 } = {}) {
  const bench = makeBench(ctx);
  const roll = dice(seed + 77);
  const node = (gain, to) => {
    const g = ctx.createGain();
    g.gain.value = gain;
    g.connect(to);
    return g;
  };
  const master = node(1, out);
  const buses = { fx: node(1, master), voice: node(1, master), bed: node(1, master) };
  const wet = node(0.15, master);
  let room = null;
  if (ctx.createConvolver) {
    // A yard with iron walls: a few hard slaps, then a short dull tail.
    room = ctx.createConvolver();
    const n = Math.round(ctx.sampleRate * 0.9);
    const ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      const r = dice(40 + c);
      let low = 0;
      for (let i = 0; i < n; i++) {
        const s = i / ctx.sampleRate;
        low += (0.5 - 0.4 * s) * ((r() * 2 - 1) - low);
        d[i] = s < 0.02 ? 0 : low * Math.exp(-s * 6.5) * 0.06;
      }
      for (let i = 0; i < 5; i++) d[Math.floor(ctx.sampleRate * (0.03 + 0.045 * i + 0.013 * r()))] += 0.3 * 0.62 ** i * (i % 2 ? -1 : 1);
    }
    room.normalize = false;
    room.buffer = ir;
    room.connect(wet);
  }

  const live = new Set();
  const loops = new Map();
  const last = new Map();
  const talking = new Map();
  const due = new Map();
  const near = [];
  const ear = { x: 0, y: 0, z: 0 };
  let where = null, act = -1, streak = 0, streakAt = -9, recent = 0, recentAt = 0;

  const now = () => ctx.currentTime;

  // The note `step` places up the chord (or the scale) from `base`.
  function pitch(step, base, scale = false) {
    const k = key() ?? E_DORIAN;
    const set = scale ? pentatonic(k.scale) : k.chord?.length > 2 ? k.chord : [k.scale[0], k.scale[2], k.scale[4]];
    const tones = [...new Set(set.map((s) => (((k.root + s) % 12) + 12) % 12))].sort((a, b) => a - b);
    let start = 0, best = 99;
    // The first step is the chord tone nearest to where the sound likes to sit.
    for (let m = base - 6; m <= base + 6; m++) {
      if (tones.includes(((m % 12) + 12) % 12) && Math.abs(m - base) < best) { best = Math.abs(m - base); start = m; }
    }
    const at = tones.indexOf(((start % 12) + 12) % 12) + step;
    const turn = Math.floor(at / tones.length);
    return start - tones[tones.indexOf(((start % 12) + 12) % 12)] + turn * 12 + tones[((at % tones.length) + tones.length) % tones.length];
  }

  function drop(v, fade = 0.02) {
    live.delete(v);
    const t = now();
    v.gain.gain.cancelScheduledValues?.(t);
    v.gain.gain.setTargetAtTime(0, t, fade / 3);
    try { v.src.stop(t + fade); } catch { /* it had already ended */ }
  }

  // Room for one more: the least important, longest running one makes way.
  function admit(group, prio) {
    const limit = GROUPS[group] ?? VOICES;
    let same = 0, worst = null, worstOf = null;
    for (const v of live) {
      if (!worst || v.prio < worst.prio) worst = v;
      if (v.group === group) { same++; if (!worstOf || v.prio < worstOf.prio) worstOf = v; }
    }
    if (same >= limit) {
      if (worstOf.prio > prio) return false;
      drop(worstOf);
    } else if (live.size >= VOICES) {
      if (worst.prio > prio) return false;
      drop(worst);
    }
    return true;
  }

  function sound(name, { gain = 1, rate = 1, delay = 0, pan = 0, dist = 0, bus = 'fx', group = 'fx', prio = 3, take, send = 0, choke } = {}) {
    // Far things are quiet AND dull. Beyond earshot they are not made at all.
    const level = gain / (1 + Math.max(0, dist - 11) / 9);
    if (level < 0.02 || (dist > 60 && prio < 9)) return null;
    if (!admit(group, prio)) return null;
    const buffer = bench.get(name, take);
    if (!buffer) return null;
    if (choke) hush(choke);
    const t = now() + delay;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = clamp(rate, 0.25, 4);
    const g = ctx.createGain();
    g.gain.value = level;
    let tail = src;
    if (dist > 14 && ctx.createBiquadFilter) {
      const dull = ctx.createBiquadFilter();
      dull.type = 'lowpass';
      dull.frequency.value = clamp(15000 / (1 + (dist - 14) / 7), 900, 15000);
      dull.Q.value = 0.3;
      tail.connect(dull);
      tail = dull;
    }
    tail.connect(g);
    tail = g;
    if (ctx.createStereoPanner && Math.abs(pan) > 0.02) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1) * 0.72;
      tail.connect(p);
      tail = p;
    }
    tail.connect(buses[bus]);
    let echo = null;
    if (room && send > 0.01) {
      echo = ctx.createGain();
      echo.gain.value = send + Math.min(0.4, dist / 60);
      tail.connect(echo).connect(room);
    }
    const v = { src, gain: g, prio, group, choke };
    src.onended = () => {
      live.delete(v);
      src.disconnect?.(); g.disconnect?.(); tail.disconnect?.(); echo?.disconnect?.();
    };
    live.add(v);
    src.start(t);
    return v;
  }

  function hush(tag) {
    for (const v of live) if (v.choke === tag) drop(v, 0.03);
  }

  // The event being played, and where it is from here.
  let e = null, pan = 0, dist = 0;

  // Everybody steps back for a moment. A blow a long way off, or the same one
  // again and again, asks for less, or the band would pump along with it. And
  // a quick one never cuts a long one short.
  const down = { depth: 1, until: 0, tired: new Map() };
  function duck(depth, hold) {
    const t = now();
    if (hold < 0.6 && e) {
      const [seen, times] = down.tired.get(e.type) ?? [-9, 0];
      const again = t - seen < 3 ? times + 1 : 0;
      down.tired.set(e.type, [t, again]);
      depth = 1 - (1 - depth) * clamp(1.2 - dist / 20, 0, 1) * 0.6 ** again;
      if (depth > 0.9) return;
    }
    if (t < down.until) {
      depth = Math.min(depth, down.depth);
      hold = Math.max(hold, down.until - t);
    }
    down.depth = depth;
    down.until = t + hold;
    for (const [name, to] of [['bed', depth * 0.7], ['voice', 0.4 + 0.6 * depth]]) {
      const g = buses[name].gain;
      g.cancelScheduledValues?.(t);
      g.setTargetAtTime(name === 'voice' && hold > 0.6 ? 1 : to, t, 0.012);
      g.setTargetAtTime(1, t + hold, 0.16);
    }
    onDuck?.(depth, hold);
  }

  // One event's helper. It is reused, so nothing may keep it.
  const booth = {
    get combo() { return Math.max(1, streak); },
    chance: (p) => (e?.sure ? true : roll() < p),
    streak(n) {
      if (!n) { streak = 0; return; }
      const t = now();
      if (t - streakAt < 0.05) return;
      // It climbs to the top of the ladder, then plays about on the last rungs.
      streak = t - streakAt < 1.5 ? (streak < 8 ? streak + 1 : 6) : 1;
      streakAt = t;
    },
    hit(name, { gain = 1, bend, tune, delay = 0, prio = 3, group = 'fx', take, wet: send = 0.1, choke, side = 0, carry = 1 } = {}) {
      const rate = tune ? semis(pitch(tune[0], tune[1], tune[2]) - tunedTo(name)) : semis((bend ?? 0) + (roll() - 0.5) * 0.9);
      // A crowd of quiet things must not add up to one loud thing.
      const thin = prio >= 7 ? 1 : 1 / Math.sqrt(1 + Math.max(0, recent - 2) * 0.35);
      return sound(name, { gain: gain * thin * (e?.gain ?? 1) * (0.94 + 0.12 * roll()), rate, delay, pan: clamp(pan + side, -1, 1), dist: dist * carry, prio, group, take, send, choke });
    },
    say(who, mood, opts = {}) {
      return speak(who, mood, { id: e?.id, ...opts, pan: clamp(pan + (opts.side ?? 0), -1, 1), dist: dist * (opts.carry ?? 1) });
    },
    gang(mood, count = 3) {
      const crew = ['bonk', 'rotor', 'timber', 'saw', 'boing', 'builder', 'thud', 'bomb'];
      const from = Math.floor(roll() * crew.length);
      for (let i = 0; i < count; i++) {
        speak(crew[(from + i * 3) % crew.length], i && mood === 'laugh' && roll() < 0.4 ? 'belly' : mood, {
          pan: clamp(pan + (i / Math.max(1, count - 1) - 0.5) * 0.9, -1, 1), dist: dist + i, delay: i * 0.13 + roll() * 0.12, gain: 0.85 / Math.sqrt(1 + i * 0.35), id: `gang${i}`,
        });
      }
    },
    crowdNear(mood, delay) {
      // Whoever spoke last is still around.
      const who = [...talking.keys()].reverse().find((id) => SPEAKERS[talking.get(id).who]?.gait && now() - talking.get(id).at < 12);
      if (who !== undefined) speak(talking.get(who).who, mood, { delay, pan: talking.get(who).pan, dist: talking.get(who).dist, id: who });
    },
    stinger,
    duck,
    hush,
    // A Hum is free and the ground answers: flowers open in a ring that runs
    // outward, each one a note up the chord, while his friends hold it for him.
    // The more are free, the longer the run and the fuller the choir.
    bloom(freed = 1) {
      const petals = 9 + Math.min(5, freed);
      let at = 0.16;
      for (let i = 0; i < petals; i++) {
        const x = i / (petals - 1);
        const wing = i % 2 ? 1 : -1;
        booth.hit('petal', { tune: [i < 11 ? i : 20 - i, 65, true], delay: at, gain: 0.95 - 0.5 * x, side: wing * (0.1 + 0.8 * x), wet: 0.25 + 0.45 * x, prio: 7, group: 'bloom' });
        at += 0.062 + 0.075 * x * x;
      }
      for (let i = 0; i < Math.min(4, 2 + Math.floor(freed / 3)); i++) {
        speak('hum', 'ooh', { note: pitch(i, 64), delay: 0.22 + i * 0.09, gain: 0.8, pan: clamp(pan + [-0.35, 0.35, -0.7, 0.7][i], -1, 1), dist: dist * 0.6, id: `choir${i}`, prio: 6, wet: 0.6 });
      }
      booth.hit('blossom', { tune: [0, 53], delay: 0.1, prio: 6, wet: 0.4 });
      booth.hit('shine', { tune: [petals % 5, 88], delay: at + 0.05, gain: 0.4, prio: 6, wet: 0.7 });
    },
  };

  function speak(name, mood, { gain = 1, delay = 0, bend = 0, note, pan: side = 0, dist: d = 0, id = name, prio = 5, force = false, take, wet: send = 0.12 } = {}) {
    const who = SPEAKERS[name] ? name : ALIAS[name] ?? 'builder';
    const line = `voice:${who}:${known(who, mood)}`;
    const t = now() + delay;
    const said = talking.get(id);
    // One mouth, one line at a time. Pain and fury may interrupt.
    if (said && said.until > t) {
      if (!force && said.prio >= prio) return null;
      if (said.voice && live.has(said.voice)) drop(said.voice, 0.04);
    }
    let rate;
    if (who === 'hum') {
      // His own note, or any note of the chord that nobody near is singing.
      const own = note ?? pitch(Math.floor(roll() * 5), 69);
      rate = semis(own - 69 + bend);
      // Tiny throats stay tiny: only the pitch path moves, never too far.
      while (rate > 1.95) rate /= 2;
      while (rate < 0.8) rate *= 2;
      rate *= 1 + (roll() - 0.5) * 0.006;
    } else {
      // Two of a kind are brothers, not twins.
      let salt = 3;
      for (const c of String(id)) salt = (salt * 31 + c.charCodeAt(0)) % 9973;
      const brother = id === name ? 0 : (salt % 7) / 3 - 1;
      rate = semis(bend + brother * 1.3 + (roll() - 0.5) * 0.8);
    }
    const v = sound(line, { gain, rate, delay, pan: side, dist: d, bus: 'voice', group: who === 'pip' ? 'fx' : 'voice', prio, take, send });
    if (v) talking.set(id, { who, voice: v, at: t, until: t + v.src.buffer.length / v.src.buffer.sampleRate / rate, prio, pan: side, dist: d });
    if (talking.size > 40) talking.delete(talking.keys().next().value);
    return v;
  }

  function stinger(name, delay = 0) {
    const k = key() ?? E_DORIAN;
    const beat = clamp(k.beat ?? 0.5, 0.32, 0.62);
    for (const [at, step, base, who, gain] of STINGERS[name] ?? []) {
      const inst = `pit:${who}`;
      const own = tunedTo(inst);
      sound(inst, { gain, delay: delay + at * beat, rate: own ? semis(pitch(step, base) - own) : 1, prio: 9, send: 0.25 });
    }
  }

  function place(event) {
    if (Number.isFinite(event.x) && !Number.isFinite(event.pan)) {
      const dx = event.x - ear.x, dy = (event.y ?? ear.y) - ear.y, dz = (event.z ?? ear.z) - ear.z;
      dist = event.dist ?? Math.hypot(dx, dy, dz);
      pan = clamp(dx / 13, -1, 1);
    } else {
      pan = event.pan ?? 0;
      dist = event.dist ?? 0;
    }
  }

  const sounds = {
    // Ask for the recordings and get the common sounds ready.
    load() {
      const ready = bench.load();
      bench.warm(FIRST, 2);
      bench.warm(LONG, 1);
      // Then one of everything, so nothing has to be built in the middle of a
      // fight, and more takes of what is heard most.
      bench.warm([...Object.keys(PLACE), ...names()], 1);
      bench.warm(FIRST);
      return ready;
    },
    // True while there is more to do. Give it a few hundred ms behind a curtain.
    work: (ms = 3) => bench.work(ms),

    // { x, y, z } or { pan, dist }, then power, kind, skin, note, id. False if
    // nobody has a sound for it.
    play(type, event = {}) {
      const cue = CUES[type];
      if (!cue) return false;
      const t = now();
      const tag = event.kind ? `${type} ${event.kind}` : type;
      if (t - (last.get(tag) ?? -9) < (GAPS[type] ?? 0.045)) return true;
      last.set(tag, t);
      if (t - recentAt > 0.06) recent = 0;
      recentAt = t;
      recent++;
      e = event;
      place(event);
      cue(booth, event, event.kind, Number.isFinite(event.power) ? event.power : 1);
      e = null;
      return true;
    },

    voice(who, mood, opts = {}) {
      place(opts);
      return !!speak(who, mood, { ...opts, pan, dist });
    },

    gang(mood, count, opts = {}) {
      place(opts);
      booth.gang(mood, count);
    },

    listen(at) {
      ear.x = at.x; ear.y = at.y ?? 0; ear.z = at.z;
    },

    // Call it every frame. Everything is optional: act 0..5, height in metres,
    // works 0..1, speed 0..1, freed 0..1, flow 0..1,
    // machines [{ kind, x, y, z, load }].
    bed(state = {}) {
      const t = now();
      bench.work(2.5);
      const next = clamp(Math.round(state.act ?? 0), 0, PLACES.length - 1);
      if (next !== act) {
        act = next;
        where = PLACES[act];
        due.clear();
        for (const [name, every] of where.far) due.set(name, t + every * (0.25 + 0.75 * roll()));
      }
      wet.gain.setTargetAtTime(where.wet, t, 0.6);
      const high = clamp((state.height ?? 0) / 40, 0, 1);
      loop('wind', where.wind * (0.6 + 0.8 * high), 0.9 + 0.25 * high);
      loop('meadow', where.meadow * (0.4 + 0.6 * (state.freed ?? 1)));
      loop('works', where.works * (state.works ?? 1) * 0.8);
      // The scarf and the air past his ears.
      const speed = clamp(state.speed ?? 0, 0, 1);
      const flow = clamp(state.flow ?? 0, 0, 1);
      loop('rush', speed ** 2 * (0.9 + 0.7 * flow), 0.8 + 0.4 * speed + 0.15 * flow);

      near.length = 0;
      for (const m of state.machines ?? []) if (MACHINES.has(m.kind)) near.push(m);
      for (const kind of MACHINES) {
        let best = null, reach = 26;
        for (const m of near) {
          const d = m.kind === kind ? Math.hypot(m.x - ear.x, (m.y ?? ear.y) - ear.y, m.z - ear.z) : 99;
          if (d < reach) { reach = d; best = m; }
        }
        loop(kind, best ? (1 - reach / 26) ** 1.5 : 0, 1 + 0.25 * ((best?.load ?? 0.5) - 0.5), best ? (best.x - ear.x) / 13 : 0);
      }

      for (const [name, every] of where.far) {
        if (t < due.get(name)) continue;
        due.set(name, t + every * (0.5 + roll()));
        if (state.quiet) continue;
        sound(name, { gain: 0.65 + 0.35 * roll(), rate: semis((roll() - 0.5) * 4), pan: roll() * 2 - 1, dist: 12 + 14 * roll(), bus: 'bed', group: 'far', prio: 0, send: 0.35 });
      }
    },

    stinger,
    stop() {
      for (const v of live) drop(v, 0.05);
      for (const [name, l] of loops) endLoop(name, l);
      talking.clear();
      due.clear();
      act = -1;
      streak = 0;
    },
    dispose() {
      sounds.stop();
      bench.clear();
      for (const n of [master, wet, ...Object.values(buses)]) n.disconnect?.();
      room?.disconnect?.();
    },
    get active() { return live.size; },
    pitch,
  };

  function loop(name, level, rate = 1, side = 0) {
    let l = loops.get(name);
    if (!l) {
      if (level < 0.02) return;
      const buffer = bench.get(name, 0);
      buffer.pinned = true;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      const p = ctx.createStereoPanner?.();
      if (p) src.connect(g).connect(p).connect(buses.bed);
      else src.connect(g).connect(buses.bed);
      src.start(now(), roll() * PLACE[name][1] * 0.8);
      l = { src, g, p, level: 0, idle: 0 };
      loops.set(name, l);
    }
    if (Math.abs(level - l.level) > 0.01 || (level === 0 && l.level)) {
      l.level = level;
      l.g.gain.setTargetAtTime(level, now(), name === 'rush' ? 0.12 : 0.5);
    }
    if (l.p) l.p.pan.setTargetAtTime(clamp(side, -1, 1) * 0.8, now(), 0.1);
    l.src.playbackRate.setTargetAtTime(rate, now(), 0.2);
    if (level > 0) l.idle = now();
    else if (now() - l.idle > 4) endLoop(name, l);
  }

  function endLoop(name, l) {
    loops.delete(name);
    l.g.gain.setTargetAtTime(0, now(), 0.04);
    try { l.src.stop(now() + 0.25); } catch { /* it never started */ }
  }

  return sounds;
}

// The Queen does not yelp.
const POLITE = { yelp: 'gasp', notice: 'gasp', laugh: 'giggle', snicker: 'giggle', belly: 'hoho', ko: 'shriek', fall: 'shriek', effort: 'huff', grunt: 'huff', strike: 'order', stun: 'huff', jeer: 'giggle', cheer: 'hoho' };
const known = (who, mood) => (who === 'queen' ? POLITE[mood] ?? mood : mood);

// Five notes that cannot clash: the scale without its two sharpest corners.
function pentatonic(scale) {
  const wanted = [scale[0], scale[1], scale[2], scale[4], scale[5]];
  if (scale[1] - scale[0] === 1) wanted[1] = scale[3];
  if (scale[5] - scale[4] === 1) wanted[4] = scale[6];
  return wanted;
}
