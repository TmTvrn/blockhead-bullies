// The mixer: puts a take in the picture, near or far, left or right, in a yard
// with iron walls, and keeps a big fight readable.
import { clampSym } from '../../core/math.js';
import { seeded } from './signal.js';

const VOICES = 26; // sounds at once, all told
const GROUPS = { voice: 6, foot: 3, far: 3, gag: 4, bloom: 14 };
const EARSHOT = 60;

// A few hard slaps, then a short dull tail.
function makeRoom(ctx) {
  const room = ctx.createConvolver();
  const rate = ctx.sampleRate;
  const n = Math.round(rate * 0.9);
  const ir = ctx.createBuffer(2, n, rate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    const roll = seeded(40 + c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const s = i / rate;
      low += (0.5 - 0.4 * s) * ((roll() * 2 - 1) - low);
      d[i] = s < 0.02 ? 0 : low * Math.exp(-s * 6.5) * 0.06;
    }
    for (let i = 0; i < 5; i++) d[Math.floor(rate * (0.03 + 0.045 * i + 0.013 * roll()))] += 0.3 * 0.62 ** i * (i % 2 ? -1 : 1);
  }
  room.normalize = false;
  room.buffer = ir;
  return room;
}

export function makeMixer(ctx, out, bench) {
  const node = (gain, to) => {
    const g = ctx.createGain();
    g.gain.value = gain;
    g.connect(to);
    return g;
  };
  const master = node(1, out);
  const buses = { fx: node(1, master), voice: node(1, master), bed: node(1, master) };
  const wet = node(0.15, master);
  const room = makeRoom(ctx);
  room.connect(wet);
  const live = new Set();

  function drop(v, fade = 0.02) {
    live.delete(v);
    const t = ctx.currentTime;
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setTargetAtTime(0, t, fade / 3);
    v.src.stop(t + fade);
  }

  // Room for one more: the least important, longest running one makes way.
  function admit(group, prio) {
    let same = 0, worst = null, worstOf = null;
    for (const v of live) {
      if (!worst || v.prio < worst.prio) worst = v;
      if (v.group === group) { same++; if (!worstOf || v.prio < worstOf.prio) worstOf = v; }
    }
    const full = same >= (GROUPS[group] ?? VOICES) ? worstOf : live.size >= VOICES ? worst : null;
    if (!full) return true;
    if (full.prio > prio) return false;
    drop(full);
    return true;
  }

  function hush(tag) {
    for (const v of live) if (v.choke === tag) drop(v, 0.03);
  }

  return {
    drop,
    hush,
    get active() { return live.size; },
    plays: (v) => live.has(v),

    // Hands back what is playing, or null if nobody could hear it.
    sound(name, { gain = 1, rate = 1, delay = 0, pan = 0, dist = 0, bus = 'fx', group = 'fx', prio = 3, take, send = 0, choke } = {}) {
      // Far things are quiet AND dull. Beyond earshot they are not made at all.
      const level = gain / (1 + Math.max(0, dist - 11) / 9);
      if (level < 0.02 || (dist > EARSHOT && prio < 9)) return null;
      if (!admit(group, prio)) return null;
      const buffer = bench.get(name, take);
      if (!buffer) return null;
      if (choke) hush(choke);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = Math.min(4, Math.max(0.25, rate));
      const g = ctx.createGain();
      g.gain.value = level;
      let dull = null, side = null, echo = null;
      if (dist > 14) {
        dull = ctx.createBiquadFilter();
        dull.type = 'lowpass';
        dull.frequency.value = Math.min(15000, Math.max(900, 15000 / (1 + (dist - 14) / 7)));
        dull.Q.value = 0.3;
        src.connect(dull).connect(g);
      } else src.connect(g);
      if (Math.abs(pan) > 0.02) {
        side = ctx.createStereoPanner();
        side.pan.value = clampSym(pan, 1) * 0.72;
        g.connect(side);
      }
      const tail = side ?? g;
      tail.connect(buses[bus]);
      if (send > 0.01) {
        echo = ctx.createGain();
        echo.gain.value = send + Math.min(0.4, dist / EARSHOT);
        tail.connect(echo).connect(room);
      }
      const v = { src, gain: g, prio, group, choke, time: buffer.duration };
      src.onended = () => {
        live.delete(v);
        for (const n of [src, dull, g, side, echo]) n?.disconnect();
        // Whoever remembers this one no longer holds on to the samples.
        v.src = v.gain = null;
      };
      live.add(v);
      src.start(ctx.currentTime + delay);
      return v;
    },

    // The bed and the talk step back to `depth` for a moment.
    lower(depth, hold) {
      const t = ctx.currentTime;
      dip(buses.bed.gain, depth * 0.7, t, hold);
      dip(buses.voice.gain, hold > 0.6 ? 1 : 0.4 + 0.6 * depth, t, hold);
    },

    // How much of a hall this place is: a dial to turn.
    hall: wet.gain,

    // Something that runs until it is told to stop.
    loop(name, offset) {
      const src = ctx.createBufferSource();
      src.buffer = bench.get(name, 0);
      src.buffer.pinned = true;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = 0;
      const side = ctx.createStereoPanner();
      src.connect(g).connect(side).connect(buses.bed);
      src.onended = () => {
        for (const n of [src, g, side]) n.disconnect();
      };
      src.start(ctx.currentTime, offset);
      return { rate: src.playbackRate, gain: g.gain, pan: side.pan, stop: (t) => src.stop(t) };
    },

    stop() {
      for (const v of live) drop(v, 0.05);
    },
    dispose() {
      for (const n of [master, wet, room, ...Object.values(buses)]) n.disconnect();
    },
  };
}

function dip(gain, to, t, hold) {
  gain.cancelScheduledValues(t);
  gain.setTargetAtTime(to, t, 0.012);
  gain.setTargetAtTime(1, t + hold, 0.16);
}
