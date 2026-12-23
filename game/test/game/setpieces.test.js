import test from 'node:test';
import assert from 'node:assert/strict';
import { buildValley } from '../../src/modes/valley/course.js';
import { courseKit } from '../../src/game/course/kit.js';
import { buildCity } from '../../src/modes/city/course.js';
import { buildIsles } from '../../src/modes/isles/course.js';
import { Pilot } from '../../src/pilot/pilot.js';
import { Stage } from '../../src/game/stage.js';
import { NONE, block, lab, named, run } from '../lab.js';

test('whoever comes down hard lands, wherever on the floor he does', () => {
  for (let i = 0; i < 24; i++) {
    const s = lab({ floor: false, solids: [block(0, 0, 0, 20, 20)], start: { z: 0 } });
    Object.assign(s.hero, { x: 6, z: 0, y: 9 + i * 0.013, vy: -21, state: 'air', floor: null });
    run(s, 1.2, () => NONE, () => s.hero.state === 'ground');
    assert.equal(s.hero.state, 'ground');
    assert.ok(Math.abs(s.hero.x - 6) < 0.1 && Math.abs(s.hero.y) < 0.01, `from ${s.hero.x.toFixed(2)}, ${s.hero.y.toFixed(2)}`);
  }
});

test('the hill next door goes, and the way on is free', () => {
  const s = new Stage(buildValley());
  const hill = s.things.all.find((o) => o.kind === 'hill');
  assert.ok(hill.solid.on);
  Object.assign(s.hero, { z: -10 });
  const events = run(s, 14, () => NONE, () => !hill.solid.on);
  assert.ok(!hill.solid.on);
  for (const type of ['clawShade', 'clawGrab', 'hillLift']) assert.equal(named(events, type).length, 1, type);
});

test('the lift to the ring stays up while the King is awake', () => {
  const course = buildValley();
  const s = new Stage(course, { from: course.marks.crown.bell });
  const lift = s.movers.filter((m) => m.role === 'lift')[1];
  lift.ride = 1;
  s.foes.find((f) => f.kind === 'king').awake = true;
  s.hero.hp = 6;
  run(s, 6, () => NONE);
  assert.ok(lift.ride > 0.99);
});

test('a frame turns everything that is put into it', () => {
  const kit = courseKit();
  kit.frame(10, 2, -5, Math.PI / 2);
  kit.lawn(0, 0, -4, 6, 6, 3);
  const [solid] = kit.course.solids;
  assert.ok(Math.abs(solid.x - 6) < 1e-6 && Math.abs(solid.z + 5) < 1e-6, `${solid.x}, ${solid.z}`);
  assert.equal(solid.top ?? solid.y, 2);
});

test('the mast line carries him from Sawtooth to the Boiler, which no tour does', () => {
  const course = buildIsles();
  const { bell } = course.marks.sawtooth;
  class Rider extends Pilot {
    * play() {
      yield* this.walk(-37, -79);
      yield* this.ride(this.s.cables[1], 37, -74);
    }
  }
  const s = new Stage(course, { from: bell });
  s.foes = s.foes.filter((f) => f.kind !== 'bonk');
  const p = new Rider(s, { from: bell });
  while (!p.done && s.time < 20) {
    s.tick(p.read());
    s.events.length = 0;
  }
  assert.ok(p.done && s.hero.state === 'ground' && s.hero.x > 31, `${s.hero.state} at ${s.hero.x.toFixed(1)}`);
  assert.equal(s.stats.falls, 0);
});

test('a place off the rails has one camera zone, and the light and its name go by that', () => {
  for (const { roam, rules, acts, dawn } of [buildIsles(), buildCity()]) {
    assert.equal(roam.zones.length, rules.places.length);
    assert.equal(acts.length, rules.places.length + (dawn || 0));
  }
});

test('nobody on the lawn after the chase looks up while the camera is with the muncher', () => {
  const course = buildValley();
  const at = course.things.find((o) => o.kind === 'hush');
  const s = new Stage(course, { from: course.marks.chase.bell });
  const yoink = s.foes.find((f) => f.kind === 'yoink' && f.home.x === at.x);
  const muncher = s.foes.find((f) => f.kind === 'muncher');
  const still = { x: 0, z: 0 };
  muncher.awake = true;
  s.tick(still);
  Object.assign(s.hero, { x: at.x + 3, y: at.y, z: at.z });
  for (let i = 0; i < 60; i++) s.tick(still);
  assert.equal(yoink.awake, false);
  muncher.dead = true;
  for (let i = 0; i < 120; i++) s.tick(still);
  assert.equal(yoink.awake, true);
});
