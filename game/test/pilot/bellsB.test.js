import test from 'node:test';
import assert from 'node:assert/strict';
import { buildValley } from '../../src/modes/valley/course.js';
import { Pilot } from '../../src/pilot/pilot.js';
import { Stage } from '../../src/game/stage.js';

// Waking up at a bell must never leave Pip stuck. Two files, so they can run
// side by side.
const course = buildValley();

for (const from of [1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15]) {
  test(`from bell ${from} to the next leg`, () => {
    const s = new Stage(course, { from });
    const p = new Pilot(s, { from });
    // As far as two bells on. The other file goes all the way.
    while (!p.done && s.time < 200 && s.checkpoint < from + 2 && s.status === 'live') {
      s.tick(p.read());
      s.events.length = 0;
    }
    assert.ok(s.checkpoint > from, 'never reached the next bell');
    assert.equal(s.stats.falls, 0);
  });
}
