import assert from 'node:assert/strict';
import test from 'node:test';
import { makeEar } from '../../src/app/ear.js';
import { makeAudio } from '../../src/audio/audio.js';
import { makeDesk } from '../../src/audio/desk.js';
import { LOOPS } from '../../src/audio/sounds/book.js';
import { makeBed } from '../../src/audio/sounds/bed.js';
import { making, take } from '../../src/audio/sounds/takes.js';
import { lab, run } from '../lab.js';

// Just enough of a browser to plug things into.
const param = () => ({ value: 0, set: [], setTargetAtTime(v) { this.value = v; this.set.push(v); }, setValueAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
class Context {
  constructor() {
    Object.assign(this, { currentTime: 0, sampleRate: 48000, state: 'suspended', destination: {}, nodes: 0 });
    Context.last = this;
    const node = (more) => () => {
      this.nodes++;
      return { connect: (to) => to, disconnect() {}, start() {}, stop() {}, ...Object.fromEntries(more.map((k) => [k, param()])) };
    };
    this.createGain = node(['gain']);
    this.createDynamicsCompressor = node(['threshold', 'knee', 'ratio', 'attack', 'release']);
    this.createBiquadFilter = node(['frequency', 'Q', 'gain']);
    this.createStereoPanner = node(['pan']);
    this.createConvolver = node([]);
    this.createBufferSource = node(['playbackRate', 'detune']);
    this.createBuffer = (channels, length, rate) => {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { length, sampleRate: rate, duration: length / rate, numberOfChannels: channels, getChannelData: (c) => data[c] };
    };
  }

  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
}
const band = () => {
  const said = [];
  const log = (name) => (...a) => said.push([name, ...a]);
  return { said, make: () => ({ play: log('play'), stop: log('stop'), sting: log('sting'), duck: log('duck'), live: log('live'), key: () => null }) };
};

test('without a sound card the game is silent, not broken', () => {
  const audio = makeAudio();
  audio.start();
  audio.scene('title');
  audio.play('select');
  audio.cue({ type: 'jump', x: 0, y: 0, z: 0 });
  audio.live({ x: 0, y: 0, z: 0, act: 0 });
  audio.pause(true);
  audio.enable(false);
  audio.suspend();
  audio.wake();
  assert.equal(audio.on, false);
});

test('what was asked for before the first press is there after it', () => {
  globalThis.AudioContext = Context;
  try {
    const { said, make } = band();
    const audio = makeAudio({ makeMusic: make });
    audio.scene('valley');
    audio.enable(false);
    assert.deepEqual(said, []);
    audio.start();
    assert.deepEqual(said, [['play', 'valley']]);
    assert.equal(Context.last.state, 'running');
    audio.start();
    audio.scene('valley');
    assert.equal(said.length, 1, 'the same scene does not start over');
    audio.scene('arcade');
    audio.scene(null);
    assert.deepEqual(said.slice(1), [['play', 'arcade'], ['stop', 0.6]]);
    audio.suspend();
    assert.equal(Context.last.state, 'suspended');
  } finally {
    delete globalThis.AudioContext;
  }
});

test('big moments reach the band as well as the sounds', () => {
  const { said, make } = band();
  const desk = makeDesk(new Context(), {}, { makeMusic: make });
  for (const e of [{ type: 'humFree' }, { type: 'checkpoint' }, { type: 'bossKO', kind: 'king' }, { type: 'step' }]) desk.cue({ x: 0, y: 0, z: 0, ...e });
  assert.deepEqual(said.filter(([n]) => n === 'sting').map(([, n]) => n), ['free', 'checkpoint', 'ko']);
  desk.pause(true);
  desk.pause(false);
  desk.dispose();
});

test('a slow sound can be made a little at a time and comes out the same', () => {
  // One of each way of making a sound: struck, rubbed, sung, echoed, looped.
  for (const name of ['pit:long', 'raspberry', 'step:land', 'far:groan', 'voice:oom:yawn', Object.keys(LOOPS)[0]]) {
    const job = making(name, 0);
    let slices = 1, made;
    // A deadline that has always passed: one breath of work at a time.
    while (!(made = job(0))) assert.ok(++slices < 1e5, `${name} never ends`);
    assert.ok(slices > 3, `${name} is made in ${slices} goes`);
    assert.deepEqual(made, take(name, 0), name);
  }
});

test('a saw on a rail is heard as it comes near, and not from far off or once it is over', () => {
  const stage = lab({ acts: [{}], rails: [{ from: { x: -20, y: 0, z: 3 }, to: { x: 20, y: 0, z: 3 }, y: 0, period: 4 }] });
  const listen = makeEar();
  const dials = [];
  const mixer = {
    hall: param(),
    sound: () => null,
    loop(name) {
      const dial = { name, gain: param(), pan: param(), rate: param(), stop() { this.stopped = true; } };
      dials.push(dial);
      return dial;
    },
  };
  const ctx = { currentTime: 0 };
  const ear = { x: 0, y: 0, z: 0 };
  const bed = makeBed(ctx, mixer, { roll: () => 0.5, ear });
  const view = { machines: [] };
  const heard = [];
  // Half a second to each look: the saw goes from one end over to the other.
  for (let i = 0; i <= 4; i++) {
    run(stage, 0.5);
    ctx.currentTime += 0.5;
    const now = listen(stage, view, true);
    Object.assign(ear, { x: now.x, y: now.y, z: now.z });
    bed.live(now);
    heard.push(dials.find((d) => d.name === 'roller')?.gain.value ?? 0);
  }
  assert.equal(heard[0], 0, 'far off it says nothing');
  assert.ok(heard[1] > 0.6, `close by it is heard: ${heard}`);
  assert.equal(heard.at(-1), 0, 'and it goes quiet as it rolls away');
  assert.equal(dials.filter((d) => d.name === 'roller').length, 1, 'one voice');
  stage.status = 'win';
  assert.ok(!listen(stage, view, true).machines.some((m) => m.kind === 'roller'));
});
