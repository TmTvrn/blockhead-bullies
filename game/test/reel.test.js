import assert from 'node:assert/strict';
import test from 'node:test';
import { Director } from '../src/stage/director.js';
import { Reel } from '../src/stage/reel.js';
import { dolly, lead, orbit, post, slow, trail, travel } from '../src/stage/shots.js';
import { MODES } from '../src/modes/index.js';

const place = () => ({ hero: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 6 }, boss: { x: 4, y: 0, z: 4 } });
const film = (shots, seconds, move = () => {}) => {
  const director = new Director();
  const stage = place();
  const seen = [];
  director.play({ shots }, stage);
  for (let t = 0; t < seconds; t += 1 / 60) {
    move(stage.hero, 1 / 60);
    const shot = director.tick(stage, 1 / 60);
    if (shot) seen.push({ ...shot, hold: director.hold, rate: director.rate });
  }
  return { seen, director };
};

test('every way of looking gives a sane picture and leaves the buttons alone', () => {
  const run = (h, dt) => { h.z += h.vz * dt; h.x += Math.sin(h.z) * dt; };
  const spot = [3, 2, 20];
  for (const shot of [trail(), lead(), dolly(), dolly({ to: [2, 9, 9] }), post({ spot }), orbit(), travel({ from: [0, 1, 9], to: [0, 9, 9], look: [0, 0, 0] })]) {
    const { seen } = film([{ ...shot, time: 2 }], 1.9, run);
    assert.ok(seen.length > 100);
    for (const s of seen) {
      for (const k of ['x', 'y', 'z', 'tx', 'ty', 'tz', 'fov', 'k']) assert.ok(Number.isFinite(s[k]), k);
      assert.ok(s.fov > 20 && s.fov < 80);
      assert.equal(s.hold, false);
      assert.ok(Math.hypot(s.x - s.tx, s.y - s.ty, s.z - s.tz) > 0.5);
    }
    // No jump inside a shot.
    for (let i = 1; i < seen.length; i++) assert.ok(Math.hypot(seen[i].x - seen[i - 1].x, seen[i].y - seen[i - 1].y, seen[i].z - seen[i - 1].z) < 0.6);
  }
});

test('slow motion dips and comes back, on the clock of the shot', () => {
  const { seen } = film([{ ...lead(), time: 2, rate: slow(0.8, { to: 0.2 }) }], 1.9);
  assert.equal(seen[0].rate, 1);
  assert.ok(Math.min(...seen.map((s) => s.rate)) < 0.21);
  assert.equal(seen.at(-1).rate, 1);
});

test('a reel finds its moments in the dark, skips what never comes and ends', () => {
  const course = MODES.valley.build();
  const at = (time) => (s) => s.time >= time;
  const reel = new Reel(course, [
    { name: 'a', time: 1, shots: [], ready: at(0.5) },
    { name: 'never', time: 1, shots: [], ready: () => false },
    { name: 'b', time: 1, shots: [], ready: at(1) },
  ]);
  while (!reel.prepare(5));
  const a = reel.take();
  assert.equal(a.clip.name, 'a');
  assert.ok(a.stage.time >= 0.5 && a.stage.time < 0.6);
  const b = reel.take();
  assert.equal(b.clip.name, 'b');
  assert.notEqual(a.stage, b.stage);
  assert.equal(reel.take(), null);
  assert.equal(reel.prepare(1), true);
});

test('every clip of the trailer is found, in order', () => {
  const { build, trailer } = MODES.valley;
  const clips = trailer();
  const reel = new Reel(build(), clips);
  for (const { name } of clips) assert.equal(reel.take()?.clip.name, name);
});
