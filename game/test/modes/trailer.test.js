import assert from 'node:assert/strict';
import test from 'node:test';
import { Director } from '../../src/game/camera/director.js';
import { CUTS, LENGTH } from '../../src/audio/music/score/trailer.js';
import { Reel, schedule, seek } from '../../src/modes/trailer/reel.js';
import { FOUND } from '../../src/modes/trailer/marks.js';
import { STEP } from '../../src/game/tuning.js';
import { dolly, lead, orbit, post, slow, trail, travel } from '../../src/game/camera/shots.js';
import { MODES } from '../../src/modes/index.js';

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

const shots = [{ time: 9 }];
const cutting = (clips, courses = { valley: MODES.valley.build() }) => {
  const found = seek(courses, clips);
  clips.forEach((c, i) => { if (c.on) c.found = found[i] === null ? undefined : found[i] * STEP; });
  return new Reel(courses, clips);
};
// Plays a clip for so long, and says when things of this type happened in it.
const play = ({ run }, seconds, type) => {
  const seen = [];
  for (let t = 0; t < seconds / STEP; t++) {
    run.step();
    if (run.stage.events.some((e) => e.type === type)) seen.push(t * STEP);
    run.stage.events.length = 0;
  }
  return seen;
};

test('a reel joins the pilot just before something happens, as often as you like', () => {
  const reel = cutting([
    { at: 0, length: 1, from: 'home', time: 0.5, still: true, shots },
    { at: 1, length: 1, from: 'home', on: 'hillLift', lead: 1, shots },
    { at: 2, length: 1, from: 'home', on: 'no such thing', shots },
    { at: 3, length: 1, from: 'home', on: 'hillLift', lead: -0.5, rest: 0.2, shots },
  ]);
  assert.equal(reel.due, 0);
  const a = reel.take();
  assert.ok(Math.abs(a.run.stage.time - 0.5) < 0.02);
  assert.equal(a.run.pilot, null);
  assert.equal(reel.due, 1);
  // One second from here it comes. Half a second after it, it does not.
  const [at] = play(reel.take(), 3, 'hillLift');
  assert.ok(Math.abs(at - 1) < 0.03);
  assert.ok(reel.take().lost);
  const d = reel.take();
  assert.deepEqual(play(d, 3, 'hillLift'), []);
  // He is having a look, so he stays where he is.
  const { x, z } = d.run.stage.hero;
  play(d, 1);
  assert.ok(Math.hypot(d.run.stage.hero.x - x, d.run.stage.hero.z - z) < 0.2);
  assert.equal(reel.take(), null);
  assert.equal(reel.prepare(1), true);
  assert.equal(reel.due, Infinity);
});

test('clips of one run go on where the last one stopped, and show the same as from the bell', () => {
  const clips = () => [
    { at: 0, length: 1, from: 'home', on: 'hillLift', lead: 0.5, shots },
    { at: 1, length: 3, from: 'cave', time: 0.2, still: true, shots },
    { at: 4, length: 1, from: 'home', on: 'crownLand', lead: 0.4, shots },
    { at: 5, length: 1, from: 'home', on: 'cageRip', lead: 0.5, shots },
  ];
  const courses = { valley: MODES.valley.build() };
  const reel = cutting(clips(), courses);
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const n = reel.take();
    seen.push({ run: n.run, tick: n.run.tick, x: n.run.stage.hero.x, z: n.run.stage.hero.z });
    play(n, 1);
  }
  // The crown lands before the hill goes, so that clip needs a run of its own.
  assert.notEqual(seen[2].run, seen[0].run);
  assert.ok(seen[3].run === seen[0].run || seen[3].run === seen[2].run);
  const alone = cutting([{ ...clips()[3], at: 0 }], courses).take();
  assert.equal(alone.run.tick, seen[3].tick);
  assert.equal(alone.run.stage.hero.x, seen[3].x);
  assert.equal(alone.run.stage.hero.z, seen[3].z);
});

test('the trailer is cut to its music', () => {
  const { clips, length } = MODES.valley.trailer();
  assert.equal(length, LENGTH);
  assert.deepEqual(clips.map((c) => c.at), CUTS.map((c) => c.at));
  schedule(clips, length);
  let t = 0;
  for (const c of clips) {
    assert.ok(Math.abs(c.at - t) < 1e-6);
    t += c.length;
    const time = c.shots.reduce((n, s) => n + s.time, 0);
    assert.ok(time > c.length, 'the camera is there until the cut');
    assert.ok(c.shots.every((s) => s.eye && s.at && s.hold === false));
    assert.ok(MODES[c.mode || 'valley']);
  }
  assert.ok(Math.abs(t - length) < 1e-6);
  // Joining in the middle starts on the clip that is on the screen then.
  const half = MODES.valley.trailer(45);
  assert.ok(half.from <= 45 && half.clips[1].at > 45);
});

// If this fails, the way through a place has changed: npm run cut
test('the cut list of the trailer is up to date', () => {
  const { clips } = MODES.valley.trailer();
  const courses = {};
  for (const { mode = 'valley' } of clips) courses[mode] ||= MODES[mode].build();
  assert.deepEqual(seek(courses, clips), FOUND);
  clips.forEach((c, i) => assert.ok(!c.on || FOUND[i] !== null, `clip ${i} never finds ${c.on}`));
});
