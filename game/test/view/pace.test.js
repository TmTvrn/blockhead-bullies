import test from 'node:test';
import assert from 'node:assert/strict';
import { makePace } from '../../src/view/pace.js';

// A machine whose frames cost a fixed part plus a part per pixel.
function run({ fixed = 2, pixels = 8, cap = 60, seconds = 40 }) {
  let scale = 1,
    min = 1;
  const pace = makePace((s) => {
    scale = s;
    min = Math.min(min, s);
  });
  for (let t = 0; t < seconds;) {
    const dt = Math.max(1 / cap, (fixed + pixels * scale * scale) / 1000);
    pace.sample(dt);
    t += dt;
  }
  return { scale, min, fps: 1 / Math.max(1 / cap, (fixed + pixels * scale * scale) / 1000) };
}

test('a machine that keeps up is left alone', () => {
  assert.equal(run({}).min, 1);
  assert.equal(run({ pixels: 14, cap: 144 }).min, 1);
});
test('a slow one draws fewer pixels until it is smooth, and no fewer', () => {
  const { scale, fps } = run({ pixels: 32 });
  assert.ok(scale < 1 && scale > 0.6, `settled at ${scale}`);
  assert.ok(fps > 44, `${fps.toFixed(0)} fps`);
});
test('a display capped at thirty keeps its full picture', () => {
  assert.equal(run({ cap: 30 }).scale, 1);
});
test('a slow processor is not blamed on the pixels', () => {
  assert.equal(run({ fixed: 40, pixels: 2 }).scale, 1);
});
test('hitches and hidden tabs do not count', () => {
  let changes = 0;
  const pace = makePace(() => changes++);
  for (let i = 0; i < 3000; i++) pace.sample(i % 200 ? 1 / 60 : 3);
  assert.equal(changes, 0);
});
