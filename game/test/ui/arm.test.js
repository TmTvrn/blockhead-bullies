// A button that throws something away wants to be pressed twice.
import assert from 'node:assert/strict';
import test from 'node:test';
import { press } from '../../src/ui/kit/arm.js';

const GRACE = 350;

test('with nothing to lose one press is enough', () => {
  assert.deepEqual(press(null, 'restart', 1000, false, GRACE), { armed: null, act: true });
});

test('the first press only arms, the second acts', () => {
  const first = press(null, 'restart', 1000, true, GRACE);
  assert.equal(first.act, false);
  assert.equal(first.armed.id, 'restart');
  assert.deepEqual(press(first.armed, 'restart', 1400, true, GRACE), { armed: null, act: true });
});

test('a second press that comes too soon does nothing, and does not start the wait again', () => {
  const { armed } = press(null, 'restart', 1000, true, GRACE);
  const soon = press(armed, 'restart', 1200, true, GRACE);
  assert.deepEqual(soon, { armed, act: false });
  assert.equal(press(soon.armed, 'restart', 1360, true, GRACE).act, true);
});

test('pressing something else disarms it', () => {
  const { armed } = press(null, 'restart', 1000, true, GRACE);
  assert.deepEqual(press(armed, 'title', 2000, false, GRACE), { armed: null, act: true });
  assert.equal(press(armed, 'again', 2000, true, GRACE).act, false);
});
