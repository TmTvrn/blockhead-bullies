import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/stage/course.js';
import { Pilot } from '../src/stage/pilot.js';
import { Stage } from '../src/stage/stage.js';

// Waking up at a bell must never leave Pip stuck. Two files, so they can run
// side by side.
const course = buildCourse();

for (const from of [0, 5, 9, 13]) {
  test(`from bell ${from} to the crown`, () => {
    const s = new Stage(course, { from });
    const p = new Pilot(s, { from });
    while (!p.done && s.time < 400) {
      s.tick(p.read());
      s.events.length = 0;
    }
    assert.equal(s.status, 'win');
    assert.ok(s.stats.hits < s.hero.max, `${s.stats.hits} hits`);
  });
}
