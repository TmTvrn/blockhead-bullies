import test from 'node:test';
import assert from 'node:assert/strict';
import { APART, GAP, PRESS, atLeast, roomOf, shapeOf } from '../../src/core/space.js';

test('every gap is on the grid and larger than the one before', () => {
  const steps = Object.values(GAP);
  steps.forEach((g, i) => {
    assert.equal(g % 4, 0);
    assert.ok(!i || g > steps[i - 1]);
  });
});

test('what a finger presses does not shrink with the page', () => {
  assert.equal(atLeast(84, PRESS, 0.39) * 0.39, PRESS);
  assert.equal(atLeast(84, PRESS, 1), 84);
});

test('words stay out from under a notch, and off the edge without one', () => {
  const room = roomOf(844, 390, 0.5, { top: 0, right: 47, bottom: 21, left: 47 });
  assert.equal(room.left * 0.5, 47 + APART);
  assert.equal(844 - room.right * 0.5, 47 + APART);
  assert.equal(390 - room.bottom * 0.5, 21 + APART);
  assert.equal(room.top * 0.5, 16);
});

test('a page asks for the space it has, not for the device', () => {
  assert.deepEqual(shapeOf(390, 844), { tall: true, short: false, small: true });
  assert.deepEqual(shapeOf(844, 390), { tall: false, short: true, small: true });
  assert.deepEqual(shapeOf(1280, 720), { tall: false, short: false, small: false });
});
