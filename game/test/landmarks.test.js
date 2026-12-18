import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLandmark } from '../src/render/landmarks.js';

test('makeLandmark builds finite geometry for districts 0..5 and updates across restored 0..4', () => {
  for (let d = 0; d <= 5; d++) {
    const { root, update } = makeLandmark(d);
    assert.ok(root.children.length >= 3, `district ${d} should include base, animated part, and lights`);

    const lights = root.children.at(-1);
    const totalLightVerts = lights.geometry.attributes.position.count;
    assert.equal(totalLightVerts % 4, 0, `district ${d} light studs`);

    for (const child of root.children) {
      assert.ok(child.isMesh);
      const pos = child.geometry.attributes.position;
      const col = child.geometry.attributes.color;
      assert.ok(pos && pos.count > 0 && pos.count % 3 === 0);
      assert.equal(col.count, pos.count);
      assert.ok(pos.array.every(Number.isFinite), `district ${d} position`);
      assert.ok(col.array.every(Number.isFinite), `district ${d} color`);
      if (child.geometry.attributes.normal) {
        assert.ok(child.geometry.attributes.normal.array.every(Number.isFinite), `district ${d} normal`);
      }
    }

    for (let restored = 0; restored <= 4; restored++) {
      for (const t of [0, 1.5, 4.2, 8.7]) {
        update(t, restored, false);
        root.updateMatrixWorld(true);
        assert.equal(lights.visible, restored > 0);
        assert.equal(lights.geometry.drawRange.count, restored * (totalLightVerts / 4));
        for (const child of root.children) {
          assert.ok(child.matrixWorld.elements.every(Number.isFinite), `district ${d} t=${t} restored=${restored}`);
        }
      }
    }

    const snapshot = () => root.children.map(c => ({
      pos: c.position.toArray(),
      rot: c.rotation.toArray().slice(0, 3),
      scale: c.scale.toArray(),
    }));
    update(0, 2, true);
    const atZero = snapshot();
    update(5.5, 2, true);
    assert.deepEqual(snapshot(), atZero, `district ${d} reduced motion should remain stationary`);
  }
});
