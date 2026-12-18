import test from 'node:test';
import assert from 'node:assert/strict';
import { makeOverture, overture } from '../src/render/overture.js';

function recordOverture(t, reduce) {
  const calls = [];
  overture({
    reduce,
    actor(kind, x, z, level, yaw, scale, pose) {
      calls.push({ kind, x, z, level, yaw, scale, pose });
    },
  }, t);
  return calls;
}

test('makeOverture creates a hidden theatre group with finite geometry', () => {
  const stage = makeOverture();
  assert.equal(stage.name, 'Crown theatre');
  assert.equal(stage.visible, false);
  assert.equal(stage.children.length, 2);
  for (const mesh of stage.children) {
    assert.ok(mesh.isMesh);
    const pos = mesh.geometry.attributes.position;
    const col = mesh.geometry.attributes.color;
    assert.ok(pos && pos.count > 0 && pos.count % 3 === 0);
    assert.equal(col.count, pos.count);
    assert.ok(pos.array.every(Number.isFinite));
    assert.ok(col.array.every(Number.isFinite));
  }
});

test('overture animates all three performers cleanly from t=0..10 and freezes under reduced motion', () => {
  for (let i = 0; i <= 40; i++) {
    const t = i * 0.25;
    const calls = recordOverture(t, false);
    assert.deepEqual(calls.map(c => c.kind), ['saw', 'bonk', 'bruiser']);
    for (const c of calls) {
      for (const value of [c.x, c.z, c.level, c.yaw, c.scale, c.pose.time, c.pose.yaw, c.pose.p]) {
        assert.ok(Number.isFinite(value), `${c.kind} at t=${t}`);
      }
      if (c.pose.move !== undefined) assert.ok(Number.isFinite(c.pose.move));
    }
  }
  const still = recordOverture(0, true);
  assert.deepEqual(recordOverture(3.5, true), still);
  assert.deepEqual(recordOverture(10, true), still);
});
