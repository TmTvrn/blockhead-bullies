import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/stage/course.js';
import { Pilot, fly } from '../src/stage/pilot.js';
import { Stage } from '../src/stage/stage.js';

const course = buildCourse();

test('the whole valley can be finished, start to crown, without a fall', () => {
  const s = new Stage(course);
  const beats = [];
  fly(s, { log: (beat) => beats.push(beat) });
  assert.equal(s.status, 'win');
  const { stats } = s;
  assert.deepEqual([...stats.shooters], [true, true, true], 'all three shooters');
  assert.equal(stats.falls, 0);
  assert.ok(stats.hits <= 2, `${stats.hits} hits`);
  assert.ok(stats.catches >= 8, `only ${stats.catches} catches`);
  assert.ok(stats.kos >= 20, `only ${stats.kos} bullies`);
  assert.ok(stats.time > 150 && stats.time < 330, `${stats.time.toFixed(0)} s`);
  assert.equal(s.checkpoint, course.bells.length - 1, 'every bell on the way counts');
});

// He may start the dance on any beat.
test('the hopping line can be crossed whenever you arrive', () => {
  class Late extends Pilot {
    * play() {
      yield* this.wait(this.late);
      yield* this.dance();
    }
  }
  for (let i = 0; i < 12; i++) {
    const s = new Stage(course, { from: 6 });
    // The neighbours are somebody else's test.
    s.foes = s.foes.filter((f) => f.kind !== 'rotor');
    const p = new Late(s, { from: 6 });
    p.late = 0.2 + i * 0.217;
    p.foe = () => null;
    let stop = null;
    try {
      while (!p.done && s.time < 40) {
        s.tick(p.read());
        s.events.length = 0;
        if (p.beat === 'moving platforms') break;
      }
    } catch (e) {
      stop = e.message;
    }
    assert.equal(stop, null, `setting off at ${p.late.toFixed(2)} s: ${stop}`);
  }
});
