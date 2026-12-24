import test from 'node:test';
import assert from 'node:assert/strict';
import { buildValley } from '../../src/modes/valley/course.js';
import { conga } from '../../src/pilot/conga.js';
import { Pilot, fly } from '../../src/pilot/pilot.js';
import { Stage } from '../../src/game/stage.js';
import { NONE } from '../lab.js';

const course = buildValley();
// A bell missed in passing is a long way to walk again.
const silent = (s) => s.bells.filter((b) => !b.rung).map((b) => b.name);

test('the whole valley can be finished, start to crown, without a fall', () => {
  const s = new Stage(course);
  const beats = [];
  fly(s, { log: (beat) => beats.push(beat) });
  assert.equal(s.status, 'win');
  const { stats } = s;
  assert.deepEqual([...stats.shooters], [true, true, true], 'all three shooters');
  assert.equal(stats.falls, 0);
  assert.ok(stats.hits <= 4, `${stats.hits} hits`);
  assert.ok(stats.catches >= 8, `only ${stats.catches} catches`);
  assert.ok(stats.kos >= 20, `only ${stats.kos} bullies`);
  assert.ok(stats.time > 150 && stats.time < 360, `${stats.time.toFixed(0)} s`);
  assert.equal(s.checkpoint, course.bells.length - 1, 'every bell on the way counts');
  assert.deepEqual(silent(s), [], 'bells he walked past');
});

test('with somebody watching he takes the high road, and no scratch', () => {
  const s = new Stage(course);
  fly(s, { show: true });
  assert.equal(s.status, 'win');
  const { stats } = s;
  assert.equal(stats.falls, 0);
  assert.ok(stats.hits <= 2, `${stats.hits} hits`);
  assert.ok(stats.freed >= 16, `only ${stats.freed} hums`);
  assert.ok(stats.time < 390, `${stats.time.toFixed(0)} s`);
  assert.deepEqual(silent(s), [], 'bells he walked past');
});

// Its long reach crosses the blue and red steps under it. Ringing from there
// would wake him at the top with the climb still to do.
test('the bell above the clap stairs does not ring from the steps below', () => {
  const s = new Stage(course, { from: course.marks.teabreak.bell });
  const stairs = s.bells[course.marks.stairs.bell];
  s.foes = [];
  // The near edge of the middle step, and of the highest one.
  for (const [x, y, z] of [[-15.2, 23.7, -255.9], [-20.2, 25.6, -255.8]]) {
    Object.assign(s.hero, { x, y, z });
    s.tick(NONE);
    assert.equal(stairs.rung, false, `rang from ${y} m up`);
  }
  Object.assign(s.hero, { x: -20, y: stairs.y, z: -259 });
  s.tick(NONE);
  assert.equal(stairs.rung, true);
});

// He may start the dance on any beat.
test('the hopping line can be crossed whenever you arrive', () => {
  class Late extends Pilot {
    * play() {
      yield* this.walk(50.6, -432);
      yield* this.wait(this.late);
      yield* conga(this, 19, -432);
    }
  }
  for (let i = 0; i < 12; i++) {
    const s = new Stage(course, { from: course.marks.imps.bell });
    s.foes = s.foes.filter((f) => f.line);
    Object.assign(s.hero, { x: 54, z: -432 });
    s.snapCamera();
    const p = new Late(s);
    p.late = 0.2 + i * 0.217;
    let stop = null;
    try {
      while (!p.done && s.time < 40) {
        s.tick(p.read());
        s.events.length = 0;
      }
    } catch (e) {
      stop = e.message;
    }
    assert.equal(stop, null, `setting off at ${p.late.toFixed(2)} s: ${stop}`);
  }
});
