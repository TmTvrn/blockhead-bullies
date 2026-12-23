import { BYTES, ZONES } from './bank.js';
import { fromText, unpack } from './brr.js';
import { BAND, KIT } from './band.js';
import { compile, MODES } from './notation.js';

const AHEAD = 0.4;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

export function loadBank(ctx) {
  const bytes = fromText(BYTES);
  const bank = new Map();
  for (const [name, at, count, rate, root, loop, length, tau, hold] of ZONES) {
    const buffer = ctx.createBuffer(1, count, rate);
    unpack(bytes, at, count, buffer.getChannelData(0));
    if (!bank.has(name)) bank.set(name, []);
    bank.get(name).push({ buffer, root, tau, hold, from: loop / rate, to: (loop + length) / rate, looped: length > 0 });
  }
  return bank;
}

export function makePlayer(ctx, out, pieces) {
  const bank = loadBank(ctx);
  const live = { flow: 0, freed: 0, hums: 0, danger: 0, round: 1, act: 0, y: 0 };
  let piece = null, score = null, deck = null;
  let bar = 0, index = 0, barTime = 0, next = null;
  // When the piece began, so that a picture can keep time with it.
  let zero = 0;
  // The boss's rounds push the same music up and on.
  let lift = 0, step = 0.125, dice = 1, voices = 0;
  const heard = { root: 4, scale: MODES.dorian, chord: [0, 3, 7], beat: 0.5, next: 0 };
  const shown = [];

  const master = ctx.createGain();
  const ducker = ctx.createGain();
  const hole = ctx.createGain();
  const round = filter('lowpass', 14500);
  master.connect(filter('highpass', 46)).connect(round).connect(ducker).connect(hole).connect(out);

  function filter(type, frequency) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = 0.4;
    return f;
  }

  // One dark echo for the whole band, its repeats losing their top each time round.
  function extra(gain, setup) {
    const g = ctx.createGain();
    g.gain.value = gain;
    g.connect(master);
    return { setup, gain: g, level: 1, sway: null, vib: null, seats: new Map() };
  }
  const giant = extra(0.15, { inst: 'ooh', a: 1.6, r: 2.4 });
  const fan = extra(0.62, {});
  const boots = extra(0.42, {});

  function makeDeck(p) {
    const root = ctx.createGain();
    root.gain.value = p.gain ?? 1;
    const send = ctx.createGain();
    // It answers left, then right, a little darker and thinner each time.
    const sides = [-0.75, 0.75].map((side) => {
      const delay = ctx.createDelay(1.5);
      delay.delayTime.value = score.seconds * (p.echo?.steps ?? 3);
      const dark = filter('lowpass', p.echo?.top ?? 2900);
      const thin = filter('highpass', 230);
      const wet = ctx.createGain();
      wet.gain.value = p.echo?.wet ?? 0.5;
      const pan = ctx.createStereoPanner();
      pan.pan.value = side;
      const again = ctx.createGain();
      again.gain.value = p.echo?.again ?? 0.5;
      delay.connect(dark).connect(thin).connect(again);
      thin.connect(wet).connect(pan).connect(root);
      return { delay, again };
    });
    send.channelCount = 1;
    send.channelCountMode = 'explicit';
    send.connect(sides[0].delay);
    sides[0].again.connect(sides[1].delay);
    sides[1].again.connect(sides[0].delay);
    root.connect(master);
    const channels = {};
    for (const [name, setup] of Object.entries(p.channels)) {
      const gain = ctx.createGain();
      const level = layer(setup);
      gain.gain.value = level * (setup.gain ?? 1);
      let tail = gain;
      if (setup.top) tail = tail.connect(filter('lowpass', setup.top));
      if (setup.cut) tail = tail.connect(filter('highpass', setup.cut));
      const pan = ctx.createStereoPanner();
      pan.pan.value = setup.pan ?? 0;
      tail.connect(pan).connect(root);
      if (setup.echo) {
        const part = ctx.createGain();
        part.gain.value = setup.echo;
        pan.connect(part).connect(send);
      }
      let sway = null;
      const vib = setup.vib ?? BAND[setup.inst]?.vib;
      if (vib) {
        sway = ctx.createOscillator();
        sway.frequency.value = vib[1];
        sway.start();
      }
      channels[name] = { setup, gain, level, sway, vib, seats: new Map() };
    }
    return { root, channels, live: true };
  }

  // How present a part is, from 0 to 1, given what the player is doing.
  function layer(setup) {
    let level = 1;
    const state = piece.fixed ?? live;
    if (setup.flow) level *= clamp01((state.flow - setup.flow[0]) / (setup.flow[1] - setup.flow[0]));
    if (setup.calm) level *= 1 - clamp01((state.flow - setup.calm[0]) / (setup.calm[1] - setup.calm[0]));
    if (setup.danger) level *= clamp01((state.danger - setup.danger[0]) / (setup.danger[1] - setup.danger[0]));
    if (setup.round) level *= state.round >= setup.round ? 1 : 0;
    if (setup.freed) level *= clamp01((share() - setup.freed[0]) / (setup.freed[1] - setup.freed[0]));
    return level;
  }
  const share = () => clamp01(live.freed);

  function zoneFor(name, pitch) {
    const names = BAND[name]?.zones ?? [name];
    let best = null, least = Infinity;
    for (const n of names) for (const z of bank.get(n)) {
      // Samples stretch down better than up.
      const d = pitch > z.root ? (pitch - z.root) * 1.3 : z.root - pitch;
      if (d < least) { least = d; best = z; }
    }
    return best;
  }

  function sound(channel, note, time, into = channel.gain) {
    const name = note.inst ?? channel.setup.inst;
    const kit = KIT[name] !== undefined && !BAND[name];
    const how = kit ? { gain: KIT[name] } : BAND[name];
    const zone = kit ? bank.get(name)[0] : zoneFor(name, note.pitch + lift);
    const base = kit ? 60 : zone.root - lift - (channel.setup.tune ?? 0) / 100;
    // Nobody hits a drum twice in quite the same place.
    dice = (dice * 16807) % 2147483647;
    const luck = kit ? dice / 2147483647 - 0.5 : 0;
    const rate = 2 ** ((note.pitch - base + luck * 0.3) / 12);
    const length = Math.max(0.03, note.steps * step);
    const source = ctx.createBufferSource();
    source.buffer = zone.buffer;
    const speed = source.playbackRate;
    speed.setValueAtTime(rate, time);
    if (note.slide !== null && note.slide !== undefined) {
      speed.setValueAtTime(2 ** ((note.slide - base) / 12), time);
      speed.exponentialRampToValueAtTime(rate, time + Math.min(0.09, length * 0.5));
    }
    if (note.fall) {
      speed.setValueAtTime(rate, time + length * 0.55);
      speed.exponentialRampToValueAtTime(rate * 2 ** (-5 / 12), time + length + 0.05);
    }
    if (zone.looped) {
      source.loop = true;
      source.loopStart = zone.from;
      source.loopEnd = zone.to;
    }
    const env = ctx.createGain();
    const peak = (how.gain ?? 1) * note.loud ** 1.35 * (1 + luck * 0.35);
    const attack = channel.setup.a ?? how.a ?? 0.001;
    const release = channel.setup.r ?? how.r ?? 0.1;
    const g = env.gain;
    g.setValueAtTime(0, time);
    g.linearRampToValueAtTime(peak, time + attack);
    let end;
    if (kit) end = time + zone.buffer.duration / rate + 0.02;
    else {
      const off = time + Math.max(length, attack + 0.02);
      if (zone.tau) {
        // The decay the recording had, put back where the loop took it out.
        const at = time + Math.max(attack, zone.hold / rate);
        if (at < off) g.setTargetAtTime(0, at, Math.max(0.08, zone.tau / Math.sqrt(rate)) * (channel.setup.ring ?? 1));
      }
      g.setTargetAtTime(0, off, release / 3);
      end = off + release * 2.4;
      if (!zone.looped) end = Math.min(end, time + zone.buffer.duration / rate + 0.02);
    }
    if (channel.sway && !note.still && length > 0.3) {
      const [cents, , wait] = channel.vib;
      const deep = ctx.createGain();
      deep.gain.value = 0;
      deep.gain.setValueAtTime(0, time + wait);
      deep.gain.linearRampToValueAtTime(rate * (2 ** (cents / 1200) - 1), time + wait + 0.35);
      channel.sway.connect(deep).connect(speed);
      source.onended = () => { voices--; deep.disconnect(); env.disconnect(); };
    } else source.onended = () => { voices--; env.disconnect(); };
    source.connect(env).connect(into);
    voices++;
    source.start(time);
    source.stop(end);
    return source;
  }

  // Drums sit in different places of one part. A place is made once and stays.
  function seat(channel, pan) {
    let place = channel.seats.get(pan);
    if (!place) {
      place = ctx.createStereoPanner();
      place.pan.value = pan;
      place.connect(channel.gain);
      channel.seats.set(pan, place);
    }
    return place;
  }

  function begin(name, time, from) {
    if (deck) retire(deck, time);
    piece = pieces[name];
    score = compile(piece);
    deck = makeDeck(piece);
    bar = Math.max(0, score.sections.find((s) => s.name === from)?.bar ?? 0);
    index = 0; barTime = zero = time;
  }

  function retire(old, time) {
    const g = old.root.gain;
    g.setValueAtTime(g.value, time);
    g.setTargetAtTime(0, time + 0.05, 0.35);
    old.live = false;
    for (const c of Object.values(old.channels)) c.sway?.stop(time + 4);
    setTimeout(() => old.root.disconnect(), Math.max(0, (time - ctx.currentTime + 4) * 1000));
  }

  function openBar(time) {
    const now = score.bars[bar];
    const push = piece.rounds?.[Math.min(piece.rounds.length, Math.max(1, (piece.fixed ?? live).round)) - 1];
    lift = push?.up ?? 0;
    step = now.step / (push?.pace ?? 1);
    heard.beat = step * (piece.beat ?? 4);
    const swell = piece.levels?.[now.section] ?? 1;
    for (const c of Object.values(deck.channels)) {
      const level = layer(c.setup);
      const want = level * (c.setup.gain ?? 1) * swell;
      if (want !== c.want) {
        c.gain.gain.setTargetAtTime(want, time, 0.12);
        c.want = want;
      }
      c.level = level;
    }
    if (piece.oom && bar % 4 === 0) {
      // Old Oom asleep on the horizon: one breath every four bars, the lowest note there is.
      const root = (now.chords[0].chord.bass + lift) % 12;
      sound(giant, { pitch: 31 + (root + 5) % 12 - lift, steps: 40, loud: 1, slide: null, still: true }, time);
    }
    if (piece.oom && live.danger > 0.5) {
      // Somebody is about to notice him: the bullies' four notes, under whatever the harmony is.
      const root = 28 + (now.chords[0].chord.bass + lift + 8) % 12 - lift;
      const beat = piece.beat ?? 4;
      for (const [at, up] of [[0, 0], [1, 0], [2, 3], [2.75, 6]]) {
        for (const [inst, octave] of [['tuba', 0], ['bone', 12]]) sound(boots, { inst, pitch: root + up + octave, steps: beat * 0.7, loud: 0.8, slide: null, still: true }, time + at * beat * step);
      }
    }
    for (const c of now.chords) shown.push({ time: time + c.at * step, chord: c.chord, key: now.key, lift });
    while (shown.length > 12) shown.shift();
  }

  // Everything that starts before `until` is handed to the audio clock now.
  function schedule(until) {
    while (score && barTime < until) {
      const now = score.bars[bar];
      if (index === 0) {
        if (next) {
          const { name, from } = next;
          next = null;
          begin(name, barTime, from);
          continue;
        }
        openBar(barTime);
      }
      while (index < now.notes.length) {
        const n = now.notes[index];
        const time = barTime + n.at * step;
        if (time >= until) return;
        index++;
        const c = deck.channels[n.channel];
        // After a hiccup the missed notes stay missed.
        if (c.level < 0.02 || time < ctx.currentTime - 0.03) continue;
        // Hums: a voice sounds once enough of them are free.
        if (c.setup.hum && n.voice !== undefined && n.voice >= Math.ceil(share() * (c.setup.voices ?? 4))) continue;
        sound(c, n, time, n.pan ? seat(c, n.pan) : c.gain);
      }
      barTime += score.steps * step;
      index = 0;
      bar++;
      if (bar >= score.bars.length) {
        if (score.loopBar < 0) { score = null; return; }
        bar = score.loopBar;
      }
      if (barTime >= until) return;
    }
  }

  // A few notes over whatever is playing, on its beat and in its key.
  // [step, instrument, pitch above the key's root (or step of the scale as 's4'), length, loud]
  function sting(notes, grid = 2) {
    const at = key();
    const unit = step * grid;
    const from = ctx.currentTime + 0.03;
    const start = score ? barTime + Math.ceil((from - barTime) / unit) * unit : from;
    const home = 55 + (at.root + 5) % 12;
    for (const [when, inst, tone, steps, loud = 0.8] of notes) {
      let pitch = 60;
      if (typeof tone === 'string') {
        const n = Number(tone.slice(1));
        const row = tone[0] === 'c' ? at.chord : at.scale;
        pitch = home + row[n % row.length] + 12 * Math.floor(n / row.length);
      } else if (tone !== null) pitch = home + tone;
      sound(fan, { inst, pitch: tone === null ? 60 : pitch - lift, steps, loud, slide: null, still: true }, start + when * step);
    }
  }

  return {
    live,
    sting,
    get piece() { return piece; },
    get parts() { return deck?.channels; },
    play(name, { when, from, now = false } = {}) {
      if (!pieces[name]) throw new Error(`No music called ${name}`);
      if (score && !now) { next = pieces[name] === piece ? null : { name, from }; return; }
      next = null;
      begin(name, when ?? ctx.currentTime + 0.06, from);
    },
    tick() {
      if (score) schedule(ctx.currentTime + AHEAD);
    },
    schedule,
    where: () => ({ section: score?.bars[bar]?.section, bar, voices, time: piece ? ctx.currentTime - zero : null }),
    set(patch) { Object.assign(live, patch); },
    duck(amount, time = 0.3) {
      const t = ctx.currentTime;
      ducker.gain.cancelScheduledValues(t);
      ducker.gain.setTargetAtTime(1 - amount, t, 0.015);
      ducker.gain.setTargetAtTime(1, t + time, 0.18);
    },
    // A hole in the music, for a joke.
    hush(after, time) {
      const t = ctx.currentTime + after;
      hole.gain.setTargetAtTime(0, t, 0.02);
      hole.gain.setTargetAtTime(1, t + time, 0.02);
    },
    stop(fade = 0.5) {
      if (!deck) return;
      retire(deck, ctx.currentTime + fade * 0.2);
      deck = score = piece = next = null;
    },
    key,
  };

  function key() {
    const t = ctx.currentTime;
    const at = shown.findLast((s) => s.time <= t + 0.02) ?? shown[0];
    if (at) {
      heard.root = (at.key[0] + at.lift) % 12;
      heard.scale = MODES[at.key[1]];
      heard.chord = at.chord.set.map((x) => (x + at.chord.root - at.key[0] + 12) % 12);
    }
    if (score) heard.next = barTime + Math.ceil((t - barTime) / heard.beat) * heard.beat;
    return heard;
  }
}
