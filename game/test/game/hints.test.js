// The prompts: each move has its own counter, so one goes quiet only when that
// move has been learned.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCity } from '../../src/modes/city/course.js';
import { buildIsles } from '../../src/modes/isles/course.js';
import { buildValley } from '../../src/modes/valley/course.js';
import { hintFor } from '../../src/game/systems/hints.js';
import { Stage } from '../../src/game/stage.js';
import { fly } from '../../src/pilot/pilot.js';
import { NONE } from '../lab.js';

const course = buildValley();

// Pip is put where a sign is, and the stage says what it would tell him.
function told(s, text) {
  const sign = s.signs.find((o) => o.text === text);
  Object.assign(s.hero, { x: sign.x, y: sign.y, z: sign.z, state: 'ground' });
  return hintFor(s)?.text === text;
}

test('every prompt for the hands names the move it teaches', () => {
  for (const build of [buildValley, buildIsles, buildCity]) {
    for (const sign of build().signs.filter((o) => o.hint === 'grab' && o.text !== 'Pull the net over him')) assert.ok(sign.move, sign.text);
  }
});

for (const [text, move, count] of [['Fist over the cable', 'cable', 1], ['Take his door', 'door', 1], ['Fist first, then you', 'follow', 3]]) {
  test(`"${text}" is there until he has done that, whatever else his hands have done`, () => {
    const s = new Stage(course);
    s.learned = { grab: 20, hook: 20, tug: 20 };
    assert.ok(told(s, text));
    for (let i = 0; i < count; i++) s.learn(move);
    assert.ok(!told(s, text));
  });
}

test('on a first run every prompt for the hands is still there when he gets to it', () => {
  const s = new Stage(course);
  const waiting = new Set(['Fist over the cable', 'Take his door', 'Fist first, then you']);
  const seen = new Set();
  const read = s.tick.bind(s);
  s.tick = (input) => {
    read(input);
    if (s.hint) seen.add(s.hint.text);
  };
  fly(s);
  for (const text of waiting) assert.ok(seen.has(text), `never said "${text}"`);
});

test('what was learned comes back with a kept run, and an old one still loads', () => {
  const s = new Stage(course);
  for (const move of ['cable', 'hook', 'follow', 'follow']) s.learn(move);
  const kept = JSON.parse(JSON.stringify(s.snapshot()));
  const back = new Stage(course, { keep: kept });
  assert.deepEqual(back.learned, { cable: 1, hook: 1, follow: 2 });
  assert.deepEqual(back.snapshot().learned, kept.learned);
  // Saved when all of the hands' moves were counted as one.
  const old = new Stage(course, { keep: { ...kept, learned: { grab: 9 } } });
  old.tick(NONE);
  assert.ok(told(old, 'Fist first, then you'));
});
