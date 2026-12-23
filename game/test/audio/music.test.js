import assert from 'node:assert/strict';
import test from 'node:test';
import { makeMusic } from '../../src/audio/music/music.js';
import { CUTS, LENGTH } from '../../src/audio/music/score/trailer.js';
import { ZONES, BYTES } from '../../src/audio/music/bank.js';
import { BAND, KIT } from '../../src/audio/music/band.js';
import { fromText, pack, unpack } from '../../src/audio/music/brr.js';
import { parseChord } from '../../src/audio/music/chords.js';
import { compile } from '../../src/audio/music/notation.js';
import { PIECES } from '../../src/audio/music/score/pieces.js';
import { LAUGH } from '../../src/game/beats.js';

// A clock and something to plug into. Every source that starts is remembered.
class Context {
  constructor() {
    Object.assign(this, { currentTime: 0, sampleRate: 48000, played: [] });
    const param = () => ({ value: 1, setTargetAtTime() {}, setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const node = () => ({ connect: (to) => to, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), pan: param(), delayTime: param(), playbackRate: param() });
    for (const k of ['Gain', 'BiquadFilter', 'StereoPanner', 'Delay', 'Oscillator']) this[`create${k}`] = node;
    this.createBuffer = (_, length, rate) => {
      const data = new Float32Array(length);
      return { length, duration: length / rate, getChannelData: () => data };
    };
    this.createBufferSource = () => ({ ...node(), start: (t) => this.played.push(t) });
  }
}
function run(ctx, music, seconds, now = {}) {
  for (const end = ctx.currentTime + seconds; ctx.currentTime < end; ctx.currentTime += 0.05) music.live(now);
}
const VALLEY = { act: 0, flow: 0.8, freed: 0.5, round: 0, danger: 0, boss: null };

test('every piece can be read, and only plays what the band has', () => {
  const have = new Set(ZONES.map((z) => z[0]));
  for (const [name, piece] of Object.entries(PIECES)) {
    const { bars, length } = compile(piece);
    assert.ok(length > 60, `${name} is ${length} s`);
    for (const bar of bars) for (const n of bar.notes) {
      const inst = n.inst ?? piece.channels[n.channel].inst;
      assert.ok(BAND[inst] || KIT[inst], `${name}: ${n.channel} has no player`);
      for (const z of BAND[inst]?.zones ?? [inst]) assert.ok(have.has(z), `${name}: no recording of ${z}`);
      assert.ok(n.pitch > 23 && n.pitch < 104 && n.at < 17, `${name}: ${n.channel} plays ${n.pitch} at ${n.at}`);
    }
  }
});

test('loops where the player spends time last more than eighty seconds', () => {
  for (const name of ['meadow', 'cranes', 'works', 'haul', 'fortress', 'king', 'isles', 'city', 'boots']) {
    const { bars, length, loopBar } = compile(PIECES[name]);
    assert.ok(length - bars[loopBar].time > 80, `${name} loops after ${length - bars[loopBar].time} s`);
  }
});

test('nothing is in C major', () => {
  for (const piece of Object.values(PIECES)) for (const { key } of compile(piece).bars) {
    assert.ok(key[0] !== 0, piece.name);
  }
  assert.deepEqual(parseChord('Bb/Ab'), { name: 'Bb/Ab', root: 10, tones: [0, 4, 7], bass: 8, set: [0, 4, 7] });
});

test('the trailer keeps its times', () => {
  // The film is cut to these.
  assert.equal(LENGTH, 88.743);
  assert.deepEqual(CUTS.filter((c) => c.weight === 3).map((c) => c.at), [8, 12, 27.238, 42.476, 57.714, 61.782, 76.328, 82.643]);
  CUTS.forEach((c, i) => assert.ok(!i || c.at > CUTS[i - 1].at));
});

test('samples survive the packing', () => {
  const x = Float32Array.from({ length: 1600 }, (_, i) => 0.7 * Math.sin(i * 0.11) + 0.2 * Math.sin(i * 0.47));
  const y = new Float32Array(1600);
  unpack(pack(x), 0, 1600, y);
  assert.ok(Math.max(...x.map((v, i) => Math.abs(v - y[i]))) < 0.08);
  const last = ZONES.at(-1);
  assert.ok(fromText(BYTES).length >= last[1] + Math.ceil(last[2] / 16) * 9);
});

test('the music follows the valley', () => {
  const ctx = new Context();
  const music = makeMusic(ctx, {});
  try {
    const piece = (now, seconds = 4) => { run(ctx, music, seconds, { ...VALLEY, ...now }); return music.info().piece; };
    music.play('valley');
    assert.equal(piece({}), 'meadow');
    assert.ok(ctx.played.length > 20);
    music.sting('entrance', { who: 'queen' });
    assert.equal(piece({}, LAUGH.time), 'queen');
    assert.equal(piece({}, 9), 'meadow');
    assert.equal(piece({ act: 1 }), 'cranes');
    music.sting('entrance', { who: 'nut' });
    assert.equal(piece({ act: 1, round: 1 }), 'boots');
    assert.equal(piece({ act: 1 }), 'cranes');
    assert.equal(piece({ act: 4 }, 6), 'fortress');
    // The King only roars. Nobody announces him.
    assert.equal(piece({ act: 5, round: 2 }), 'king');
    music.sting('ko', { who: 'king' });
    assert.equal(piece({ act: 5 }), 'dawn');
    music.play('arcade');
    assert.equal(piece({}, 6), 'boots');
    assert.equal(piece({ round: 1, boss: 'king' }), 'king');
    music.play('city');
    assert.equal(piece({}, 6), 'city');
    music.sting('entrance', { who: 'queen' });
    assert.equal(piece({ round: 1 }, 6), 'queen');
    music.play('title');
    assert.equal(piece({}, 6), 'title');
  } finally { music.stop(0); }
});

test('the key it reports is the one that sounds', () => {
  const ctx = new Context();
  const music = makeMusic(ctx, {});
  try {
    music.play('valley');
    run(ctx, music, 2, VALLEY);
    const k = music.key();
    assert.equal(k.root, 4);
    assert.ok(k.next >= ctx.currentTime && k.next - ctx.currentTime <= k.beat);
    assert.ok(k.chord.every((x) => x >= 0 && x < 12));
  } finally { music.stop(0); }
});

test('a hiccup does not come out as a heap of notes', () => {
  const ctx = new Context();
  const music = makeMusic(ctx, {});
  try {
    music.play('valley');
    run(ctx, music, 12, VALLEY);
    const before = ctx.played.length;
    ctx.currentTime += 3;
    music.live(VALLEY);
    const late = ctx.played.slice(before).filter((t) => t < ctx.currentTime - 0.05);
    assert.deepEqual(late, []);
  } finally { music.stop(0); }
});
