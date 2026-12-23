// The hands: one written note, played on one recording.
import { BAND, KIT } from './band.js';

const SLIDE = 0.09; // seconds, at most, to get from one note into the next

export function makeHands(ctx, samples) {
  let dice = 1;
  let voices = 0;

  // A drum. Nobody hits it twice in quite the same place.
  function strike(name, note, time) {
    const luck = dice / 2147483647 - 0.5;
    const zone = samples.drum(name);
    const rate = 2 ** ((note.pitch - 60 + luck * 0.3) / 12);
    return { how: { gain: KIT[name] }, zone, base: 60, rate, luck, end: time + zone.buffer.duration / rate + 0.02 };
  }

  function finger(name, note, lift, tune) {
    const zone = samples.zone(name, note.pitch + lift);
    const base = zone.root - lift - tune / 100;
    return { how: BAND[name], zone, base, rate: 2 ** ((note.pitch - base) / 12), luck: 0, end: 0 };
  }

  function bend(speed, note, { rate, base }, time, length) {
    speed.setValueAtTime(rate, time);
    if (note.slide !== null) {
      speed.setValueAtTime(2 ** ((note.slide - base) / 12), time);
      speed.exponentialRampToValueAtTime(rate, time + Math.min(SLIDE, length * 0.5));
    }
    if (note.fall) {
      speed.setValueAtTime(rate, time + length * 0.55);
      speed.exponentialRampToValueAtTime(rate * 2 ** (-5 / 12), time + length + 0.05);
    }
  }

  // Lets go of a note after `length`. Returns when it can no longer be heard.
  function release(g, setup, { how, zone, rate }, time, attack, length) {
    const fade = setup.r ?? how.r ?? 0.1;
    const off = time + Math.max(length, attack + 0.02);
    if (zone.tau) {
      // The decay the recording had, put back where the loop took it out.
      const at = time + Math.max(attack, zone.hold / rate);
      if (at < off) g.setTargetAtTime(0, at, Math.max(0.08, zone.tau / Math.sqrt(rate)) * (setup.ring ?? 1));
    }
    g.setTargetAtTime(0, off, fade / 3);
    const end = off + fade * 2.4;
    return zone.looped ? end : Math.min(end, time + zone.buffer.duration / rate + 0.02);
  }

  function vibrato(channel, speed, rate, time) {
    const [cents, , wait] = channel.vib;
    const deep = ctx.createGain();
    deep.gain.value = 0;
    deep.gain.setValueAtTime(0, time + wait);
    deep.gain.linearRampToValueAtTime(rate * (2 ** (cents / 1200) - 1), time + wait + 0.35);
    channel.sway.connect(deep).connect(speed);
    return deep;
  }

  return {
    // How many notes are sounding or waiting for their turn.
    get voices() { return voices; },

    // `step` is a sixteenth in seconds, `lift` how far the whole piece has been pushed up.
    play(channel, note, time, step, lift, into = channel.gain) {
      const { setup } = channel;
      const name = note.inst ?? setup.inst;
      const kit = !BAND[name];
      dice = (dice * 16807) % 2147483647;
      const how = kit ? strike(name, note, time) : finger(name, note, lift, setup.tune ?? 0);
      const { zone, rate, luck } = how;
      const length = Math.max(0.03, note.steps * step);

      const source = ctx.createBufferSource();
      source.buffer = zone.buffer;
      bend(source.playbackRate, note, how, time, length);
      if (zone.looped) {
        source.loop = true;
        source.loopStart = zone.from;
        source.loopEnd = zone.to;
      }
      const env = ctx.createGain();
      const attack = setup.a ?? how.how.a ?? 0.001;
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime((how.how.gain ?? 1) * note.loud ** 1.35 * (1 + luck * 0.35), time + attack);
      const end = kit ? how.end : release(env.gain, setup, how, time, attack, length);
      const deep = channel.sway && !note.still && length > 0.3 ? vibrato(channel, source.playbackRate, rate, time) : null;
      source.onended = () => {
        voices--;
        deep?.disconnect();
        env.disconnect();
      };
      source.connect(env).connect(into);
      voices++;
      source.start(time);
      source.stop(end);
    },
  };
}
