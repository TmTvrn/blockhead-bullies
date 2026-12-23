import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { names, take, takesOf } from '../src/audio/fx/bench.js';
import { CUES, STINGERS } from '../src/audio/fx/cues.js';
import { makeSounds } from '../src/audio/fx/index.js';
import { loudness } from '../src/audio/fx/synth.js';

function fakeContext() {
  const param = (value) => ({ value, setTargetAtTime() {}, cancelScheduledValues() {} });
  const wire = (more) => ({ connect(n) { return n; }, disconnect() {}, ...more });
  const ctx = {
    sampleRate: 48000, currentTime: 0, made: [],
    createBuffer(channels, length, sampleRate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { length, sampleRate, getChannelData: (i) => data[i] };
    },
    createGain: () => wire({ gain: param(1) }),
    createStereoPanner: () => wire({ pan: param(0) }),
    createBiquadFilter: () => wire({ frequency: param(1), Q: param(1) }),
    createConvolver: () => wire({}),
    createBufferSource() {
      const src = wire({ playbackRate: param(1), start(t, from) { src.at = t; src.from = from; }, stop() { src.stopped = true; } });
      ctx.made.push(src);
      return src;
    },
  };
  return ctx;
}
const booth = (key) => {
  const ctx = fakeContext();
  return { ctx, sounds: makeSounds(ctx, ctx.createGain(), key ? { key: () => key } : {}) };
};

test('every take is finite, audible, unclipped and ends without a click', () => {
  for (const name of names()) {
    for (let v = 0; v < Math.min(2, takesOf(name)); v++) {
      const { data, rate } = take(name, v);
      let peak = 0;
      for (const x of data) peak = Math.max(peak, Math.abs(x));
      assert.ok(Number.isFinite(peak) && peak > 0.02 && peak < 0.86, `${name} peaks at ${peak}`);
      assert.ok(loudness(data, rate) > 0.015, `${name} is too quiet`);
      assert.ok(Math.abs(data[data.length - 1]) < 0.02, `${name} ends with a click`);
    }
  }
});

test('hits land within a few milliseconds of the event', () => {
  for (const name of ['connect', 'heavy', 'massive', 'pop', 'clap', 'caught', 'clink', 'hurt', 'slam', 'boom', 'bowl', 'ui:select', 'ui:move', 'note']) {
    const { data, rate } = take(name, 0);
    const peak = data.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const at = data.findIndex((x) => Math.abs(x) > peak * 0.35) / rate;
    assert.ok(at < 0.012, `${name} speaks after ${at}s`);
  }
});

test('every cue plays, from every kind of bully, without an error', () => {
  const kinds = [undefined, 'bonk', 'boing', 'timber', 'thud', 'saw', 'rotor', 'bomb', 'achoo', 'blockade', 'walker', 'builder', 'king', 'bruiser', 'queen', 'nut', 'bolt'];
  const { ctx, sounds } = booth();
  let t = 0;
  for (const type of Object.keys(CUES)) {
    let heard = 0;
    for (const kind of kinds) {
      ctx.currentTime = t += 3;
      sounds.stop();
      const before = ctx.made.length;
      assert.equal(sounds.play(type, { kind, who: kind, x: 1, y: 0, z: 2, power: 2, sure: true }), true);
      heard += ctx.made.length - before;
    }
    assert.ok(heard > 0, `${type} is silent`);
  }
  assert.equal(sounds.play('nobody knows this one'), false);
});

test('the same take never plays twice running', () => {
  const { ctx, sounds } = booth();
  sounds.warm(['connect']);
  while (sounds.work(50)) { /* until everything is ready */ }
  let last = null;
  for (let i = 0; i < 40; i++) {
    ctx.currentTime += 0.4;
    const from = ctx.made.length;
    sounds.play('hit', { power: 1 });
    const buffer = ctx.made[from].buffer;
    assert.notEqual(buffer, last);
    last = buffer;
  }
});

test('tuned sounds stay in the key they are given', () => {
  for (const key of [
    { root: 4, scale: [0, 2, 3, 5, 7, 9, 10] }, { root: 10, scale: [0, 2, 4, 6, 7, 9, 11] }, { root: 6, scale: [0, 1, 3, 5, 7, 8, 10] },
    { root: 2, scale: [0, 1, 4, 5, 7, 8, 10], chord: [0, 4, 7] },
  ]) {
    const { sounds } = booth(key);
    const inKey = (note) => key.scale.includes((((note - key.root) % 12) + 12) % 12);
    let below = -Infinity;
    for (let step = 0; step < 12; step++) {
      const note = sounds.pitch(step, 69, true);
      assert.ok(note > below, 'a streak only climbs');
      assert.ok(inKey(note), `${note} is outside the key`);
      below = note;
    }
    for (const list of Object.values(STINGERS)) for (const [, step, base, who] of list) assert.ok(who === 'drum' || inKey(sounds.pitch(step, base)));
  }
});

test('a big fight stays within its voices and keeps the important sounds', () => {
  const { ctx, sounds } = booth();
  for (let i = 0; i < 300; i++) {
    ctx.currentTime += 0.011;
    sounds.play(['hit', 'step', 'slam', 'boom', 'laugh', 'wind', 'ko', 'marble'][i % 8], { kind: 'bonk', id: i % 9, x: i % 20, y: 0, z: 0, power: 2 });
    assert.ok(sounds.active <= 26);
  }
  const from = ctx.made.length;
  sounds.play('catch', { power: 1 });
  assert.ok(ctx.made.length > from);
});

test('far sounds are dropped and one bully says one thing at a time', () => {
  const { ctx, sounds } = booth();
  sounds.listen({ x: 0, y: 0, z: 0 });
  sounds.play('laugh', { kind: 'bonk', x: 190, y: 0, z: 0 });
  assert.equal(ctx.made.length, 0);
  assert.equal(sounds.voice('bonk', 'laugh', { id: 5 }), true);
  assert.equal(sounds.voice('bonk', 'laugh', { id: 5 }), false);
  assert.equal(sounds.voice('bonk', 'yelp', { id: 5, force: true }), true);
});

test('beds start, follow the act and stop', () => {
  const { ctx, sounds } = booth();
  for (let i = 0; i < 1200; i++) {
    ctx.currentTime += 0.05;
    sounds.bed({ act: Math.floor(i / 200), height: 12, speed: 0.6, machines: [{ kind: 'saw', x: 3, y: 0, z: 0 }] });
  }
  assert.ok(ctx.made.length > 10);
  sounds.stop();
  assert.equal(sounds.active, 0);
  sounds.dispose();
});

test('everything the stage says has a sound', () => {
  const dir = new URL('../src/stage/', import.meta.url);
  const missing = new Set();
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    for (const [, type] of readFileSync(new URL(file, dir), 'utf8').matchAll(/emit\(\{\s*type: '(\w+)'/g)) if (!CUES[type]) missing.add(type);
  }
  assert.deepEqual([...missing], []);
});
