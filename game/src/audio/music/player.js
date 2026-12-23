// The player: reads a score bar by bar and hands the notes to the audio clock a
// little before they are due, so a slow frame never makes the band stumble.
import { clamp01 } from '../../core/math.js';
import { MODES } from './chords.js';
import { makeDeck, makeFilter, seat } from './deck.js';
import { makeHands } from './hands.js';
import { compile } from './notation.js';
import { makeSamples } from './samples.js';

const AHEAD = 0.4;
// The bullies' four notes: [beat, half steps up].
const BOOTS = [[0, 0], [1, 0], [2, 3], [2.75, 6]];

export function makePlayer(ctx, out, pieces) {
  const hands = makeHands(ctx, makeSamples(ctx));
  const live = { flow: 0, freed: 0, hums: 0, danger: 0, round: 1, act: 0, y: 0 };
  let piece = null, score = null, deck = null;
  let bar = 0, index = 0, barTime = 0;
  // What comes at the next bar line, and from which section.
  let next = null, nextFrom;
  // When the piece began, so that a picture can keep time with it.
  let zero = 0;
  // The boss's rounds push the same music up and on.
  let lift = 0, step = 0.125;
  const heard = { root: 4, scale: MODES.dorian, chord: [0, 3, 7], beat: 0.5, next: 0 };
  let sounding = null;
  const shown = [];

  const master = ctx.createGain();
  const ducker = ctx.createGain();
  const hole = ctx.createGain();
  master.connect(makeFilter(ctx, 'highpass', 46)).connect(makeFilter(ctx, 'lowpass', 14500)).connect(ducker).connect(hole).connect(out);

  // Players who belong to no piece.
  function guest(level, setup) {
    const gain = ctx.createGain();
    gain.gain.value = level;
    gain.connect(master);
    return { setup, gain, sway: null };
  }
  const giant = guest(0.15, { inst: 'ooh', a: 1.6, r: 2.4 });
  const fan = guest(0.62, {});
  const boots = guest(0.42, {});

  const play = (channel, note, time, into) => hands.play(channel, note, time, step, lift, into);

  // How present a part is, from 0 to 1, given what the player is doing.
  const between = (x, [none, full]) => clamp01((x - none) / (full - none));
  function presence(setup) {
    const state = piece.fixed ?? live;
    let level = 1;
    if (setup.flow) level *= between(state.flow, setup.flow);
    if (setup.calm) level *= 1 - between(state.flow, setup.calm);
    if (setup.danger) level *= between(state.danger, setup.danger);
    if (setup.round) level *= state.round >= setup.round ? 1 : 0;
    if (setup.freed) level *= between(clamp01(live.freed), setup.freed);
    return level;
  }

  function begin(name, time, from) {
    deck?.retire(time);
    piece = pieces[name];
    score = compile(piece);
    deck = makeDeck(ctx, piece, score.seconds, presence, master);
    bar = Math.max(0, score.sections.find((s) => s.name === from)?.bar ?? 0);
    index = 0;
    barTime = zero = time;
  }

  function openBar(time) {
    const now = score.bars[bar];
    const push = piece.rounds?.[Math.min(piece.rounds.length, Math.max(1, (piece.fixed ?? live).round)) - 1];
    lift = push?.up ?? 0;
    step = now.step / (push?.pace ?? 1);
    heard.beat = step * (piece.beat ?? 4);
    const swell = piece.levels?.[now.section] ?? 1;
    for (const c of deck.all) {
      c.level = presence(c.setup);
      const want = c.level * (c.setup.gain ?? 1) * swell;
      if (want === c.want) continue;
      c.gain.gain.setTargetAtTime(want, time, 0.12);
      c.want = want;
    }
    if (piece.oom) sleeper(now, time);
    for (const c of now.chords) shown.push({ time: time + c.at * step, chord: c.chord, key: now.key, lift });
    while (shown.length > 12) shown.shift();
  }

  // Old Oom asleep on the horizon.
  function sleeper(now, time) {
    const { bass } = now.chords[0].chord;
    // One breath every four bars, the lowest note there is.
    if (bar % 4 === 0) play(giant, { pitch: 31 + ((bass + lift) % 12 + 5) % 12 - lift, steps: 40, loud: 1, slide: null, still: true }, time);
    if (live.danger <= 0.5) return;
    // Somebody is about to notice him: the bullies' four notes, under whatever the harmony is.
    const root = 28 + (bass + lift + 8) % 12 - lift;
    const beat = piece.beat ?? 4;
    for (const [at, up] of BOOTS) {
      for (const [inst, octave] of [['tuba', 0], ['bone', 12]]) play(boots, { inst, pitch: root + up + octave, steps: beat * 0.7, loud: 0.8, slide: null, still: true }, time + at * beat * step);
    }
  }

  // Hums: a voice sounds once enough of them are free.
  const missing = ({ hum, voices = 4 }, voice) => hum && voice !== undefined && voice >= Math.ceil(clamp01(live.freed) * voices);

  // Everything that starts before `until` is handed to the audio clock now.
  function schedule(until) {
    while (score && barTime < until) {
      if (index === 0) {
        if (next) {
          begin(next, barTime, nextFrom);
          next = null;
        }
        openBar(barTime);
      }
      const { notes } = score.bars[bar];
      while (index < notes.length) {
        const n = notes[index];
        const time = barTime + n.at * step;
        if (time >= until) return;
        index++;
        const c = deck.channels[n.channel];
        // After a hiccup the missed notes stay missed.
        if (c.level < 0.02 || time < ctx.currentTime - 0.03 || missing(c.setup, n.voice)) continue;
        play(c, n, time, n.pan ? seat(ctx, c, n.pan) : c.gain);
      }
      barTime += score.steps * step;
      index = 0;
      bar++;
      if (bar < score.bars.length) continue;
      if (score.loopBar < 0) score = null;
      else bar = score.loopBar;
    }
  }

  // The key and chord that sound now, and when the next beat falls. It is
  // always the same object, so nothing may keep it.
  function key() {
    const t = ctx.currentTime;
    const at = shown.findLast((s) => s.time <= t + 0.02) ?? shown[0];
    if (at && at !== sounding) {
      sounding = at;
      heard.root = (at.key[0] + at.lift) % 12;
      heard.scale = MODES[at.key[1]];
      heard.chord = at.chord.set.map((x) => (x + at.chord.root - at.key[0] + 12) % 12);
    }
    if (score) heard.next = barTime + Math.ceil((t - barTime) / heard.beat) * heard.beat;
    return heard;
  }

  return {
    live,
    key,
    time: () => (piece ? ctx.currentTime - zero : null),
    where: () => ({ piece: piece?.name ?? null, section: score?.bars[bar]?.section, bar, voices: hands.voices }),
    set(patch) { Object.assign(live, patch); },

    // At the next bar line, unless it has to be `now`.
    play(name, { from, now = false } = {}) {
      if (score && !now) {
        next = pieces[name] === piece ? null : name;
        nextFrom = from;
        return;
      }
      next = null;
      begin(name, ctx.currentTime + 0.06, from);
    },
    tick() {
      schedule(ctx.currentTime + AHEAD);
    },

    // A few notes over whatever is playing, on its beat and in its key, see stings.js.
    sting(notes, grid) {
      const at = key();
      const unit = step * grid;
      const from = ctx.currentTime + 0.03;
      const start = score ? barTime + Math.ceil((from - barTime) / unit) * unit : from;
      const home = 55 + (at.root + 5) % 12;
      const pitchOf = (tone) => {
        if (typeof tone !== 'string') return home + tone;
        const n = Number(tone.slice(1));
        const row = tone[0] === 'c' ? at.chord : at.scale;
        return home + row[n % row.length] + 12 * Math.floor(n / row.length);
      };
      for (const [when, inst, tone, steps, loud] of notes) {
        play(fan, { inst, pitch: tone === null ? 60 : pitchOf(tone) - lift, steps, loud, slide: null, still: true }, start + when * step);
      }
    },

    duck(amount, time) {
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
      deck?.retire(ctx.currentTime + fade * 0.2);
      deck = score = piece = next = null;
    },
  };
}
