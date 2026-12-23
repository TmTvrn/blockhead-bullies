import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/stage/course.js';
import { courseKit } from '../src/stage/courseKit.js';
import { Stage } from '../src/stage/stage.js';
import { NONE, block, lab, named, run } from './stageLab.js';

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
  const s = new Stage(buildCourse());
  const hill = s.things.all.find((o) => o.kind === 'hill');
  assert.ok(hill.solid.on);
  Object.assign(s.hero, { z: -10 });
  const events = run(s, 14, () => NONE, () => !hill.solid.on);
  assert.ok(!hill.solid.on);
  for (const type of ['clawShade', 'clawGrab', 'hillLift']) assert.equal(named(events, type).length, 1, type);
});

test('the lift to the ring stays up while the King is awake', () => {
  const course = buildCourse();
  const s = new Stage(course, { from: course.marks.crown.bell });
  const lift = s.movers.filter((m) => m.role === 'lift')[1];
  lift.ride = 1;
  s.foes.find((f) => f.kind === 'bruiser').awake = true;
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
