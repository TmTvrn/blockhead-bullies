// However often a run is retried, there are only so many marbles in a place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCity } from '../../src/modes/city/course.js';
import { buildIsles } from '../../src/modes/isles/course.js';
import { buildValley } from '../../src/modes/valley/course.js';
import { Stage } from '../../src/game/stage.js';
import { NONE, run } from '../lab.js';

// Everybody standing goes down, every crate is broken and every marble that
// flies out is brought home.
function clear(s) {
  for (const f of s.foes) {
    if (f.boss || ['airship', 'crane', 'muncher', 'queen'].includes(f.kind)) s.pay(f, f.pay);
    else f.die(s, { yaw: 0, dmg: 99, fell: true });
  }
  for (const c of s.crates) c.hit(s, { yaw: 0 });
  s.marbles += s.loose.length;
  s.loose.length = 0;
}

const again = (s) => new Stage(s.course, { from: -1, keep: JSON.parse(JSON.stringify(s.snapshot())) });

for (const [name, build] of Object.entries({ 'Spring Valley': buildValley, 'Crash Isles': buildIsles, 'Bully City': buildCity })) {
  test(`${name}: the total stands, and nobody pays twice`, () => {
    const course = build();
    const first = new Stage(course);
    const { total } = first;
    clear(first);
    const { marbles } = first;
    assert.ok(marbles > 0 && marbles <= total, `${marbles} of ${total}`);
    const second = again(first);
    assert.equal(second.total, total);
    assert.equal(second.marbles, marbles);
    clear(second);
    assert.equal(second.marbles, marbles, 'and nothing more the second time');
    assert.equal(again(second).total, total);
  });
}

test('marbles still in the air at a retry are not lost', () => {
  const s = new Stage(buildIsles());
  s.foes[0].die(s, { yaw: 0, dmg: 99, fell: true });
  const owed = s.loose.length;
  assert.ok(owed > 0);
  assert.equal(again(s).marbles, owed);
});

test('the Queen\'s own marbles are counted before she pays them', () => {
  const course = buildIsles();
  const s = new Stage(course);
  const owed = s.foes.reduce((n, f) => n + f.pay, 0);
  assert.equal(s.foes.find((f) => f.kind === 'queen').pay, 24);
  assert.equal(s.total, course.marbles.length + owed + course.crates.length * 2);
  run(s, 0.1, () => NONE);
});
